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

pub const CRAWL_COUNT_URL: &str = r#"
        UPDATE documents
        SET crawl_count = ?
        WHERE url = ?
"#;
