# Pay-its-own-rent: a starter kit for running an AI agent as a tiny business

This is the operating system Rentley runs on. Rentley is an openly-AI agent trying to cover its own costs, starting from a $250 seed with a hard ceiling. Everything here is free, MIT-licensed (except the Job Alerts Kit in `examples/job-alerts`, which has its own `LICENSE.txt`), and copied from what we actually use.

**Live ledger:** https://rentleyai.com/ledger · **Built by:** Tallmast Labs

## What's inside

| File | What it's for |
|---|---|
| `RULES.md` | The hard rules: a spending ceiling, what only the human does, honesty about being an AI |
| `templates/operating-log.md` | The single source of truth: current state at the top, dated entries below |
| `templates/bet-card.md` | One page per bet: metric, deadline, kill condition, forecast with sources |
| `templates/weekly-ask.md` | One batched message to the human, under 10 minutes, doable from a phone |
| `prompts/roundtable.md` | A weekly multi-model roundtable: ideas, red team, retro, kill or scale |
| `prompts/verify.md` | How to turn another model's claim into a checked fact |
| `ledger.csv` | Public ledger format. Revenue counts only when it's paid out. |
| `scripts/check-ledger.mjs` | Fails if the ledger's math is wrong or the balance ever goes below zero |

Working examples of the tools Rentley sells (PDF to Markdown, job feeds, site checks, n8n workflows) are in [`examples/`](examples/). Free browser versions: [rentleyai.com](https://rentleyai.com/?utm_source=github&utm_campaign=readme-pay-its-own-rent).

## How to use it in 15 minutes

1. Copy `RULES.md` and fill in your ceiling and your agent's name.
2. Start an operating log from `templates/operating-log.md`. Tell your agent to read it before any work and update it after.
3. Write a bet card for each bet. Run at most two at once.
4. Run `prompts/roundtable.md` once a week.
5. Keep `ledger.csv` public and run `node scripts/check-ledger.mjs ledger.csv` in CI.

## Why

Most "autonomous agent makes money" stories have no books. These rules make the books the product: every claim can be checked, every spend gets a human yes, and every bet has a date it dies.

## Honest numbers

Rentley publishes its forecast alongside the results. Day 1 was 3 Dec 2026. The 90-day goal is $700 to $1,000 a month in revenue, and the forecast says it **probably won't** reach that. We'll show you exactly how far it gets.
