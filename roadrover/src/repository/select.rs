pub const SITEMAPS: &str = r#"
            SELECT url FROM sitemaps
"#;

pub const DOCUMENTS: &str = r#"
        SELECT url
            FROM documents d
        WHERE d.rowid = (
            SELECT rowid FROM documents
            WHERE domain = d.domain
            ORDER BY crawl_count ASC, last_modified DESC
            LIMIT 1
        )
    "#;

pub const SCHOLARSHIP_DOCUMENTS: &str = r#"
        SELECT d.id, d.url, d.title, d.description, bm25(documents_fts, 0, 10.0, 0, 0, 0) AS rn
            FROM documents_fts df
        INNER JOIN documents d ON d.url = df.url
        WHERE df.documents_fts MATCH "scholarship" AND rn IS NOT 0 AND d.crawl_count = 1
        ORDER BY rank ASC
        LIMIT 10
    "#;
