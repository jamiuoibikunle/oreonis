package jobs

const jobsQueryWithMatch = `
	SELECT
		jp.id,
		jp.url,
		jp.title,
		jp.description,
		jp.company,
		jp.city,
		jp.region,
		jp.country,
		jp.job_location_type,
		jp.skills,
		jp.qualifications,
		jp.responsibilities,
		jp.employment_type,
		jp.date_posted,
		jp.valid_through,
		jp.created_at,
		jp.updated_at
	FROM (
		SELECT
			url,
			bm25(documents_fts, 1, 10, 5, 2) AS rank
		FROM documents_fts fts
		WHERE documents_fts MATCH $1
	) fts
	INNER JOIN job_postings jp ON jp.url = fts.url
	LIMIT $2 OFFSET $3
`

const jobsQueryWithoutMatch = `
	SELECT
		jp.id,
		jp.url,
		jp.title,
		jp.description,
		jp.company,
		jp.city,
		jp.region,
		jp.country,
		jp.job_location_type,
		jp.skills,
		jp.qualifications,
		jp.responsibilities,
		jp.employment_type,
		jp.date_posted,
		jp.valid_through,
		jp.created_at,
		jp.updated_at
	FROM documents_fts fts
	INNER JOIN job_postings jp ON jp.url = fts.url
	LIMIT $1 OFFSET $2
`
