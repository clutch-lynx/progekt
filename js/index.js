// ============================================================
//  COLLECTOR'S HUB — index.js (Main Page Logic)
// ============================================================

(function () {
  'use strict';

  // ---- Inject Nav & Footer ----
  document.getElementById('nav-container').innerHTML = navHTML('home');
  document.getElementById('footer-container').innerHTML = footerHTML();

  // ---- Hero Spotlight Stage ----
  const HERO_SPOTLIGHTS = [
    {
      id: 9,
      img: 'images/hero-showcase.jpg',
      badge: 'Hot Toys · 1/6 Scale',
      title: 'Iron Man MK85 Diecast',
      sub: 'Avengers: Endgame · Музейна серія',
      price: '18 500 ₴',
      thumbLabel: 'Iron Man',
    },
    {
      id: 1,
      img: 'images/prod-1-1.jpg',
      badge: 'Funko POP! · Marvel',
      title: 'Spider-Man No Way Home',
      sub: 'Офіційна вінілова фігурка · -15%',
      price: '757 ₴',
      thumbLabel: 'Spider-Man',
    },
    {
      id: 5,
      img: 'images/prod-5-1.jpg',
      badge: 'MegaHouse · GEM Series',
      title: 'Goku Ultra Instinct',
      sub: 'Dragon Ball Super · Рідкісне видання',
      price: '4 500 ₴',
      thumbLabel: 'Goku UI',
    },
    {
      id: 13,
      img: 'images/prod-13-1.jpg',
      badge: 'Hot Toys · DC Comics',
      title: 'Batman 1989 Collector',
      sub: 'Michael Keaton Edition · 1/6 Scale',
      price: '15 800 ₴',
      thumbLabel: 'Batman',
    },
  ];

  function initHeroSpotlight() {
    const thumbsWrap = document.getElementById('hero-thumbs');
    const stageImg = document.getElementById('hero-stage-img');
    const stageBadge = document.getElementById('hero-stage-badge');
    const stageTitle = document.getElementById('hero-stage-title');
    const stageSub = document.getElementById('hero-stage-sub');
    const stagePrice = document.getElementById('hero-stage-price');
    const stageLink = document.getElementById('hero-stage-link');
    if (!thumbsWrap || !stageImg) return;

    function selectSpotlight(idx) {
      const s = HERO_SPOTLIGHTS[idx];
      if (!s) return;
      stageImg.style.opacity = '0.25';
      setTimeout(() => {
        stageImg.src = s.img;
        stageImg.alt = s.title;
        stageImg.onerror = () => { stageImg.onerror = null; stageImg.src = `images/prod-${s.id}-1.svg`; };
        stageImg.style.opacity = '1';
      }, 140);
      stageBadge.textContent = s.badge;
      stageTitle.textContent = s.title;
      stageSub.textContent = s.sub;
      stagePrice.textContent = s.price;
      stageLink.href = `product.html?id=${s.id}`;
      thumbsWrap.querySelectorAll('.hero-thumb-btn').forEach((btn, i) => {
        btn.classList.toggle('active', i === idx);
      });
    }

    thumbsWrap.innerHTML = HERO_SPOTLIGHTS.map((s, idx) => `
      <button type="button" class="hero-thumb-btn ${idx === 0 ? 'active' : ''}" data-spot="${idx}">
        <img src="${s.img}" alt="${s.thumbLabel}" onerror="this.onerror=null;this.src='images/prod-${s.id}-1.svg'">
        <span>${s.thumbLabel}</span>
      </button>
    `).join('');

    thumbsWrap.querySelectorAll('.hero-thumb-btn').forEach(btn => {
      btn.addEventListener('click', () => selectSpotlight(Number(btn.dataset.spot)));
    });

    selectSpotlight(0);
  }

  // ---- Hero Particles ----
  function createParticles() {
    const container = document.getElementById('hero-particles');
    if (!container) return;
    for (let i = 0; i < 36; i++) {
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
    const catKeys = ['funko', 'anime', 'pokemon-cards', 'marvel', 'dc', 'lego', 'gaming', 'cars'];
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
    initHeroSpotlight();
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
