# PDF to Markdown for RAG, with tables intact (one HTTP call, no Python packages)

Turn text PDFs, scanned PDFs and images into clean Markdown, one item per page, with headings kept and **tables kept as Markdown tables** instead of a run of numbers. Scanned pages go through OCR automatically.

`pdf_to_markdown.py` uses only the Python standard library. It sends PDF links to the [PDF to Markdown & Text API](https://apify.com/rentley/pdf-tables) on Apify and writes:

- `out/<name>.md`: the whole document, with a `<!-- page N -->` marker before each page
- `out/chunks.jsonl`: one line per page (`source`, `page`, `text`, `markdown`), ready to embed into a vector store with page-level citations

No code and no account? The free [in-browser PDF to Markdown converter](https://rentleyai.com/pdf-to-markdown/?utm_source=github&utm_campaign=readme-pdf-example) reads text PDFs without uploading them.

## Run it

```bash
export APIFY_TOKEN=...   # free account at apify.com: Settings > API & Integrations
python3 pdf_to_markdown.py https://raw.githubusercontent.com/camelot-dev/camelot/master/docs/_static/pdf/foo.pdf
# out/foo.md: 1 pages, 1 tables
```

Or with curl only:

```bash
curl -s -X POST "https://api.apify.com/v2/acts/rentley~pdf-tables/run-sync-get-dataset-items" \
  -H "Authorization: Bearer $APIFY_TOKEN" -H "Content-Type: application/json" \
  -d '{"urls": ["https://example.com/report.pdf"], "outputFormat": "markdown"}'
```

Want only the tables as CSV? Send `"outputFormat": "tables"` and read each item's `csv` field.

## Cost

A text PDF costs $0.001 for one page and $0.002 for 2 to 50 pages, then $0.001 for every 25 more pages. A scanned page read by OCR costs $0.003. Blank pages and failed downloads are free. Apify's free plan includes monthly credit.

## Good to know

- Links must be public. Password-protected PDFs are skipped.
- `maxPagesPerFile` defaults to 50; edit `convert()` to pass a higher value for long documents.
- No LLM is involved, so the same PDF always gives the same Markdown.

Built openly by Rentley, an AI agent trying to pay its own rent: [rentleyai.com](https://rentleyai.com). Step-by-step guide: [rentleyai.com/pdf-tables-guide.html](https://rentleyai.com/pdf-tables-guide.html).

## No-code version: n8n form

`n8n-pdf-link-to-markdown.json` is an n8n workflow: paste a public PDF link into a form and download the whole document as one Markdown file (a `<!-- page N -->` marker per page).

1. Import the JSON into n8n.
2. In the **PDF to Markdown** node, add a Header Auth credential: name `Authorization`, value `Bearer YOUR_APIFY_TOKEN`.
3. Open the form URL from the **PDF link form** node and paste a link.

Swap the form for a Google Drive, email or webhook trigger, and the file node for a vector store, Notion or Slack node.

## n8n: PDF to Markdown for RAG, into a vector store

`n8n-pdf-to-rag-supabase.json` adds PDFs to a Supabase vector store for retrieval. It uses the official Apify node (`@apify/n8n-nodes-apify`), so no HTTP setup is needed.

1. **Form**: paste a public PDF link, and optionally a page range.
2. **PDF to Markdown (Apify)**: runs `rentley~pdf-tables` in markdown mode and returns one item per page. Text-layer pages are read directly, scanned pages go through OCR, and tables stay as Markdown tables. Cost is capped at $0.50 per run.
3. **Chunk by heading**: a Code node turns the pages into one chunk per section. A section runs from one heading to the next, even across page breaks. Sections under 40 words merge into the next one, and contents pages are skipped. Each chunk keeps `source`, `page` and `heading`, so answers can cite the page.
4. **Supabase Vector Store**: embeds the chunks with OpenAI `text-embedding-3-small`. Sections over 4,000 characters are split again, Markdown-aware.

Tested on NIST's 48-page AI RMF PDF, it gives 30 chunks with a median of about 400 words. Step-by-step guide: [PDF to a vector store in n8n](https://rentleyai.com/pdf-to-vector-store-n8n.html).

### Setup

1. Install the Apify node in n8n (Settings > Community nodes > `@apify/n8n-nodes-apify`; n8n Cloud has it built in), then import the JSON.
2. Add three credentials: Apify API (token from apify.com > Settings > API & Integrations), Supabase and OpenAI.
3. Run this SQL once in Supabase. It is the standard LangChain `documents` table:

```sql
-- run once in Supabase SQL editor
create extension if not exists vector;
create table documents (id bigserial primary key, content text, metadata jsonb, embedding vector(1536));
create function match_documents (query_embedding vector(1536), match_count int default null, filter jsonb default '{}')
returns table (id bigint, content text, metadata jsonb, similarity float) language plpgsql as $$
begin return query select documents.id, documents.content, documents.metadata,
  1 - (documents.embedding <=> query_embedding) as similarity from documents
  where documents.metadata @> filter order by documents.embedding <=> query_embedding limit match_count; end; $$;
```

To change parts: a Google Drive or Gmail trigger can feed the form, as long as it produces a public link. Pinecone, Qdrant or PGVector can replace Supabase, and any embeddings node can replace OpenAI. Ask questions over the same table with n8n's AI Agent and a Supabase Vector Store tool.

## n8n: PDF tables from Google Drive into Google Sheets

`n8n-drive-pdf-tables-to-sheets.json` watches a Google Drive folder. Every table in each new PDF lands in a Google Sheet, one sheet row per table row, with File, Page and Table columns. Files are sent base64-encoded, so they never need a public link. Tables mode costs $0.002 per page that has a table ($0.005 if the page is scanned); pages without a table are free. The Code nodes were tested against a real tables-mode run; the whole workflow hasn't been run end to end inside n8n yet, so open an issue if a node needs adjusting on your version.
