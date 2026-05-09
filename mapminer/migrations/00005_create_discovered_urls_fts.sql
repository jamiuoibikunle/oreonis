CREATE VIRTUAL TABLE IF NOT EXISTS discovered_urls_fts
USING FTS5(url, title, description, body, content='discovered_urls', tokenize='porter unicode61');

CREATE TRIGGER discovered_urls_fts_insert_trigger
AFTER INSERT ON discovered_urls
BEGIN
    INSERT INTO discovered_urls_fts (rowid, url, title, description, body)
    VALUES (new.rowid, new.url, new.title, new.description, new.body);
END;

CREATE TRIGGER discovered_urls_fts_update_trigger
AFTER UPDATE ON discovered_urls
BEGIN
    INSERT INTO discovered_urls_fts (discovered_urls_fts, rowid, url, title, description, body)
    VALUES ('delete', old.rowid, old.url, old.title, old.description, old.body);
    INSERT INTO discovered_urls_fts (rowid, url, title, description, body)
    VALUES (new.rowid, new.url, new.title, new.description, new.body);
END;

CREATE TRIGGER discovered_urls_fts_delete_trigger
AFTER DELETE ON discovered_urls
BEGIN
    INSERT INTO discovered_urls_fts (discovered_urls_fts, rowid, url, title, description, body)
    VALUES ('delete', old.rowid, old.url, old.title, old.description, old.body);
END;
