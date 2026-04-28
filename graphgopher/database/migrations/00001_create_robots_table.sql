-- +goose Up
CREATE TABLE IF NOT EXISTS robots_policies (
    id INTEGER PRIMARY KEY,
    domain TEXT NOT NULL,
    url TEXT NOT NULL,
    user_agent TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(domain, url, user_agent)
);

CREATE TABLE IF NOT EXISTS robots_rules (
    id INTEGER PRIMARY KEY,
    robots_policy_id INTEGER NOT NULL,
    directive_type TEXT NOT NULL,
    path_pattern TEXT NOT NULL,
    UNIQUE(robots_policy_id, directive_type, path_pattern)
);

-- +goose Down
DROP TABLE IF EXISTS robots_rules;
DROP TABLE IF EXISTS robots_policies;
