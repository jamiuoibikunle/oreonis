#pragma once

namespace repo {
namespace select {
    static constexpr const char* sitemaps = R"(
        SELECT url FROM sitemaps
        WHERE domain = ?
    )";
}

namespace insert {
static constexpr const char* url = R"(
    INSERT OR IGNORE INTO discovered_urls (id, url, status, domain, source, last_modified)
    VALUES (?, ?, ?, ?, ?, ?)
)";
static constexpr const char* sitemap = R"(
    INSERT OR IGNORE INTO sitemaps (url, domain, source)
    VALUES (?, ?, ?)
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
