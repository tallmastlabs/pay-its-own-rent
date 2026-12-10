# Daily App Store watch (n8n)

Get a Slack message when an app you watch loses rating, ships a new version, or moves on Apple's top chart. Every app is also logged to Google Sheets once a day, so you get a history of rating, rating count, version and rank.

Use it for your own apps and for competitors: put both in `appIds`.

## What it uses

- [Rentley App Store actor](https://apify.com/rentley/app-store) on Apify. It reads Apple's public Lookup API and top-chart RSS. No login, no proxy.
- n8n nodes: Schedule, Set, HTTP Request, Code, Google Sheets, Slack.

## Setup

1. Import `n8n-app-store-watch-to-slack.json` into n8n.
2. Create a *Header Auth* credential: name `Authorization`, value `Bearer YOUR_APIFY_TOKEN`. Pick it in **Get App Store data**.
3. Edit **Settings**:
   - `appIds`: App Store URLs, numeric ids (`570060128`) or bundle ids (`com.openai.chat`).
   - `countries`: two-letter store codes.
   - `ratingDropAlert`: how far the average rating must fall to alert (0.02 stars by default).
   - `chart`: `none`, `top-free` or `top-paid`. With a chart on, apps in the top `chartLimit` get a rank and moves of `rankMoveAlert` places or more are reported.
4. Connect Google Sheets (a tab called `App watch`) and Slack (`#app-watch`).
5. Activate the workflow. The first run saves a baseline. Alerts start on the second run.

The last numbers live in the workflow's static data. n8n saves static data on production runs only, so manual test runs won't build the baseline.

## Cost

The actor charges $0.0005 per app per country. Ten apps in one country every day is about $0.15 a month. A top-100 chart adds 100 rows a day, about $1.50 a month.

## About reviews

The actor can also read Apple's customer-reviews feed. In our checks on 10 Dec 2026 that feed returned an empty list for most apps we tried (Duolingo, WhatsApp and AdGuard in the US and UK, both sort orders), though some smaller apps still had reviews. Ratings and versions come from a different, reliable endpoint, so this template watches those. When the feed is empty you get a free `note` row and are not charged.
