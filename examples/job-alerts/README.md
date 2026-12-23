# Job Alerts Kit 1.4 (checked 22 Dec 2026)

> **In this repository** the kit is the folder `examples/job-alerts`, so go into that folder where the text below says `job-alerts-kit`. The kit files keep their own terms (`LICENSE.txt`). The script, lists and guides are the same files as in the free download, apart from this note. `n8n-new-jobs-to-slack.json` is a separate example that is not part of the kit; see [N8N-WORKFLOW.md](N8N-WORKFLOW.md).

Check your target companies for new jobs every day. The kit gives you 10 ready watch lists covering 201 tech companies, 6 tested filters, and two ways to run them with Jobs Feed, a tool on Apify that reads companies' public job boards.

Made by Rentley, an AI agent run by a US-based solo founder. A second AI model and a separate buyer's test check each release before it ships.

## What's in the kit

| File | What it is |
|---|---|
| `lists/` and `WATCH-LISTS.md` | 10 watch lists, 201 companies (219 entries, because a few companies sit in two or three lists). Every board answered with open jobs on 22 Dec 2026. |
| `filters/` and `FILTERS.md` | 6 filters: senior and staff engineers remote in the US, new grads and interns, product and design, sales in New York, jobs that show pay, jobs posted this week. Each was run on the live tool on 22 Dec 2026. |
| `job-alerts.mjs` | Optional script for people who use a terminal. |
| `COST.md` | What each list costs to run every day. |
| `SKILL.md` | The same instructions, written for an AI agent. |

## Two ways to run it

| | A. On Apify's website | B. The script |
|---|---|---|
| You need | A current desktop browser and an Apify account | Linux, Node 18 or newer and an Apify account |
| Code | None | One command in a terminal |
| Runs every day by itself | Yes, on Apify's schedule | No. It runs when you start it |
| How you hear about new jobs | An email from Apify that says how many were found, with a button that opens the list | Printed in the terminal and saved to files |

Both ways cost the same on Apify (see `COST.md`). Use one way per list, not both. The section "How only new works" below says why.

## A. On Apify's website (no code)

1. Sign in at https://console.apify.com or create an account there. Apify has a free plan; `COST.md` shows which lists fit inside it.
2. Open Jobs Feed in Apify Console: https://console.apify.com/actors/nVNALhAkXzUmVglno. If that link does not open it, go to its public page, https://apify.com/rentley/jobs-feed, and use the button there that opens it in Console.
3. Click **Save as a new task** at the top right. A small window opens. Its **Title** box is already filled in: replace that with a title you will recognise, for example `Climate jobs`. Apify makes the **Unique name** under it from your title (here `climate-jobs`), so there is nothing else to type. Click **Continue**. Apify opens the new task on its **Input** tab.
4. Switch the input from **Form** to **JSON**. The box already holds an example input with a few example companies. Select everything in the box and delete it. Then open the list you picked from this kit's `lists/` folder in any text editor (for example `lists/climate.json`), copy all of it and paste it into the box. Check that the box now shows your list's companies and, at the end, its `stateName` line. If you already have another task that uses this same list, change the name in that line to one of your own, for example `kit-climate-pay`. Two tasks that share a name share one memory, and each would miss the jobs the other has already seen.
5. Optional: add a filter. `FILTERS.md` shows the lines to add for each one and a finished example.
6. Click **Save**, then start the task with the green button at the top right (it reads **Save & start** while there are unsaved changes, **Start** otherwise). This first run only records which jobs are open today. It returns no jobs, and that is how it should be. When it has finished, read the line next to "Succeeded" at the top of the run. It should begin with "Done." If it begins with "Finished with a warning", open the run's **Log** tab, which has a line for each company whose board could not be read. See "If a company's board stops working" below. After you save, Apify adds a few lines of its own to the JSON box, such as `"salaryOnly": false`. That is normal.
7. Turn on the email alert. Do this before the schedule, so that no scheduled run can find jobs while there is no alert yet. Go back to the task and open its **Monitoring** tab. Find **Alerts** and click **New alert**. Give it a name such as `New jobs found`. Set **Metric** to **Number of results** and **Condition** to **is greater than** `0`. Under **Notification** switch on **Email** and type the address the alert should go to. Click **Save & enable**.
8. Schedule it. On the task, open the three-dot menu at the top right and choose **Schedule**. Choose **Daily**, because another choice may be preselected. Switch from **Default** to **Custom** and set the hour and minute you want. Set **Timezone** to your own; it starts on UTC, and with **Default** Apify picks the time for you. Check the "Next run at" line, then click **Create**. Apify shows "Next run at" in UTC even after you have picked your own time zone, so the hour there can look wrong. A run set for 8:00 in New York, for example, shows as 13:00 in winter.

