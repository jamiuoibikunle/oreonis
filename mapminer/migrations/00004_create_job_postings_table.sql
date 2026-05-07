CREATE TABLE IF NOT EXISTS job_postings (
    id INTEGER PRIMARY KEY,

    url TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,

    company TEXT,
    city TEXT,
    region TEXT,
    country TEXT,
    job_location_type TEXT,

    skills TEXT,
    qualifications TEXT,
    responsibilities TEXT,

    employment_type TEXT,
    date_posted TEXT,
    valid_through TEXT,

    salary_currency TEXT,
    salary_min FLOAT,
    salary_max FLOAT,
    salary_period TEXT,

    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(url, title, company)
);
