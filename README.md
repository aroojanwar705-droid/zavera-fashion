# ZAVÉRA Atelier

A responsive editorial storefront and private design studio, built with semantic HTML, CSS, vanilla JavaScript, and browser-native IndexedDB. No framework, paid API, build tool, or install step is required.

## Run locally

Use a local web server (IndexedDB and file uploads are not consistently available from `file://` URLs):

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. The storefront is `index.html`; the studio/dashboard is `app.html#/designs`. On Android, open the deployed HTTPS site in Chrome and use **Create a design → Design photos** to select one or several images from the device or camera picker.

## Included features

- Editorial ZAVÉRA homepage with product collection, responsive mobile navigation, studio story and newsletter demo.
- **My Designs** dashboard with create, edit, save, publish/unpublish and delete actions; product name, description, category, fabric, sizes, colors, price, and multiple images.
- Image uploads accept JPG, PNG, WebP, or GIF; each is capped at 12 MB and up to 12 are accepted per selection. Raster photos are resized/compressed before being saved.
- Four collections: Casual shirts, Formal shirts, Oversized shirts, and Custom shirts; individual product detail views.
- Persistent shopping bag with quantity changes/removal, wishlist, and WhatsApp order enquiry preparation.
- About, Brand Story, and Contact pages; a local Admin area with integration notes and JSON backup export/import.
- Responsive layouts, accessible labels/status feedback, and reduced-motion support.

## Storage and privacy

Product records and uploaded image blobs live in **IndexedDB in the current browser profile on the current device**. Bag, wishlist, and non-secret integration notes use localStorage. Data persists across reloads, but it does not automatically sync between devices or browsers. Use **Admin → Export backup** to download a portable JSON backup and **Import backup** on another browser. Clearing browser/site data can remove the local database. There is no account system or remote/cloud storage in this free initial version.

The Admin route is a local workspace, **not an authenticated multi-user admin service**. Do not publish sensitive designs on a shared device or enter API keys, payment credentials, or customer data. A production multi-device catalog requires a backend with authentication, authorization, remote image storage, and database backups.

## Commerce integrations

The Admin integration settings save non-secret Shopify/WooCommerce store URLs and a WhatsApp Business phone number as local setup notes. The cart can prepare an order message through a `wa.me` link. These are integration points, not live checkout: no inventory is synchronized, payment is collected, or order is placed. For production, connect Shopify Storefront/Checkout or WooCommerce REST endpoints through a secure server-side adapter; keep private credentials on the server. No paid services are needed to run the local initial version.

## Deploy

This is a static site: publish the repository root with GitHub Pages or any static host. In GitHub, open **Settings → Pages**, choose the `main` branch and `/ (root)`, then save. Use HTTPS in production; browser storage requires a supported secure context in some deployment environments. No build command is required. Keep `index.html`, `app.html`, `styles.css`, and `app.js` together at the site root.

## Smoke-test checklist

1. Open both `index.html` and `app.html#/designs`; confirm the seeded catalog loads.
2. Create a design, choose multiple phone images, save, refresh, edit, publish, and delete it.
3. Open its product card; check details, size selection, add-to-bag and wishlist actions.
4. Change cart quantity, remove a line, and prepare a WhatsApp message (phone number optional).
5. Export a backup, import it, then check Admin integration notes and each informational page.

The newsletter/contact experiences are frontend handoffs only; newsletter signup is not sent to a mailing-list provider, and contact opens the visitor's email application.
