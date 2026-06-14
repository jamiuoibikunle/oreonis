pub mod create {}

pub mod insert {
    pub const DOCUMENT: &str = r#"
        INSERT OR IGNORE INTO documents (url, domain, source, last_modified)
        VALUES (?, ?, ?, ?)
    "#;
}

pub mod update {
    pub const DOCUMENT: &str = r#"
        UPDATE documents
        SET crawl_count = crawl_count + 1, image = ?, title = ?, description = ?, linked_data = ?, body = ?, updated_at = CURRENT_TIMESTAMP
        WHERE url = ?
    "#;
}

pub mod select {
    pub const DOCUMENTS: &str = r#"
        SELECT url FROM
            (SELECT url, ROW_NUMBER() OVER (PARTITION BY domain) AS rn FROM documents)
        WHERE rn <= 2
        ORDER BY rn
    "#;
}
