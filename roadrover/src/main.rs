mod repository;
mod scholarships;

use futures::future::join_all;
use std::{str::FromStr, time::Duration};

use anyhow::Result;
use chrono::{DurationRound, TimeDelta, Utc};
use quick_xml::events::Event;
use quick_xml::reader::Reader;
use regex::Regex;
use scraper::{Html, Selector};
use sqlx::{
    SqlitePool,
    sqlite::{SqliteConnectOptions, SqlitePoolOptions},
};
use tokio::time::sleep;
use tokio_util::sync::CancellationToken;
use tracing::{debug, error, info};
use tracing_subscriber::EnvFilter;

use crate::scholarships::scholarships_worker;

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

    let res = client
        .get(sitemap)
        .header("Accept", "*/*")
        .header("User-Agent", "Phoenix/0.1")
        .send()
        .await
        .inspect_err(|err| error!("Execution failed {}", err))?;

    let body = res.text().await?;

    let parsed = parse_sitemap_xml(&body)?;

    Ok(parsed)
}

fn parse_domain(re: &Regex, url: &str) -> Option<String> {
    re.captures(url)
        .and_then(|caps| caps.get(1))
        .map(|m| m.as_str().to_string())
}

async fn sitemap_worker(token: CancellationToken, pool: SqlitePool) -> Result<()> {
    info!("starting sitemap_worker");

    let re = Regex::new(r"^(?:https?:\/\/)?(?:www\.)?([^/?#]+)").unwrap();

    loop {
        info!("sitemap_worker running");

        let next = Utc::now().duration_round_up(TimeDelta::hours(6)).unwrap();
        let wait = (next - Utc::now()).to_std().unwrap_or_default();

        let client = reqwest::Client::new();

        let sitemaps = [
            "https://scholarships360.org/scholarship_new-sitemap6.xml",
            "https://scholarships360.org/scholarship_new-sitemap7.xml",
            "https://www.scholarships.com/scholarshipsitemap.xml",
        ];

        let futures: Vec<_> = sitemaps
            .iter()
            .map(|sitemap| {
                let client = client.clone();
                let pool = pool.clone();
                let re = re.clone();

                async move {
                    let links = process_sitemap(&client, sitemap).await?;

                    for link in &links {
                        let domain = parse_domain(&re, &link.loc).unwrap_or_default();
                        sqlx::query(repository::insert::DOCUMENT)
                            .bind(&link.loc)
                            .bind(&domain)
                            .bind(&sitemap)
                            .bind(&link.lastmod)
                            .execute(&pool)
                            .await
                            .inspect_err(|e| error!("Database execution failed: {}", e))?;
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

enum Extract {
    Title,
    Description,
    Image,
    LinkedData,
    Body,
}

impl Extract {
    fn execute<T>(&self, body: &str) -> Result<T>
    where
        String: Into<T>,
    {
        let document = Html::parse_document(&body);

        match self {
            Extract::Title => {
                let selector = Selector::parse("title").unwrap();
                let title = document
                    .select(&selector)
                    .next()
                    .map(|element| element.text().collect::<String>())
                    .unwrap_or_default();

                Ok(title.into())
            }

            Extract::Description => {
                let selector =
                    Selector::parse("meta[name='description'], meta[property='og:description']")
                        .unwrap();
                let description = document
                    .select(&selector)
                    .next()
                    .and_then(|element| element.attr("content"))
                    .unwrap_or_default()
                    .to_string();

                Ok(description.into())
            }

            Extract::Image => {
                let selector = Selector::parse("meta[property='og:image']").unwrap();
                let image = document
                    .select(&selector)
                    .next()
                    .and_then(|element| element.attr("content"))
                    .unwrap_or_default()
                    .to_string();

                Ok(image.into())
            }

            Extract::LinkedData => {
                let selector = Selector::parse("script[type='application/json']").unwrap();
                let linked_data = document
                    .select(&selector)
                    .next()
                    .and_then(|element| Some(element.inner_html()))
                    .unwrap_or_default();

                Ok(linked_data.into())
            }

            Extract::Body => {
                let selector = Selector::parse("body").unwrap();
                let body = document
                    .select(&selector)
                    .next()
                    .map(|element| {
                        element
                            .descendants()
                            .filter_map(|node| {
                                if let Some(el) = node.value().as_element() {
                                    let name = el.name();
                                    if name == "script" || name == "style" {
                                        return None;
                                    }
                                };

                                node.value().as_text().map(|text| text.trim())
                            })
                            .filter(|text| !text.is_empty())
                            .collect::<Vec<_>>()
                            .join(" ")
                    })
                    .unwrap_or_default();

                Ok(body.into())
            }
        }
    }
}

fn parse_webpage_body(body: &str) -> Result<(String, String, String, String, String)> {
    let title = Extract::Title.execute::<String>(body)?;
    let description = Extract::Description.execute::<String>(body)?;
    let image = Extract::Image.execute::<String>(body)?;
    let linked_data = Extract::LinkedData.execute::<String>(body)?;
    let body = Extract::Body.execute::<String>(body)?;

    Ok((title, description, image, linked_data, body))
}

async fn process_link(pool: &SqlitePool, client: &reqwest::Client, url: &str) -> Result<()> {
    debug!("Processing link {}", &url);

    let res = client
        .get(url)
        .header("Accept", "*/*")
        .header("User-Agent", "Phoenix/0.1")
        .send()
        .await
        .inspect_err(|err| error!("Execution failed {}", err))?;

    let body = res.text().await?;
    let (title, description, image, linked_data, body) = parse_webpage_body(&body)?;

    sqlx::query(repository::update::DOCUMENT)
        .bind(&image)
        .bind(&title)
        .bind(&description)
        .bind(&linked_data)
        .bind(&body)
        .bind(&url)
        .execute(pool)
        .await
        .inspect_err(|e| error!("Database execution failed: {}", e))?;

    Ok(())
}

async fn links_worker(token: CancellationToken, pool: SqlitePool) -> Result<()> {
    info!("starting links_worker");

    loop {
        info!("links_worker running");

        let next = Utc::now()
            .duration_round_up(TimeDelta::minutes(30))
            .unwrap();
        let wait = (next - Utc::now()).to_std().unwrap_or_default();

        let links = sqlx::query_as::<_, (String,)>(repository::select::DOCUMENTS)
            .fetch_all(&pool)
            .await?;

        let client = reqwest::Client::new();

        let futures: Vec<_> = links
            .iter()
            .map(|(url,)| process_link(&pool, &client, url))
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

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::from_default_env())
        .init();

    info!("Starting program");

    let database_url =
        std::env::var("DATABASE_URL").expect("DATABASE_URL environment variable must be set");

    let options = SqliteConnectOptions::from_str(&database_url.to_string())
        .unwrap()
        .busy_timeout(Duration::from_secs(5))
        .journal_mode(sqlx::sqlite::SqliteJournalMode::Wal);

    let pool = SqlitePoolOptions::new()
        .connect_with(options)
        .await
        .unwrap();
    if let Err(e) = sqlx::migrate!("./migrations").run(&pool).await {
        error!("Migration failed: {:?}", e);
    };

    let token = CancellationToken::new();
    let mut set = tokio::task::JoinSet::new();

    set.spawn(sitemap_worker(token.clone(), pool.clone()));
    set.spawn(links_worker(token.clone(), pool.clone()));
    set.spawn(scholarships_worker(token.clone(), pool.clone()));

    tokio::select! {
        _ = tokio::signal::ctrl_c() => {
            info!("Shutting down");
            token.cancel();
        }
    }

    while let Some(res) = set.join_next().await {
        match res {
            Err(e) => eprintln!("Worker panicked: {e}"),
            Ok(Err(e)) => eprintln!("Worker error: {e}"),
            Ok(Ok(())) => {}
        }
    }
}
