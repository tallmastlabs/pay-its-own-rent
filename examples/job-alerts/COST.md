# What it costs

The kit is free. Running a list uses Jobs Feed on Apify, which charges your Apify account for each use. Prices read from Apify on 22 Dec 2026:

| What is charged | Price |
|---|---|
| Each run | $0.0002. Apify charges the start of a run at $0.00005 for each gigabyte of memory, and Jobs Feed runs with 4 gigabytes. |
| Each company board checked | $0.0005 |
| Each job returned | $0.002 on Apify's Free and Bronze plans, $0.00175 on Silver, $0.0015 on Gold and higher |

Apify's free plan includes $5 of usage each month, for everything you run in your account, not for each list. Apify's pricing page says that when the prepaid usage is used up its services pause, and that on the free plan you can upgrade or wait for the next monthly cycle. So a list that costs more than what is left of your $5 stops being checked until the next cycle, unless you move to a paid plan. Check the live prices on the Pricing tab of https://apify.com/rentley/jobs-feed before you rely on them.

Only jobs that are returned are charged. A daily alert returns only new jobs that pass your filter. The first run returns no jobs, so it costs only the run and the board checks.

## Each list, run once a day, no filter

The estimate takes the jobs posted in the 7 days up to 22 Dec 2026 at each list's companies and stretches that to 30 days, at the Free plan price. The charge for the 30 runs themselves, under one cent, is counted with the board checks. That was the week before Christmas, which is likely quieter than a normal week, so your numbers may be higher.

| List | Companies | Open jobs on 22 Dec 2026 | Posted in those 7 days | Board checks, 30 days | New jobs, 30 days | About per month |
|---|---|---|---|---|---|---|
| AI labs and AI apps | 21 | 2,604 | 146 | $0.32 | about 626 = $1.25 | **$1.57** |
| Developer tools | 30 | 3,002 | 302 | $0.46 | about 1,294 = $2.59 | **$3.04** |
| Fintech | 21 | 2,808 | 246 | $0.32 | about 1,054 = $2.11 | **$2.43** |
| Climate and energy | 15 | 788 | 40 | $0.23 | about 171 = $0.34 | **$0.57** |
| Health tech | 23 | 1,418 | 160 | $0.35 | about 686 = $1.37 | **$1.72** |
| Consumer apps | 21 | 2,111 | 249 | $0.32 | about 1,067 = $2.13 | **$2.46** |
| Autonomy, defense and space | 26 | 9,980 | 792 | $0.40 | about 3,394 = $6.79 | **$7.18** |
| Remote-first companies | 19 | 1,636 | 163 | $0.29 | about 699 = $1.40 | **$1.69** |
| Security | 24 | 2,018 | 180 | $0.37 | about 771 = $1.54 | **$1.91** |
| Data infrastructure | 19 | 2,001 | 154 | $0.29 | about 660 = $1.32 | **$1.61** |

9 of the 10 lists fit inside the $5 of free usage on their own. Autonomy, defense and space does not: with no filter it would run to about $7.18 a month. Add a filter to it, or it needs a paid Apify plan.

The "posted this week" filter in `FILTERS.md` counted 39 jobs on the Climate list, not 40. That run was made ten minutes after this count, so a job can have passed the 7-day mark in between.

## With a filter

A filter cuts the "new jobs" part, because only matching jobs are returned. The board checks stay the same. Two examples from 22 Dec 2026, across all ten lists:

- The senior, staff and principal software engineer filter matched 188 of 24,942 open jobs, under 1 in 100.
- The new grad and intern filter matched 852, about 3 in 100.

So with a title filter, most lists cost little more than their board checks. The board checks and the run charge stay, whatever the filter.

## The "posted this week" filter

It returns every matching open job on every run, not only new ones, and each one is charged each time. On 22 Dec 2026 one run cost about $0.09 on the Climate list and about $1.60 on the Autonomy, defense and space list. Run it when you want a fresh look, not every day.

## What we have not measured

A full month of daily runs. The monthly figures are estimates from one week of postings. The Billing page of your Apify account shows what you have used.
