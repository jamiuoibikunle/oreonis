-- +goose Up
CREATE TABLE IF NOT EXISTS sitemaps (
    id SERIAL PRIMARY KEY,
    url TEXT NOT NULL,
    domain TEXT NOT NULL,
    source TEXT,
    created_at TEXT,
    updated_at TEXT
);


-- +goose Down
DROP TABLE IF EXISTS sitemaps;
