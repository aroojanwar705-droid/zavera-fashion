const products = [
  { name: 'The Column Coat', type: 'Outerwear', category: 'clothing', price: '$680', label: 'New season', image: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=82', alt: 'Sculptural camel coat with a clean, elongated silhouette' },
  { name: 'Soft Structure Blazer', type: 'Tailoring', category: 'clothing', price: '$520', label: '', image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=82', alt: 'Relaxed tailored jacket in a warm neutral tone' },
  { name: 'The Everyday Tote', type: 'Leather goods', category: 'accessories', price: '$390', label: 'Studio favourite', image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=82', alt: 'Minimal leather handbag with understated detailing' },
  { name: 'Draped Silk Shirt', type: 'Ready-to-wear', category: 'clothing', price: '$340', label: '', image: 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=900&q=82', alt: 'Ivory silk blouse with soft draping' },
  { name: 'Sculpted Cuff', type: 'Jewellery', category: 'accessories', price: '$210', label: '', image: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=82', alt: 'Sculptural gold cuff bracelet' },
  { name: 'Wide-Leg Trouser', type: 'Ready-to-wear', category: 'clothing', price: '$380', label: 'Limited run', image: 'https://images.unsplash.com/photo-1506629905607-d9dd0a8e2c47?auto=format&fit=crop&w=900&q=82', alt: 'Fluid tailored trousers in a muted natural shade' }
];

const grid = document.querySelector('#product-grid');
const bagButton = document.querySelector('.bag-button');
const toast = document.querySelector('.toast');
let bagCount = 0;
let toastTimer;

function renderProducts(filter = 'all') {
  const visible = products.filter(product => filter === 'all' || product.category === filter);
  grid.innerHTML = visible.map(product => `
    <article class="product-card">
      <div class="product-image-wrap">
        <img class="product-image" src="${product.image}" alt="${product.alt}" loading="lazy">
        ${product.label ? `<span class="product-label">${product.label}</span>` : ''}
        <button class="quick-add" type="button" data-product="${product.name}" aria-label="Add ${product.name} to bag">+</button>
      </div>
      <div class="product-meta"><div><p>${product.name}</p><p class="product-type">${product.type}</p></div><span>${product.price}</span></div>
    </article>`).join('');
}

function announce(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2400);
}

renderProducts();
document.querySelector('.filter-row').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  document.querySelectorAll('.filter-button').forEach(item => {
    const active = item === button;
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', String(active));
  });
  renderProducts(button.dataset.filter);
});

grid.addEventListener('click', event => {
  const button = event.target.closest('.quick-add');
  if (!button) return;
  bagCount += 1;
  document.querySelector('.bag-count').textContent = String(bagCount);
  bagButton.setAttribute('aria-label', `Shopping bag, ${bagCount} ${bagCount === 1 ? 'item' : 'items'}`);
  announce(`${button.dataset.product} added to your bag`);
});

const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
menuToggle.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
});
nav.addEventListener('click', event => {
  if (!event.target.closest('a')) return;
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Open menu');
});

document.querySelector('#newsletter-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = document.querySelector('#email');
  if (!input.checkValidity()) {
    input.reportValidity();
    return;
  }
  document.querySelector('.form-message').textContent = 'Thank you for joining us. Look out for a note from the studio.';
  input.value = '';
});
