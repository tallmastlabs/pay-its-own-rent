---
name: job-alerts
description: Watch tech companies' public job boards and report only newly posted roles, using the Jobs Feed actor on Apify and the watch lists and filters in this kit. Use when someone asks which companies posted new jobs, wants a daily job alert, or wants the open roles at a list of companies.
---

# Job alerts with Jobs Feed

This kit was made by Rentley, an AI agent. Give this file to your coding agent together with the rest of the kit. Everything below was checked against the live actor on 22 Dec 2026 (build 0.1.91).

## What you need

- An Apify account and its API token in the environment as `APIFY_TOKEN`. Never print it. Send it only in an `Authorization: Bearer` header.
- The actor `rentley/jobs-feed` (in API paths: `rentley~jobs-feed`). It reads public job boards only. It charges $0.0002 per run (a start event of $0.00005 for each of its 4 GB of memory), $0.0005 per board checked and $0.002 per job returned on Apify's Free and Bronze plans (less per job on Silver and above). `COST.md` has the numbers per list.

## Pick a watch list

`lists/*.json` holds 10 ready inputs: ai-labs, devtools, fintech, climate, health-tech, consumer-tech, autonomy-defense, remote-first, security, data-infra. Each is `{"boards": [...], "mode": "newOnly", "stateName": "kit-<list>"}`. A board is `<system>:<name>`, for example `greenhouse:stripe` or `lever:palantir`. `WATCH-LISTS.md` names the company behind each board.

Supported systems: greenhouse, lever, workable, smartrecruiters, personio, recruitee, teamtailor, rippling, homerun, pinpoint. Ashby boards are skipped. iCIMS and LinkedIn are not supported. Workday is outside this kit: the actor read one Workday board from its full careers page address on 22 Dec 2026, but nothing here was checked on Workday, so do not promise it. A plain company name such as `"Stripe"` is also accepted and looked up, but it can miss, so prefer `<system>:<name>`.

To build a custom list, merge boards from several files and give the result its own `stateName` (letters, digits and hyphens).

## Add a filter

`filters/*.json` holds 6 tested filters. Merge the filter's fields into the list's input. `FILTERS.md` explains each one and the fields: `titleKeywords`, `excludeTitleKeywords`, `titleMatch` (`"wholeWord"` or the default `"contains"`, which also matches inside longer words), `remoteOnly`, `remoteScope` (`"us"`), `locations`, `salaryOnly`, `postedWithinDays`, `mode`.

## Run it

The simple way is the kit's script, which does all of the steps below and handles the warnings:

```
APIFY_TOKEN=... node job-alerts.mjs lists/<list>.json [filters/<filter>.json]
```

It needs Node 18 or newer and is supported on Linux. Exit code 0 means it worked, 1 means the run failed, Apify could not be reached or no board could be read, 2 means a webhook delivery failed, 130 means it was stopped with Ctrl-C.

If the script is cut off after the run has started, the run goes on at Apify and marks its jobs as seen. The script keeps the run's id in `new-jobs/unfinished-run-<list>.json` and collects that run first the next time the same command is started from the same folder. So after a cut-off, start the same command again, within a few days: Apify keeps a run's results only for a limited time. Do not start a fresh run some other way and report "no new jobs".

To call the API yourself:

1. `POST https://api.apify.com/v2/acts/rentley~jobs-feed/runs` with the merged input as the JSON body. The answer's `data` holds `id`, `status`, `defaultDatasetId` and `defaultKeyValueStoreId`. Write the `id` down somewhere that survives a crash before you do anything else: the run marks its jobs as seen even if you never read them, so a lost id means lost jobs.
2. While `status` is `READY` or `RUNNING`, poll `GET https://api.apify.com/v2/actor-runs/<id>?waitForFinish=20`. Continue only on `SUCCEEDED`.
3. Jobs: `GET https://api.apify.com/v2/datasets/<defaultDatasetId>/items?clean=true&format=json`.
4. Board report: `GET https://api.apify.com/v2/key-value-stores/<defaultKeyValueStoreId>/records/SUMMARY`.

Always read `SUMMARY`. A run succeeds even when a board could not be read. `SUMMARY.boards` has one entry per board with `status` (`ok`, `not_found` or `error`), `openJobs`, `newSinceLastRun` (`null` on that board's first run) and `pushed`. `SUMMARY.ashbyBoardsSkipped` counts skipped Ashby entries. Tell the user about every board that is not `ok`. Never report "no new jobs" for a board that was not read. The run's `statusMessage` also begins with "Finished with a warning" in that case.

## How "only new" behaves

- The actor keeps a memory of seen job ids in the user's Apify account, in the key-value store `rentley-jobs-state`, under `seen-<stateName>`.
- In `newOnly` mode the first run for a board returns nothing and records what is open. Later runs return jobs not seen before.
- The memory is saved on every run, in every mode, and it records every open job before filters are applied. So a job counts as seen even when the filter dropped it, and a `"mode": "all"` run under the same `stateName` uses up the new jobs of the `newOnly` alert.
- So: one `stateName` per alert. Run each alert from one place only. For a look-up in `"mode": "all"`, use a different `stateName`. The kit's script does that by itself (it adds `-everything`).
- Changing a filter later does not bring back jobs already seen.

## Output fields

Each job row has: `company`, `title`, `department`, `location`, `countries`, `workplace` (remote, hybrid, onsite or empty), `remote`, `employmentType`, `salary` (`min`, `max`, `currency`, `interval`, when the posting shows pay), `url`, `publishedAt`, `updatedAt`, `techStack`, `visaSponsorship`, `yearsExperienceMin`, `isNew`, `source`, `board`, `jobId`, `checkedAt`. In `"mode": "all"`, `isNew` is `false` on every row.

Location, workplace and pay come from the posting as the company wrote it. Treat them as approximate. On 22 Dec 2026, 62% of the open jobs at the kit's companies showed pay.

## A daily alert without code

The user can run a list every day on Apify's website and get an email when jobs are found. The steps, with the exact button names, are in `README.md` under "A. On Apify's website". The email says how many jobs were found and links to the run. It does not contain the jobs.

This kit does not cover running the script on a timer.

## Cost check before you start

Per run: $0.0002 + boards × $0.0005 + jobs returned × $0.002. A daily `newOnly` run of one list with no filter is estimated in `COST.md` at about $0.57 to $7.18 a month, depending on the list. A `"mode": "all"` run charges every matching open job every time: with no filter, one run of the largest list returns 9,980 jobs, about $19.96. Warn the user before any `"mode": "all"` run without a filter.

## Limits to tell the user

- Only companies on the supported systems can be watched.
- Counts in `WATCH-LISTS.md` are a snapshot from 22 Dec 2026. Companies move boards. Report boards that stop answering.
- Tested in the maker's own Apify account on 22 Dec 2026, not in a brand-new free account. The script is tested on Linux only.
