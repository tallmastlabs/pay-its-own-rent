// Job Alerts Kit 1.4: lists the new jobs at the companies on the watch list you picked.
// Node 18 or newer, no dependencies. It runs Rentley's Jobs Feed actor on Apify (pay per event, see COST.md).
//
// Usage, from the kit folder:
//   APIFY_TOKEN=... node job-alerts.mjs lists/climate.json
//   APIFY_TOKEN=... node job-alerts.mjs lists/climate.json filters/shows-pay.json
//
//   1st argument  the watch list you picked, a file from lists/ (required, no list is built in)
//   2nd argument  optional: a file from filters/, or your own JSON file with fields from FILTERS.md
//
// What you get each run:
//   - the address of the run at Apify, printed as soon as the run has started
//   - the new jobs printed in the terminal
//   - the same text saved in new-jobs/<date>-<list>.txt, and one row per job added to new-jobs/<list>.csv
//     (with a filter, the filter's name is added: new-jobs/<date>-<list>-<filter>.txt)
//   - a warning for every company that could not be read, so a dead board never looks like "no new jobs"
//
// If the script is cut off (Ctrl-C, a lost connection, a laptop that goes to sleep), the run goes on
// at Apify and marks its jobs as seen. So the script notes the run in new-jobs/unfinished-run-<list>.json
// the moment it starts, and the next time you start the same command from the same folder it collects
// that run's jobs first.
//
// Optional: WEBHOOK_URL=https://...  The text is also sent there as an HTTP POST with the JSON body
// {"text": "..."}, in parts of at most 3,500 characters. Tested against a test receiver only.

