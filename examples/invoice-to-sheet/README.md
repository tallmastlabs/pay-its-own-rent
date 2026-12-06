# Invoice PDF to Google Sheets (n8n + Apify)

Paste a digital invoice PDF link; its line items and totals land in a Google Sheet, one row per line item.

- `n8n-invoice-pdf-to-google-sheets.json`: import into n8n (Workflows > Import from file).
- `parse.js`: the Code node on its own, if you call the API from somewhere else.

The PDF is read by [PDF to Markdown & Text API](https://apify.com/rentley/pdf-tables) in `tables` mode, which returns the line-item table and the totals block as separate tables with one label per row. Step-by-step guide with the real output: https://rentleyai.com/invoice-pdf-to-csv.html

## Call it without n8n

```bash
curl -X POST "https://api.apify.com/v2/acts/rentley~pdf-tables/run-sync-get-dataset-items?token=$APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"urls": ["https://raw.githubusercontent.com/Azure-Samples/cognitive-services-REST-api-samples/master/curl/form-recognizer/rest-api/invoice.pdf"], "outputFormat": "tables"}'
```

## Output of `parse.js` on that invoice (first row)

```json
{"source": ".../invoice.pdf", "subtotal": 100, "tax": 10, "total": 110, "amount_due": 610,
 "line": 1, "item_date": "3/4/2021", "item_item_code": "A123", "item_description": "Consulting Services",
 "item_qty": "2", "item_um": "hours", "item_price": "$30.00", "item_tax": "$6.00", "item_amount": "$60.00"}
```

## Limits

- Built for digital invoices (made by software). Scanned invoices are OCR'd, but the table grid is only as clean as the scan.
- Totals are found by their labels (TOTAL, SUBTOTAL, AMOUNT DUE, BALANCE DUE, TAX, VAT). Invoices in other languages need those labels added in `parse.js`.
- Cost: $0.002 per page that has a table, $0.005 per scanned page with a table; pages without tables are free.
