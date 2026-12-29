# PharmaCare

[Open the storefront](https://pharmacare-medicine-shop.vercel.app)

Vue 3, Vue Router, Pinia, Tailwind CSS and Vite. Use Node 24 and run `npm ci`, then `npm run dev`. Use `npm run build` for production and `npm run preview` to inspect dist.

Vercel publishes pushes to vue-frontend. The original PHP app remains on main.

## Demo scope

The eight medicines in src/products.json come from the original sample catalog. Additional products in src/shop.js are fictional examples. Images are generated illustrations. Replace them with verified photos and validate prices, availability and descriptions before any real-world use.

- The language setting, wishlist, cart and sample orders stay in local storage. Help center includes a way to clear shopping data.
- Account screens simulate a session without credentials. Admin is a public local simulator. Advance orders there to test tracking.
- Checkout does not send orders or collect money. The prescription view only previews a sample PNG/JPEG in browser memory. Never use real medical documents.
- Hash routing allows direct links on static hosting.

