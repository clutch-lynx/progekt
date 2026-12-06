// ============================================================
//  COLLECTOR'S HUB — product.js
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const id = parseInt(params.get('id'), 10);

  if (!id) {
    document.getElementById('nav-container').innerHTML = navHTML('catalog');
    document.getElementById('footer-container').innerHTML = footerHTML();
    initSharedUI();
    showError();
    return;
  }

  const product = getProductById(id);
  if (!product) {
    document.getElementById('nav-container').innerHTML = navHTML('catalog');
    document.getElementById('footer-container').innerHTML = footerHTML();
    initSharedUI();
    showError();
    return;
  }

  const activeNav = product.catKey === 'pokemon-cards' ? 'pokemon-cards' : 'catalog';
  document.getElementById('nav-container').innerHTML = navHTML(activeNav);
  document.getElementById('footer-container').innerHTML = footerHTML();
  initSharedUI();

  renderProduct(product);
  renderTabs(product);
  renderRelated(product);
});

function initSharedUI() {
  initTheme();
  updateCartBadge();
  updateFavBadge();
  updateAuthUI();
  initScrollAnim();
  setTimeout(hideLoader, 350);

  ['nav-search-input', 'mobile-search-input'].forEach(inputId => {
    const searchInput = document.getElementById(inputId);
    if (searchInput) {
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'Enter' && searchInput.value.trim()) {
          window.location.href = `catalog.html?q=${encodeURIComponent(searchInput.value.trim())}`;
        }
      });
    }
  });
}

function showError() {
  document.getElementById('product-detail').style.display = 'none';
  document.getElementById('product-error').style.display = 'block';
  document.title = 'Товар не знайдено — COLLECTOR\'S HUB';
}

