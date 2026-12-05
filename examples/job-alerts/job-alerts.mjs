// Daily "new jobs at companies I care about" alert. Node 18+, no dependencies.
// Uses Rentley's Jobs Feed actor on Apify (pay per event: $0.0005 per board checked, $0.002 per job).
// Usage: APIFY_TOKEN=... [SLACK_WEBHOOK_URL=...] node job-alerts.mjs
// Note: Apify's free plan includes $5/month of usage, enough for daily checks of ~20 companies.

const input = {
  boards: ['Stripe', 'Anthropic', 'Linear'],   // company names or board URLs
  mode: 'newOnly',                              // only jobs that appeared since the last run
  titleKeywords: ['engineer'],
  locations: ['Remote', 'US'],
};

const token = process.env.APIFY_TOKEN;
if (!token) { console.error('Set APIFY_TOKEN (Apify Console > Settings > API & Integrations).'); process.exit(1); }

const res = await fetch('https://api.apify.com/v2/acts/rentley~jobs-feed/run-sync-get-dataset-items', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify(input),
});
if (!res.ok) { console.error('Apify error', res.status, await res.text()); process.exit(1); }
const jobs = (await res.json()).filter((j) => j.isNew !== false && j.title);

const lines = jobs.map((j) => `${j.company}: ${j.title} (${j.location ?? 'n/a'}) ${j.url}`);
console.log(lines.length ? lines.join('\n') : 'No new jobs today.');

if (process.env.SLACK_WEBHOOK_URL && lines.length) {
  await fetch(process.env.SLACK_WEBHOOK_URL, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: `${lines.length} new job(s):\n` + lines.join('\n') }),
  });
}
