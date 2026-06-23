pub const DOCUMENT: &str =
    "INSERT OR IGNORE INTO documents (url, domain, source, last_modified) VALUES (?, ?, ?, ?)";

pub const DOCUMENT_BUILDER: &str =
    "INSERT OR IGNORE INTO documents (url, domain, source, last_modified) ";

pub const SCHOLARSHIP: &str =
    "INSERT OR IGNORE INTO scholarships (document_id, relevance) VALUES (?, ?)";

pub const JOB_POSTING: &str = r#"
    INSERT OR IGNORE INTO job_postings
        (url, title, description, company, city, region, country, job_location_type, skills, qualifications, responsibilities, employment_type, date_posted, valid_through)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
"#;

pub const SITEMAP: &str = r#"
    INSERT OR IGNORE INTO sitemaps
        (url, domain, source, last_modified)
    VALUES (?, ?, ?, ?)
"#;
