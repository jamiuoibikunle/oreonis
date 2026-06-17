#pragma once

namespace repo {
namespace create {
static constexpr const char* schema_version = R"(
    CREATE TABLE IF NOT EXISTS schema_version (
        id INTEGER PRIMARY KEY,
        version_id INTEGER,
        is_applied BOOLEAN,
        sql TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    ))";
}

namespace select {
static constexpr const char* sitemaps = "SELECT url, ROW_NUMBER() OVER (PARTITION BY domain) AS rn FROM sitemaps ORDER BY rn";
static constexpr const char* schema_version = "SELECT MAX(version_id) FROM schema_version";
static constexpr const char* urls =
    R"(SELECT url FROM (SELECT url, domain, ROW_NUMBER() OVER (PARTITION BY domain ORDER BY crawl_count ASC, last_modified DESC) AS rn FROM documents) WHERE rn <= 2 AND domain IN ('fuzu.com', 'jobberman.com', 'jobs.micro1.ai', 'myjobmag.com') ORDER BY rn)";
}  // namespace select

namespace update {
static constexpr const char* url = R"(
    UPDATE documents
    SET crawl_count = crawl_count + 1, image = ?, title = ?, description = ?, linked_data = ?, body = ?, updated_at = CURRENT_TIMESTAMP
    WHERE url = ?
    )";
static constexpr const char* up_document_crawl_count = R"(
    UPDATE documents
    SET crawl_count = crawl_count + 1, updated_at = CURRENT_TIMESTAMP
    WHERE url = ?
    )";
}  // namespace update

namespace insert {
static constexpr const char* job_posting = R"(
    INSERT INTO job_postings (url, title, description, company, city, region, country, job_location_type, skills, qualifications, responsibilities, employment_type, date_posted, valid_through, salary_currency, salary_min, salary_max, salary_period)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT
    DO UPDATE SET updated_at = CURRENT_TIMESTAMP
    )";

static constexpr const char* schema_version = R"(
        INSERT INTO schema_version (version_id, is_applied, sql)
        VALUES (?, ?, ?)
)";

static constexpr const char* url = R"(
    INSERT OR IGNORE INTO documents (url, domain, source, last_modified)
    VALUES (?, ?, ?, ?)
)";
static constexpr const char* sitemap = R"(
    INSERT INTO sitemaps (url, domain, source, last_modified)
    VALUES (?, ?, ?, ?)
    ON CONFLICT
    DO UPDATE SET last_modified = EXCLUDED.last_modified, updated_at = CURRENT_TIMESTAMP
)";
static constexpr const char* robotsPolicy = R"(
    INSERT INTO robots_policies (domain, url, user_agent)
    VALUES (?, ?, ?)
    ON CONFLICT
    DO UPDATE SET updated_at = CURRENT_TIMESTAMP
    RETURNING id
)";
static constexpr const char* robotsRule = R"(
    INSERT INTO robots_rules (robots_policy_id, directive_type, path_pattern)
    VALUES (?, ?, ?)
    ON CONFLICT DO NOTHING
)";
}  // namespace insert
}  // namespace repo
