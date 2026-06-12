CREATE INDEX IF NOT EXISTS idx_documents_domain_crawl_modified ON documents(domain, crawl_count ASC, last_modified DESC);
