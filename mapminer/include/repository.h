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
static constexpr const char* sitemaps = R"(
        SELECT url FROM sitemaps
        ORDER BY source ASC, last_modified DESC
    )";
static constexpr const char* schema_version = "SELECT MAX(version_id) FROM schema_version";
static constexpr const char* urls = R"(
        SELECT id, url FROM discovered_urls
        WHERE status = 'discovered' AND domain = ?
        ORDER BY last_modified DESC
        LIMIT ?;
    )";
}  // namespace select

namespace update {
static constexpr const char* url = R"(
        UPDATE discovered_urls
        SET status = ?, image = ?, title = ?, description = ?, body = ?, linked_data = ?, raw_html = ?, updated_at = CURRENT_TIMESTAMP
        WHERE url = ?
    )";
}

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
    INSERT OR IGNORE INTO discovered_urls (url, status, domain, source, last_modified)
    VALUES (?, ?, ?, ?, ?)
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
