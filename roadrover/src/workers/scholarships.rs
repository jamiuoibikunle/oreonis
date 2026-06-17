use anyhow::Result;
use candle_core::{Device, Tensor};
use chrono::{DurationRound, TimeDelta, Utc};
use futures::future::join_all;
use serde::{Deserialize, Serialize};
use tokio::time::sleep;
use tokio_util::sync::CancellationToken;
use tracing::{error, info};

use crate::repository;

#[derive(Serialize, Deserialize)]
struct EmbeddingPayload {
    input: String,
}

#[derive(Deserialize, Debug)]
struct EmbeddingData {
    embedding: Vec<f64>,
}

#[derive(Deserialize, Debug)]
struct EmbeddingResponse {
    data: Vec<EmbeddingData>,
}

async fn call_embedding_api(
    client: &reqwest::Client,
    payload: &EmbeddingPayload,
) -> Result<Vec<f64>> {
    let embedding_base =
        std::env::var("EMBEDDING_BASE").expect("EMBEDDING_BASE missing from environment variables");
    let endpoint = format!("{}/v1/embeddings", embedding_base);

    let res = client
        .post(&endpoint.to_string())
        .json(&payload)
        .send()
        .await
        .inspect_err(|err| error!("Execution failed: {}", err))?;

    let body = res.text().await?;
    let data: EmbeddingResponse = serde_json::from_str(&body).unwrap();
    let embedding = &data.data[0].embedding;

    Ok(embedding.clone())
}

async fn find_cosine_similarity(
    pool: &sqlx::SqlitePool,
    client: &reqwest::Client,
    base: &Vec<f64>,
    id: &i64,
    url: &str,
    title: &str,
    description: &str,
) -> Result<f32> {
    let payload = EmbeddingPayload {
        input: format!("{} {} {}", url, title, description),
    };

    let embedding = call_embedding_api(client, &payload)
        .await
        .inspect_err(|err| error!("Execution failed: {}", err))?;

    let device = Device::Cpu;
    let a = Tensor::new(
        base.iter().map(|&f| f as f32).collect::<Vec<f32>>(),
        &device,
    )?;
    let b = Tensor::new(
        embedding.iter().map(|&f| f as f32).collect::<Vec<f32>>(),
        &device,
    )?;

    let dot_product = (&a * &b)?.sum_all()?;
    let norm_a = (&a * &a)?.sum_all()?.sqrt()?;
    let norm_b = (&b * &b)?.sum_all()?.sqrt()?;

    let denominator = (norm_a * norm_b)?;
    let similarity = (dot_product / denominator)?.to_scalar::<f32>()?;

    if similarity >= 0.5 {
        let mut transaction = pool.begin().await?;

        sqlx::query(repository::insert::SCHOLARSHIP)
            .bind(&id)
            .bind(&similarity)
            .execute(&mut *transaction)
            .await
            .inspect_err(|f| error!("Database execution failed: {}", f))?;

        sqlx::query(repository::update::CRAWL_COUNT)
            .bind(2)
            .bind(&id)
            .execute(&mut *transaction)
            .await
            .inspect_err(|f| error!("Database execution failed: {}", f))?;

        transaction.commit().await?;
    };

    Ok(similarity)
}

async fn base_embedding_for_compare(client: &reqwest::Client) -> Result<Vec<f64>> {
    let base = "Financial aid, grants, fellowships, and academic scholarships to undergraduate or graduate students to fund their higher education tuition.";

    let payload = EmbeddingPayload {
        input: base.to_string(),
    };

    let embedding = call_embedding_api(client, &payload)
        .await
        .inspect_err(|e| error!("Execution failed: {}", e))?;

    Ok(embedding)
}

pub async fn run(token: CancellationToken, pool: sqlx::SqlitePool) -> Result<()> {
    info!("starting worker");

    loop {
        info!("worker running");

        let next = Utc::now().duration_round_up(TimeDelta::hours(1)).unwrap();
        let wait = (next - Utc::now()).to_std().unwrap_or_default();

        let links = sqlx::query_as::<_, (i64, String, String, String, f64)>(
            repository::select::SCHOLARSHIP_DOCUMENTS,
        )
        .fetch_all(&pool)
        .await
        .inspect_err(|err| error!("Execution failed: {}", err))?;

        let client = reqwest::Client::new();

        let base_embedding = base_embedding_for_compare(&client).await?;

        let futures: Vec<_> = links
            .iter()
            .map(|(id, url, title, description, _)| {
                find_cosine_similarity(&pool, &client, &base_embedding, id, url, title, description)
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
