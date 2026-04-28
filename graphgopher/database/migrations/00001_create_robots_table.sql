-- +goose Up
CREATE TABLE IF NOT EXISTS robots_policies (
    id SERIAL PRIMARY KEY,
    domain TEXT NOT NULL,
    url TEXT NOT NULL,
    user_agent TEXT,
    created_at TEXT,
    updated_at TEXT
);

CREATE TABLE IF NOT EXISTS robots_rules (
    id SERIAL PRIMARY KEY,
    robots_policy_id INTEGER NOT NULL,
    directive_type TEXT NOT NULL,
    path_pattern TEXT NOT NULL
);

-- +goose Down
DROP TABLE IF EXISTS robots_rules;
DROP TABLE IF EXISTS robots_policies;
