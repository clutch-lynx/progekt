// ============================================================
//  COLLECTOR'S HUB — catalog.js
// ============================================================

(function () {
  'use strict';

  const PER_PAGE = 12;

  const state = {
    q: '',
    cat: 'all',
    minPrice: '',
    maxPrice: '',
    inStock: false,
    limited: false,
    rare: false,
    sale: false,
    isNew: false,
    soon: false,
    sort: 'popular',
    view: 'grid',
    page: 1,
  };

  function getEffectivePrice(p) {
    return p.discount ? Math.round(p.price * (1 - p.discount / 100)) : p.price;
  }

  function readUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q') || params.get('search') || '';
    const cat = params.get('cat') || 'all';
    const filter = params.get('filter') || '';

    state.q = q;
    state.cat = CATEGORIES.some(c => c.key === cat) ? cat : 'all';

    if (filter === 'limited') state.limited = true;
    if (filter === 'rare') state.rare = true;
    if (filter === 'sale') state.sale = true;
    if (filter === 'new') state.isNew = true;
    if (filter === 'soon') state.soon = true;
  }

  function renderCategoryFilters() {
    const wrap = document.getElementById('category-radios');
    const all = getAllProducts();
    wrap.innerHTML = CATEGORIES.map(c => {
      const count = c.key === 'all' ? all.length : all.filter(p => p.catKey === c.key).length;
      return `
        <label class="filter-check" style="justify-content:space-between;">
          <span style="display:flex;align-items:center;gap:10px;">
            <input type="radio" name="cat-filter" value="${c.key}" ${state.cat === c.key ? 'checked' : ''} style="accent-color:var(--gold);">
            <span>${c.icon} ${c.label}</span>
          </span>
          <span style="font-size:0.75rem;color:var(--gray);">${count}</span>
        </label>
      `;
    }).join('');

    wrap.querySelectorAll('input[name="cat-filter"]').forEach(radio => {
      radio.addEventListener('change', () => {
        state.cat = radio.value;
        state.page = 1;
        applyAndRender();
      });
    });
  }

  function syncControlsFromState() {
    document.getElementById('filter-search').value = state.q;
    document.getElementById('price-min').value = state.minPrice;
    document.getElementById('price-max').value = state.maxPrice;
    document.getElementById('price-slider').value = state.maxPrice !== '' ? state.maxPrice : 35000;
    document.getElementById('chk-instock').checked = state.inStock;
    document.getElementById('chk-limited').checked = state.limited;
    document.getElementById('chk-rare').checked = state.rare;
    document.getElementById('chk-sale').checked = state.sale;
    document.getElementById('chk-new').checked = state.isNew;
    document.getElementById('chk-soon').checked = state.soon;
    document.getElementById('sort-select').value = state.sort;
    renderCategoryFilters();
  }

  function filterProducts() {
    const q = state.q.trim().toLowerCase();
    const minP = state.minPrice !== '' ? Number(state.minPrice) : null;
    const maxP = state.maxPrice !== '' ? Number(state.maxPrice) : null;

    return getAllProducts().filter(p => {
      if (state.cat !== 'all' && p.catKey !== state.cat) return false;
      if (q) {
        const hay = [
          p.name,
          p.category,
          p.description,
          p.specs && p.specs.brand,
          p.specs && p.specs.collection,
          ...(p.tags || [])
        ].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const price = getEffectivePrice(p);
      if (minP !== null && price < minP) return false;
      if (maxP !== null && price > maxP) return false;
      if (state.inStock && (p.stock <= 0 || p.isSoon)) return false;
      if (state.limited && !p.isLimited) return false;
      if (state.rare && !p.isRare) return false;
      if (state.sale && !(p.discount > 0)) return false;
      if (state.isNew && !p.isNew) return false;
      if (state.soon && !p.isSoon) return false;
      return true;
    });
  }

  function sortProducts(list) {
    const arr = list.slice();
    switch (state.sort) {
      case 'price-asc':
        return arr.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
      case 'price-desc':
        return arr.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
      case 'newest':
        return arr.sort((a, b) => Number(b.isNew) - Number(a.isNew) || Number((b.specs && b.specs.year) || 0) - Number((a.specs && a.specs.year) || 0));
      case 'rating':
        return arr.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      case 'name':
        return arr.sort((a, b) => a.name.localeCompare(b.name));
      case 'popular':
      default:
        return arr.sort((a, b) => (b.reviews || 0) - (a.reviews || 0));
    }
  }

  function renderChips() {
    const chips = [];
    if (state.cat !== 'all') {
      const c = CATEGORIES.find(x => x.key === state.cat);
      chips.push({ label: `Категорія: ${c ? c.label : state.cat}`, clear: () => { state.cat = 'all'; } });
    }
    if (state.q) chips.push({ label: `Пошук: «${state.q}»`, clear: () => { state.q = ''; } });
    if (state.minPrice !== '') chips.push({ label: `Від ${state.minPrice} ₴`, clear: () => { state.minPrice = ''; } });
    if (state.maxPrice !== '') chips.push({ label: `До ${state.maxPrice} ₴`, clear: () => { state.maxPrice = ''; } });
    if (state.inStock) chips.push({ label: 'В наявності', clear: () => { state.inStock = false; } });
    if (state.limited) chips.push({ label: 'Лімітовані', clear: () => { state.limited = false; } });
    if (state.rare) chips.push({ label: 'Рідкісні', clear: () => { state.rare = false; } });
    if (state.sale) chips.push({ label: 'Зі знижкою', clear: () => { state.sale = false; } });
    if (state.isNew) chips.push({ label: 'Новинки', clear: () => { state.isNew = false; } });
    if (state.soon) chips.push({ label: 'Скоро в продажу', clear: () => { state.soon = false; } });

    const container = document.getElementById('active-chips');
    container.innerHTML = chips.map((ch, idx) => `
      <span class="filter-chip">${ch.label} <button type="button" data-chip-idx="${idx}" aria-label="Видалити">✕</button></span>
    `).join('');

    container.querySelectorAll('[data-chip-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        chips[Number(btn.dataset.chipIdx)].clear();
        state.page = 1;
        syncControlsFromState();
        applyAndRender();
      });
    });
  }

  function renderHeading() {
    const heading = document.getElementById('catalog-heading');
    const sub = document.getElementById('catalog-subheading');
    if (state.cat !== 'all') {
      const c = CATEGORIES.find(x => x.key === state.cat);
      heading.textContent = c ? `${c.icon} ${c.label}` : 'Каталог';
      sub.textContent = `Усі товари категорії «${c ? c.label : state.cat}»`;
    } else if (state.limited) {
      heading.textContent = '⏳ Лімітовані серії';
      sub.textContent = 'Ексклюзивні та нумеровані випуски з обмеженим тиражем';
    } else if (state.rare) {
      heading.textContent = '💎 Рідкісні колекційні предмети';
      sub.textContent = 'Унікальні раритети, які важко знайти у продажу';
    } else if (state.sale) {
      heading.textContent = '🔥 Акції та знижки';
      sub.textContent = 'Спеціальні пропозиції та знижки до 25%';
    } else if (state.q) {
      heading.textContent = `Результати пошуку: «${state.q}»`;
      sub.textContent = 'Пошук за назвою, брендом, колекцією та тегами';
    } else {
      heading.textContent = 'Каталог колекційних товарів';
      sub.textContent = 'Фігурки, статуетки, LEGO та картки Pokémon з усього світу';
    }
  }

  function renderPagination(totalPages) {
    const wrap = document.getElementById('catalog-pagination');
    if (totalPages <= 1) { wrap.innerHTML = ''; return; }
    let html = '';
    if (state.page > 1) html += `<button class="page-btn" data-page="${state.page - 1}">‹</button>`;
    for (let i = 1; i <= totalPages; i++) {
      html += `<button class="page-btn ${i === state.page ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    if (state.page < totalPages) html += `<button class="page-btn" data-page="${state.page + 1}">›</button>`;
    wrap.innerHTML = html;

    wrap.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.page = Number(btn.dataset.page);
        applyAndRender();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  function applyAndRender() {
    renderHeading();
    renderChips();

    const filtered = sortProducts(filterProducts());
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
    if (state.page > totalPages) state.page = 1;

    const start = (state.page - 1) * PER_PAGE;
    const slice = filtered.slice(start, start + PER_PAGE);

    document.getElementById('results-count').innerHTML = `Знайдено товарів: <strong>${total}</strong>`;

    const grid = document.getElementById('catalog-grid');
    grid.className = state.view === 'list' ? 'products-list' : 'products-grid';

    if (slice.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <div class="empty-icon">🔍</div>
          <div class="empty-title">Нічого не знайдено</div>
          <div class="empty-desc">Спробуйте змінити параметри пошуку або скинути фільтри</div>
          <button class="btn btn-gold" id="empty-reset-btn">Скинути фільтри</button>
        </div>
      `;
      document.getElementById('empty-reset-btn').addEventListener('click', resetAllFilters);
    } else {
      grid.innerHTML = slice.map((p, i) => productCardHTML(p, i)).join('');
    }

    renderPagination(totalPages);
    initScrollAnim();
  }

  function resetAllFilters() {
    state.q = '';
    state.cat = 'all';
    state.minPrice = '';
    state.maxPrice = '';
    state.inStock = false;
    state.limited = false;
    state.rare = false;
    state.sale = false;
    state.isNew = false;
    state.soon = false;
    state.page = 1;
    syncControlsFromState();
    applyAndRender();
  }

  function bindEvents() {
    document.getElementById('filter-search').addEventListener('input', e => {
      state.q = e.target.value;
      state.page = 1;
      applyAndRender();
    });
    document.getElementById('price-min').addEventListener('input', e => {
      state.minPrice = e.target.value;
      state.page = 1;
      applyAndRender();
    });
    document.getElementById('price-max').addEventListener('input', e => {
      state.maxPrice = e.target.value;
      if (e.target.value) document.getElementById('price-slider').value = e.target.value;
      state.page = 1;
      applyAndRender();
    });
    document.getElementById('price-slider').addEventListener('input', e => {
      state.maxPrice = e.target.value;
      document.getElementById('price-max').value = e.target.value;
      state.page = 1;
      applyAndRender();
    });

    [
      ['chk-instock', 'inStock'],
      ['chk-limited', 'limited'],
      ['chk-rare', 'rare'],
      ['chk-sale', 'sale'],
      ['chk-new', 'isNew'],
      ['chk-soon', 'soon'],
    ].forEach(([id, key]) => {
      document.getElementById(id).addEventListener('change', e => {
        state[key] = e.target.checked;
        state.page = 1;
        applyAndRender();
      });
    });

    document.getElementById('sort-select').addEventListener('change', e => {
      state.sort = e.target.value;
      state.page = 1;
      applyAndRender();
    });

    document.getElementById('view-grid').addEventListener('click', () => {
      state.view = 'grid';
      document.getElementById('view-grid').classList.add('active');
      document.getElementById('view-list').classList.remove('active');
      applyAndRender();
    });
    document.getElementById('view-list').addEventListener('click', () => {
      state.view = 'list';
      document.getElementById('view-list').classList.add('active');
      document.getElementById('view-grid').classList.remove('active');
      applyAndRender();
    });

    document.getElementById('reset-filters-btn').addEventListener('click', resetAllFilters);

    document.getElementById('mobile-filter-toggle').addEventListener('click', () => {
      document.getElementById('catalog-filters').classList.toggle('mobile-open');
    });
  }

  function init() {
    readUrlParams();
    const activeTab = state.limited ? 'limited' : state.rare ? 'rare' : state.sale ? 'sale' : 'catalog';
    document.getElementById('nav-container').innerHTML = navHTML(activeTab);
    document.getElementById('footer-container').innerHTML = footerHTML();
    syncControlsFromState();
    bindEvents();
    applyAndRender();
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
