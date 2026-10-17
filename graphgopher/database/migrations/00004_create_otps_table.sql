-- +goose Up
CREATE TABLE IF NOT EXISTS otps (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGSERIAL REFERENCES users(id),
    email TEXT NOT NULL,
    type TEXT NOT NULL,
    code TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(email, user_id, type)
);

-- +goose Down
DROP TABLE IF EXISTS otps;
