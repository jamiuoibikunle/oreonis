use anyhow::Result;

use chrono::{DurationRound, TimeDelta, Utc};
use futures::future::join_all;
use html_escape::decode_html_entities;
use rabbitmq_stream_client::{NoDedup, Producer, types::Message};
use scraper::{Html, Selector};
use sqlx::SqlitePool;
use tokio::time::sleep;
use tokio_util::sync::CancellationToken;
use tracing::{debug, error, info};

use crate::repository;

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

fn extract_job_posting(text: &str) -> Vec<JobPosting> {
    let sanitized: String = text
        .chars()
        .map(|c| if c.is_control() { ' ' } else { c })
        .collect();

    let payload: serde_json::Value =
        serde_json::from_str(&sanitized).expect("Failed to parse JSON");

    let job_postings: Vec<_> = match payload.get("@graph").and_then(|f| f.as_array()) {
        Some(graph) => graph
            .iter()
            .filter(|f| f.get("@type").and_then(|f| f.as_str()) == Some("JobPosting"))
            .collect(),
        None => vec![&payload],
    };

    let postings: Vec<_> = job_postings
        .iter()
        .map(|jp| {
            let title = jp
                .get("title")
                .and_then(|f| f.as_str())
                .unwrap_or_default()
                .to_string();
            let description = jp
                .get("description")
                .and_then(|f| f.as_str())
                .and_then(|f| Some(decode_html_entities(f).to_string()))
                .unwrap_or_default()
                .to_string();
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

async fn process_link_for_job_postings(
    pool: &SqlitePool,
    client: &reqwest::Client,
    url: &str,
) -> Result<()> {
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

    let postings: Vec<JobPosting> = {
        let document = Html::parse_document(&text);
        let selector = Selector::parse("script[type='application/ld+json']").unwrap();

        let raw_linked_data: Vec<_> = document
            .select(&selector)
            .map(|f| f.inner_html().to_string())
            .collect();

        raw_linked_data
            .iter()
            .flat_map(|ld| extract_job_posting(ld))
            .collect()
    };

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

    _ = sqlx::query(repository::update::CRAWL_COUNT_URL)
        .bind(2)
        .bind(url)
        .execute(pool)
        .await
        .inspect_err(|e| error!("Database execution failed: {}", e));

    Ok(())
}

async fn prioritize_and_publish_links_to_stream(producer: &Producer<NoDedup>) -> Result<()> {
    info!("Prioritizing links");

    _ = sleep(std::time::Duration::from_secs(10)).await;

    let message = Message::builder().body(b"Hello world".to_vec()).build();

    producer
        .send_with_confirm(message)
        .await
        .inspect_err(|e| error!("Execution failed: {}", e))?;

    info!("Publishing links");

    Ok(())
}

pub async fn run(
    token: CancellationToken,
    pool: SqlitePool,
    producer: Producer<NoDedup>,
) -> Result<()> {
    info!("starting worker");

    loop {
        info!("worker running");

        // if Utc::now().minute() == 0 {
        if 0 == 0 {
            _ = prioritize_and_publish_links_to_stream(&producer).await;
        }

        let next = Utc::now().duration_round_up(TimeDelta::minutes(1)).unwrap();
        let wait = (next - Utc::now()).to_std().unwrap_or_default();

        let links = sqlx::query_as::<_, (String,)>(repository::select::DOCUMENTS_TO_INDEX)
            .fetch_all(&pool)
            .await
            .inspect_err(|e| error!("Execution failed: {}", e))?;

        let client = reqwest::Client::new();

        let futures: Vec<_> = links
            .iter()
            .map(|(url,)| process_link_for_job_postings(&pool, &client, url))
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
