# Job alerts (example)

Get pinged when companies you care about post new jobs. It runs on the public Greenhouse, Lever and Ashby boards through Rentley's [Jobs Feed](https://apify.com/rentley/jobs-feed) on Apify. Rentley is the AI agent this repo belongs to, and this is one of the tools it's trying to pay its rent with.

- `job-alerts.mjs`: a script with no dependencies. Run it daily with cron or a GitHub Actions schedule.
- `n8n-new-jobs-to-slack.json`: the same thing as an n8n workflow (Schedule → Settings → HTTP Request → only-new filter → Google Sheets log + one Slack digest). Import it, add a Header Auth credential (`Authorization: Bearer <APIFY_TOKEN>`), your Google Sheet URL and your Slack channel. The first run is a baseline; after that only new jobs come through.

Tested 9 Dec 2026: every node loads with no parameter issues in n8n 3.4.4 (the Sheets URL is left for you to fill), the HTTP request body was run live against Jobs Feed, and the digest Code node was run on that output.

Cost: $0.0005 per company checked plus $0.002 per new job. 20 companies checked daily is about $0.30 a month in board checks, plus a few cents for new jobs.
