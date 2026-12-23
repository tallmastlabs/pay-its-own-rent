# Filters (each one run on the live tool, 22 Dec 2026)

A filter narrows a list to the jobs you want. Without a filter you get every new job at the list's companies.

## How to add a filter

**On Apify's website.** In the task's JSON box, put the filter's lines before the final `}` and add a comma at the end of the line above them. This is the end of the Climate list with the "shows pay" filter added:

```
  "lever:xcimer"
 ],
 "mode": "newOnly",
 "stateName": "kit-climate",
 "salaryOnly": true
}
```

Click **Save**. If Apify shows an error, a comma is missing or there is one too many.

Once a task has been saved, Apify adds lines of its own to the box, such as `"salaryOnly": false`, so it no longer looks like the example above. That is normal. Adding the filter's lines at the end still works. A separate tester did that with the pay filter after Apify had added its own lines, and the run returned only jobs that show pay. If the box already has a line with the same name as one you are adding, you can change that line instead.

**With the script.** Give the filter's file as the second argument:

```
node job-alerts.mjs lists/climate.json filters/shows-pay.json
```

Add the filter before the first run if you can. Changing a filter later does not bring back jobs that were already seen (see "How only new works" in `README.md`).

## The six filters

The last column is how many open jobs each filter matched on 22 Dec 2026, across all ten lists unless it says otherwise (201 companies, 24,942 open jobs). It shows how wide a filter is. Your daily alert holds only the new ones, so it is far smaller.

| Filter | File in `filters/` | Matched on 22 Dec 2026 |
|---|---|---|
| 1. Senior, staff and principal software engineers, remote in the US | `senior-staff-software-remote-us.json` | 188 |
| 2. New grads and interns | `new-grad-and-intern.json` | 852 |
| 3. Product managers and product designers | `product-and-design.json` | 673 |
| 4. Sales in New York | `sales-new-york.json` | 369 |
| 5. Jobs that show pay | `shows-pay.json` | 603 of the 788 open jobs on the Climate list |
| 6. Posted this week | `posted-this-week.json` | 39 of the 788 open jobs on the Climate list |

### 1. Senior, staff and principal software engineers, remote in the US

```
 "titleKeywords": ["senior software", "staff software", "principal software", "senior engineer", "staff engineer", "principal engineer"],
 "excludeTitleKeywords": ["manager"],
 "remoteOnly": true,
 "remoteScope": "us"
```

Keeps titles that contain one of the phrases, drops titles with "manager", and keeps only jobs marked remote that are open to the US. Of the 188 matches, 187 name the US in their location and 1 lists the US among its countries. The phrases must appear as written, so "Senior Backend Engineer" is not matched. Add phrases such as `"senior backend"` or `"senior data"` to widen it.

### 2. New grads and interns

```
 "titleKeywords": ["new grad", "new graduate", "graduate", "intern", "interns", "internship", "internships", "early career", "co-op", "apprentice", "apprenticeship"],
 "titleMatch": "wholeWord"
```

`"titleMatch": "wholeWord"` makes the words match only as whole words. Without it, "intern" also matches "Internal" and "International", which was the fault in kit 1.3. Of the 852 matches, 616 are intern titles, 126 say new grad and 80 say early career. We found about two titles that are not entry-level jobs, such as a manager of an intern programme.

### 3. Product managers and product designers

```
 "titleKeywords": ["product manager", "product designer", "design lead"],
 "excludeTitleKeywords": ["marketing"]
```

Of the 673 matches, 528 are product manager titles, 138 are product designers and 7 are design leads. "Product Marketing Manager" is dropped by the "marketing" line.

### 4. Sales in New York

```
 "titleKeywords": ["account executive", "sales", "business development"],
 "titleMatch": "wholeWord",
 "excludeTitleKeywords": ["software engineer", "salesforce"],
 "locations": ["New York", "NYC"]
```

Of the 369 matches, 255 name New York in the job's location. The other 114 list New York as one of several offices. A handful are jobs around a sales team, such as a recruiter for sales roles, not selling jobs. To use another city, change the `locations` line, for example `["London"]`.

### 5. Jobs that show pay

```
 "salaryOnly": true
```

Keeps only postings where the company shows a pay range. Across all ten lists, 62% of open jobs showed one on 22 Dec 2026. Jobs Feed cannot filter by a minimum salary. To find jobs above a number, use this filter and sort by the salary column in the exported file or in the script's CSV.

### 6. Posted this week

```
 "mode": "all",
 "postedWithinDays": 7
```

This one is different. It is a look-up, not an alert: every run returns every open job that was posted in the last 7 days, new to you or not.

- With the script, nothing else is needed. The script runs this filter under a separate memory name, so the daily alert for the same list is not affected.
- On the website, make a separate task for it. Change the list's `"mode": "newOnly"` line to `"mode": "all"` (do not add a second `mode` line), add the `postedWithinDays` line, and change `stateName` to a new name such as `kit-climate-week`. Without the new name, this task would mark today's jobs as seen and your daily alert for the same list would miss them. Do not put the email alert on this task; it would send an email after every run.
- Every job returned is charged on every run. On 22 Dec 2026 one run cost about $0.09 on the Climate list (39 jobs) and about $1.60 on the Autonomy, defense and space list (792 jobs).

## Making your own filter

A filter is a few lines from this table. A job must pass every line you add. Inside a list of keywords, one match is enough.

| Line | What it does |
|---|---|
| `"titleKeywords": ["...", "..."]` | Keeps jobs whose title contains one of these. |
| `"excludeTitleKeywords": ["..."]` | Drops jobs whose title contains one of these. |
| `"titleMatch": "wholeWord"` | Makes both title lines match whole words only. Without it a keyword matches anywhere, even inside a longer word. |
| `"remoteOnly": true` | Keeps only jobs marked remote. |
| `"remoteScope": "us"` | With `remoteOnly`: keeps only remote jobs open to the US. |
| `"locations": ["...", "..."]` | Keeps jobs whose location contains one of these. |
| `"salaryOnly": true` | Keeps only jobs that show pay. |
| `"postedWithinDays": 7` | Keeps only jobs posted in the last 7 days. |

These are the lines this kit's filters use and that we ran on the live tool. Jobs Feed has more options (departments, words in the description, tech stack and others). They are described on the **Input** tab of Jobs Feed in its **Form** view. We did not test those for this kit.

Do not put `boards`, `presets` or `stateName` in a filter file. Those belong to the list, and the script refuses such a file.
