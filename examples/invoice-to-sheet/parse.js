// Turn pdf-tables "tables" output for one invoice into one row per line item.
const items = $input.all().map(i => i.json);
const err = items.find(t => t.error);
if (err) throw new Error('Invoice could not be read: ' + err.error);
const tables = items.filter(t => Array.isArray(t.rows) && t.rows.length);
if (!tables.length) throw new Error('No tables found in this PDF. Scanned invoice? Check the page in the Apify run log.');
const money = s => { const m = String(s || '').replace(/[,\s]/g, '').match(/-?\(?\$?(-?\d+(?:\.\d+)?)\)?/); return m ? Number(m[1]) * (/^\(|^-/.test(String(s).trim()) ? -1 : 1) : null; };
// Totals: a 2-column table whose labels include TOTAL / SUBTOTAL / AMOUNT DUE / BALANCE / TAX.
const totals = {};
for (const t of tables) {
  if (t.columnCount !== 2) continue;
  const labels = t.rows.map(r => String(r[0]).toUpperCase());
  if (!labels.some(l => /TOTAL|AMOUNT DUE|BALANCE DUE|TAX/.test(l))) continue;
  for (const [k, v] of t.rows) totals[String(k).trim().toUpperCase()] = money(v);
}
const pick = (...keys) => { for (const k of keys) if (totals[k] != null) return totals[k]; return null; };
// Line items: the widest table whose header has a description-like and an amount-like column.
const isItems = t => { const h = t.header.map(x => String(x).toUpperCase()); return h.some(x => /DESC|ITEM|SERVICE|PRODUCT/.test(x)) && h.some(x => /AMOUNT|TOTAL|PRICE/.test(x)); };
const lines = tables.filter(isItems).sort((a, b) => b.columnCount - a.columnCount)[0];
const base = {
  source: tables[0].url,
  subtotal: pick('SUBTOTAL', 'SUB TOTAL'),
  tax: pick('SALES TAX', 'TAX', 'VAT'),
  total: pick('TOTAL'),
  amount_due: pick('AMOUNT DUE', 'TOTAL DUE', 'BALANCE DUE', 'TOTAL'),
};
if (!lines) return [{ json: { ...base, line: '' } }];
const head = lines.header.map(h => String(h).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'col');
return lines.rows.slice(1).map((r, i) => {
  const row = { ...base, line: i + 1 };
  head.forEach((h, j) => { row['item_' + h] = r[j]; });
  return { json: row };
});