function renderProduct(p) {
  document.title = p.name + ' — COLLECTOR\'S HUB';
  document.getElementById('breadcrumb-name').textContent = p.name;

  // ---- Gallery ----
  const images = (p.images && p.images.length) ? p.images : [fallbackImg(p.name)];
  const mainImg = document.getElementById('main-img');
  mainImg.src = images[0];
  mainImg.alt = p.name;
  mainImg.onerror = () => {
    mainImg.onerror = null;
    mainImg.src = fallbackImg(p.name);
  };

  const thumbsContainer = document.getElementById('gallery-thumbs');
  thumbsContainer.innerHTML = '';
  images.forEach((src, i) => {
    const thumb = document.createElement('div');
    thumb.className = 'gallery-thumb' + (i === 0 ? ' active' : '');
    thumb.innerHTML = `<img src="${src}" alt="${p.name} фото ${i + 1}" onerror="this.onerror=null;this.src=fallbackImg('IMG')">`;
    thumb.addEventListener('click', () => {
      mainImg.src = src;
      thumbsContainer.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
    });
    thumbsContainer.appendChild(thumb);
  });

  // ---- Info Panel ----
  const finalPrice = p.discount ? Math.round(p.price * (1 - p.discount / 100)) : p.price;
  const isFaved = isFav(p.id);

  const badges = [];
  if (p.isNew) badges.push('<span class="badge badge-new">NEW</span>');
  if (p.discount) badges.push(`<span class="badge badge-sale">-${p.discount}%</span>`);
  if (p.isLimited) badges.push('<span class="badge badge-limited">Limited</span>');
  if (p.isRare) badges.push('<span class="badge badge-rare">Rare</span>');
  if (p.isSoon) badges.push('<span class="badge badge-soon">Скоро</span>');
  if (p.stock === 0 && !p.isSoon) badges.push('<span class="badge badge-out">Немає</span>');

  let stockHTML;
  if (p.isSoon) stockHTML = '<span style="color: #0ea5e9; font-weight:600;">🕐 Скоро в продажу</span>';
  else if (p.stock === 0) stockHTML = '<span class="out-stock">❌ Немає в наявності</span>';
  else if (p.stock < 5) stockHTML = `<span class="low-stock">⚠️ Залишилось лише ${p.stock} шт.</span>`;
  else stockHTML = `<span class="in-stock">✓ В наявності (${p.stock} шт.)</span>`;

  const tcgBlock = p.tcgMeta ? `
    <div class="spec-row"><span class="spec-label">Тип / Стихія</span><span class="spec-value">${p.tcgMeta.typeLabel}</span></div>
    <div class="spec-row"><span class="spec-label">Рідкісність</span><span class="spec-value">${p.tcgMeta.rarity}</span></div>
    <div class="spec-row"><span class="spec-label">Номер картки</span><span class="spec-value">${p.tcgMeta.cardNumber}</span></div>
    <div class="spec-row"><span class="spec-label">Стан картки</span><span class="spec-value" style="color:var(--green);">${p.tcgMeta.condition}</span></div>
  ` : '';

  const infoHTML = `
    ${badges.length ? `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:16px;">${badges.join('')}</div>` : ''}
    <div class="product-detail-cat">${p.category}</div>
    <h1 class="product-detail-name">${p.name}</h1>
    <div class="product-detail-rating">
      <div class="stars" style="font-size:1.1rem;">${starsHTML(p.rating || 0)}</div>
      <span style="font-size:0.9rem; color:var(--gold);">${p.rating > 0 ? p.rating.toFixed(1) : '—'}</span>
      <span class="rating-count">${p.reviews > 0 ? `(${p.reviews} відгуків)` : 'Немає відгуків'}</span>
    </div>

    <div class="product-detail-price">
      <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
        <span class="price">${formatPrice(finalPrice)}</span>
        ${p.discount ? `<span class="price-old">${formatPrice(p.price)}</span><span class="price-discount">-${p.discount}%</span>` : ''}
      </div>
      ${p.discount ? `<div style="font-size:0.82rem; color:var(--green); margin-top:4px;">Ви економите ${formatPrice(p.price - finalPrice)}</div>` : ''}
    </div>

    <div style="margin-bottom:20px; font-size:0.88rem;">${stockHTML}</div>

    <div class="product-specs" style="margin-bottom:24px;">
      ${Object.entries(p.specs || {}).filter(([,v]) => v).map(([k, v]) => `
        <div class="spec-row">
          <span class="spec-label">${specLabel(k)}</span>
          <span class="spec-value">${v}</span>
        </div>
      `).join('')}
      ${tcgBlock}
    </div>

    ${!p.isSoon && p.stock > 0 ? `
    <div style="margin-bottom:20px;">
      <div style="font-size:0.85rem; color:var(--text2); margin-bottom:8px;">Кількість:</div>
      <div class="qty-selector" id="qty-selector">
        <button class="qty-btn" id="qty-minus" onclick="changeQty(-1)">−</button>
        <span class="qty-num" id="qty-display">1</span>
        <button class="qty-btn" id="qty-plus" onclick="changeQty(1)">+</button>
      </div>
    </div>
    ` : ''}

    <div class="detail-actions">
      ${p.isSoon
        ? `<button class="btn btn-dark btn-full" disabled>🕐 Скоро в продажу</button>`
        : p.stock === 0
        ? `<button class="btn btn-dark btn-full" disabled>❌ Немає в наявності</button>`
        : `
          <button class="btn btn-gold btn-full" id="btn-add-cart" onclick="handleAddToCart(${p.id})">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            Додати до кошика
          </button>
          <button class="btn btn-outline btn-full" onclick="handleBuyNow(${p.id})">
            ⚡ Купити зараз
          </button>
        `
      }
      <button class="btn btn-dark btn-full ${isFaved ? 'fav-active-btn' : ''}" id="fav-btn" data-fav="${p.id}" onclick="handleToggleFav(${p.id})">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="${isFaved ? '#e74c3c' : 'none'}" stroke="${isFaved ? '#e74c3c' : 'currentColor'}" stroke-width="2">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
        </svg>
        ${isFaved ? 'В обраному' : 'Додати до обраного'}
      </button>
    </div>

    <div style="margin-top:24px; padding:16px; background:var(--bg3); border-radius:var(--radius); font-size:0.82rem; color:var(--text2); line-height:1.8;">
      🚚 Доставка по всій Україні (безкоштовно від 2 000 ₴)<br>
      🔒 Безпечна оплата та гарантія автентичності<br>
      ↩️ Повернення протягом 14 днів
    </div>
  `;

  document.getElementById('product-info').innerHTML = infoHTML;
  window._productStock = p.stock;
}

function specLabel(key) {
  const map = { height: 'Розмір / Висота', material: 'Матеріал', brand: 'Виробник', collection: 'Колекція / Сет', year: 'Рік випуску', edition: 'Видання' };
  return map[key] || key;
}

let currentQty = 1;

function changeQty(delta) {
  const max = window._productStock || 1;
  currentQty = Math.max(1, Math.min(max, currentQty + delta));
  const display = document.getElementById('qty-display');
  if (display) display.textContent = currentQty;
}

function handleAddToCart(id) {
  addToCart(id, currentQty);
}

function handleBuyNow(id) {
  addToCart(id, currentQty);
  setTimeout(() => { window.location.href = 'cart.html'; }, 350);
}

function handleToggleFav(id) {
  toggleFav(id);
  const btn = document.getElementById('fav-btn');
  const inFav = isFav(id);
  btn.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="${inFav ? '#e74c3c' : 'none'}" stroke="${inFav ? '#e74c3c' : 'currentColor'}" stroke-width="2">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
    ${inFav ? 'В обраному' : 'Додати до обраного'}
  `;
}

