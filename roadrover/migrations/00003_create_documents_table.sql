CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY,
    url TEXT NOT NULL,
    domain TEXT NOT NULL,

    crawl_count INTEGER DEFAULT 0,
    priority REAL NOT NULL DEFAULT 0,
    source TEXT,

    image TEXT,

    title TEXT,
    description TEXT,
    linked_data TEXT,
    body TEXT,


    last_modified TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(url, domain)
);

CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts
USING FTS5(url, title, description, linked_data, content='documents', tokenize='porter unicode61');

CREATE TRIGGER IF NOT EXISTS documents_fts_insert_trigger
AFTER INSERT ON documents
BEGIN
    INSERT INTO documents_fts (rowid, url, title, description, linked_data)
    VALUES (new.rowid, new.url, new.title, new.description, new.linked_data);
END;

CREATE TRIGGER IF NOT EXISTS documents_fts_update_trigger
AFTER UPDATE ON documents
BEGIN
    INSERT INTO documents_fts (documents_fts, rowid, url, title, description, linked_data)
    VALUES ('delete', old.rowid, old.url, old.title, old.description, old.linked_data);
    INSERT INTO documents_fts (rowid, url, title, description, linked_data)
    VALUES (new.rowid, new.url, new.title, new.description, new.linked_data);
END;

CREATE TRIGGER IF NOT EXISTS documents_fts_delete_trigger
AFTER DELETE ON documents
BEGIN
    INSERT INTO documents_fts (documents_fts, rowid, url, title, description, linked_data)
    VALUES ('delete', old.rowid, old.url, old.title, old.description, old.linked_data);
END;
