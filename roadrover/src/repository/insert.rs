pub const DOCUMENT: &str = r#"
        INSERT OR IGNORE INTO documents (url, domain, source, last_modified)
        VALUES (?, ?, ?, ?)
    "#;

pub const SCHOLARSHIP: &str = r#"
        INSERT OR IGNORE INTO scholarships (document_id, relevance)
        VALUES (?, ?)
    "#;
