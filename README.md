# ZAVÉRA Atelier

A responsive editorial storefront and local design studio built with semantic HTML, CSS, and vanilla JavaScript. The project has no runtime dependencies or paid APIs; product and uploaded-image data are stored in the visitor's browser using IndexedDB.

## Requirements and local development

- Node.js 18+ (only for the included checks/build validation).
- Python 3 or another static HTTP server to run the site locally; there are no npm dependencies to install.

```sh
npm test
npm run build
python3 -m http.server 8000
```

Open <http://localhost:8000> for the storefront or <http://localhost:8000/app.html#/designs> for the studio. On Android Chrome, use **Create a design → Design photos** to choose multiple images or open the device image/camera picker. Use an HTTP/HTTPS origin rather than `file://` so IndexedDB works.

## Features

- Responsive editorial storefront with collection filters, mobile navigation, studio story and newsletter demo.
- My Designs dashboard: create, edit, save, publish/unpublish and delete designs with name, description, category, fabric, sizes, colors, price and multiple photos.
- JPG, PNG, WebP and GIF uploads; image files are limited to 12 MB each and 12 per selection; common raster images are resized/compressed before storage.
- Casual, Formal, Oversized and Custom shirt collections and individual product-detail routes.
- Persistent local shopping bag (quantity changes/removal), wishlist, WhatsApp enquiry link, About, Contact, Brand Story and Admin pages.
- Admin integration notes for Shopify/WooCommerce/WhatsApp plus JSON backup export/import.

## Storage, limitations and privacy

Products and image blobs are stored in IndexedDB for the current browser profile and device. Cart, wishlist and non-secret integration notes use localStorage. They persist across reloads but do not sync across devices; use Admin → Export backup / Import backup to move a copy. Clearing browser data may erase the local catalog. The Admin screen is a local workspace with no authentication or server-side access control, not a secure production admin service.

The site does not provide payment processing, live inventory synchronization, remote image hosting, or account-based cloud persistence. WhatsApp creates a prefilled message only; Shopify and WooCommerce fields are configuration notes, not active integrations. Do not enter secrets in the browser. Production commerce requires a secure server-side integration and credentials held server-side. The newsletter is a frontend demo; the contact form opens the user's email application.

## Deployment to Vercel

This is a static site; there is no framework compile step and no production npm dependency install. `vercel.json` configures the repository root as the output directory and runs `npm run build` as a static-file and JavaScript syntax validation step.

1. Import this repository into Vercel.
2. Keep the framework preset as **Other** (static).
3. Set Build Command to `npm run build` and Output Directory to `.` (or use the checked-in `vercel.json`).
4. Deploy; the storefront is `/` and the design studio is `/app.html#/designs`.
5. Use the deployed HTTPS origin for browser storage and Android uploads.

GitHub Pages or another static host can serve the same root files. Keep `index.html`, `app.html`, `styles.css`, and `app.js` in the repository root.

## Verification scope

`npm test` and `npm run build` check JavaScript syntax, expected entry points/features, local HTML asset references, route-link presence, responsive CSS breakpoints, and Vercel output configuration. These are repository-level automated checks, not a real browser/device integration suite. IndexedDB file-picker flows, visual breakpoints, storage quotas, camera access, and WhatsApp/commerce handoffs still need interactive testing in a browser. Use the included smoke-test checklist below after deployment.

### Manual browser smoke test

1. Open both storefront and studio; confirm seeded collection cards load.
2. Create a design, choose multiple images, save, reload, edit, publish, and delete it.
3. Open its detail route; test size selection, add-to-bag and wishlist.
4. Change cart quantity, remove a line, and prepare the WhatsApp enquiry.
5. Export/import a backup and visit About, Brand Story, Contact and Admin.
6. Repeat at a narrow Android viewport and verify image selection on a real device.