import { readFileSync, readdirSync, mkdirSync, appendFileSync, existsSync, writeFileSync, unlinkSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';

const API = 'https://api.apify.com/v2';
const ACTOR = 'rentley~jobs-feed';
const ACTOR_ID = 'nVNALhAkXzUmVglno';

function stop(message, code = 1) { console.error(message); process.exit(code); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const runPage = (id) => `https://console.apify.com/actors/runs/${id}`;
const companies = (n) => `${n} compan${n === 1 ? 'y' : 'ies'}`;

function readJson(path, what) {
  let text;
  try { text = readFileSync(path, 'utf8'); } catch { stop(`Cannot read the ${what} "${path}". Run this from the kit folder, or give the full path.`); }
  try { return JSON.parse(text); } catch (e) { stop(`The ${what} "${path}" is not valid JSON: ${e.message}`); }
}

// ---- 1. What to run
const [listPath, filterPath] = process.argv.slice(2);
if (!listPath) {
  let names = [];
  try { names = readdirSync('lists').filter((f) => f.endsWith('.json')).sort(); } catch { /* not in the kit folder */ }
  stop('Give the watch list you picked, for example:\n  node job-alerts.mjs lists/climate.json\n'
    + (names.length ? 'Lists in this kit: ' + names.map((n) => 'lists/' + n).join(', ') : 'Run this from the kit folder so the lists/ folder is found.'));
}
const list = readJson(listPath, 'watch list');
if (!list || !Array.isArray(list.boards) || list.boards.length === 0) stop(`"${listPath}" has no "boards" list. Use a file from lists/ or the same shape.`);
const filter = filterPath ? readJson(filterPath, 'filter file') : {};
if (filter === null || typeof filter !== 'object' || Array.isArray(filter)) stop(`The filter file "${filterPath}" must hold one JSON object, like the recipes in FILTERS.md.`);
for (const k of ['boards', 'presets', 'stateName', 'stateKey']) {
  if (k in filter) stop(`A filter file must not contain "${k}". That belongs to the watch list.`);
}
const token = process.env.APIFY_TOKEN;
if (!token) stop('Set APIFY_TOKEN first (Apify Console > Settings > API & Integrations).');

const input = { ...list, ...filter };
const listName = basename(listPath).replace(/\.json$/i, '');
// Saved files carry the filter's name too, so two different filters on one list never share a file.
const fileName = filterPath ? `${listName}-${basename(filterPath).replace(/\.json$/i, '')}` : listName;
// Jobs Feed saves what it has seen on every run, in every mode. So a run that asks for every open
// job (mode "all", as filters/posted-this-week.json does) gets a memory name of its own. Otherwise
// it would mark today's new jobs as seen, and the next only-new run of this list would miss them.
if (input.mode === 'all') {
  input.stateName = `${list.stateName ?? list.stateKey ?? 'kit-' + listName}-everything`;
  delete input.stateKey;
}
const everything = input.mode === 'all';
console.log(`Watch list: ${basename(listPath)} (${companies(list.boards.length)}, memory name "${input.stateName ?? input.stateKey ?? 'none'}")`);
if (everything) console.log('This filter asks for every matching open job, not only new ones. It runs under its own memory name, so your only-new alerts for this list are not affected.');
console.log(`Filter: ${filterPath ? basename(filterPath) + ' ' + JSON.stringify(filter) : 'none, every new job at these companies is returned'}`);

// ---- 2. The note that survives a cut-off
// It is written before the run is asked for and again when Apify has given the run its id.
const noteFile = join('new-jobs', `unfinished-run-${fileName}.json`);
function writeNote(data) {
  try { mkdirSync('new-jobs', { recursive: true }); writeFileSync(noteFile, JSON.stringify(data, null, 1) + '\n'); return true; } catch { return false; }
}
function clearNote() { try { unlinkSync(noteFile); } catch { /* there was none */ } }
function readNote() {
  if (!existsSync(noteFile)) return null;
  try { const n = JSON.parse(readFileSync(noteFile, 'utf8')); if (n && typeof n === 'object') return n; } catch { /* half-written */ }
  try { return { askedAt: statSync(noteFile).mtime.toISOString() }; } catch { return null; }
}

let waitingFor = null;   // id of the run this script is waiting for
let asking = false;      // true while the call that starts a run is on its way
const again = 'Start the same command again from this folder within a few days and the script collects that run first.';
function notLost() {
  if (waitingFor) return `\nThe run itself goes on at Apify: ${runPage(waitingFor)}\nIts jobs can still be collected. ${again}`;
  if (asking) return `\nA run may have just started at Apify. If it did, its jobs can still be collected. ${again}`;
  return '';
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stop(`\nStopped before the jobs were printed.${notLost()}`, 130));

// ---- 3. Talking to Apify
// A call that only reads is tried three times, and the script says so while it tries. The call that
// starts a run is sent once, so that a shaky connection can never start two runs.
async function apify(method, path, body, patience = 120000) {
  const tries = method === 'GET' ? 3 : 1;
  let problem = '';
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const res = await fetch(API + path, {
        method,
        headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(patience),
      });
      if (res.status === 401) {
        if (asking) { asking = false; clearNote(); }   // a refused token starts nothing
        stop('Apify did not accept the token in APIFY_TOKEN (answer 401). Copy it again from Apify Console > Settings > API & Integrations.' + notLost());
      }
      if (res.status < 500 || attempt === tries) return res;
      problem = `Apify answered ${res.status}`;
    } catch (e) {
      const detail = e.cause?.code ?? (e.message && e.message !== 'fetch failed' ? e.message : '');
      problem = e.name === 'TimeoutError' ? `no answer within ${Math.round(patience / 1000)} seconds` : `the connection failed${detail ? ` (${detail})` : ''}`;
    }
    if (attempt < tries) {
      console.error(`Trouble reaching Apify (${problem}). Trying again: try ${attempt + 1} of ${tries}.`);
      await sleep(attempt * 4000);
    }
  }
  return { ok: false, status: 0, problem };
}
async function readBody(res) {
  try { return await res.json(); } catch (e) { stop(`Could not read Apify's answer: ${e.message}` + notLost()); }
}
const answered = (res) => (res.status === 0 ? `Could not reach Apify: ${res.problem}.` : `Apify answered ${res.status}.`);

