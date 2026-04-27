# Website Link Discovery Procedure

Goal: discover as many valid site URLs as reasonably possible, prioritizing official crawl sources.

## Strategy (in order)

1. Start with robots.txt

- Request:
  /robots.txt
- Extract:
  - Sitemap directives
  - Allowed crawl paths
  - Additional discovered sitemap URLs

2. Probe common sitemap locations if missing or broken
   Try, in order:

- /sitemap.xml
- /sitemap_index.xml
- /sitemap-index.xml
- /sitemaps.xml
- /wp-sitemap.xml

If one fails, continue trying alternatives.

3. Recursive sitemap traversal
   If a sitemap index is found:

- Follow nested sitemap references recursively.
- Parse all child sitemap files.
- Continue until no new sitemap references remain.

4. Fallback link discovery if no valid sitemap
   Probe common structured sources:

- RSS/Atom feeds
- HTML footer navigation
- Category/archive pages
- Internal navigation links

## Recursion Rules

5. Maintain visited sets
   Track and avoid revisiting:

- Sitemap URLs already parsed
- Pages already crawled
- Duplicate discovered URLs

6. Follow only same-domain URLs

- Stay within target domain unless explicitly requested otherwise.

7. Retry alternate forms when entries fail
   For malformed or failing entries try reasonable variants:

- http ↔ https (if appropriate)
- with/without trailing slash
- www ↔ apex domain
- gzipped sitemap variants (.xml.gz)

8. Handle nested sitemaps recursively

- Support sitemap indexes referencing other indexes.

## Output

Return schema:

```json
{
  "domain": "example.com",
  "summary": {
    "robots_found": true,
    "sitemaps_discovered": 4,
    "urls_discovered": 41,
    "unique_urls_discovered": 33
  },
  "sitemaps": [
    {
      "url": "https://example.com/sitemap.xml",
      "children": "https://example.com/sitemap.xml"
    }
  ],
  "urls": [
    {
      "loc": "https://example.com/blog/post-1",
      "source": "posts-sitemap.xml",
      "lastmod": "2026-04-26",
      "priority": 0.8
    }
  ]
}
```

- Unique discovered URLs
- Grouped by source sitemap when possible
- Note broken/ignored sitemap endpoints

## Safety Limits

- Respect robots restrictions.
- Impose max depth, max URLs, and max retries.
- Stop recursion on loops or repeated failures.

## Failure Policy

If robots.txt and sitemap routes fail:

- Report attempted locations
- Fall back to internal link discovery rather than stopping.
