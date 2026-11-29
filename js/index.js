// ============================================================
//  COLLECTOR'S HUB — index.js (Main Page Logic)
// ============================================================

(function () {
  'use strict';

  // ---- Inject Nav & Footer ----
  document.getElementById('nav-container').innerHTML = navHTML('home');
  document.getElementById('footer-container').innerHTML = footerHTML();

  // ---- Hero Particles ----
  function createParticles() {
    const container = document.getElementById('hero-particles');
    if (!container) return;
    for (let i = 0; i < 40; i++) {
      const span = document.createElement('span');
      span.style.left = Math.random() * 100 + '%';
      span.style.top = Math.random() * 100 + '%';
      span.style.width = (Math.random() * 3 + 1) + 'px';
      span.style.height = span.style.width;
      span.style.animationDelay = (Math.random() * 6) + 's';
      span.style.animationDuration = (Math.random() * 4 + 4) + 's';
      container.appendChild(span);
    }
  }

  // ---- Render Categories Grid ----
  function renderCategories() {
    const grid = document.getElementById('categories-grid');
    if (!grid) return;
    grid.innerHTML = CATEGORIES.map(cat => `
      <a href="${cat.key === 'all' ? 'catalog.html' : 'catalog.html?cat=' + cat.key}"
         class="category-card anim"
         data-cat="${cat.key}">
        <span class="category-icon">${cat.icon}</span>
        <span class="category-label">${cat.label}</span>
      </a>
    `).join('');
  }

  // ---- Render Products into a Grid ----
  function renderProducts(containerId, products, limit) {
    const grid = document.getElementById(containerId);
    if (!grid) return;
    const list = limit ? products.slice(0, limit) : products;
    if (list.length === 0) {
      grid.innerHTML = '<p style="color:var(--text2);text-align:center;padding:40px;grid-column:1/-1">Товарів не знайдено</p>';
      return;
    }
    grid.innerHTML = list.map((p, i) => productCardHTML(p, i)).join('');
    // Re-attach fav active states
    list.forEach(p => {
      const isFaved = isFav(p.id);
      document.querySelectorAll(`[data-fav="${p.id}"]`).forEach(btn => {
        btn.classList.toggle('active', isFaved);
        const svg = btn.querySelector('svg path');
        if (svg) svg.setAttribute('fill', isFaved ? '#e74c3c' : 'none');
      });
    });
  }

  // ---- Featured Products (8 products, diverse categories) ----
  function getFeaturedProducts() {
    const catKeys = ['funko', 'anime', 'marvel', 'dc', 'lego', 'gaming', 'films', 'statues'];
    const featured = [];
    catKeys.forEach(key => {
      const catProducts = PRODUCTS.filter(p => p.catKey === key && p.stock > 0);
      if (catProducts.length) {
        const best = catProducts.sort((a, b) => b.rating - a.rating)[0];
        featured.push(best);
      }
    });
    // Fill up to 8 from remaining popular products
    if (featured.length < 8) {
      PRODUCTS.filter(p => !featured.find(f => f.id === p.id) && p.stock > 0)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 8 - featured.length)
        .forEach(p => featured.push(p));
    }
    return featured.slice(0, 8);
  }

  // ---- "You May Also Like" (random mix from multiple categories) ----
  function getAlsoLike() {
    const pool = PRODUCTS.filter(p => p.stock > 0 && p.rating >= 4.5);
    // Shuffle
    const shuffled = pool.slice().sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 8);
  }

  // ---- Countdown Timer (7 days from now) ----
  function initCountdown() {
    const target = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    startCountdown(target.toISOString(), '#countdown-timer');
  }

  // ---- Init Page ----
  function init() {
    createParticles();
    renderCategories();

    // Featured
    renderProducts('featured-grid', getFeaturedProducts());

    // New arrivals
    const newProducts = PRODUCTS.filter(p => p.isNew && !p.isSoon);
    renderProducts('new-grid', newProducts, 8);

    // Limited editions
    const limitedProducts = PRODUCTS.filter(p => p.isLimited && !p.isSoon);
    renderProducts('limited-grid', limitedProducts, 8);

    // Rare finds
    const rareProducts = PRODUCTS.filter(p => p.isRare && !p.isSoon);
    renderProducts('rare-grid', rareProducts, 8);

    // Sale products
    const saleProducts = PRODUCTS.filter(p => p.discount > 0 && !p.isSoon);
    renderProducts('sale-grid', saleProducts, 8);

    // Coming soon
    const soonProducts = PRODUCTS.filter(p => p.isSoon);
    renderProducts('soon-grid', soonProducts);

    // Also like
    renderProducts('also-like-grid', getAlsoLike());

    // Countdown
    initCountdown();

    // Re-run scroll animations for newly injected elements
    initScrollAnim();
  }

  // Run after DOM ready (data.js DOMContentLoaded already fires initScrollAnim/initTheme/etc.
  // We hook into DOMContentLoaded too; if it already fired, run immediately)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