function renderTabs(p) {
  const tabsSection = document.getElementById('tabs-section');
  tabsSection.style.display = 'block';

  document.getElementById('tab-description').innerHTML = `
    <div style="color:var(--text2); line-height:1.9; font-size:0.95rem; max-width:800px;">
      ${p.description || 'Опис відсутній'}
    </div>
    ${p.tags && p.tags.length ? `
      <div style="margin-top:24px; display:flex; flex-wrap:wrap; gap:8px;">
        ${p.tags.map(t => `<span class="tag">#${t}</span>`).join('')}
      </div>
    ` : ''}
  `;

  document.getElementById('tab-specs').innerHTML = `
    <div class="product-specs" style="max-width:540px;">
      ${Object.entries(p.specs || {}).filter(([,v]) => v).map(([k, v]) => `
        <div class="spec-row">
          <span class="spec-label">${specLabel(k)}</span>
          <span class="spec-value">${v}</span>
        </div>
      `).join('')}
    </div>
  `;

  renderReviewsTab(p);

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${target}`).classList.add('active');
    });
  });
}

function renderReviewsTab(p) {
  const customReviews = getProductReviews(p.id);
  const baseMock = p.reviews > 0 ? [
    { name: 'Олексій К.', rating: 5, date: '15 листопада 2026', text: 'Чудова якість! Упаковка ідеальна, виглядає ще краще ніж на фото. Дуже задоволений покупкою, рекомендую всім колекціонерам.' },
    { name: 'Марина С.', rating: 5, date: '3 жовтня 2026', text: 'Замовляла як подарунок. Доставка швидка, все акуратно запаковано. Магазин надійний — вже вдруге тут купую.' },
    { name: 'Дмитро Л.', rating: 4, date: '22 вересня 2026', text: 'Гарний товар, повністю відповідає опису. Якість на висоті.' },
  ] : [];
  const allReviews = [...customReviews, ...baseMock];
  const user = getCurrentUser();
  const defaultName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '';

  document.getElementById('tab-reviews').innerHTML = `
    <div style="display:grid;grid-template-columns:1.2fr 0.8fr;gap:32px;align-items:start;" class="reviews-layout">
      <div>
        <div style="margin-bottom:20px; display:flex; align-items:center; gap:16px;">
          <div style="font-family:var(--font); font-size:3rem; color:var(--gold);">${p.rating > 0 ? p.rating.toFixed(1) : '5.0'}</div>
          <div>
            <div class="stars" style="font-size:1.3rem;">${starsHTML(p.rating || 5)}</div>
            <div style="font-size:0.85rem; color:var(--text2);">Відгуків: ${(p.reviews || 0) + customReviews.length}</div>
          </div>
        </div>
        ${allReviews.length === 0 ? `
          <div class="empty-state" style="padding:32px 20px;">
            <div class="empty-icon" style="font-size:2.5rem;">💬</div>
            <div class="empty-title" style="font-size:1.1rem;">Ще немає відгуків</div>
            <div class="empty-desc">Будьте першим, хто залишить відгук про цей товар!</div>
          </div>
        ` : allReviews.map(r => `
          <div class="review-card">
            <div class="review-header">
              <div>
                <div class="reviewer-name">${r.name}</div>
                <div class="stars" style="font-size:0.85rem; margin-top:4px;">${starsHTML(r.rating)}</div>
              </div>
              <div class="review-date">${r.date}</div>
            </div>
            <div class="review-text">${r.text}</div>
          </div>
        `).join('')}
      </div>

      <form id="review-form" style="background:var(--card);border:1px solid var(--border);border-radius:var(--radius);padding:24px;">
        <h3 style="font-family:var(--font);font-size:1.3rem;margin-bottom:16px;">Залишити відгук</h3>
        <div class="form-group">
          <label class="form-label" for="rev-name">Ваше ім'я</label>
          <input type="text" id="rev-name" class="form-control" value="${defaultName}" placeholder="Олександр" required>
        </div>
        <div class="form-group">
          <label class="form-label" for="rev-rating">Оцінка</label>
          <select id="rev-rating" class="form-control form-select">
            <option value="5">★★★★★ — Відмінно (5)</option>
            <option value="4">★★★★☆ — Добре (4)</option>
            <option value="3">★★★☆☆ — Нормально (3)</option>
            <option value="2">★★☆☆☆ — Погано (2)</option>
            <option value="1">★☆☆☆☆ — Жахливо (1)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="rev-text">Коментар</label>
          <textarea id="rev-text" class="form-control" rows="4" placeholder="Поділіться враженнями про якість та упаковку..." required></textarea>
        </div>
        <button type="submit" class="btn btn-gold btn-full">Надіслати відгук</button>
      </form>
    </div>
  `;

  document.getElementById('review-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('rev-name').value.trim();
    const rating = parseInt(document.getElementById('rev-rating').value, 10) || 5;
    const text = document.getElementById('rev-text').value.trim();
    if (!name || !text) { toast('Заповніть ім\'я та текст відгуку', 'error'); return; }
    addProductReview(p.id, { name, rating, text });
    toast('Дякуємо за ваш відгук! ⭐', 'success');
    renderReviewsTab(p);
  });
}

function renderRelated(p) {
  const related = getAllProducts().filter(x => x.catKey === p.catKey && x.id !== p.id).slice(0, 4);
  if (related.length === 0) return;

  const relatedSection = document.getElementById('related-section');
  relatedSection.style.display = 'block';

  const grid = document.getElementById('related-grid');
  grid.innerHTML = related.map((r, i) => productCardHTML(r, i)).join('');
  initScrollAnim();
}
