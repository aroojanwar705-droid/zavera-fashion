// ZAVÉRA storefront and design studio. Designs and uploaded images stay in this browser's IndexedDB.
(() => {
  'use strict';

  const DB_NAME = 'zavera-studio';
  const DB_VERSION = 1;
  const CATEGORIES = ['Casual shirts', 'Formal shirts', 'Oversized shirts', 'Custom shirts'];
  const categorySlugs = { casual: 'Casual shirts', formal: 'Formal shirts', oversized: 'Oversized shirts', custom: 'Custom shirts' };
  const app = document.querySelector('#app');
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = value => new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(Number(value) || 0);
  const uid = () => `zv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const readList = key => { try { const value = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(value) ? value : []; } catch { return []; } };
  const writeList = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const cart = () => readList('zavera-cart');
  const wishlist = () => readList('zavera-wishlist');
  let db;
  let previewURLs = [];

  const request = req => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains('products')) database.createObjectStore('products', { keyPath: 'id' });
        if (!database.objectStoreNames.contains('images')) database.createObjectStore('images', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  const allProducts = () => request(db.transaction('products', 'readonly').objectStore('products').getAll());
  const getProduct = id => request(db.transaction('products', 'readonly').objectStore('products').get(id));
  const saveProduct = product => request(db.transaction('products', 'readwrite').objectStore('products').put(product));
  const deleteProduct = id => request(db.transaction('products', 'readwrite').objectStore('products').delete(id));
  const saveImage = (blob, name = '') => { const image = { id: uid(), blob, name }; return request(db.transaction('images', 'readwrite').objectStore('images').put(image)).then(() => image.id); };
  const getImage = id => id ? request(db.transaction('images', 'readonly').objectStore('images').get(id)) : Promise.resolve(null);
  const deleteImage = id => id ? request(db.transaction('images', 'readwrite').objectStore('images').delete(id)) : Promise.resolve();
  async function imageSource(product) {
    if (product?.images?.length) {
      const item = await getImage(product.images[0]);
      if (item?.blob) return URL.createObjectURL(item.blob);
    }
    return product?.cover || '';
  }
  function toast(message) {
    const node = document.querySelector('.toast');
    if (!node) return;
    node.textContent = message;
    node.classList.add('visible');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => node.classList.remove('visible'), 2600);
  }
  function updateCounts() {
    const count = cart().reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    document.querySelectorAll('.app-cart-count,.bag-count').forEach(node => { node.textContent = count; });
  }
  async function addCart(productId) {
    const items = cart();
    const match = items.find(row => row.id === productId);
    if (match) match.qty = (Number(match.qty) || 1) + 1;
    else items.push({ id: productId, qty: 1 });
    writeList('zavera-cart', items);
    updateCounts();
    toast('Added to your shopping bag.');
  }
  function toggleWishlist(productId) {
    const saved = wishlist();
    const alreadySaved = saved.includes(productId);
    writeList('zavera-wishlist', alreadySaved ? saved.filter(id => id !== productId) : [...saved, productId]);
    toast(alreadySaved ? 'Removed from your wishlist.' : 'Saved to your wishlist.');
    if (app && route()[0] === 'wishlist') renderWishlist();
  }
  function route() { return (location.hash.replace(/^#\/?/, '') || 'designs').split('/').map(part => { try { return decodeURIComponent(part); } catch { return part; } }); }
  function pageHeader(eyebrow, title, copy = '') { return `<header class="page-heading"><p class="eyebrow">${escapeHTML(eyebrow)}</p><h1>${escapeHTML(title)}</h1>${copy ? `<p>${escapeHTML(copy)}</p>` : ''}</header>`; }
  function productKind(product) { return product.ownerDesign ? 'Your design' : 'Sample concept · not a ZAVÉRA product'; }
  async function productCard(product, { studio = true } = {}) {
    const src = await imageSource(product);
    const safeName = escapeHTML(product.name);
    const sample = !product.ownerDesign;
    return `<article class="product-card ${sample ? 'sample-product' : 'owner-product'}">
      <a class="product-image-wrap" href="#/product/${encodeURIComponent(product.id)}" aria-label="View ${safeName}">
        ${src ? `<img class="product-image" src="${escapeHTML(src)}" alt="${safeName}${sample ? ' — sample concept' : ' — your uploaded design'}" loading="lazy">` : '<span class="empty-symbol" aria-hidden="true">Z</span>'}
        <span class="product-label">${sample ? 'Editorial sample' : 'Your design'}${product.published ? ' · Published' : ''}</span>
      </a>
      <div class="product-meta"><div><p>${safeName}</p><p class="product-type">${escapeHTML(product.category || 'Uncategorised')} · ${product.ownerDesign ? 'Your upload' : 'Sample reference'}</p></div><span>${money(product.price)}</span></div>
      <div class="card-actions">${studio ? `<a class="button-outline" href="#/product/${encodeURIComponent(product.id)}">Preview</a>` : ''}<button class="button-dark" type="button" data-action="add-cart" data-id="${escapeHTML(product.id)}">Add to bag</button><button class="button-outline" type="button" data-action="wishlist" data-id="${escapeHTML(product.id)}" aria-label="Save ${safeName} to wishlist">♡</button>${studio && product.ownerDesign ? `<a class="button-outline" href="#/design/${encodeURIComponent(product.id)}">Edit</a>` : ''}</div>
    </article>`;
  }
  async function productGrid(products, options) {
    const cards = await Promise.all(products.map(product => productCard(product, options)));
    return `<div class="product-grid">${cards.join('') || '<p class="empty-state">No pieces here yet. Create a design to begin your collection.</p>'}</div>`;
  }
  function navCollectionLinks(active = '') {
    return `<nav class="collection-tabs" aria-label="Product collections">${Object.entries(categorySlugs).map(([slug, name]) => `<a class="${active === slug ? 'selected' : ''}" href="#/collection/${slug}">${escapeHTML(name)}</a>`).join('')}</nav>`;
  }

  async function render() {
    if (!app) return;
    const [page, arg] = route();
    app.innerHTML = '<div class="loading-state">Opening the studio…</div>';
    try {
      if (page === 'designs' || page === '') return await renderDesigns();
      if (page === 'design' && (arg === 'new' || arg === '')) return await renderEditor();
      if (page === 'design' && arg) return await renderEditor(arg);
      if (page === 'collection') return await renderCollection(arg || 'casual');
      if (page === 'product') return await renderDetail(arg);
      if (page === 'cart') return await renderCart();
      if (page === 'wishlist') return await renderWishlist();
      if (page === 'admin') return await renderAdmin();
      if (['about', 'story', 'contact'].includes(page)) return renderInfo(page);
      app.innerHTML = `<section class="empty-panel"><h2>Page not found</h2><p>Choose a collection or return to your studio.</p><a class="button-dark" href="#/designs">My designs</a></section>`;
    } catch (error) {
      console.error('ZAVÉRA page rendering error:', error);
      app.innerHTML = `<section class="empty-panel"><h2>We couldn’t open this page</h2><p>${escapeHTML(error.message || 'Please try again.')}</p><a href="#/designs">Return to My designs</a></section>`;
    }
  }
  async function renderDesigns() {
    const designs = (await allProducts()).filter(product => product.ownerDesign);
    app.innerHTML = `${pageHeader('Your private workspace', 'My designs', 'Your saved clothing designs, ready to refine, preview and publish.')}
      <div class="toolbar"><span>${designs.length} saved ${designs.length === 1 ? 'design' : 'designs'}</span><a class="button-dark" href="#/design/new">＋ Create a design</a></div>
      ${designs.length ? await productGrid(designs) : `<section class="empty-panel"><span class="empty-symbol" aria-hidden="true">✳</span><h2>Your studio begins here.</h2><p>Upload your own garment imagery to build a personal collection. Sample references are kept separate from your designs.</p><a class="button-dark" href="#/design/new">Create your first design</a></section>`}`;
  }
  function optionsForCategory(current = '') {
    const values = [...new Set([...CATEGORIES, ...readList('zavera-collections')])];
    if (current && !values.includes(current)) values.push(current);
    return values.map(name => `<option value="${escapeHTML(name)}" ${current === name ? 'selected' : ''}>${escapeHTML(name)}</option>`).join('');
  }
  async function renderEditor(productId) {
    const existing = productId ? await getProduct(productId) : null;
    if (productId && !existing) { app.innerHTML = '<p class="empty-state">Design not found. <a href="#/designs">Return to My designs</a></p>'; return; }
    if (existing && !existing.ownerDesign) { app.innerHTML = '<p class="empty-state">Sample concepts cannot be edited as personal designs. Create a new design with your own images.</p>'; return; }
    const p = existing || { name: '', description: '', category: CATEGORIES[0], price: '', collection: '', published: false, images: [] };
    app.innerHTML = `${pageHeader('Design studio', existing ? 'Refine your design' : 'Create a design', 'Upload your own garment images, set the details and keep the design private until you choose to publish it.')}
      <form class="editor-form" id="design-form" data-id="${escapeHTML(existing?.id || '')}">
        <div class="form-column">
          <label class="field-label">Product name<input name="name" required maxlength="90" value="${escapeHTML(p.name)}" placeholder="e.g. The Sculpted Linen Shirt"></label>
          <label class="field-label">Description<textarea name="description" rows="4" maxlength="1200" placeholder="Describe the silhouette, materials and details">${escapeHTML(p.description)}</textarea></label>
          <div class="field-pair"><label class="field-label">Category<select name="category" required>${optionsForCategory(p.category)}</select></label><label class="field-label">Price (PKR)<input name="price" type="number" min="0" step="1" required value="${escapeHTML(p.price ?? '')}" placeholder="0"></label></div>
          <label class="field-label">Collection<input name="collection" maxlength="80" value="${escapeHTML(p.collection || '')}" placeholder="e.g. Autumn essentials"><span class="field-help">Use a collection name to organise your designs. Categories remain available in the shop navigation.</span></label>
          <label class="field-label">Design photos<input name="photos" type="file" accept="image/*" capture="environment" ${existing ? '' : 'required'} multiple><span class="field-help">Select photos from Android or desktop. Up to 12 images, 12 MB each. Your uploads stay on this device.</span></label>
          <div class="upload-preview" id="upload-preview" aria-live="polite"></div>
          <label class="check-field"><input name="published" type="checkbox" ${p.published ? 'checked' : ''}> Publish this design in its matching collection</label>
          <p class="field-help">Unpublished designs remain private in My designs. Your own uploaded images are required before saving.</p>
          <div class="editor-actions"><button class="button-dark" type="submit">${existing ? 'Save changes' : 'Save design'}</button><a class="button-outline" href="#/designs">Cancel</a>${existing ? '<button class="danger-button" type="button" data-action="delete" data-id="' + escapeHTML(existing.id) + '">Delete design</button>' : ''}</div>
          <p class="field-help" id="form-message" role="status"></p>
        </div>
        <aside class="editor-aside"><p class="eyebrow">Live preview</p><div id="design-live-preview"><span class="empty-symbol">✳</span><h2>${escapeHTML(p.name || 'Your design')}</h2><p>${escapeHTML(p.description || 'Add details and photos to preview your piece.')}</p><span>${escapeHTML(p.category)} · ${p.price ? money(p.price) : 'Price pending'}</span><p>${p.published ? 'Published to collection' : 'Private draft'}</p></div></aside>
      </form>`;
    bindEditorPreview(existing);
  }
  function bindEditorPreview(existing) {
    const form = document.querySelector('#design-form');
    const preview = document.querySelector('#design-live-preview');
    const previewImages = document.querySelector('#upload-preview');
    const refresh = () => {
      const data = new FormData(form);
      const name = data.get('name') || 'Your design';
      const category = data.get('category') || CATEGORIES[0];
      const amount = data.get('price');
      preview.innerHTML = `${previewURLs.length ? `<img src="${previewURLs[0]}" alt="Preview of your uploaded design" style="width:100%;aspect-ratio:4/5;object-fit:cover;margin-bottom:16px">` : ''}<span class="empty-symbol">${previewURLs.length ? '' : '✳'}</span><h2>${escapeHTML(name)}</h2><p>${escapeHTML(data.get('description') || 'Add details and photos to preview your piece.')}</p><span>${escapeHTML(category)} · ${amount ? money(amount) : 'Price pending'}</span><p>${data.get('published') ? 'Ready to publish' : 'Private draft'}</p>`;
    };
    form.addEventListener('input', refresh);
    form.addEventListener('change', async event => {
      if (event.target.name === 'photos') {
        previewURLs.forEach(URL.revokeObjectURL); previewURLs = [];
        const files = Array.from(event.target.files || []);
        if (files.length > 12) { toast('Choose up to 12 images at a time.'); event.target.value = ''; }
        else if (files.some(file => !file.type.startsWith('image/') || file.size > 12 * 1024 * 1024)) { toast('Choose image files up to 12 MB each.'); event.target.value = ''; }
        else previewURLs = files.map(file => URL.createObjectURL(file));
        previewImages.innerHTML = previewURLs.map((url, i) => `<figure><img src="${url}" alt="Design photo preview ${i + 1}"></figure>`).join('');
      }
      refresh();
    });
    refresh();
  }
  async function renderCollection(slug) {
    const category = categorySlugs[slug] || [...CATEGORIES, ...readList('zavera-collections')].find(item => item.toLowerCase().replace(/\s+/g, '-') === slug);
    if (!category) { app.innerHTML = `<section class="empty-panel"><h2>Collection not found</h2>${navCollectionLinks()}<a href="#/designs">My designs</a></section>`; return; }
    const products = (await allProducts()).filter(product => product.published && product.category === category);
    app.innerHTML = `${pageHeader('ZAVÉRA collections', category, 'Discover published pieces in this collection. Sample concepts are labelled and kept distinct from your own uploads.')}${navCollectionLinks(slug)}${await productGrid(products)}`;
  }
  async function renderDetail(productId) {
    const p = await getProduct(productId);
    if (!p) { app.innerHTML = '<section class="empty-panel"><h2>Piece not found</h2><a href="#/collection/casual">Return to collections</a></section>'; return; }
    const image = await imageSource(p);
    const isOwner = Boolean(p.ownerDesign);
    app.innerHTML = `<a class="back-link" href="${isOwner ? '#/designs' : `#/collection/${categorySlug(p.category)}`}">← ${isOwner ? 'Back to My designs' : 'Back to collection'}</a>
      <section class="detail-layout"><div class="detail-gallery">${image ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(p.name)}" loading="lazy">` : '<div class="empty-panel">No image uploaded</div>'}</div>
      <div class="detail-copy"><p class="eyebrow">${isOwner ? 'Your design' : 'Editorial sample concept — not a ZAVÉRA product'}</p><h1>${escapeHTML(p.name)}</h1><p class="detail-price">${money(p.price)}</p><p class="detail-description">${escapeHTML(p.description || 'No description added yet.')}</p><p class="fabric-note">Collection: ${escapeHTML(p.collection || p.category || 'Unassigned')}</p>
      ${isOwner ? `<p class="integration-hint">${p.published ? 'Published in ' + escapeHTML(p.category) + '.' : 'Private draft — only visible in My designs.'}</p><a class="button-outline wide-button" href="#/design/${encodeURIComponent(p.id)}">Edit this design</a>` : '<p class="integration-hint">Sample image for layout reference only. This is not an available ZAVÉRA product.</p>'}
      <button class="button-dark wide-button" type="button" data-action="add-cart" data-id="${escapeHTML(p.id)}">Add to shopping bag</button><button class="button-outline wide-button" type="button" data-action="wishlist" data-id="${escapeHTML(p.id)}">♡ Save to wishlist</button></div></section>`;
  }
  function categorySlug(category = '') { return Object.entries(categorySlugs).find(([, name]) => name === category)?.[0] || 'casual'; }
  async function renderCart() {
    const entries = cart();
    const rows = await Promise.all(entries.map(async entry => ({ entry, product: await getProduct(entry.id) })));
    const valid = rows.filter(row => row.product);
    if (valid.length !== entries.length) writeList('zavera-cart', valid.map(row => row.entry));
    const subtotal = valid.reduce((sum, row) => sum + (Number(row.product.price) || 0) * (Number(row.entry.qty) || 1), 0);
    const lines = await Promise.all(valid.map(async ({ entry, product }) => {
      const src = await imageSource(product);
      return `<article class="cart-line">${src ? `<img src="${escapeHTML(src)}" alt="${escapeHTML(product.name)}">` : ''}<div class="cart-line-info"><strong>${escapeHTML(product.name)}</strong><span>${product.ownerDesign ? 'Your design' : 'Sample concept'}</span><label>Qty <input type="number" min="1" max="99" value="${Math.max(1, Number(entry.qty) || 1)}" data-cart-qty="${escapeHTML(product.id)}"></label><button class="text-action" type="button" data-action="remove-cart" data-id="${escapeHTML(product.id)}">Remove</button></div><strong>${money((Number(product.price) || 0) * (Number(entry.qty) || 1))}</strong></article>`;
    }));
    app.innerHTML = `${pageHeader('Your selection', 'Shopping bag', 'Review saved pieces and quantities.')}${valid.length ? `<div class="cart-layout"><div>${lines.join('')}</div><aside class="cart-summary"><h2>Summary</h2><div><span>Subtotal</span><strong>${money(subtotal)}</strong></div><p>Shipping and final details are confirmed directly with the studio.</p><a class="button-dark wide-button" href="${whatsappURL(valid, subtotal)}" target="_blank" rel="noreferrer">Enquire via WhatsApp</a></aside></div>` : '<section class="empty-panel"><h2>Your bag is taking a pause.</h2><p>Explore a collection or continue creating in your studio.</p><a class="button-dark" href="#/collection/casual">Explore collections</a></section>'}`;
    updateCounts();
  }
  function whatsappURL(rows, total) {
    let settings = {}; try { settings = JSON.parse(localStorage.getItem('zavera-settings') || '{}'); } catch { /* use no configured number */ }
    const phone = String(settings.whatsapp || '').replace(/\D/g, '');
    const items = rows.map(({ entry, product }) => `${product.name} × ${entry.qty} — ${money((Number(product.price) || 0) * entry.qty)}`).join('\n');
    const text = encodeURIComponent(`Hello ZAVÉRA, I would like to enquire about:\n${items}\nSubtotal: ${money(total)}`);
    return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
  }
  async function renderWishlist() {
    const products = (await Promise.all(wishlist().map(getProduct))).filter(Boolean);
    app.innerHTML = `${pageHeader('Saved for later', 'Your wishlist', 'Pieces and designs you have saved on this device.')}${await productGrid(products)}`;
  }
  async function renderAdmin() {
    const products = await allProducts();
    const designs = products.filter(product => product.ownerDesign);
    const published = designs.filter(product => product.published);
    const collections = [...new Set([...CATEGORIES, ...readList('zavera-collections')])];
    app.innerHTML = `${pageHeader('Studio management', 'Admin', 'Manage your own designs and organise the collections that appear in your studio.')}
      <div class="admin-grid"><article class="admin-tile"><strong>${designs.length}</strong><span>Your saved designs</span></article><article class="admin-tile"><strong>${published.length}</strong><span>Published designs</span></article><article class="admin-tile"><strong>${collections.length}</strong><span>Collections</span></article></div>
      <div class="toolbar"><h2>Your product catalogue</h2><a class="button-dark" href="#/design/new">＋ Add product</a></div>
      ${designs.length ? await productGrid(designs) : '<p class="empty-state">No personal products yet. Sample concepts are not included in your product catalogue.</p>'}
      <section class="settings-panel"><h2>Collection management</h2><p>Organise designs with a collection name in the editor. Category collections are navigable in the sidebar; your added collections are available for assignment.</p><form id="collection-form" class="field-pair"><label class="field-label">New collection<input name="collection" required maxlength="60" placeholder="Collection name"></label><button class="button-outline" type="submit">Add collection</button></form><div class="collection-tabs">${collections.map(name => `<span class="button-outline">${escapeHTML(name)}</span>`).join('')}</div></section>
      <section class="settings-panel"><h2>Data and privacy</h2><p>Designs and image uploads are stored in this browser on this device. Use the export/import controls to keep a backup or move designs to another browser.</p><div class="editor-actions"><button class="button-outline" type="button" data-action="export">Export studio backup</button><label class="button-outline import-label">Import backup<input id="backup-file" type="file" accept="application/json"></label></div></section>`;
  }
  function renderInfo(page) {
    const pages = {
      about: ['The house', 'About ZAVÉRA', 'A quieter expression of luxury.', 'ZAVÉRA is an independent fashion house devoted to enduring form, thoughtful materials and pieces that feel personal. Our approach is considered, our silhouettes modern, and our point of view rooted in lasting design.'],
      story: ['Our point of view', 'Brand story', 'Wear what remains.', 'We believe the most meaningful wardrobe is built slowly. ZAVÉRA began with a simple idea: clothing should feel as considered as the life it accompanies. We create with restraint, care and an eye for the details that reveal themselves over time.'],
      contact: ['We would love to hear from you', 'Contact the studio', 'A note, a question, a considered idea.', 'Send the studio a message and we will be in touch. For product enquiries, include the design name and any details that will help us assist you.']
    };
    const [eyebrow, title, lead, body] = pages[page];
    app.innerHTML = `${pageHeader(eyebrow, title, lead)}<section class="editorial-copy"><p>${escapeHTML(body)}</p>${page === 'contact' ? '<form id="contact-form"><label class="field-label">Your name<input name="name" required maxlength="100"></label><label class="field-label">Email address<input name="email" type="email" required></label><label class="field-label">Message<textarea name="message" rows="5" required maxlength="2000"></textarea></label><button class="button-dark" type="submit">Prepare message</button><p class="field-help">Your email app will open with the message ready to send.</p></form>' : `<p>Discover the current <a class="text-link" href="#/collection/casual">collections</a> or visit <a class="text-link" href="#/designs">My designs</a> in the studio.</p>`}</section>`;
  }

  async function compressImage(file) {
    if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image.`);
    if (file.size > 12 * 1024 * 1024) throw new Error(`${file.name} exceeds 12 MB.`);
    if (file.type === 'image/gif' || !/^image\/(jpeg|png|webp)$/i.test(file.type) || file.size < 900 * 1024) return file;
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas'); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close?.();
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .84));
      return blob || file;
    } catch { return file; }
  }
  async function submitDesign(form) {
    const data = new FormData(form);
    const previous = form.dataset.id ? await getProduct(form.dataset.id) : null;
    const files = Array.from(form.querySelector('[name="photos"]').files || []);
    if (!previous && !files.length) throw new Error('Add at least one original design image before saving.');
    if (files.length > 12) throw new Error('Upload no more than 12 images at a time.');
    if (files.some(file => !file.type.startsWith('image/') || file.size > 12 * 1024 * 1024)) throw new Error('Use image files no larger than 12 MB each.');
    const uploaded = [];
    for (const file of files) uploaded.push(await saveImage(await compressImage(file), file.name));
    const product = {
      ...(previous || {}), id: previous?.id || uid(), ownerDesign: true,
      name: String(data.get('name') || '').trim(), description: String(data.get('description') || '').trim(),
      category: String(data.get('category') || CATEGORIES[0]), price: Math.max(0, Number(data.get('price')) || 0),
      collection: String(data.get('collection') || '').trim(), images: uploaded.length ? [...(previous?.images || []), ...uploaded] : (previous?.images || []),
      published: data.has('published'), updatedAt: new Date().toISOString()
    };
    await saveProduct(product);
    previewURLs.forEach(URL.revokeObjectURL); previewURLs = [];
    toast('Your design has been saved.');
    location.hash = '#/designs';
  }
  async function removeProduct(id) {
    const product = await getProduct(id);
    if (!product) return;
    if (!product.ownerDesign) { toast('Sample concepts cannot be deleted from your studio.'); return; }
    if (!confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    for (const imageId of product.images || []) await deleteImage(imageId);
    await deleteProduct(id);
    writeList('zavera-wishlist', wishlist().filter(item => item !== id));
    writeList('zavera-cart', cart().filter(item => item.id !== id));
    toast('Design deleted.');
    location.hash = '#/designs';
  }
  async function exportBackup() {
    const products = (await allProducts()).filter(product => product.ownerDesign);
    const images = [];
    for (const product of products) for (const imageId of product.images || []) {
      const row = await getImage(imageId);
      if (row?.blob) images.push({ id: imageId, name: row.name || '', data: await blobAsDataURL(row.blob) });
    }
    download('zavera-studio-backup.json', JSON.stringify({ format: 'zavera-backup-v1', products, images }, null, 2), 'application/json');
  }
  const blobAsDataURL = blob => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob); });
  function download(name, text, type) { const a = document.createElement('a'); const url = URL.createObjectURL(new Blob([text], { type })); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  async function importBackup(file) {
    try {
      const payload = JSON.parse(await file.text());
      if (payload.format !== 'zavera-backup-v1' || !Array.isArray(payload.products)) throw new Error('This is not a ZAVÉRA studio backup.');
      const imageMap = new Map();
      for (const item of payload.images || []) {
        const response = await fetch(item.data); const blob = await response.blob();
        imageMap.set(item.id, await saveImage(blob, item.name));
      }
      for (const product of payload.products) await saveProduct({ ...product, images: (product.images || []).map(id => imageMap.get(id)).filter(Boolean) });
      toast('Studio backup imported.'); await renderAdmin();
    } catch (error) { toast(error.message || 'Could not import the backup.'); }
  }

  document.addEventListener('submit', async event => {
    if (event.target.id === 'design-form') {
      event.preventDefault(); const message = document.querySelector('#form-message');
      try { await submitDesign(event.target); } catch (error) { if (message) message.textContent = error.message; toast(error.message); }
    }
    if (event.target.id === 'collection-form') {
      event.preventDefault(); const data = new FormData(event.target); const name = String(data.get('collection') || '').trim();
      if (name) { const values = [...new Set([...readList('zavera-collections'), name])]; writeList('zavera-collections', values); toast('Collection added.'); await renderAdmin(); }
    }
    if (event.target.id === 'contact-form') {
      event.preventDefault(); const data = new FormData(event.target);
      const subject = encodeURIComponent(`ZAVÉRA enquiry from ${data.get('name')}`);
      const body = encodeURIComponent(`${data.get('message')}\n\n${data.get('name')} · ${data.get('email')}`);
      location.href = `mailto:hello@zavera.com?subject=${subject}&body=${body}`;
    }
  });
  document.addEventListener('change', async event => {
    if (event.target.matches('[data-cart-qty]')) {
      const items = cart(); const row = items.find(item => item.id === event.target.dataset.cartQty);
      if (row) { row.qty = Math.max(1, Math.min(99, Number(event.target.value) || 1)); writeList('zavera-cart', items); await renderCart(); }
    }
    if (event.target.id === 'backup-file' && event.target.files?.[0]) await importBackup(event.target.files[0]);
  });
  document.addEventListener('click', async event => {
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const id = action.dataset.id;
    if (action.dataset.action === 'add-cart') await addCart(id);
    if (action.dataset.action === 'wishlist') toggleWishlist(id);
    if (action.dataset.action === 'delete') await removeProduct(id);
    if (action.dataset.action === 'remove-cart') { writeList('zavera-cart', cart().filter(item => item.id !== id)); updateCounts(); await renderCart(); }
    if (action.dataset.action === 'export') await exportBackup();
  });
  window.addEventListener('hashchange', () => { if (app) render(); });

  async function initHome() {
    const grid = document.querySelector('#product-grid');
    if (!grid) return;
    const paint = async filter => {
      const all = (await allProducts()).filter(product => product.published);
      const shown = all.filter(product => filter === 'all' || (filter === 'clothing' ? product.category !== 'Accessories' : filter === 'accessories' ? product.category === 'Accessories' : false));
      grid.innerHTML = shown.length ? (await Promise.all(shown.map(product => productCard(product, { studio: false })))).join('') : '<p class="empty-state">No published designs yet. Visit the studio to add your original work.</p>';
      grid.classList.add('product-grid');
    };
    document.querySelector('.filter-row')?.addEventListener('click', event => {
      const button = event.target.closest('[data-filter]'); if (!button) return;
      document.querySelectorAll('.filter-button').forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); });
      paint(button.dataset.filter);
    });
    await paint('all');
  }
  async function start() {
    updateCounts();
    if (!('indexedDB' in window)) {
      if (app) app.innerHTML = '<p class="empty-state">This browser does not support local design storage. Try an up-to-date Chrome browser.</p>';
      return;
    }
    try { db = await openDB(); if (app) await render(); await initHome(); }
    catch (error) { console.error('ZAVÉRA studio storage error:', error); if (app) app.innerHTML = '<p class="empty-state">The studio could not open browser storage. Check available device storage and try again.</p>'; }
  }
  start();
})();
