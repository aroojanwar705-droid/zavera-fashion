import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');

test('storefront and studio entry points reference the shared stylesheet and app module', async () => {
  const [home, studio] = await Promise.all([read('index.html'), read('app.html')]);
  assert.match(home, /href="styles\.css"/);
  assert.match(home, /src="app\.js"/);
  assert.match(studio, /href="styles\.css"/);
  assert.match(studio, /src="app\.js"/);
  assert.match(studio, /id="app"/);
});

test('studio declares design, commerce, content, and backup interactions', async () => {
  const app = await read('app.js');
  for (const feature of [
    'renderDesigns', 'renderEditor', 'saveProduct', 'deleteProduct', 'ownerDesign',
    'published', 'name="photos"', 'multiple', 'image/jpeg', 'renderCollection',
    'renderDetail', 'renderCart', 'renderWishlist', 'remove-cart', 'data-cart-qty',
    'renderInfo', 'exportBackup', 'importBackup', 'whatsappURL', 'indexedDB.open'
  ]) assert.ok(app.includes(feature), `expected feature marker: ${feature}`);
});

test('all requested informational and collection routes are linked', async () => {
  const [home, studio] = await Promise.all([read('index.html'), read('app.html')]);
  const markup = `${home}\n${studio}`;
  for (const href of ['#/collection/casual', '#/collection/formal', '#/collection/oversized', '#/collection/custom', '#/about', '#/story', '#/contact', '#/designs', '#/admin', '#/wishlist', '#/cart']) {
    assert.ok(markup.includes(href), `missing route link ${href}`);
  }
});

test('responsive breakpoints and Vercel static deployment configuration exist', async () => {
  const [css, vercel] = await Promise.all([read('styles.css'), read('vercel.json')]);
  assert.match(css, /@media\s*\(max-width:\s*650px\)/);
  assert.match(css, /@media\s*\(max-width:\s*390px\)/);
  const config = JSON.parse(vercel);
  assert.equal(config.outputDirectory, '.');
  assert.equal(config.buildCommand, 'npm run build');
});

test('app module passes the Node JavaScript parser', async () => {
  const check = spawnSync(process.execPath, ['--check', new URL('../app.js', import.meta.url).pathname], { encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr);
});
