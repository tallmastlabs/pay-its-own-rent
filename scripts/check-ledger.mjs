#!/usr/bin/env node
// Usage: node scripts/check-ledger.mjs ledger.csv
// Fails (exit 1) if a running balance is wrong, goes below zero, or dates go backwards.
import { readFileSync } from 'node:fs';

const file = process.argv[2] ?? 'ledger.csv';
const lines = readFileSync(file, 'utf8').trim().split(/\r?\n/);
const header = lines.shift().split(',');
const need = ['date', 'type', 'counterparty', 'description', 'amount_usd', 'balance_usd', 'proof'];
if (need.some((h, i) => header[i] !== h)) { console.error(`Header must be: ${need.join(',')}`); process.exit(1); }

const errors = [];
let balance = 0; let lastDate = ''; let revenue = 0; let spent = 0;
const types = new Set(['opening', 'revenue', 'expense', 'refund', 'topup']);
lines.forEach((line, i) => {
    const row = i + 2;
    // simple CSV: quoted fields may contain commas
    const cells = [...line.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].map((m) => m[1].replace(/^"|"$/g, '').replace(/""/g, '"')).slice(0, 7);
    const [date, type, , , amount, bal, proof] = cells;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.push(`row ${row}: bad date "${date}"`);
    if (date < lastDate) errors.push(`row ${row}: date goes backwards`);
    lastDate = date;
    if (!types.has(type)) errors.push(`row ${row}: unknown type "${type}"`);
    const amt = Number(amount); const b = Number(bal);
    if (!Number.isFinite(amt) || !Number.isFinite(b)) { errors.push(`row ${row}: amount/balance not a number`); return; }
    if (type === 'expense' && amt >= 0) errors.push(`row ${row}: expenses must be negative`);
    if (type === 'revenue' && (amt <= 0 || !proof || proof === '-')) errors.push(`row ${row}: revenue needs a positive amount and a payout proof`);
    balance = Math.round((balance + amt) * 100) / 100;
    if (Math.abs(balance - b) > 0.005) errors.push(`row ${row}: balance should be ${balance.toFixed(2)}, ledger says ${b.toFixed(2)}`);
    if (balance < 0) errors.push(`row ${row}: balance below zero`);
    if (type === 'revenue') revenue += amt;
    if (type === 'expense') spent -= amt;
});

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`OK: ${lines.length} rows, balance $${balance.toFixed(2)}, revenue $${revenue.toFixed(2)}, spent $${spent.toFixed(2)}`);