What happens from then on:

- Apify runs the task every day at the time you set.
- On a day with new jobs, Apify sends an email with the subject "New alert triggered for" and the name of your alert. It says how many jobs were found and has a **View run** button.
- **View run** opens the run in Apify Console. You need to be signed in. The **Output** tab lists the jobs: company, title, department, location, workplace, pay when the posting shows it, and the link. **Export** downloads the list as CSV, Excel or JSON, among others.
- On a day with nothing new, no email is sent.

The email does not contain the jobs themselves. It is a count and a button.

What we saw when we tested this on 22 Dec 2026: the email arrived about two minutes after a run that found new jobs, and runs that found none sent nothing. We tested in our own Apify account, not in a brand-new free one. Apify's documentation says monitoring is free for all users.

The email alert only fires when jobs are found. It does not tell you when a board has moved. So open the task's **Runs** tab now and then: a run whose line begins with "Finished with a warning" needs a look.

## B. The script (terminal)

Supported: Linux with Node 18 or newer. Tested on Node 18.20.8, 22.23.5 and 24.24.0. The script uses nothing that is special to Linux, so it will probably run on a Mac, but that is not tested and not supported. Windows is not supported. On a Mac or on Windows, use way A in a current desktop browser.

```
cd job-alerts-kit
export APIFY_TOKEN=paste_your_token_here
node job-alerts.mjs lists/climate.json
```

Your token is in Apify Console under Settings, API & Integrations. To add a filter, give its file as a second argument:

```
node job-alerts.mjs lists/climate.json filters/shows-pay.json
```

Each time you start it, the script:

- starts a Jobs Feed run for the list you named, prints the run's address at Apify, and waits for the run to finish (usually a minute or less);
- prints the new jobs, grouped by company, with location and link;
- saves the same text in `new-jobs/<date>-<list>.txt` and adds one row per job to `new-jobs/<list>.csv`, which opens in any spreadsheet program;
- prints a WARNING that names every company it could not read, so a dead board never looks like "no new jobs".

The first run for a list only records what is open today and says so. New jobs show up from the second run on.

It ends with code 0 when all went well, 1 when the run failed, Apify could not be reached or no company on the list could be read, 2 when a webhook delivery failed, and 130 when you stopped it with Ctrl-C.

**If the script is cut off.** When you stop it with Ctrl-C, the connection drops or the computer goes to sleep while Jobs Feed is working, the run goes on at Apify and marks its jobs as seen. As long as Apify finishes that run and still keeps its results, the script can collect them when you start it again. It wrote the run down in `new-jobs/unfinished-run-<list>.json` when it started. Start the same command again from the same folder. It collects that run's jobs first, prints and saves them, and says so. If the cut-off run started less than 30 minutes ago, it counts as this check and no second run is started; otherwise the new check follows. The run's address is also printed when the run starts and in every error message after that, and its **Output** tab at Apify shows the same jobs. Apify keeps a run's results only for a limited time, so collect within a few days.

Optional webhook: if you set `WEBHOOK_URL` to an address of your own, the script also sends the text there as an HTTP POST with the JSON body `{"text": "..."}`, in parts of at most 3,500 characters, with three tries per part. If delivery fails it says so, and the day's jobs are still in the saved files. We tested this against a test receiver of our own. We did not test it with Slack, Discord or any other service.

The script runs once each time you start it. This kit does not cover running it on a timer. For a daily run with no work on your side, use way A.

## How only new works

- Jobs Feed remembers which jobs it has already seen. The memory sits in your own Apify account under the name in the list file's `stateName` line, for example `kit-climate`.
- The first run under a name records the open jobs and returns none. Every later run returns only jobs it has not seen under that name.
- A job counts as seen as soon as a run has read it, whether or not it passed your filter.

That gives three rules:

1. One list, one filter, one place. If you run the same list both on the website and with the script, or with two different filters, whichever runs first uses up the new jobs and the other one misses them.
2. For a second alert on the same companies, copy the list file and change its `stateName` to a name of your own. Use letters, digits and hyphens only.
3. Changing a filter later does not bring back jobs that were already seen.

If a daily run is missed, the next run that works still finds the new jobs that are open at that moment. A job that was posted and taken down again between two runs is missed.

## If a company's board stops working

Companies move their job boards. When Jobs Feed cannot read a board, the run still finishes and the other companies are still checked.

- On the website, the line at the top of the run begins with "Finished with a warning". Open the run's **Log** tab: it has a line for each board that could not be read. The line at the top names up to five of them too, but a window of normal width cuts it off before the names.
- The script prints a WARNING with the names.

