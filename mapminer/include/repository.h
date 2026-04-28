#pragma once

namespace UrlRepository {
static constexpr const char* CREATE_URLS_TABLE = R"(
    CREATE TABLE IF NOT EXISTS urls (
        url_hash UUID PRIMARY KEY,
        url TEXT,
        status TEXT NOT NULL DEFAULT "discovered",
        priority REAL,
        domain_name TEXT,
        title TEXT,
        description TEXT,
        image TEXT,
        last_modified TEXT,
        last_crawled TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
)";

static constexpr const char* INSERT_URL = R"(
    INSERT OR IGNORE INTO urls (url_hash, url, last_modified, image)
    VALUES (?, ?, ?, ?)
)";

static constexpr const char* INSERT_SITEMAP = R"(
    INSERT OR IGNORE INTO sitemaps (url, domain, source)
    VALUES (?, ?, ?)
)";
}
