#!/usr/bin/env python3
"""Turn PDFs (text or scanned) into Markdown files and RAG-ready page chunks.

Usage:
  export APIFY_TOKEN=...            # free Apify account: Settings > API & Integrations
  python3 pdf_to_markdown.py https://example.com/report.pdf https://example.com/scan.pdf

Writes, for each PDF: out/<name>.md (all pages, with page markers) and adds one line per
page to out/chunks.jsonl ({"source", "page", "text", "markdown"}) for a vector store.
Uses only the Python standard library. Calls the PDF to Markdown actor on Apify:
https://apify.com/rentley/pdf-tables ($0.002 per text PDF of 2 to 50 pages, $0.003 per scanned page).
"""
import json, os, re, sys, urllib.request
from collections import defaultdict

API = 'https://api.apify.com/v2/acts/rentley~pdf-tables/run-sync-get-dataset-items'

def convert(urls, pages=None, ocr='auto'):
    body = {'urls': urls, 'outputFormat': 'markdown', 'ocr': ocr}
    if pages:
        body['pages'] = pages
    req = urllib.request.Request(API, data=json.dumps(body).encode(), method='POST', headers={
        'Content-Type': 'application/json', 'Authorization': 'Bearer ' + os.environ['APIFY_TOKEN']})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.load(r)

def main():
    urls = [u for u in sys.argv[1:] if u.startswith('http')]
    if not urls:
        sys.exit(__doc__)
    items = convert(urls)
    os.makedirs('out', exist_ok=True)
    by_url = defaultdict(list)
    for it in items:
        if it.get('error'):
            print(f"skipped {it['url']}: {it['error']}")
            continue
        by_url[it['url']].append(it)
    with open('out/chunks.jsonl', 'a') as chunks:
        for url, pages in by_url.items():
            pages.sort(key=lambda p: p['page'])
            name = re.sub(r'[^\w.-]+', '_', url.rstrip('/').split('/')[-1].split('?')[0]) or 'document'
            name = name[:-4] if name.lower().endswith('.pdf') else name
            with open(f'out/{name}.md', 'w') as f:
                for p in pages:
                    f.write(f"<!-- page {p['page']} ({p['method']}) -->\n\n{p['markdown']}\n\n")
                    chunks.write(json.dumps({'source': url, 'page': p['page'], 'text': p['text'], 'markdown': p['markdown']}) + '\n')
            tables = sum(p.get('tableCount', 0) for p in pages)
            print(f"out/{name}.md: {len(pages)} pages, {tables} tables")

if __name__ == '__main__':
    main()