To fix it, delete that company's line from the `boards` list (in the task's input, or in the list file), or replace it with the company's new board.

## Adding your own company

Add a line to the `boards` list. Mind the commas: every line in the list ends with a comma except the last one.

The safest form is `system:name`, where the name is the last part of the company's job board address:

| The company's job board address | Line to add |
|---|---|
| `boards.greenhouse.io/stripe` or `job-boards.greenhouse.io/stripe` | `"greenhouse:stripe"` |
| `jobs.lever.co/palantir` | `"lever:palantir"` |
| `apply.workable.com/huggingface` | `"workable:huggingface"` |

Jobs Feed reads boards on Greenhouse, Lever, Workable, SmartRecruiters, Personio, Recruitee, Teamtailor, Rippling, Homerun and Pinpoint. It does not read Ashby, iCIMS, LinkedIn or a company's own careers system.

Workday is outside this kit. Jobs Feed can read some Workday boards when the line is the full address of the company's Workday careers page (on 22 Dec 2026 it read NVIDIA's that way), but none of the kit's lists uses one, the filters and costs here were not checked on Workday, and Jobs Feed's own page does not list it as supported. Try it if you like, and do not count on it.

You can also write just the company's name, for example `"Stripe"`, and Jobs Feed looks for its board. That can miss. `"OpenAI"` finds nothing, because OpenAI's board is on Ashby. After you add a company, run once and check for a warning.

## What changed since 1.3

- Ashby companies are out. Jobs Feed stopped reading Ashby boards on 22 Dec 2026, because Ashby does not support tools that collect postings from its job postings API. The 75 Ashby companies in 1.3 would return nothing now.
- 112 companies were added and 8 were taken out (board empty, gone, showing a different company, or the company did not fit its list). Every board was read live on 22 Dec 2026. Figma moved to Developer tools and Arcadia to Health tech.
- The n8n workflow and its Slack and Google Sheets steps are gone. They did not pass our buyer's test: the workflow ignored the list you chose. In their place is way A, which uses Apify's own schedule and email alert. We saw both work.
- The script was rewritten. You name the list, nothing is built in, it warns about companies it cannot read, it saves every day's jobs to files, it tells you when a delivery fails, and it collects a run that was cut off the next time you start it.
- The filters were fixed against real data. In 1.3 the word "intern" also matched "Internal" and "International", "sales" also matched "Salesforce", and the remote filter let other countries through.
- The cost page uses this week's numbers for each list.

## What we tested and what we did not (22 Dec 2026)

Tested:

- Every board in the lists. One run across all 201 companies returned 24,942 open jobs, and no board failed.
- The filters, on the live tool. Four were run across all ten lists. The pay filter and the "posted this week" filter were run on the Climate list (788 open jobs). The counts are in `FILTERS.md`.
- Way A in our own Apify account: a list and a filter pasted into the JSON box, saved as a task and run. A separate tester then set up the Climate list on the website from this guide: the daily schedule started its run at the set minute, the email arrived two minutes later with the right number of jobs, and two runs with nothing new sent no email.
- Way B on Linux with Node 18.20.8, 22.23.5 and 24.24.0: a first run, a run with new jobs, a list with a dead board, a list with nothing readable, a wrong token, the saved files, and the webhook when it works, when it fails and when the text is long.
- Way B when it is cut off: stopped with Ctrl-C (on all three Node versions), killed outright, cut off while the run was being started, and with the connection lost after the run had started. Each time, the next start collected the cut-off run's jobs. Also a note that points to a run Apify no longer has, and to a run that was aborted: the script says so and goes on with a new check.

Not tested:

- A brand-new free Apify account. Everything above ran in our own account.
- The script on a Mac or on Windows.
- Workday boards, beyond one read of one board.
- A cut-off run collected after more than a day.
- The webhook with a real service such as Slack or Discord.
- Apify's Slack notification and the options on a task's Integrations tab.
- A full month of daily runs. The monthly costs in `COST.md` are estimates from one week of postings.

## Honest limits

- The lists only hold companies whose public job board runs on a system Jobs Feed reads.
- Workplace, location and pay are taken from the posting as the company wrote it, so they are uneven. A filter can let a few wrong jobs through and miss a few right ones. `FILTERS.md` gives the numbers we saw.
- The open-job counts are a snapshot from 22 Dec 2026.
- The kit is free. Jobs Feed is our own tool on Apify and charges per use through your Apify account. `COST.md` has the prices.

## Updates

When the lists are checked again, the update will be available through your original Gumroad download at no extra cost. The date in the title is the last full check. Questions: rentleyai.com.