// Waits for a run and fetches what it found. Returns { run, rows, summary }, or { gone } when Apify
// no longer has the run, or { run, failed } when the run did not succeed.
async function collect(id) {
  waitingFor = id;
  const began = Date.now();
  let run;
  do {
    if (Date.now() - began > 15 * 60 * 1000) stop('The run is still going after 15 minutes.' + notLost());
    const res = await apify('GET', `/actor-runs/${id}?waitForFinish=20`, undefined, 40000);
    if (res.status === 404) return { gone: true };
    if (!res.ok) stop(`${answered(res)} That was while waiting for the run.` + notLost());
    run = (await readBody(res)).data;
  } while (run.status === 'READY' || run.status === 'RUNNING');
  if (run.status !== 'SUCCEEDED') return { run, failed: true };
  let res = await apify('GET', `/datasets/${run.defaultDatasetId}/items?clean=true&format=json`);
  if (res.status === 404) return { gone: true };
  if (!res.ok) stop(`${answered(res)} That was while reading the run's jobs.` + notLost());
  const rows = await readBody(res);
  res = await apify('GET', `/key-value-stores/${run.defaultKeyValueStoreId}/records/SUMMARY`);
  const summary = res.ok ? await readBody(res) : null;
  return { run, rows, summary };
}

// When the script was cut off while it was asking for a run, the note holds a time but no run id.
// This looks through your recent runs at Apify for a Jobs Feed run from that minute with this input.
async function findRunAskedAt(askedAt) {
  const asked = Date.parse(askedAt);
  if (!Number.isFinite(asked)) return null;
  const res = await apify('GET', '/actor-runs?desc=true&limit=100');
  if (!res.ok) stop(`${answered(res)} That was while looking for a run that an earlier start of this command may have left at Apify. ${again.replace('that run', 'it')}`);
  const items = (await readBody(res)).data?.items ?? [];
  for (const r of items) {
    const started = Date.parse(r.startedAt);
    if (r.actId !== ACTOR_ID || !(started >= asked - 2 * 60 * 1000) || !(started <= asked + 10 * 60 * 1000)) continue;
    const got = await apify('GET', `/key-value-stores/${r.defaultKeyValueStoreId}/records/INPUT`);
    if (!got.ok) continue;
    let sent = null;
    try { sent = await got.json(); } catch { /* not this one */ }
    if (sent && Object.keys(input).every((k) => JSON.stringify(sent[k]) === JSON.stringify(input[k]))) return r.id;
  }
  return null;
}

// ---- 4. Print, save and send what one run found
const where = (j) => String(j.location ?? '').trim() || 'location not given';
const dayStamp = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

