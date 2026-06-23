use futures::future::join_all;

use anyhow::Result;
use chrono::{DurationRound, TimeDelta, Utc};
use quick_xml::events::Event;
use quick_xml::reader::Reader;
use regex::Regex;
use sqlx::SqlitePool;
use tokio::time::sleep;
use tokio_util::sync::CancellationToken;
use tracing::{debug, error, info};

use crate::{
    repository::{self, insert},
    utils,
};

#[derive(Debug)]
struct Sitemap {
    loc: String,
    lastmod: Option<String>,
}

fn parse_sitemap_xml(xml: &str) -> Result<Vec<Sitemap>, anyhow::Error> {
    let mut reader = Reader::from_str(xml);
    reader.config_mut().trim_text(true);

    let mut buf = Vec::new();
    let mut i_buf = Vec::new();
    let mut locs: Vec<Sitemap> = Vec::new();

    loop {
        match reader.read_event_into(&mut buf)? {
            Event::Start(e) if e.name().as_ref() == b"url" => {
                let mut sitemap: Sitemap = Sitemap {
                    loc: String::new(),
                    lastmod: None,
                };

                loop {
                    match reader.read_event_into(&mut i_buf)? {
                        Event::Start(e) if e.name().as_ref() == b"loc" => {
                            if let Event::Text(text) = reader.read_event_into(&mut i_buf)? {
                                sitemap.loc = text.decode()?.into_owned();
                            }
                        }
                        Event::Start(e) if e.name().as_ref() == b"lastmod" => {
                            if let Event::Text(text) = reader.read_event_into(&mut i_buf)? {
                                sitemap.lastmod = Some(text.decode()?.into_owned());
                            }
                        }
                        Event::End(e) if e.name().as_ref() == b"url" => break,
                        Event::Eof => break,
                        _ => {}
                    }

                    i_buf.clear();
                }

                locs.push(sitemap);
            }
            Event::Eof => break,
            _ => {}
        }
        buf.clear();
    }

    Ok(locs)
}

async fn process_sitemap(client: &reqwest::Client, sitemap: &str) -> Result<Vec<Sitemap>> {
    debug!("Processing sitemap {}", &sitemap);

    let user_agent =
        std::env::var("USER_AGENT").expect("USER_AGENT is missing from environment variables");

    let res = client
        .get(sitemap)
        .header("Accept", "*/*")
        .header("User-Agent", user_agent)
        .send()
        .await
        .inspect_err(|f| error!("Execution failed {}", f))?;

    let body = if res
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|f| f.to_str().ok())
        .is_some_and(|f| f.starts_with("application/gzip"))
    {
        let bytes = res.bytes().await?;
        utils::text::decompress(&bytes)?
    } else {
        res.text().await?
    };

    let parsed = parse_sitemap_xml(&body)?;

    Ok(parsed)
}

async fn sync_sitemaps(client: &reqwest::Client, pool: &SqlitePool) -> Result<()> {
    let sitemaps: Vec<&str> = vec![
        "https://www.jobberman.com/sitemap-listings-index-en.xml",
        "https://jobs.micro1.ai/sitemap.xml",
        "https://www.fuzu.com/nigeria/sitemap-index.xml.gz",
        "https://www.myjobmag.com/sitemap-sub-jobs.xml",
        "https://dailyremote.com/sitemap.xml",
    ];

    let user_agent =
        std::env::var("USER_AGENT").expect("USER_AGENT is missing from environment variables");

    let futures: Vec<_> = sitemaps
        .iter()
        .map(async |url| -> Result<()> {
            let res = client
                .get(url.to_string())
                .header("Accept", "*/*")
                .header("User-Agent", user_agent.clone())
                .send()
                .await
                .inspect_err(|f| error!("Execution failed: {}", f))?;

            let body = res.text().await?;

            let re = Regex::new(r"^(?:https?:\/\/)?(?:www\.)?([^/?#]+)").unwrap();
            let domain = utils::links::parse_domain(&re, &url).unwrap_or_default();

            sqlx::query(insert::SITEMAP)
                .bind(&url)
                .bind(&domain)
                .bind("manual")
                .bind("")
                .execute(pool)
                .await
                .inspect_err(|e| error!("Database execution failed: {}", e))?;

            let mut reader = Reader::from_str(&body);
            reader.config_mut().trim_text(true);

            let mut buf = Vec::new();
            let mut i_buf = Vec::new();

            loop {
                match reader.read_event_into(&mut buf)? {
                    Event::Start(e) if e.name().as_ref() == b"sitemap" => loop {
                        match reader.read_event_into(&mut buf)? {
                            Event::Start(e) if e.name().as_ref() == b"loc" => {
                                if let Event::Text(text) = reader.read_event_into(&mut i_buf)? {
                                    let loc = text.decode()?.into_owned();

                                    sqlx::query(insert::SITEMAP)
                                        .bind(&loc)
                                        .bind(&domain)
                                        .bind("script")
                                        .bind("")
                                        .execute(pool)
                                        .await
                                        .inspect_err(|e| {
                                            error!("Database execution failed: {}", e)
                                        })?;
                                }
                            }
                            Event::Eof => break,
                            _ => {}
                        }

                        i_buf.clear();
                    },
                    Event::Eof => break,
                    _ => {}
                }
            }

            Ok(())
        })
        .collect::<Vec<_>>();

    _ = join_all(futures).await;

    Ok(())
}

pub async fn run(token: CancellationToken, pool: SqlitePool) -> Result<()> {
    info!("starting worker");

    let re = Regex::new(r"^(?:https?:\/\/)?(?:www\.)?([^/?#]+)").unwrap();

    loop {
        info!("worker running");

        let next = Utc::now().duration_round_up(TimeDelta::hours(6)).unwrap();
        let wait = (next - Utc::now()).to_std().unwrap_or_default();

        let client = reqwest::Client::new();

        _ = sync_sitemaps(&client, &pool).await;

        let sitemaps = sqlx::query_as::<_, (String,)>(repository::select::SITEMAPS)
            .fetch_all(&pool)
            .await?;

        let futures: Vec<_> = sitemaps
            .iter()
            .map(|(sitemap,)| {
                let client = client.clone();
                let pool = pool.clone();
                let re = re.clone();

                async move {
                    let links = process_sitemap(&client, sitemap).await?;

                    for link in &links {
                        let domain = utils::links::parse_domain(&re, &link.loc).unwrap_or_default();
                        sqlx::query(repository::insert::DOCUMENT)
                            .bind(&link.loc)
                            .bind(&domain)
                            .bind(&sitemap)
                            .bind(&link.lastmod)
                            .execute(&pool)
                            .await
                            .inspect_err(|f| error!("Database execution failed: {}", f))?;
                    }

                    info!("Upsert {} links from {}", &links.len(), &sitemap);
                    Ok::<(), anyhow::Error>(())
                }
            })
            .collect();

        _ = join_all(futures).await;

        tokio::select! {
            _ = sleep(wait) => {}
                _ = token.cancelled() => {
                    info!("Worker shutting down");
                    break;
                }
        }
    }

    Ok(())
}
