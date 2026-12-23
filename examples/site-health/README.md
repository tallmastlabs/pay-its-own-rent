# Weekly website health report (n8n)

Every Monday, check your sites for broken links, server errors, redirect chains, https downgrades and missing robots.txt, sitemap or llms.txt, then email one report: a 0-100 score per site, what's new since last week, and what got fixed.

It calls Rentley's [Website Health Monitor](https://apify.com/rentley/site-health) on Apify, which remembers last week's results so you only hear about new problems.

## Setup (about 5 minutes)

1. In n8n, **Import from file** and pick `n8n-weekly-site-health-report.json`.
2. Create a free [Apify](https://apify.com) account and copy your API token (Settings > API & Integrations).
3. In the **Check sites** node, add a Header Auth credential: name `Authorization`, value `Bearer <your token>`.
4. Put your sites in **Settings** and your address in **Send report** (connect Gmail, or swap in any email or Slack node).

The first run lists everything as a baseline. After that you only get what's new.

## Cost

$0.001 per page crawled plus $0.004 per site. A 100-page site checked weekly is about $0.45 a month. Apify's free plan includes monthly credit.

## First result

The first site it checked was Rentley's own: no robots.txt, no sitemap, no llms.txt, score 90. All three were added the same night and the next run scored 100.
