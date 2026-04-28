-- +goose Up
CREATE TABLE IF NOT EXISTS discovered_urls (
    id UUID PRIMARY KEY,
    url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'discovered',
    priority REAL NOT NULL DEFAULT 0,
    domain TEXT NOT NULL,
    source TEXT,
    last_modified TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- +goose Down
DROP TABLE IF EXISTS discovered_urls;
