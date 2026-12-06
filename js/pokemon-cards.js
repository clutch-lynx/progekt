// ============================================================
//  COLLECTOR'S HUB — pokemon-cards.js
// ============================================================

(function () {
  'use strict';

  const state = {
    q: '',
    type: 'all',
    rarity: 'all',
    sort: 'popular',
  };

  function getPokemonProducts() {
    return getAllProducts().filter(p => p.catKey === 'pokemon-cards');
  }

  function getEffectivePrice(p) {
    return p.discount ? Math.round(p.price * (1 - p.discount / 100)) : p.price;
  }

  function renderHeroShowcase() {
    const cards = getPokemonProducts().slice(0, 3);
    const wrap = document.getElementById('tcg-hero-cards');
    if (!wrap) return;
    wrap.innerHTML = cards.map(c => `
      <a href="product.html?id=${c.id}" class="tcg-mini-card" title="${c.name}">
        <img src="${c.images[0]}" alt="${c.name}">
      </a>
    `).join('');
  }

  function renderCards() {
    const q = state.q.trim().toLowerCase();
    let list = getPokemonProducts().filter(p => {
      if (state.type !== 'all') {
        const pType = p.tcgMeta && p.tcgMeta.type;
        if (pType !== state.type) return false;
      }
      if (state.rarity !== 'all') {
        const pRarity = (p.tcgMeta && p.tcgMeta.rarity) || (p.specs && p.specs.edition) || '';
        if (!pRarity.toLowerCase().includes(state.rarity.toLowerCase())) return false;
      }
      if (q) {
        const hay = [
          p.name,
          p.description,
          p.specs && p.specs.collection,
          p.tcgMeta && p.tcgMeta.cardNumber,
          ...(p.tags || [])
        ].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === 'price-asc') list.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    else if (state.sort === 'price-desc') list.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    else if (state.sort === 'rating') list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    else list.sort((a, b) => (b.reviews || 0) - (a.reviews || 0));

    document.getElementById('tcg-count').innerHTML = `Знайдено карток Pokémon: <strong>${list.length}</strong>`;

    const grid = document.getElementById('tcg-grid');
    if (list.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <div class="empty-icon">🃏</div>
          <div class="empty-title">Карток за вашим запитом не знайдено</div>
          <div class="empty-desc">Спробуйте обрати іншу стихію або рідкісність</div>
          <button class="btn btn-gold" id="tcg-reset">Скинути фільтри</button>
        </div>
      `;
      document.getElementById('tcg-reset').addEventListener('click', () => {
        state.q = '';
        state.type = 'all';
        state.rarity = 'all';
        document.getElementById('tcg-search').value = '';
        document.getElementById('tcg-rarity').value = 'all';
        document.querySelectorAll('.tcg-pill').forEach(p => p.classList.toggle('active', p.dataset.type === 'all'));
        renderCards();
      });
      return;
    }

    grid.innerHTML = list.map((p, idx) => {
      const cardHtml = productCardHTML(p, idx);
      if (!p.tcgMeta) return cardHtml;
      const metaBadges = `
        <div class="tcg-card-meta">
          <span class="tcg-meta-tag">${p.tcgMeta.typeLabel}</span>
          <span class="tcg-meta-tag">${p.tcgMeta.rarity}</span>
          <span class="tcg-meta-tag">${p.tcgMeta.condition}</span>
        </div>
      `;
      return cardHtml
        .replace('class="product-card ', 'class="product-card holo-card ')
        .replace('<div class="product-rating">', metaBadges + '<div class="product-rating">');
    }).join('');

    initScrollAnim();
  }

  function init() {
    document.getElementById('nav-container').innerHTML = navHTML('pokemon-cards');
    document.getElementById('footer-container').innerHTML = footerHTML();

    renderHeroShowcase();
    renderCards();

    document.getElementById('tcg-search').addEventListener('input', e => {
      state.q = e.target.value;
      renderCards();
    });
    document.getElementById('tcg-rarity').addEventListener('change', e => {
      state.rarity = e.target.value;
      renderCards();
    });
    document.getElementById('tcg-sort').addEventListener('change', e => {
      state.sort = e.target.value;
      renderCards();
    });
    document.querySelectorAll('#tcg-type-pills .tcg-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('#tcg-type-pills .tcg-pill').forEach(x => x.classList.remove('active'));
        pill.classList.add('active');
        state.type = pill.dataset.type;
        renderCards();
      });
    });

    initTheme();
    updateCartBadge();
    updateFavBadge();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
