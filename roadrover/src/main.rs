use std::{str::FromStr, time::Duration};

use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use tokio_util::sync::CancellationToken;
use tracing::{error, info};
use tracing_subscriber::EnvFilter;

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

    set.spawn(roadrover::workers::sitemaps::run(
        token.clone(),
        pool.clone(),
    ));
    set.spawn(roadrover::workers::links::run(token.clone(), pool.clone()));
    set.spawn(roadrover::workers::jobs::run(token.clone(), pool.clone()));
    set.spawn(roadrover::workers::scholarships::run(
        token.clone(),
        pool.clone(),
    ));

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
