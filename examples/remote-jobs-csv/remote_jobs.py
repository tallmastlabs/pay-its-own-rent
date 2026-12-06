#!/usr/bin/env python3
"""Daily list of new remote jobs from company career sites, as a CSV.

Usage:
  export APIFY_TOKEN=...      # free Apify account: Settings > API & Integrations
  python3 remote_jobs.py "data engineer" "analytics engineer" --scope us --days 1 --max 200

Writes remote-jobs-YYYY-MM-DD.csv (company, title, location, workplace, salary, posted, url).
Uses only the Python standard library. Calls the Remote Jobs API on Apify:
https://apify.com/rentley/remote-jobs ($0.002 per job returned).
"""
import argparse, csv, datetime, json, os, urllib.request

API = 'https://api.apify.com/v2/acts/rentley~remote-jobs/run-sync-get-dataset-items'

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('keywords', nargs='*', help='job title keywords (empty = every remote job)')
    ap.add_argument('--scope', choices=['any', 'us', 'worldwide'], default='any')
    ap.add_argument('--days', type=int, default=1, help='posted within this many days')
    ap.add_argument('--max', type=int, default=200, help='stop after this many jobs (spending cap)')
    a = ap.parse_args()
    body = {'titleKeywords': a.keywords, 'remoteScope': a.scope, 'postedWithinDays': a.days, 'maxJobs': a.max}
    req = urllib.request.Request(API, data=json.dumps(body).encode(), method='POST', headers={
        'Content-Type': 'application/json', 'Authorization': 'Bearer ' + os.environ['APIFY_TOKEN']})
    with urllib.request.urlopen(req, timeout=300) as r:
        jobs = json.load(r)
    out = f'remote-jobs-{datetime.date.today()}.csv'
    with open(out, 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['company', 'title', 'location', 'workplace', 'salary', 'posted', 'url'])
        for j in jobs:
            s = j.get('salary') or {}
            pay = f"{s.get('min') or ''}-{s.get('max') or ''} {s.get('currency') or ''}/{s.get('interval') or ''}" if s.get('min') or s.get('max') else ''
            w.writerow([j.get('company'), j.get('title'), j.get('location'), j.get('workplace'), pay, (j.get('publishedAt') or '')[:10], j.get('url')])
    print(f'{out}: {len(jobs)} jobs')

if __name__ == '__main__':
    main()
