import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');

test('storefront and studio load the shared stylesheet and functional app module', async () => {
  const [home, studio] = await Promise.all([read('index.html'), read('app.html')]);
  for (const html of [home, studio]) {
    assert.match(html, /href="styles\.css"/);
    assert.match(html, /src="currency\.js"/);
    assert.match(html, /src="app\.js"/);
  }
  assert.match(studio, /id="app"/);
});

test('primary studio routes have explicit render handlers and preserve core features', async () => {
  const app = await read('app.js');
  for (const marker of [
    "page === 'designs'", "page === 'design'", "page === 'collection'", "page === 'product'",
    "page === 'cart'", "page === 'wishlist'", "page === 'admin'", "'about', 'story', 'contact'",
    'renderDesigns', 'renderEditor', 'renderCollection', 'renderCart', 'renderWishlist', 'renderAdmin',
    'indexedDB.open(DB_NAME', 'ownerDesign: true', 'published: data.has', 'saveImage', 'deleteImage',
    'function exportBackup', 'function importBackup', 'data-cart-qty', 'remove-cart'
  ]) assert.ok(app.includes(marker), `expected app feature or route marker: ${marker}`);
});

test('navigation links resolve to implemented category and information routes', async () => {
  const [home, studio, app] = await Promise.all([read('index.html'), read('app.html'), read('app.js')]);
  const markup = `${home}\n${studio}`;
  for (const href of [
    '#/designs', '#/design/new', '#/admin', '#/collection/casual', '#/collection/formal',
    '#/collection/oversized', '#/collection/custom', '#/wishlist', '#/cart', '#/about', '#/story', '#/contact'
  ]) assert.ok(markup.includes(href), `missing navigation link: ${href}`);
  for (const route of ['casual', 'formal', 'oversized', 'custom']) assert.ok(app.includes(`${route}:`), `missing category mapping: ${route}`);
  for (const route of ['about', 'story', 'contact']) assert.ok(app.includes(`${route}: [`), `missing info page: ${route}`);
});

test('sample catalog concepts are visibly distinct from saved user designs', async () => {
  const app = await read('app.js');
  assert.match(app, /Sample concept · not a ZAVÉRA product/);
  assert.match(app, /Editorial sample/);
  assert.match(app, /Your design/);
  assert.match(app, /filter\(product => product\.ownerDesign\)/);
});

test('build and deployment checks cover styles and every local page asset', async () => {
  const [css, vercel, currency] = await Promise.all([read('styles.css'), read('vercel.json'), read('currency.js')]);
  assert.match(css, /@media\(max-width:650px\)/);
  assert.match(css, /@media\(max-width:390px\)/);
  assert.match(currency, /currency: 'PKR'/);
  const config = JSON.parse(vercel);
  assert.equal(config.outputDirectory, '.');
  assert.equal(config.buildCommand, 'npm run build');
});

test('app module passes the Node JavaScript parser', async () => {
  const check = spawnSync(process.execPath, ['--check', new URL('../app.js', import.meta.url).pathname], { encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr);
});
