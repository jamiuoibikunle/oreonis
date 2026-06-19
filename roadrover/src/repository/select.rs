pub const SITEMAPS: &str = r#"
            SELECT url FROM sitemaps
"#;

pub const DOCUMENTS: &str = r#"
        WITH links AS (
            SELECT
                url, ROW_NUMBER() OVER (PARTITION BY domain) AS rn
            FROM
                documents
            WHERE
	            crawl_count = 0
        )
        SELECT url FROM links WHERE rn <= 2
    "#;

pub const SCHOLARSHIP_DOCUMENTS: &str = r#"
        SELECT d.id, d.url, d.title, d.description, bm25(documents_fts, 0, 10.0, 0, 0, 0) AS rn
            FROM documents_fts df
        INNER JOIN documents d ON d.url = df.url
        WHERE df.documents_fts MATCH "scholarship" AND rn IS NOT 0 AND d.crawl_count = 1
        ORDER BY rank ASC
        LIMIT 10
    "#;
