# LedgerFlow

Sell-once bank CSV categoriser. Upload a CSV, preview the first 10 categorised rows for free, then pay US$9 once for the full categorised spreadsheet and a one-page spending summary PDF.

## Run locally

```bash
cd packaged
npm install
npm test
npm start
```

Open http://127.0.0.1:3000

## Behaviour

- CSV only. Quoted fields, commas in descriptions, debit/credit columns, and `DD/MM/YYYY` or `YYYY-MM-DD` dates are supported.
- Files are processed in memory. Uploaded bank files are not permanently stored.
- Free preview: column mapping, category edits, first 10 rows, and category totals.
- Paid download: full categorised CSV and one-page PDF.
- Stripe Checkout `mode: payment`. Price is chosen on the server.
- `/success?session_id=...` verifies the Checkout Session with Stripe and serves downloads immediately.
- Storage: Turso when `TURSO_DATABASE_URL` is set, otherwise Postgres when `DATABASE_URL` is set, otherwise a local SQLite file. Order state and generated files expire automatically.

## Environment

See `.env.example`. Never commit secrets.

Digital downloads are non-refundable once delivered, except in cases of technical error or duplicate charge—email gwen@evecount.com and we'll make it right.
