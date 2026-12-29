# PharmaCare | Vue pharmacy demo

[Store](https://pharmacare-medicine-shop.vercel.app/) · [Manager](https://pharmacare-medicine-shop.vercel.app/#/admin) · [Register](https://pharmacare-medicine-shop.vercel.app/#/admin/pos) · [Inventory](https://pharmacare-medicine-shop.vercel.app/#/admin/inventory)

This is a **single-browser prototype** built with Vue 3, Vite, Pinia, Vue Router and Tailwind. Use fictional records only, including medical documents, identity, employee, financial and customer information. The eight original medicines and additional example supplies have simulated stock and illustrative packaging. No real orders, payment processing or medical decisions.

## Development

Use Node 24. Run `npm ci`, `npm test`, `npm run build`, then `npm run preview`. For development use `npm run dev`. Vercel publishes the vue-frontend branch. The original PHP application is on main.

## Walkthrough

1. Start in Inventory. Search by name, generic, SKU, barcode or rack. Edit products, enable online sales or archive items. Catalog settings maintain bilingual category names, manufacturers, units and stock locations. Use a different SKU for each variant. Images are limited to three small local files per item.
2. Add inventory in Batch register. Enter a unique lot, quantity, cost and future expiry. Transfer stock from Main to Reserve and back. Only Main contributes to sellable quantity. The demo conservatively blocks batches on their expiry date. Adjustments require a reason.
3. At Point of sale, type a SKU or use a keyboard-style scanner followed by Enter. Choose a customer, cashier and payment method. For cash, enter at least the total. Print a receipt and close the cashier register. See Reports → Registers.
4. Try checkout with the example CARE10 coupon. Inspect the reservation in Batch register. Advance the order in Orders or cancel to release stock. For delivery, create an active employee with the Courier role. Use Deliveries to assign the employee, dispatch a packed order, retry a failed delivery or complete the transaction.
5. To simulate prescription review use the sample inhaler and a fictional file. Stay in the same tab and follow the link to Prescriptions. Switch to Pharmacist to open and review the sample. Approval covers one product, up to the chosen quantity, once on the same Dhaka calendar day. Select Owner to return to the full menu. File previews expire at refresh or review. Review metadata stays local.
6. Add suppliers, then create and approve a purchase order. Each PO covers one product and can receive multiple lots. Record supplier payments and returns against the original lot. A negative balance indicates credit. Transfers and adjustments do not recalculate cost basis.
7. Use Accounts for example expenses and Reports for date ranges, payment and category breakdowns, inventory, supplier balances, returns, staff and register summaries. Print to PDF or export CSV/XLSX. ExcelJS loads on demand. Refunds cover the entire sale and quarantine all returned units.
8. Use Settings for coupon and delivery configuration, Alerts for pending work and Activity log for local actions. Roles are switchable previews. Employee records and attendance are examples and do not create sign-in credentials.

## Data boundaries

- All visitor data is local to that browser origin. Use one tab at a time. A storage change can reload another tab. There are no synchronized branches, transactional locking across clients, backups or guaranteed durability. Browser storage limits apply. Clear site data to reset this demo, including the ledger. Old storefront-only orders do not populate this new stock ledger.
- Import CSV or XLSX with headers sku, name, brand, type, price, unit. Use a new unique SKU for each row. Imported rows are archived with prescription flags pending manual review.
- Choose বাংলা or English in either interface. Language and color preferences persist. Original identifiers, coupon codes and user-entered data stay as supplied. Browser-native file pickers and print dialogs use device settings. The role selector and sample profile do not authenticate or protect anything. Delivery, newsletter and payment choices do not send external requests.
- Before production, integrate secure identity and authorization, a transactional database, licensed prescription handling and retention controls, verified products, payment and refund providers, messaging, accounting and applicable taxes. Validate accessibility, load, recovery, privacy and local regulatory requirements independently.


## Extended walkthrough

- **Overview** shows sales, open orders, customers and stock health. Select 7, 14 or 30 days. The optional sample curve is illustrative, only on by default when the ledger is empty. Clear Sample chart for actual local data. Monthly sales and stock counts always reflect the local ledger. The stock ring opens filtered inventory.
- **Settings** lets an owner preview role access, change the coupon, cap discounts, set delivery fees, add a bilingual announcement and enable cashier discounts. Employee profiles do not enforce access. The pharmacist role alone simulates review. The sample tax rate starts at zero and applies to the discounted item subtotal before delivery. This is not tax advice.
- **Employees → Monthly payroll** posts a monthly expense once per active employee. **Accounts → Payment reconciliation** matches sales and refunds separately. Reports include tax, customer growth, supplier performance, stock value and a simple 14-day estimate using the previous 30 days of sales.
- **Account** includes fictional sign-up, sample email/mobile codes, change/reset password previews, membership and deletion requests. Password fields are temporary and never authenticate. Do not enter real passwords. Profile removal clears preferences and support conversations and retains transactions. No remote account exists.
- **Help → Customer support** and **Manager → Support** share a local conversation. Notification previews are visible on Tracking. Repeat-order reminders never purchase automatically. No messages are sent externally.
- **Offline demo** requires a first visit online and successful service worker installation. The production app caches static assets only. After installation, try reloading the register offline. Storage can be evicted. There is no offline synchronization, automatic cloud backup or native application. Test the offline build via npm run preview or HTTPS.
- Inventory locations can hold and transfer quantities. Main supplies the shared store and register. Independent branches, currency settlement and synchronized multi-device sales require further integration. Inventory uses earliest-expiring eligible stock automatically. This demo supports full-sale refunds. Returned units and manually quarantined lots are excluded from sale.

## বাংলা নির্দেশিকা

দোকান বা প্রশাসনিক প্যানেলের উপরে **বাংলা** বেছে নিন। **মজুত** থেকে পণ্য খুঁজুন। **ব্যাচ খাতা** থেকে নতুন চালান গ্রহণ, স্থানান্তর বা ক্ষতিগ্রস্ত পণ্য পৃথক করতে পারেন। **বিক্রয় কাউন্টার** থেকে নগদ বিক্রয় করে রসিদ প্রিন্ট করুন। **সেটিংস** থেকে কর, ছাড়, ডেলিভারি ও ভূমিকার অনুমতি বদলান। শুধু কাল্পনিক তথ্য ব্যবহার করুন। তথ্য এই ব্রাউজারেই থাকে।
