use futures::future::join_all;

use anyhow::{Ok, Result};
use chrono::{DurationRound, TimeDelta, Utc};
use html_escape::decode_html_entities;
use regex::Regex;
use scraper::{Html, Selector};
use sqlx::SqlitePool;
use tokio::time::sleep;
use tokio_util::sync::CancellationToken;
use tracing::{debug, error, info};

use crate::{repository, utils};

#[derive(Debug)]
struct JobPosting {
    title: String,
    description: String,
    company: String,
    city: String,
    region: String,
    country: String,
    job_location_type: String,
    skills: String,
    qualifications: String,
    responsibilities: String,
    employment_type: String,
    date_posted: String,
    valid_through: String,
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

fn extract_job_posting(text: &str) -> Vec<JobPosting> {
    let sanitized: String = text
        .chars()
        .map(|c| if c.is_control() { ' ' } else { c })
        .collect();

    let payload: serde_json::Value = serde_json::from_str(&sanitized)
        .inspect_err(|e| error!("Failed to parse JSON: {}", e))
        .unwrap_or_default();

    let job_postings: Vec<_> = match payload.get("@graph").and_then(|f| f.as_array()) {
        Some(graph) => graph
            .iter()
            .filter(|f| f.get("@type").and_then(|f| f.as_str()) == Some("JobPosting"))
            .collect(),
        None => vec![&payload],
    };

    let postings: Vec<_> = job_postings
        .iter()
        .filter(|f| f.get("@type").and_then(|t| t.as_str()) == Some("JobPosting"))
        .map(|jp| {
            let title = jp
                .get("title")
                .and_then(|f| f.as_str())
                .and_then(|f| Some(decode_html_entities(f).to_string()))
                .and_then(|f| Some(decode_html_entities(&f).to_string()))
                .unwrap_or_default()
                .to_string();
            let description = jp
                .get("description")
                .and_then(|f| f.as_str())
                .and_then(|f| Some(decode_html_entities(f).to_string()))
                .and_then(|f| Some(decode_html_entities(&f).to_string()))
                .unwrap_or_default();
            let date_posted = jp
                .get("datePosted")
                .and_then(|f| f.as_str())
                .unwrap_or_default()
                .to_string();
            let valid_through = jp
                .get("validThrough")
                .and_then(|f| f.as_str())
                .unwrap_or_default()
                .to_string();
            let employment_type = jp
                .get("employmentType")
                .and_then(|f| f.as_str())
                .unwrap_or_default()
                .to_string();
            let responsibilities = jp
                .get("responsibilities")
                .and_then(|f| f.as_str())
                .unwrap_or("Unspecified")
                .to_string();
            let qualifications = jp
                .get("qualifications")
                .and_then(|f| f.as_str())
                .unwrap_or("Unspecified")
                .to_string();
            let job_location_type = jp
                .get("jobLocationType")
                .and_then(|f| f.as_str())
                .unwrap_or("Unspecified")
                .to_string();
            let skills = jp
                .get("skills")
                .and_then(|f| f.as_str())
                .unwrap_or("Unspecified")
                .to_string();
            let company = jp
                .get("hiringOrganization")
                .and_then(|f| {
                    if let Some(name) = f.get("name").and_then(|n| n.as_str()) {
                        Some(name)
                    } else {
                        let id = f.get("@id").and_then(|f| f.as_str())?;

                        payload
                            .get("@graph")
                            .and_then(|graph| graph.as_array())
                            .and_then(|graph| {
                                graph
                                    .iter()
                                    .find(|g| g.get("@id").and_then(|f| f.as_str()) == Some(id))
                            })
                            .and_then(|f| f.get("name"))
                            .and_then(|f| f.as_str())
                    }
                })
                .unwrap_or_default()
                .to_string();

            let city = jp
                .get("jobLocation")
                .and_then(|f| f.get("address"))
                .and_then(|f| f.get("addressLocality"))
                .and_then(|f| f.as_str())
                .unwrap_or_default()
                .to_string();
            let region = jp
                .get("jobLocation")
                .and_then(|f| f.get("address"))
                .and_then(|f| f.get("addressRegion"))
                .and_then(|f| f.as_str())
                .unwrap_or_default()
                .to_string();
            let country = jp
                .get("jobLocation")
                .and_then(|f| f.get("address"))
                .and_then(|f| f.get("addressCountry"))
                .and_then(|f| f.as_str())
                .unwrap_or_default()
                .to_string();

            JobPosting {
                title,
                description,
                employment_type,
                responsibilities,
                qualifications,
                job_location_type,
                skills,
                company,
                city,
                region,
                country,
                date_posted,
                valid_through,
            }
        })
        .collect();

    return postings;
}

async fn process_link(pool: &SqlitePool, client: &reqwest::Client, url: &str) -> Result<()> {
    debug!("Processing link {}", &url);

    let user_agent =
        std::env::var("USER_AGENT").expect("USER_AGENT is missing from environment variables");

    let res = client
        .get(url)
        .header("Accept", "*/*")
        .header("User-Agent", user_agent)
        .send()
        .await
        .inspect_err(|f| error!("Execution failed {}", f))?;

    let text = res.text().await?;
    let (title, description, image, linked_data, body) = parse_webpage_body(&text)?;

    sqlx::query(repository::update::DOCUMENT)
        .bind(&image)
        .bind(&title)
        .bind(&description)
        .bind(&linked_data)
        .bind(&body)
        .bind(&url)
        .execute(pool)
        .await
        .inspect_err(|f| error!("Database execution failed: {}", f))?;

    let postings: Vec<JobPosting>;

    {
        let document = Html::parse_document(&text);

        if url.starts_with("https://jobs.micro1.ai/") {
            let selector = Selector::parse("script").unwrap();

            postings = document
                .select(&selector)
                .map(|script| script.inner_html())
                .map(|s| s.replace("self.__next_f.push(", ""))
                .filter(|f| !f.is_empty())
                .map(|mut f| {
                    f.pop();
                    f
                })
                .filter_map(|f| {
                    let arr = serde_json::from_str::<serde_json::Value>(&f).ok()?;
                    arr.get(1).cloned()
                })
                .filter_map(|f| {
                    let raw_str = f.as_str()?;
                    let obj = serde_json::from_str::<serde_json::Value>(raw_str).ok()?;
                    obj.get("@context")?;
                    Some(obj.to_string())
                })
                .flat_map(|f| extract_job_posting(&f))
                .collect();
        } else {
            let selector = Selector::parse("script[type='application/ld+json']").unwrap();

            postings = document
                .select(&selector)
                .map(|f| f.inner_html().to_string())
                .flat_map(|f| extract_job_posting(&f))
                .collect();
        };
    }

    for jp in postings.iter() {
        sqlx::query(repository::insert::JOB_POSTING)
            .bind(url)
            .bind(&jp.title)
            .bind(&jp.description)
            .bind(&jp.company)
            .bind(&jp.city)
            .bind(&jp.region)
            .bind(&jp.country)
            .bind(&jp.job_location_type)
            .bind(&jp.skills)
            .bind(&jp.qualifications)
            .bind(&jp.responsibilities)
            .bind(&jp.employment_type)
            .bind(&jp.date_posted)
            .bind(&jp.valid_through)
            .execute(pool)
            .await
            .inspect_err(|e| error!("Database execution failed: {}", e))?;
    }

    if url.starts_with("https://www.fuzu.com") {
        let re = Regex::new(r"^(?:https?:\/\/)?(?:www\.)?([^/?#]+)").unwrap();
        let domain = utils::links::parse_domain(&re, &url).unwrap_or_default();

        let links: Vec<String> = {
            let document = Html::parse_document(&text);
            let selector = Selector::parse("script[type='application/ld+json']").unwrap();

            document
                .select(&selector)
                .filter_map(|f| serde_json::from_str::<serde_json::Value>(&f.inner_html()).ok())
                .flat_map(|f| {
                    f.get("itemListElement")
                        .and_then(|f| f.as_array())
                        .cloned()
                        .unwrap_or_default()
                })
                .filter_map(|f| f.get("url").and_then(|f| f.as_str()).map(str::to_owned))
                .collect()
        };

        let mut tx = pool.begin().await?;
        for link in &links {
            sqlx::query(repository::insert::DOCUMENT)
                .bind(&link)
                .bind(&domain)
                .bind(&url)
                .bind("")
                .execute(&mut *tx)
                .await
                .inspect_err(|f| error!("Database execution failed: {}", f))?;
        }
        tx.commit().await?;

        info!("Upsert {} links from {}", &links.len(), &url);
    }

    Ok(())
}

pub async fn run(token: CancellationToken, pool: SqlitePool) -> Result<()> {
    info!("starting worker");

    loop {
        info!("worker running");

        let next = Utc::now()
            .duration_round_up(TimeDelta::seconds(30))
            .unwrap_or_else(|_| Utc::now() + TimeDelta::seconds(30));
        let wait = (next - Utc::now()).to_std().unwrap_or_default();

        let links = sqlx::query_as::<_, (String,)>(repository::select::DOCUMENTS)
            .fetch_all(&pool)
            .await
            .inspect_err(|e| error!("Database execution failed: {}", e))
            .unwrap_or_default();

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
