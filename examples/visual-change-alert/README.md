# Weekly visual change alert (n8n)

Every Monday, screenshot the pages you care about (competitor pricing, landing pages, client sites), compare each one with last week, and get one email listing only the pages that changed, with before, after and diff images. Quiet weeks send nothing.

It calls Rentley's [Website Screenshot API & Visual Change Monitor](https://apify.com/rentley/screenshot) on Apify, which keeps last week's screenshots as baselines.

## Setup (about 5 minutes)

1. In n8n, **Import from file** and pick `n8n-weekly-visual-change-alert.json`.
2. Create a free [Apify](https://apify.com) account and copy your API token (Settings > API & Integrations).
3. In the **Screenshot and compare** node, add a Header Auth credential: name `Authorization`, value `Bearer <your token>`.
4. Put your URLs in **Pages to watch** and your address in **Send alert** (connect Gmail, or swap in any email or Slack node).

The first run stores baselines, so alerts start from the second week.

## Tuning

- `changeThreshold` is the share of pixels (in percent) that must differ. 0.1 catches a changed price or headline on a typical page.
- Pages with ads, carousels or live counters change every week: raise the threshold or list those elements in `hideSelectors`.
- Use a different `stateKey` per monitor so baselines don't mix.

## Cost

$0.002 per screenshot. 20 pages checked weekly is about $0.17 a month. Apify's free plan includes monthly credit.
