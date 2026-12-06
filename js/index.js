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
    grid.innerHTML = CATEGORIES.map(cat => {
      const href = cat.key === 'all'
        ? 'catalog.html'
        : cat.key === 'pokemon-cards'
          ? 'pokemon-cards.html'
          : 'catalog.html?cat=' + cat.key;
      return `
        <a href="${href}" class="category-card anim" data-cat="${cat.key}">
          <span class="category-icon">${cat.icon}</span>
          <span class="category-label">${cat.label}</span>
        </a>
      `;
    }).join('');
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
  }

  // ---- Featured Products (8 products, diverse categories) ----
  function getFeaturedProducts(all) {
    const catKeys = ['funko', 'anime', 'pokemon-cards', 'marvel', 'dc', 'lego', 'gaming', 'statues'];
    const featured = [];
    catKeys.forEach(key => {
      const catProducts = all.filter(p => p.catKey === key && p.stock > 0);
      if (catProducts.length) {
        const best = catProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];
        featured.push(best);
      }
    });
    if (featured.length < 8) {
      all.filter(p => !featured.find(f => f.id === p.id) && p.stock > 0)
        .sort((a, b) => (b.rating || 0) - (a.rating || 0))
        .slice(0, 8 - featured.length)
        .forEach(p => featured.push(p));
    }
    return featured.slice(0, 8);
  }

  // ---- "You May Also Like" ----
  function getAlsoLike(all) {
    const pool = all.filter(p => p.stock > 0 && (p.rating || 0) >= 4.5);
    return pool.slice().sort(() => Math.random() - 0.5).slice(0, 8);
  }

  // ---- Countdown Timer (7 days from now) ----
  function initCountdown() {
    const target = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    startCountdown(target.toISOString(), '#countdown-timer');
  }

  // ---- Init Page ----
  function init() {
    const all = getAllProducts();
    createParticles();
    renderCategories();

    renderProducts('featured-grid', getFeaturedProducts(all));
    renderProducts('pokemon-grid', all.filter(p => p.catKey === 'pokemon-cards' && !p.isSoon), 4);
    renderProducts('new-grid', all.filter(p => p.isNew && !p.isSoon), 8);
    renderProducts('limited-grid', all.filter(p => p.isLimited && !p.isSoon), 8);
    renderProducts('rare-grid', all.filter(p => p.isRare && !p.isSoon), 8);
    renderProducts('sale-grid', all.filter(p => p.discount > 0 && !p.isSoon), 8);
    renderProducts('soon-grid', all.filter(p => p.isSoon));
    renderProducts('also-like-grid', getAlsoLike(all));

    initCountdown();
    initScrollAnim();
    initTheme();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
