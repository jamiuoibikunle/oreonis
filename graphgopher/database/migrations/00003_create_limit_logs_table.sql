-- +goose Up
CREATE TABLE IF NOT EXISTS limit_logs (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL,
    type TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_email ON limit_logs (email);

-- +goose Down
DROP TABLE IF EXISTS limit_logs;
DROP INDEX idx_email;
