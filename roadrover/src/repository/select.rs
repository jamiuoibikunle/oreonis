pub const DOCUMENTS: &str = r#"
        WITH links AS (
            SELECT
                url, ROW_NUMBER() OVER (PARTITION BY domain) AS rn
            FROM
                documents
            WHERE
	            crawl_count = 0
        )
        SELECT url FROM links WHERE rn <= 2
    "#;

pub const SCHOLARSHIP_DOCUMENTS: &str = r#"
        SELECT d.id, d.url, d.title, d.description, bm25(documents_fts, 0, 10.0, 0, 0, 0) AS rn
            FROM documents_fts df
        INNER JOIN documents d ON d.url = df.url
        WHERE df.documents_fts MATCH "scholarship" AND rn IS NOT 0 AND d.crawl_count = 1
        ORDER BY rank ASC
        LIMIT 10
    "#;

pub const DOCUMENTS_TO_INDEX: &str = r#"
        WITH links AS (
        SELECT
    	    url,
    	    bm25(df.documents_fts, 0, 0, 0, 1) AS score
        FROM
    	    documents_fts df
        WHERE
    	    documents_fts MATCH 'JobPosting'
        ),
        ranked_lists AS (
        SELECT
    	    d.url,
    	    ROW_NUMBER() OVER (PARTITION BY domain ORDER BY d.crawl_count ASC) AS rn
        FROM
    	    links l
        INNER JOIN documents d ON
    	    l.url = d.url
        WHERE d.crawl_count = 1
        )
        SELECT
    	    url
        FROM
    	    ranked_lists
        WHERE
	    rn <= 2
"#;
