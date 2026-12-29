# PharmaCare | MERN pilot

A side-by-side migration of the customer purchase and manager fulfillment journey. The root Vue application and its Vercel production branch remain separate. All products, images and prices are examples. Do not use real prescriptions, orders or personal information.

## Start locally

From this directory with Node 24, run `npm ci` and `npm run demo`. The first run downloads a MongoDB test binary. Open the loopback address printed in the terminal. Select Manager and use the per-session key in that terminal. Stop with Ctrl+C. The temporary replica set does not persist between runs.

For your own MongoDB replica set, supply MONGODB_URI with an explicit demo database name and ADMIN_KEY in the server environment, then run `npm run dev`. The server seeds missing products only. Without a URI this runs in volatile memory outside production. Without a key manager access is disabled. Never put secrets in Vite variables or Git.

## Requirements and release gates

| Stakeholder goal | Implemented behavior | Acceptance check |
|---|---|---|
| Find products quickly | Bengali and English names, brand and form search, category shortcuts, price sorting, saved products | Search for Napa and নাপা, open a detail, change language, refresh |
| Buy available items | Quantity limits, delivery zone, itemized basket, simulated checkout, latest-order lookup | Order one unit, confirm shipping and remaining stock |
| Prevent overselling | Express validates quantities and prices. MongoDB transaction debits all items and creates a single order. Prescription items are blocked | Run the concurrent last-unit and rollback tests |
| Monitor operations | Key-protected queue, low-stock list, inventory totals and seven-day order chart using Dhaka dates | Advance an order through packing and dispatch, confirm delivery changes revenue |
| Protect the existing store | Separate branch and nested app | No change to production deployment or customer data |

Run `npm test` for volatile mode and `npm run test:mongo` for a disposable one-node replica set. Browser acceptance should cover mobile and desktop, keyboard navigation, price changes, order lookup and denied access. Product images are illustrative. The admin total includes delivery and counts only delivered orders.

## Architecture and next validation

The React client uses same-origin JSON endpoints. Express owns pricing, fulfillment transition rules and inventory writes. The order UUID works as a bearer lookup reference for anonymous sample orders. It is stored only for the latest checkout on that browser. The manager key stays in browser memory. The demo runs on loopback.

Before rollout, have customers, pharmacists and cashiers validate the prototype in both languages. Record completion rate and errors for search, checkout and fulfillment. Have a designer review readability, focus order and small-screen navigation. Confirm shipping zones, cutoffs, stock policies, and cancellation rules with the owner.

This pilot does not migrate the full Vue ERP. Keep the original site available until feature parity, database migration and rollback are rehearsed. Production requires individual credentials, authorization, scoped order access, abuse controls, audit trails, secure prescription review, batch reservation and expiry controls, payments, delivery integration, backup recovery, accessibility and load testing. A persistent database and separate API hosting are required for a public release.
