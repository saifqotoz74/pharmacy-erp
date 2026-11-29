# pharmacy-erp

Stock, batches, expiry and point of sale for a pharmacy. One system for what is on the shelf and what was sold.

Node API with no dependencies, Turso (libSQL) database, plain HTML/CSS/JS front end built for phones first. Rebuilt from the first localStorage version.

## What it does

- Medicines with SKU, category, unit, cost, selling price and a reorder level.
- Stock is held in batches with expiry dates. Receiving the same batch again adds to it.
- Point of sale: search, add to basket, complete the sale. Each line is taken from the batch that expires first. Expired stock is never sold and stock cannot go below zero. If any line is short, the whole sale is cancelled and nothing changes.
- Void a sale (admin, reason required): stock goes back to the same batches, once.
- Write-offs and stock counts (admin, reason required), all logged.
- Today page: sales and revenue today, stock value, low stock, batches expiring in 30 days, expired batches.
- Sales list and detail, movement log, audit log, CSV export of items, batches, sales and movements.
- Team page for the admin to add users and change roles.

## Roles

| Role | Can do |
|------|--------|
| admin | everything: items, prices, void, write-offs, counts, users, audit log |
| pharmacist | receive stock, make sales, read everything, export |
| viewer | read only, cannot export the movement log |

The first account created on a fresh database becomes admin.

## Run locally

```
node server.js          # SQLite file, http://localhost:3000
npm test                # 13 tests
```

## Deploy (free)

1. Create a Turso database, copy its URL and a read/write token.
2. Import the repo in Vercel. Set `TURSO_URL`, `TURSO_TOKEN`, `SESSION_SECRET`.
3. Open the site and create the admin account.

## Limits

- One pharmacy per database. No prescriptions, insurance, barcode scanning or receipts printing yet.
- Prices are one per medicine, no discounts. Payment method is not recorded.
- Sessions are signed tokens kept in the browser.