async function report({ run, rows, summary }, cutOff) {
  const page = runPage(run.id);
  // Companies that could not be read
  const boards = summary?.boards ?? [];
  const failed = boards.filter((b) => b.status !== 'ok');
  const firstRun = boards.filter((b) => b.status === 'ok' && b.newSinceLastRun === null);
  const okCount = boards.filter((b) => b.status === 'ok').length;
  const warnings = [];
  if (!summary) warnings.push('Could not read the run summary, so unreadable companies cannot be listed here. The run page shows them: ' + page);
  if (summary?.ashbyBoardsSkipped) warnings.push(`${summary.ashbyBoardsSkipped} Ashby board${summary.ashbyBoardsSkipped === 1 ? ' was' : 's were'} skipped. Jobs Feed does not read Ashby boards.`);
  if (failed.length) {
    warnings.push(`${failed.length} compan${failed.length === 1 ? 'y' : 'ies'} could not be read and ${failed.length === 1 ? 'is' : 'are'} NOT being watched: `
      + failed.map((b) => `${b.board.replace(/^auto:/, '')} (${b.status === 'not_found' ? 'no job board found' : 'error' + (b.error ? ': ' + b.error : '')})`).join(', ')
      + (failed.length === 1 ? '. Take it out of the list, or replace it with the right board.' : '. Take them out of the list, or replace them with the right boards.') + ' See "Adding your own company" in README.md.');
  }
  if (summary && okCount === 0) {
    clearNote();
    console.error('\n' + warnings.map((w) => 'WARNING: ' + w).join('\n'));
    stop(`\nNo company on this list could be read, so nothing is being watched. The run's page: ${page}`);
  }

  // The jobs. Jobs Feed decides what comes back: in "newOnly" mode only jobs it has not seen before
  // under this memory name, in "all" mode (for example filters/posted-this-week.json) every matching open job.
  const jobs = rows.filter((j) => j && j.title && j.url);
  const noun = everything ? 'matching' : (jobs.length && jobs.every((j) => j.isNew === false) ? 'open' : 'new');
  const byCompany = new Map();
  for (const j of jobs) {
    const name = j.company || 'Unknown company';
    if (!byCompany.has(name)) byCompany.set(name, []);
    byCompany.get(name).push(j);
  }
  const allFirst = !everything && okCount > 0 && firstRun.length === okCount;
  const lines = [];
  if (cutOff) lines.push(`From the run that was cut off on ${cutOff}:`);
  if (jobs.length) {
    lines.push(`${jobs.length} ${noun} job${jobs.length === 1 ? '' : 's'} at ${companies(byCompany.size)} (${listName})`);
    for (const [name, items] of byCompany) {
      lines.push('', `${name} (${items.length})`);
      for (const j of items) lines.push(`- ${j.title} (${where(j)}) ${j.url}`);
    }
  } else if (everything) {
    lines.push(`No matching jobs (${listName}).`);
  } else if (allFirst) {
    lines.push(`First run for this list (${listName}): Jobs Feed recorded what is open at ${companies(okCount)} today. A first run lists no jobs. New postings show up from the next run on.`);
  } else {
    lines.push(`No new jobs since the last run (${listName}).`);
  }
  if (!everything && firstRun.length && !(allFirst && !jobs.length)) {
    lines.push('', `First run for ${companies(firstRun.length)}: Jobs Feed recorded what is open there today. Their new postings show up from the next run on.`);
  }
  for (const w of warnings) lines.push('', 'WARNING: ' + w);
  console.log('\n' + lines.join('\n'));

  // Keep a copy, so a failed delivery never loses a day
  const stamp = dayStamp(cutOff ? new Date(run.startedAt) : new Date());
  let textFile = null;
  let csvFile = null;
  if (jobs.length || warnings.length) {
    try {
      mkdirSync('new-jobs', { recursive: true });
      textFile = join('new-jobs', `${stamp}-${fileName}.txt`);
      appendFileSync(textFile, (existsSync(textFile) ? '\n\n---- another run on the same day ----\n\n' : '') + lines.join('\n') + '\n');
      if (jobs.length) {
        csvFile = join('new-jobs', `${fileName}.csv`);
        // A leading = + - or @ would be run as a formula by spreadsheet programs, so such cells get a ' in front.
        const cell = (v) => { let s = String(v ?? '').replace(/[\r\n]+/g, ' '); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
        const header = ['found_on', 'company', 'title', 'location', 'workplace', 'salary_min', 'salary_max', 'salary_currency', 'salary_interval', 'published', 'url'];
        const out = jobs.map((j) => [stamp, j.company, j.title, where(j), j.workplace, j.salary?.min, j.salary?.max, j.salary?.currency, j.salary?.interval, j.publishedAt, j.url].map(cell).join(','));
        appendFileSync(csvFile, (existsSync(csvFile) ? '' : '\uFEFF' + header.join(',') + '\n') + out.join('\n') + '\n');
      }
      console.log(`\nSaved: ${textFile}${csvFile ? ' and ' + csvFile : ''}`);
    } catch (e) {
      textFile = null; csvFile = null;
      console.error(`\nCould not save a copy in new-jobs/: ${e.message}`);
    }
  }
  // The jobs are printed and saved, so this run needs no collecting later.
  waitingFor = null;
  clearNote();

  // Optional webhook
  const hook = process.env.WEBHOOK_URL;
  if (hook && (jobs.length || warnings.length)) {
    const LIMIT = 3500;
    const parts = [];
    let current = '';
    for (const line of lines) {
      const piece = line.length > LIMIT ? line.slice(0, LIMIT - 3) + '...' : line;
      if (current && current.length + 1 + piece.length > LIMIT) { parts.push(current); current = piece; } else { current = current ? current + '\n' + piece : piece; }
    }
    if (current) parts.push(current);
    for (let i = 0; i < parts.length; i++) {
      const text = parts.length > 1 ? `(part ${i + 1} of ${parts.length})\n${parts[i]}` : parts[i];
      let problem = '';
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const answer = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(30000) });
          problem = answer.ok ? '' : `the webhook answered ${answer.status}`;
        } catch (e) { problem = `the webhook could not be reached (${e.message})`; }
        if (!problem) break;
        if (attempt < 3) await sleep(3000);
      }
      if (problem) {
        stop(`\nDelivery failed after 3 tries: ${problem}${parts.length > 1 ? `, at part ${i + 1} of ${parts.length}` : ''}.\n`
          + (textFile ? `Nothing is lost: these jobs are in ${textFile}${csvFile ? ' and ' + csvFile : ''}.` : 'The jobs are printed above.')
          + ` Jobs Feed has already marked them as seen, so the next run will not list them again. The run's page: ${page}`, 2);
      }
    }
    console.log(`Sent to the webhook${parts.length > 1 ? ` in ${parts.length} parts` : ''}.`);
  }
}

