-- +goose Up
CREATE TABLE IF NOT EXISTS job_postings (
    id UUID PRIMARY KEY,
    schema_id TEXT NOT NULL,
    title TEXT NOT NULL,
    job_immediate_start BOOLEAN NOT NULL,
    description TEXT,
    date_posted TEXT,
    valid_through TEXT,
    direct_apply TEXT,
    industry TEXT,
    occupational_category TEXT,
    employment_type TEXT,
    qualifications TEXT,
    months_of_experience FLOAT,
    job_location_id TEXT,
    hiring_organization_id TEXT,
    UNIQUE(id, title, industry, hiring_organization_id)
);

-- +goose Down
DROP TABLE IF EXISTS job_postings;
