-- +goose Up
CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY,
    schema_id TEXT NOT NULL,
    name TEXT NOT NULL,
    legal_name TEXT,
    url TEXT,
    logo TEXT,
    description TEXT,
    alternate_name TEXT,
    email TEXT,
    telephone TEXT,
    parent_organization TEXT,
    UNIQUE(id, name)
);

-- +goose Down
DROP TABLE IF EXISTS organizations;