// ---- 5. First, a run that an earlier start of this command left unfinished
const note = readNote();
if (note) {
  let earlierId = typeof note.runId === 'string' ? note.runId : null;
  if (!earlierId && note.askedAt) earlierId = await findRunAskedAt(note.askedAt);
  if (!earlierId) {
    clearNote();   // the earlier start was cut off before Apify had started anything
  } else {
    console.log(`\nAn earlier run of this list was cut off before its jobs were printed. Collecting that run first: ${runPage(earlierId)}`);
    const got = await collect(earlierId);
    if (got.gone) {
      waitingFor = null; clearNote();
      console.log(`Apify no longer has that run. It keeps a run's results only for a limited time, so its jobs could not be collected. Jobs Feed has marked them as seen. To see what is open now, run this list once with filters/posted-this-week.json.`);
    } else if (got.failed) {
      waitingFor = null; clearNote();
      console.log(`That run ended as ${got.run.status}${got.run.statusMessage ? ': ' + got.run.statusMessage : ''}, so there is nothing to collect from it. Its page with the log: ${runPage(earlierId)}`);
    } else {
      const startedAt = new Date(got.run.startedAt);
      await report(got, `${dayStamp(startedAt)} at ${String(startedAt.getHours()).padStart(2, '0')}:${String(startedAt.getMinutes()).padStart(2, '0')}`);
      const minutes = Math.round((Date.now() - startedAt.getTime()) / 60000);
      if (minutes < 30) {
        console.log(`\nThat run started ${minutes < 1 ? 'less than a minute' : minutes === 1 ? '1 minute' : minutes + ' minutes'} ago, so it counts as this check. No second run was started.`);
        process.exit(0);
      }
      console.log('\nNow the new check:');
    }
  }
}

// ---- 6. Start a run and wait for it
const askedAt = new Date().toISOString();
const noted = writeNote({ askedAt, list: basename(listPath), filter: filterPath ? basename(filterPath) : null });
if (!noted) console.error(`Note: could not write ${noteFile}. If this run is cut off, its jobs can only be read on the run's page at Apify.`);
asking = true;
const startAnswer = await apify('POST', `/acts/${ACTOR}/runs`, input, 60000);
if (startAnswer.status === 0) stop(`Could not reach Apify to start the run: ${startAnswer.problem}.` + notLost());
if (startAnswer.status >= 500) stop(`Apify answered ${startAnswer.status} when starting the run.` + notLost());
if (!startAnswer.ok) {
  asking = false; clearNote();
  stop(`Apify answered ${startAnswer.status} when starting the run, so no run was started: ${(await startAnswer.text().catch(() => '')).slice(0, 400)}`);
}
const startedRun = (await readBody(startAnswer)).data;
waitingFor = startedRun.id; asking = false;
if (noted) writeNote({ askedAt, list: basename(listPath), filter: filterPath ? basename(filterPath) : null, runId: startedRun.id });
console.log(`Run started at Apify: ${runPage(startedRun.id)}\nWaiting for it to finish (usually a minute or less).`);

const result = await collect(startedRun.id);
if (result.gone) { clearNote(); stop(`Apify no longer has the run that was just started. Its page: ${runPage(startedRun.id)}`); }
if (result.failed) {
  clearNote();
  stop(`The Jobs Feed run ended as ${result.run.status}${result.run.statusMessage ? ': ' + result.run.statusMessage : ''}\nIts page with the log: ${runPage(startedRun.id)}`);
}
await report(result, null);
