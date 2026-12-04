import { access, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const required = ['index.html', 'app.html', 'styles.css', 'app.js', 'currency.js'];
const fail = message => { console.error(`Build verification failed: ${message}`); process.exitCode = 1; };

for (const file of required) {
  try { await access(path.join(root, file)); }
  catch { fail(`required project file is missing: ${file}`); }
}
if (process.exitCode) process.exit();

const appJS = await readFile(path.join(root, 'app.js'), 'utf8');
const syntax = spawnSync(process.execPath, ['--check', path.join(root, 'app.js')], { encoding: 'utf8' });
if (syntax.status !== 0) fail(`app.js syntax check failed\n${syntax.stderr}`);

for (const htmlFile of ['index.html', 'app.html']) {
  const html = await readFile(path.join(root, htmlFile), 'utf8');
  const refs = [...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)].map(match => match[1]);
  for (const ref of refs) {
    if (/^(?:https?:|mailto:|tel:|data:|javascript:|#|\/\/)/i.test(ref)) continue;
    const pathname = ref.split(/[?#]/, 1)[0];
    if (!pathname) continue;
    try { await access(path.join(root, pathname)); }
    catch { fail(`${htmlFile} references missing local asset: ${ref}`); }
  }
  const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const [, source] of inlineScripts) {
    const check = spawnSync(process.execPath, ['--check', '--input-type=commonjs'], { input: source, encoding: 'utf8' });
    if (check.status !== 0) fail(`${htmlFile} contains invalid inline JavaScript\n${check.stderr}`);
  }
}

const config = JSON.parse(await readFile(path.join(root, 'vercel.json'), 'utf8'));
if (config.outputDirectory !== '.') fail('Vercel outputDirectory must point to the static project root');
if (!appJS.includes('indexedDB.open(DB_NAME')) fail('IndexedDB persistence entry point was not found');
for (const requiredRoute of ["page === 'designs'", "page === 'design'", "page === 'collection'", "page === 'cart'", "page === 'wishlist'", "page === 'admin'", "page === 'about'", "page === 'story'", "page === 'contact'"]) {
  if (!appJS.includes(requiredRoute)) fail(`route handler is missing: ${requiredRoute}`);
}
if (process.exitCode) process.exit();
console.log('Build verification passed: page assets, JavaScript syntax, IndexedDB, navigation routes, and Vercel static output are valid.');
