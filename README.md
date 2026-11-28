# Pharmacy ERP

Stock, purchasing and sales for a small pharmacy, in one static page. Data is saved in the browser (localStorage), so there is no server to set up.

## What it does
- **Products** with SKU, price and reorder level.
- **Receive stock** by batch number and expiry date.
- **Sell** with first-expiry-first-out. Expired batches are never sold. A multi-item sale either completes fully or changes nothing.
- **Dashboard**: sales today, stock value at cost, items to reorder, batches expired or expiring within 90 days.
- **Sales history**.

## Not included
Single user, no login, no supplier ledger, no tax or insurance billing, no barcode scanning. Data lives in one browser: export/backup is not built yet.

## Run
Open `index.html`.

## Test
`node test.js` (covers FEFO, expiry blocking, all-or-nothing sales, reorder and expiry reports, stock value).
