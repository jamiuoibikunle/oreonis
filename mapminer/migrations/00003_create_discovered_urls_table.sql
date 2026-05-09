CREATE TABLE IF NOT EXISTS discovered_urls (
    id INTEGER PRIMARY KEY,
    url TEXT NOT NULL,
    domain TEXT NOT NULL,

    status TEXT NOT NULL DEFAULT 'discovered',
    priority REAL NOT NULL DEFAULT 0,
    source TEXT,
    image TEXT,

    title TEXT,
    description TEXT,
    body TEXT,

    linked_data TEXT,
    raw_html TEXT,

    last_modified TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(url, domain)
);
