use anyhow::Result;

use futures::future::join_all;
use sqlx::SqlitePool;
use tokio_util::sync::CancellationToken;
use tracing::info;

// async fn process_sitemap(sitemap: &str) -> Result<()> {
//     info!(sitemap);

//     Ok(())
// }

pub async fn run(_token: CancellationToken, _pool: SqlitePool) -> Result<()> {
    let _sitemaps = vec!["https://www.myjobmag.com/sitemap-main-jobs.xml"];

    // let futures: Vec<_> = sitemaps.iter().map(|f| process_sitemap(f)).collect();

    // _ = join_all(futures).await;

    Ok(())
}
