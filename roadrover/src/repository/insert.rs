pub const DOCUMENT: &str =
    "INSERT OR IGNORE INTO documents (url, domain, source, last_modified) VALUES (?, ?, ?, ?)";

pub const DOCUMENT_BUILDER: &str =
    "INSERT OR IGNORE INTO documents (url, domain, source, last_modified) ";

pub const SCHOLARSHIP: &str =
    "INSERT OR IGNORE INTO scholarships (document_id, relevance) VALUES (?, ?)";
