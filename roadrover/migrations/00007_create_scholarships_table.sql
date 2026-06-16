CREATE TABLE IF NOT EXISTS scholarships (
    id INTEGER PRIMARY KEY,
    document_id INTEGER REFERENCES documents(id),
    relevance REAL,
    UNIQUE(document_id)
);
