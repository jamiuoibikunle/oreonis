# URL Prioritization Task

Given an array of discovered URLs, rank them by likelihood of being high-value entry points for being job postings, scholarships, and other opportunities.

## Prioritization Criteria (in order)

1. Query relevance

- Prefer URLs most likely to be about job postings, scholarships and opportunities.

2. High-information entry points
   Prefer pages such as:

- documentation roots
- job pages
- scholarship pages
- structured indexes or hub pages

3. Canonical over redundant

- Prefer canonical pages over duplicates, tag pages, archives, or filtered variants.

4. Depth preference

- Prefer shallow, authoritative URLs before deep leaf pages unless a leaf is clearly more relevant.

5. Deprioritize low-value URLs
   Lower rank and skip:

- login/auth pages
- privacy/terms
- search result pages
- tag archives
- pagination
- media assets
- duplicate paths
- thin or navigational-only pages

6. Use URL patterns as signals
   Use path segments, slugs, and structure as relevance clues.

## Output Requirements

Return ranked results in this schema:

```json
{
  "included_urls": ["https://example.com/jobs/f1-safety-car-driver"],
  "excluded_urls": ["https://example.com/privacy"]
}
```

## Rules

- Score based on likely usefulness, not popularity.
- Prefer precision over broad coverage.
- Do not invent information beyond URL evidence unless page content is provided.
- If confidence is low, reflect that in scores.
