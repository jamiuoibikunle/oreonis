pub mod create {}

pub mod insert {
    pub const DOCUMENT: &str = r#"
        INSERT OR IGNORE INTO documents (url, domain, source, last_modified)
        VALUES (?, ?, ?, ?)
    "#;

    pub const SCHOLARSHIP: &str = r#"
        INSERT OR IGNORE INTO scholarships (document_id, relevance)
        VALUES (?, ?)
    "#;
}

pub mod update {
    pub const DOCUMENT: &str = r#"
        UPDATE documents
        SET crawl_count = crawl_count + 1, image = ?, title = ?, description = ?, linked_data = ?, body = ?, updated_at = CURRENT_TIMESTAMP
        WHERE url = ?
    "#;

    pub const CRAWL_COUNT: &str = r#"
        UPDATE documents
        SET crawl_count = ?
        WHERE id = ?
    "#;
}

pub mod select {
    pub const DOCUMENTS: &str = r#"
        SELECT url FROM
            (SELECT url, ROW_NUMBER() OVER (PARTITION BY domain) AS rn FROM documents)
        WHERE rn <= 2
        ORDER BY rn
    "#;

    pub const SCHOLARSHIP_DOCUMENTS: &str = r#"
        SELECT d.id, d.url, d.title, d.description, bm25(documents_fts, 0, 10.0, 0, 0, 0) AS rn
            FROM documents_fts df
        INNER JOIN documents d ON d.url = df.url
        WHERE df.documents_fts MATCH "scholarship" AND rn IS NOT 0 AND d.crawl_count = 1
        ORDER BY rank ASC
        LIMIT 10
    "#;
}
