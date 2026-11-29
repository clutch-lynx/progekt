// ============================================================
//  COLLECTOR'S HUB — product.js
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  // Inject nav & footer
  document.getElementById('nav-container').innerHTML = navHTML('catalog');
  document.getElementById('footer-container').innerHTML = footerHTML();
  updateCartBadge();
  updateFavBadge();
  updateAuthUI();
  initScrollAnim();
  setTimeout(hideLoader, 500);

  // Nav search
  const searchInput = document.getElementById('nav-search-input');
  if (searchInput) {
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && searchInput.value.trim()) {
        window.location.href = `catalog.html?search=${encodeURIComponent(searchInput.value.trim())}`;
      }
    });
  }

  // Read product id from URL
  const params = new URLSearchParams(window.location.search);
  const id = parseInt(params.get('id'));

  if (!id) {
    showError();
    return;
  }

  const product = PRODUCTS.find(p => p.id === id);
  if (!product) {
    showError();
    return;
  }

  renderProduct(product);
  renderTabs(product);
  renderRelated(product);
});

function showError() {
  document.getElementById('product-detail').style.display = 'none';
  document.getElementById('product-error').style.display = 'block';
  document.title = 'Товар не знайдено — COLLECTOR\'S HUB';
}

function renderProduct(p) {
  document.title = p.name + ' — COLLECTOR\'S HUB';
  document.getElementById('breadcrumb-name').textContent = p.name;

  // ---- Gallery ----
  const mainImg = document.getElementById('main-img');
  mainImg.src = p.images[0];
  mainImg.alt = p.name;
  mainImg.onerror = () => {
    mainImg.src = `https://placehold.co/600x600/1a1a1a/c9a84c?text=${encodeURIComponent(p.name)}`;
  };

  const thumbsContainer = document.getElementById('gallery-thumbs');
  p.images.forEach((src, i) => {
    const thumb = document.createElement('div');
    thumb.className = 'gallery-thumb' + (i === 0 ? ' active' : '');
    thumb.innerHTML = `<img src="${src}" alt="${p.name} фото ${i + 1}" onerror="this.src='https://placehold.co/72x72/1a1a1a/c9a84c?text=IMG'">`;
    thumb.addEventListener('click', () => {
      mainImg.src = src;
      thumbsContainer.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
    });
    thumbsContainer.appendChild(thumb);
  });

  // ---- Info Panel ----
  const finalPrice = p.discount ? p.price * (1 - p.discount / 100) : p.price;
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

  const infoHTML = `
    ${badges.length ? `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:16px;">${badges.join('')}</div>` : ''}
    <div class="product-detail-cat">${p.category}</div>
    <h1 class="product-detail-name">${p.name}</h1>
    <div class="product-detail-rating">
      <div class="stars" style="font-size:1.1rem;">${starsHTML(p.rating)}</div>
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

    <!-- Specs mini table -->
    <div class="product-specs" style="margin-bottom:24px;">
      ${Object.entries(p.specs).map(([k, v]) => `
        <div class="spec-row">
          <span class="spec-label">${specLabel(k)}</span>
          <span class="spec-value">${v}</span>
        </div>
      `).join('')}
    </div>

    <!-- Quantity + Actions -->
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
      🚚 Доставка по всій Україні<br>
      🔒 Безпечна оплата<br>
      ↩️ Повернення протягом 14 днів
    </div>
  `;

  document.getElementById('product-info').innerHTML = infoHTML;

  // Store max stock for qty
  window._productStock = p.stock;
  window._currentQty = 1;
}

function specLabel(key) {
  const map = { height: 'Висота', material: 'Матеріал', brand: 'Бренд', collection: 'Колекція', year: 'Рік', edition: 'Видання' };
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
  setTimeout(() => { window.location.href = 'cart.html'; }, 400);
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

  // Description tab
  document.getElementById('tab-description').innerHTML = `
    <div style="color:var(--text2); line-height:1.9; font-size:0.95rem; max-width:800px;">
      ${p.description}
    </div>
    ${p.tags && p.tags.length ? `
      <div style="margin-top:24px; display:flex; flex-wrap:wrap; gap:8px;">
        ${p.tags.map(t => `<span class="tag">#${t}</span>`).join('')}
      </div>
    ` : ''}
  `;

  // Specs tab
  document.getElementById('tab-specs').innerHTML = `
    <div class="product-specs" style="max-width:500px;">
      ${Object.entries(p.specs).map(([k, v]) => `
        <div class="spec-row">
          <span class="spec-label">${specLabel(k)}</span>
          <span class="spec-value">${v}</span>
        </div>
      `).join('')}
    </div>
  `;

  // Reviews tab
  const mockReviews = [
    { name: 'Олексій К.', rating: 5, date: '15 листопада 2026', text: 'Чудова якість! Упаковка ідеальна, фігурка виглядає ще краще ніж на фото. Дуже задоволений покупкою, рекомендую всім колекціонерам.' },
    { name: 'Марина С.', rating: 5, date: '3 жовтня 2026', text: 'Замовляла як подарунок чоловіку. Він у захваті! Доставка швидка, все акуратно запаковано. Магазин надійний — вже вдруге тут купую.' },
    { name: 'Дмитро Л.', rating: 4, date: '22 вересня 2026', text: 'Гарна фігурка, відповідає опису. Трохи довго йшла посилка, але в цілому все добре. Якість на висоті.' },
  ].slice(0, Math.min(3, p.reviews > 0 ? 3 : 0));

  if (mockReviews.length > 0 && p.reviews > 0) {
    document.getElementById('tab-reviews').innerHTML = `
      <div style="margin-bottom:20px; display:flex; align-items:center; gap:16px;">
        <div style="font-family:var(--font); font-size:3rem; color:var(--gold);">${p.rating.toFixed(1)}</div>
        <div>
          <div class="stars" style="font-size:1.3rem;">${starsHTML(p.rating)}</div>
          <div style="font-size:0.85rem; color:var(--text2);">На основі ${p.reviews} відгуків</div>
        </div>
      </div>
      ${mockReviews.map(r => `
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
      ${p.reviews > 3 ? `<div style="text-align:center; color:var(--text2); font-size:0.85rem; margin-top:12px;">Показано 3 з ${p.reviews} відгуків</div>` : ''}
    `;
  } else {
    document.getElementById('tab-reviews').innerHTML = `
      <div class="empty-state" style="padding:40px 20px;">
        <div class="empty-icon" style="font-size:2.5rem;">💬</div>
        <div class="empty-title" style="font-size:1.1rem;">Ще немає відгуків</div>
        <div class="empty-desc">Будьте першим, хто залишить відгук про цей товар!</div>
      </div>
    `;
  }

  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${target}`).classList.add('active');
    });
  });
}

function renderRelated(p) {
  const related = PRODUCTS.filter(x => x.catKey === p.catKey && x.id !== p.id).slice(0, 4);
  if (related.length === 0) return;

  const relatedSection = document.getElementById('related-section');
  relatedSection.style.display = 'block';

  const grid = document.getElementById('related-grid');
  grid.innerHTML = related.map((r, i) => productCardHTML(r, i)).join('');

  // Make cards clickable
  grid.querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (!e.target.closest('button')) {
        window.location.href = `product.html?id=${card.dataset.id}`;
      }
    });
    card.style.cursor = 'pointer';
  });

  initScrollAnim();
}
