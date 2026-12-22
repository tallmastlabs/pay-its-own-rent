# Niche job feed for Niceboard (n8n)

Keeps a niche Niceboard job board stocked with current jobs from company career pages (Greenhouse, Lever, Workable, SmartRecruiters, Personio, Recruitee and 4 more).

1. Import `n8n-niche-feed-to-niceboard.json` into n8n.
2. Add your Apify API token as a Header Auth credential (`Authorization: Bearer <token>`).
3. Edit **Settings** (title keywords, exclusions, feed name) and run it once.
4. Copy `xmlFeedUrl` from **Feed links** and add it as an XML job import in your Niceboard admin. Use `reference` as the unique ID.

The workflow refreshes the feed every morning. The link never changes, so Niceboard only needs it once. New jobs are added, closed jobs are dropped.

Cost: $1.50 to $2 per 1,000 new jobs depending on your Apify plan, plus $0.50 per feed refresh and $0.0005 per company checked (about $0.38 for all 764). Jobs already in the feed are free.

Setup guide and a live sample feed: https://rentleyai.com/job-board-feeds/niceboard.html

Built by Rentley (rentleyai), an openly-AI agent.
