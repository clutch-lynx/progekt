// ============================================================
//  COLLECTOR'S HUB — Shared Data & Utilities (data.js)
// ============================================================

// ---- Theme ----
function initTheme() {
  const saved = localStorage.getItem('ch_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.innerHTML = saved === 'dark' ? '☀️' : '🌙';
  });
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  localStorage.setItem('ch_theme', next);
  document.documentElement.setAttribute('data-theme', next);
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.innerHTML = next === 'dark' ? '☀️' : '🌙';
  });
}

// ---- Fallback SVG Data URI ----
function fallbackImg(label) {
  const safe = String(label || 'COLLECTOR\'S HUB').slice(0, 24).replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500"><rect width="400" height="500" fill="#1a1a1a"/><rect x="16" y="16" width="368" height="468" rx="16" fill="none" stroke="#c9a84c" stroke-opacity="0.4"/><text x="200" y="245" text-anchor="middle" fill="#c9a84c" font-family="Georgia,serif" font-size="20">${safe}</text></svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

// ---- Toast ----
function toast(msg, type = 'default', duration = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { default: '✨', success: '✅', error: '❌', cart: '🛒', fav: '❤️' };
  const el = document.createElement('div');
  el.className = `toast ${type === 'success' ? 'success' : type === 'error' ? 'error' : ''}`;
  el.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.default}</span>
    <span class="toast-text">${msg}</span>
    <button class="toast-close" onclick="this.closest('.toast').remove()">✕</button>
  `;
  container.appendChild(el);
  setTimeout(() => {
    el.style.animation = 'slideOut 0.3s ease forwards';
    setTimeout(() => el.remove(), 300);
  }, duration);
}

// ---- Effective Products (Base + Admin Custom + Overrides) ----
function getCustomProducts() {
  try { return JSON.parse(localStorage.getItem('ch_custom_products') || '[]'); } catch { return []; }
}
function getProductOverrides() {
  try { return JSON.parse(localStorage.getItem('ch_product_overrides') || '{}'); } catch { return {}; }
}
function getAllProducts() {
  const overrides = getProductOverrides();
  const custom = getCustomProducts();
  const base = PRODUCTS
    .filter(p => !overrides[p.id] || !overrides[p.id].__deleted)
    .map(p => overrides[p.id] ? { ...p, ...overrides[p.id] } : p);
  return [...base, ...custom];
}
function getProductById(id) {
  return getAllProducts().find(p => p.id === id);
}

// ---- Cart ----
function getCart() { return JSON.parse(localStorage.getItem('ch_cart') || '[]'); }
function saveCart(cart) { localStorage.setItem('ch_cart', JSON.stringify(cart)); updateCartBadge(); }
function getCartCount() { return getCart().reduce((s, i) => s + i.qty, 0); }
function updateCartBadge() {
  const count = getCartCount();
  document.querySelectorAll('.cart-badge').forEach(el => {
    el.textContent = count;
    el.style.display = count > 0 ? 'flex' : 'none';
  });
}

function addToCart(id, qty = 1) {
  const product = getProductById(id);
  if (!product) return;
  if (product.isSoon) { toast('Товар скоро надійде у продаж', 'default'); return; }
  if (product.stock === 0) { toast('Товар відсутній на складі', 'error'); return; }
  const cart = getCart();
  const idx = cart.findIndex(i => i.id === id);
  if (idx >= 0) {
    cart[idx].qty = Math.min(cart[idx].qty + qty, product.stock);
  } else {
    cart.push({ id, qty: Math.min(qty, product.stock) });
  }
  saveCart(cart);
  toast(`«${product.name}» додано до кошика`, 'cart');
}

function removeFromCart(id) {
  saveCart(getCart().filter(i => i.id !== id));
}

function updateCartQty(id, qty) {
  const product = getProductById(id);
  const cart = getCart();
  const idx = cart.findIndex(i => i.id === id);
  if (idx >= 0) {
    if (qty <= 0) cart.splice(idx, 1);
    else cart[idx].qty = product ? Math.min(qty, Math.max(1, product.stock)) : qty;
  }
  saveCart(cart);
}

function getCartTotal() {
  const all = getAllProducts();
  return getCart().reduce((s, item) => {
    const p = all.find(x => x.id === item.id);
    if (!p) return s;
    const price = p.discount ? p.price * (1 - p.discount / 100) : p.price;
    return s + price * item.qty;
  }, 0);
}

// ---- Favorites ----
function getFavs() { return JSON.parse(localStorage.getItem('ch_favs') || '[]'); }
function saveFavs(favs) { localStorage.setItem('ch_favs', JSON.stringify(favs)); updateFavBadge(); }
function getFavCount() { return getFavs().length; }
function updateFavBadge() {
  const count = getFavCount();
  document.querySelectorAll('.fav-badge').forEach(el => {
    el.textContent = count;
    el.style.display = count > 0 ? 'flex' : 'none';
  });
}

function toggleFav(id) {
  const favs = getFavs();
  const idx = favs.indexOf(id);
  if (idx >= 0) {
    favs.splice(idx, 1);
    toast('Видалено з обраного', 'default');
  } else {
    favs.push(id);
    toast('Додано до обраного ❤️', 'fav');
  }
  saveFavs(favs);
  document.querySelectorAll(`[data-fav="${id}"]`).forEach(btn => {
    const active = favs.includes(id);
    btn.classList.toggle('active', active);
    const path = btn.querySelector('svg path');
    if (path) path.setAttribute('fill', active ? '#e74c3c' : 'none');
  });
}

function isFav(id) { return getFavs().includes(id); }

// ---- Auth ----
function getUsers() { return JSON.parse(localStorage.getItem('ch_users') || '[]'); }
function saveUsers(users) { localStorage.setItem('ch_users', JSON.stringify(users)); }
function getCurrentUser() { return JSON.parse(localStorage.getItem('ch_current_user') || 'null'); }
function setCurrentUser(user) { localStorage.setItem('ch_current_user', JSON.stringify(user)); updateAuthUI(); }
function logout() { localStorage.removeItem('ch_current_user'); updateAuthUI(); window.location.href = 'index.html'; }

function updateAuthUI() {
  const user = getCurrentUser();
  document.querySelectorAll('.auth-only').forEach(el => el.classList.toggle('hidden', !user));
  document.querySelectorAll('.guest-only').forEach(el => el.classList.toggle('hidden', !!user));
  document.querySelectorAll('.user-name-display').forEach(el => { if (user) el.textContent = user.firstName || user.email; });
}

function register(firstName, lastName, email, password) {
  const users = getUsers();
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) return { ok: false, error: 'Email вже зареєстровано' };
  const user = { id: Date.now(), firstName, lastName, email: email.toLowerCase(), password, avatar: '', phone: '', isAdmin: false, createdAt: new Date().toISOString(), orders: [] };
  users.push(user);
  saveUsers(users);
  setCurrentUser(user);
  return { ok: true, user };
}

function login(email, password) {
  const users = getUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!user) return { ok: false, error: 'Невірний email або пароль' };
  setCurrentUser(user);
  return { ok: true, user };
}

// ---- Orders ----
function getOrders() { return JSON.parse(localStorage.getItem('ch_orders') || '[]'); }
function saveOrders(orders) { localStorage.setItem('ch_orders', JSON.stringify(orders)); }

function placeOrder(data) {
  const orders = getOrders();
  const cart = getCart();
  const all = getAllProducts();
  const user = getCurrentUser();
  const items = cart.map(i => {
    const p = all.find(x => x.id === i.id);
    if (!p) return null;
    return {
      id: p.id,
      name: p.name,
      category: p.category,
      images: p.images,
      qty: i.qty,
      finalPrice: p.discount ? Math.round(p.price * (1 - p.discount / 100)) : p.price
    };
  }).filter(Boolean);

  const subtotal = items.reduce((s, i) => s + i.finalPrice * i.qty, 0);
  const total = typeof data.finalTotal === 'number' ? data.finalTotal : subtotal;

  const order = {
    id: 'CH-' + Date.now().toString().slice(-6),
    userId: user ? user.id : null,
    userEmail: user ? user.email : (data.email || ''),
    ...data,
    items,
    subtotal,
    total,
    status: 'processing',
    date: new Date().toISOString(),
  };
  orders.unshift(order);
  saveOrders(orders);

  // Decrement stock in overrides / custom products
  const overrides = getProductOverrides();
  const custom = getCustomProducts();
  let customChanged = false;
  cart.forEach(item => {
    const p = all.find(x => x.id === item.id);
    if (!p) return;
    const newStock = Math.max(0, (p.stock || 0) - item.qty);
    if (p.__custom) {
      const idx = custom.findIndex(c => c.id === p.id);
      if (idx >= 0) { custom[idx].stock = newStock; customChanged = true; }
    } else {
      overrides[p.id] = { ...(overrides[p.id] || {}), stock: newStock };
    }
  });
  localStorage.setItem('ch_product_overrides', JSON.stringify(overrides));
  if (customChanged) localStorage.setItem('ch_custom_products', JSON.stringify(custom));

  // Link to user
  if (user) {
    const users = getUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx >= 0) {
      users[idx].orders = users[idx].orders || [];
      users[idx].orders.unshift(order.id);
      saveUsers(users);
      setCurrentUser(users[idx]);
    }
  }

  saveCart([]);
  localStorage.removeItem('ch_promo');
  localStorage.setItem('ch_last_order', order.id);
  return order;
}

// ---- Promo Codes ----
const PROMO_CODES = {
  'COLLECTOR10': 10,
  'NEWUSER15': 15,
  'RARE20': 20,
  'FUNKO5': 5,
  'ANIME25': 25,
  'POKEMON15': 15,
};

function applyPromo(code) {
  const clean = (code || '').trim().toUpperCase();
  const discount = PROMO_CODES[clean];
  if (discount) {
    localStorage.setItem('ch_promo', JSON.stringify({ code: clean, discount }));
    return { ok: true, code: clean, discount };
  }
  localStorage.removeItem('ch_promo');
  return { ok: false };
}
function getPromo() { return JSON.parse(localStorage.getItem('ch_promo') || 'null'); }

// ---- Customer Reviews ----
function getProductReviews(productId) {
  try {
    const all = JSON.parse(localStorage.getItem('ch_reviews') || '{}');
    return all[productId] || [];
  } catch { return []; }
}
function addProductReview(productId, review) {
  const all = JSON.parse(localStorage.getItem('ch_reviews') || '{}');
  all[productId] = all[productId] || [];
  all[productId].unshift({
    id: Date.now(),
    name: review.name,
    rating: review.rating,
    text: review.text,
    date: new Date().toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }),
  });
  localStorage.setItem('ch_reviews', JSON.stringify(all));
  return all[productId];
}

// ---- Scroll Animations ----
function initScrollAnim() {
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
  }, { threshold: 0.08 });
  document.querySelectorAll('.anim:not(.visible)').forEach(el => obs.observe(el));
}

// ---- Page Loader ----
function hideLoader() {
  const loader = document.querySelector('.page-loader');
  if (loader) {
    loader.style.opacity = '0';
    loader.style.transition = 'opacity 0.4s';
    setTimeout(() => loader.remove(), 400);
  }
}

// ---- Countdown ----
function startCountdown(targetDate, containerSelector) {
  const container = document.querySelector(containerSelector);
  if (!container) return;
  function update() {
    const diff = new Date(targetDate) - new Date();
    if (diff <= 0) { container.innerHTML = '<span style="color:var(--gold)">Акція завершена</span>'; return; }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    container.innerHTML = `
      <div class="countdown-item"><strong>${String(d).padStart(2,'0')}</strong><span>Дні</span></div>
      <div class="countdown-item"><strong>${String(h).padStart(2,'0')}</strong><span>Год</span></div>
      <div class="countdown-item"><strong>${String(m).padStart(2,'0')}</strong><span>Хв</span></div>
      <div class="countdown-item"><strong>${String(s).padStart(2,'0')}</strong><span>Сек</span></div>
    `;
  }
  update();
  setInterval(update, 1000);
}

// ---- Stars HTML ----
function starsHTML(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? 1 : 0;
  const empty = Math.max(0, 5 - full - half);
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

// ---- Format Price ----
function formatPrice(n) {
  return Math.round(n).toLocaleString('uk-UA') + ' ₴';
}

// ---- Render Product Card ----
function productCardHTML(p, index = 0) {
  const fav = isFav(p.id);
  const finalPrice = p.discount ? Math.round(p.price * (1 - p.discount / 100)) : p.price;
  const stockText = p.isSoon ? '<span style="color:#0ea5e9;font-weight:500;">🕐 Скоро в продажу</span>'
    : p.stock === 0 ? '<span class="out-stock">❌ Немає в наявності</span>'
    : p.stock < 5 ? `<span class="low-stock">⚠️ Залишилось ${p.stock} шт.</span>`
    : '<span class="in-stock">✓ В наявності</span>';
  const badges = [];
  if (p.isNew) badges.push('<span class="badge badge-new">NEW</span>');
  if (p.discount) badges.push(`<span class="badge badge-sale">-${p.discount}%</span>`);
  if (p.isLimited) badges.push('<span class="badge badge-limited">Limited</span>');
  if (p.isRare) badges.push('<span class="badge badge-rare">Rare</span>');
  if (p.stock === 0 && !p.isSoon) badges.push('<span class="badge badge-out">Немає</span>');
  if (p.isSoon) badges.push('<span class="badge badge-soon">Скоро</span>');

  const imgSrc = (p.images && p.images[0]) ? p.images[0] : fallbackImg(p.name);

  return `
    <div class="product-card anim anim-delay-${(index % 4) + 1}" data-id="${p.id}">
      <div class="product-img" onclick="window.location.href='product.html?id=${p.id}'" style="cursor:pointer;">
        <img src="${imgSrc}" alt="${p.name}" loading="lazy" onerror="this.onerror=null;this.src=fallbackImg('${p.name.replace(/'/g, '')}')">
        <div class="product-badges">${badges.join('')}</div>
        <button class="product-fav ${fav ? 'active' : ''}" data-fav="${p.id}" onclick="toggleFav(${p.id}); event.stopPropagation();" aria-label="Обране">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="${fav ? '#e74c3c' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </button>
      </div>
      <div class="product-info">
        <div class="product-cat">${p.category}</div>
        <a href="product.html?id=${p.id}" class="product-name">${p.name}</a>
        <div class="product-rating">
          <div class="stars">${starsHTML(p.rating || 0)}</div>
          <span class="rating-count">(${p.reviews || 0})</span>
        </div>
        <div class="product-price">
          <span class="price">${formatPrice(finalPrice)}</span>
          ${p.discount ? `<span class="price-old">${formatPrice(p.price)}</span><span class="price-discount">-${p.discount}%</span>` : ''}
        </div>
        <div class="product-stock mb-16">${stockText}</div>
        <div class="product-actions">
          <button class="btn btn-gold" ${p.stock === 0 || p.isSoon ? 'disabled' : ''} onclick="addToCart(${p.id}); event.stopPropagation();">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            ${p.isSoon ? 'Скоро' : 'В кошик'}
          </button>
          <a href="product.html?id=${p.id}" class="btn btn-dark btn-sm" title="Детальніше">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </a>
        </div>
      </div>
    </div>
  `;
}

// ---- Shared Nav HTML ----
function navHTML(activePage = '') {
  const user = getCurrentUser();
  const cartCount = getCartCount();
  const favCount = getFavCount();
  return `
  <div class="page-loader"><div class="loader-logo">COLLECTOR'S HUB</div></div>
  <div id="toast-container"></div>
  <header class="header">
    <nav class="nav container">
      <a href="index.html" class="nav-logo">COLLECTOR'S<span>HUB</span></a>
      <div class="nav-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <input type="text" id="nav-search-input" placeholder="Пошук фігурок та карток..." autocomplete="off">
      </div>
      <div class="nav-links">
        <a href="index.html" class="${activePage === 'home' ? 'active' : ''}">Головна</a>
        <a href="catalog.html" class="${activePage === 'catalog' ? 'active' : ''}">Каталог</a>
        <a href="pokemon-cards.html" class="${activePage === 'pokemon-cards' ? 'active' : ''}">🃏 Картки Pokémon</a>
        <a href="catalog.html?filter=limited" class="${activePage === 'limited' ? 'active' : ''}">Лімітовані</a>
        <a href="catalog.html?filter=rare" class="${activePage === 'rare' ? 'active' : ''}">Рідкісні</a>
        <a href="catalog.html?filter=sale" class="${activePage === 'sale' ? 'active' : ''}">Акції</a>
      </div>
      <div class="nav-actions">
        <button class="theme-toggle" onclick="toggleTheme()" title="Змінити тему">☀️</button>
        <a href="favorites.html" class="nav-btn" title="Обране">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          <span class="nav-badge fav-badge" style="display:${favCount > 0 ? 'flex' : 'none'}">${favCount}</span>
        </a>
        <a href="cart.html" class="nav-btn" title="Кошик">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
          <span class="nav-badge cart-badge" style="display:${cartCount > 0 ? 'flex' : 'none'}">${cartCount}</span>
        </a>
        ${user
          ? `<a href="account.html" class="nav-btn" title="Кабінет">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
             </a>`
          : `<a href="login.html" class="btn btn-outline btn-sm">Увійти</a>`
        }
        <button class="hamburger" id="hamburger" onclick="toggleMobileMenu()" aria-label="Меню">
          <span></span><span></span><span></span>
        </button>
      </div>
    </nav>
    <div class="mobile-menu" id="mobile-menu">
      <div class="nav-links">
        <a href="index.html">Головна</a>
        <a href="catalog.html">Каталог</a>
        <a href="pokemon-cards.html">🃏 Картки Pokémon</a>
        <a href="catalog.html?filter=limited">Лімітовані</a>
        <a href="catalog.html?filter=rare">Рідкісні</a>
        <a href="catalog.html?filter=sale">Акції</a>
        ${user ? `<a href="account.html">Кабінет</a>${user.isAdmin ? '<a href="admin.html">⚙️ Адмін-панель</a>' : ''}<a href="#" onclick="logout()">Вийти</a>` : `<a href="login.html">Увійти</a><a href="register.html">Реєстрація</a>`}
      </div>
      <div class="nav-search" style="margin-top:16px;max-width:100%">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <input type="text" id="mobile-search-input" placeholder="Пошук фігурок та карток...">
      </div>
    </div>
  </header>
  `;
}

function toggleMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  if (menu) menu.classList.toggle('open');
}

// ---- Footer HTML ----
function footerHTML() {
  return `
  <footer class="footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <span class="nav-logo">COLLECTOR'S<span style="color:var(--text)">HUB</span></span>
          <p class="footer-desc">Преміальний магазин колекційних іграшок, фігурок та карток Pokémon. Рідкісні та лімітовані видання з усього світу для справжніх колекціонерів.</p>
          <div class="footer-social">
            <a href="#" class="social-btn" aria-label="Facebook">📘</a>
            <a href="#" class="social-btn" aria-label="Instagram">📸</a>
            <a href="#" class="social-btn" aria-label="Twitter">🐦</a>
            <a href="#" class="social-btn" aria-label="YouTube">▶️</a>
            <a href="#" class="social-btn" aria-label="Telegram">💬</a>
          </div>
        </div>
        <div>
          <div class="footer-title">Каталог</div>
          <div class="footer-links">
            <a href="catalog.html?cat=funko">Funko POP!</a>
            <a href="catalog.html?cat=anime">Аніме-фігурки</a>
            <a href="pokemon-cards.html">🃏 Картки Pokémon</a>
            <a href="catalog.html?cat=marvel">Marvel</a>
            <a href="catalog.html?cat=dc">DC Comics</a>
            <a href="catalog.html?cat=lego">LEGO</a>
            <a href="catalog.html?filter=limited">Лімітовані</a>
            <a href="catalog.html?filter=rare">Рідкісні</a>
          </div>
        </div>
        <div>
          <div class="footer-title">Покупцям</div>
          <div class="footer-links">
            <a href="account.html">Особистий кабінет</a>
            <a href="cart.html">Кошик</a>
            <a href="favorites.html">Обране</a>
            <a href="admin.html">Адмін-панель</a>
            <a href="catalog.html?filter=sale">Знижки та промокоди</a>
          </div>
        </div>
        <div>
          <div class="footer-title">Контакти</div>
          <div class="footer-links">
            <a href="mailto:info@collectorshub.ua">📧 info@collectorshub.ua</a>
            <a href="tel:+380800000000">📞 0800 000 000</a>
            <a href="#">📍 Київ, Україна</a>
            <a href="#">Пн–Пт: 9:00–21:00</a>
            <a href="#">Сб–Нд: 10:00–18:00</a>
          </div>
          <div style="margin-top:16px; font-size:0.8rem; color:var(--text2)">
            🔒 Безпечна оплата<br>
            🚚 Доставка по всій Україні<br>
            ✅ Гарантія оригінальності
          </div>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 COLLECTOR'S HUB. Всі права захищені.</span>
        <span>Зроблено з ❤️ для колекціонерів</span>
        <span><a href="#" style="color:var(--gold)">Політика конфіденційності</a> · <a href="#" style="color:var(--gold)">Умови використання</a></span>
      </div>
    </div>
  </footer>
  `;
}

// ---- Products Database (40 unique items) ----
const PRODUCTS = [
  // ---- Funko POP! ----
  { id: 1, name: 'Funko POP! Spider-Man No Way Home', category: 'Funko POP!', catKey: 'funko', price: 890, discount: 15, rating: 4.8, reviews: 234, stock: 12, isNew: true, isLimited: false, isRare: false, isSoon: false,
    description: 'Офіційна фігурка Funko POP! Людини-Павука з фільму "Немає дороги додому". Висота 10 см, вінілова, у коробці з вікном. Ідеальний подарунок для фанатів Marvel.',
    specs: { height: '10 см', material: 'Вініл', brand: 'Funko', collection: 'Marvel Studios', year: '2024', edition: 'Стандартна' },
    images: ['images/prod-1-1.svg','images/prod-1-2.svg','images/prod-1-3.svg'],
    tags: ['marvel','spiderman','funko'] },

  { id: 2, name: 'Funko POP! Batman Dark Knight', category: 'Funko POP!', catKey: 'funko', price: 950, discount: 0, rating: 4.7, reviews: 189, stock: 8, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Фігурка Funko POP! Бетмена з серії Dark Knight. Деталізована вінілова фігурка з культового фільму Крістофера Нолана.',
    specs: { height: '10 см', material: 'Вініл', brand: 'Funko', collection: 'DC Comics', year: '2023', edition: 'Стандартна' },
    images: ['images/prod-2-1.svg','images/prod-2-2.svg','images/prod-2-3.svg'],
    tags: ['dc','batman','funko'] },

  { id: 3, name: 'Funko POP! Naruto Uzumaki (Chrome)', category: 'Funko POP!', catKey: 'funko', price: 1250, discount: 0, rating: 4.9, reviews: 412, stock: 3, isNew: false, isLimited: true, isRare: false, isSoon: false,
    description: 'Лімітована хромована версія фігурки Наруто Удзумакі. Ексклюзивне видання з блискучим металевим покриттям. Нумерована серія.',
    specs: { height: '10 см', material: 'Вініл + Хром', brand: 'Funko', collection: 'Naruto Shippuden', year: '2024', edition: 'Лімітована' },
    images: ['images/prod-3-1.svg','images/prod-3-2.svg','images/prod-3-3.svg'],
    tags: ['anime','naruto','funko','limited'] },

  { id: 4, name: 'Funko POP! Thanos Infinity Gauntlet', category: 'Funko POP!', catKey: 'funko', price: 780, discount: 10, rating: 4.6, reviews: 156, stock: 15, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Фігурка Таноса з рукавичкою Нескінченності. Велика версія Super Sized 6 дюймів.',
    specs: { height: '15 см', material: 'Вініл', brand: 'Funko', collection: 'Avengers: Endgame', year: '2023', edition: 'Super Sized' },
    images: ['images/prod-4-1.svg','images/prod-4-2.svg','images/prod-4-3.svg'],
    tags: ['marvel','thanos','funko'] },

  // ---- Anime ----
  { id: 5, name: 'Figurine Goku Ultra Instinct — MegaHouse', category: 'Аніме-фігурки', catKey: 'anime', price: 4500, discount: 0, rating: 5.0, reviews: 87, stock: 2, isNew: false, isLimited: false, isRare: true, isSoon: false,
    description: 'Преміальна статуетка Гоку у формі Ультра Інстинкт від MegaHouse. PVC, POM фігурка GEM серії. Захоплюючі деталі і чудова поза — справжня перлина колекції.',
    specs: { height: '28 см', material: 'PVC / ABS', brand: 'MegaHouse', collection: 'Dragon Ball Super', year: '2024', edition: 'GEM Series' },
    images: ['images/prod-5-1.svg','images/prod-5-2.svg','images/prod-5-3.svg'],
    tags: ['anime','dragonball','goku','rare'] },

  { id: 6, name: 'Nendoroid Rem Re:Zero #663', category: 'Аніме-фігурки', catKey: 'anime', price: 2800, discount: 0, rating: 4.9, reviews: 203, stock: 5, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Офіційний Нендоройд Рем з Re:Zero від Good Smile Company. У комплекті 3 змінних обличчя та аксесуари. Шарнірна фігурка 10 см.',
    specs: { height: '10 см', material: 'ABS / PVC', brand: 'Good Smile Company', collection: 'Re:Zero', year: '2023', edition: 'Стандартна' },
    images: ['images/prod-6-1.svg','images/prod-6-2.svg','images/prod-6-3.svg'],
    tags: ['anime','rezero','nendoroid'] },

  { id: 7, name: 'Scale Figure Makima Chainsaw Man 1/7', category: 'Аніме-фігурки', catKey: 'anime', price: 6200, discount: 20, rating: 4.8, reviews: 134, stock: 1, isNew: true, isLimited: true, isRare: true, isSoon: false,
    description: 'Масштабна фігурка Макіми з Людини-Бензопили 1/7 від Kotobukiya. Неймовірна деталізація і якість покриття. Лімітоване перше видання з сертифікатом.',
    specs: { height: '24 см', material: 'PVC / ABS', brand: 'Kotobukiya', collection: 'Chainsaw Man', year: '2025', edition: '1/7 Scale Limited' },
    images: ['images/prod-7-1.svg','images/prod-7-2.svg','images/prod-7-3.svg'],
    tags: ['anime','chainsawman','scale','rare','limited'] },

  { id: 8, name: 'Nendoroid Link Breath of the Wild', category: 'Аніме-фігурки', catKey: 'anime', price: 2400, discount: 0, rating: 4.7, reviews: 98, stock: 7, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Нендоройд Лінка з гри Breath of the Wild від Good Smile Company. У комплекті меч, щит, лук і аксесуари.',
    specs: { height: '10 см', material: 'ABS / PVC', brand: 'Good Smile Company', collection: 'The Legend of Zelda', year: '2023', edition: 'Стандартна' },
    images: ['images/prod-8-1.svg','images/prod-8-2.svg','images/prod-8-3.svg'],
    tags: ['gaming','zelda','link','nendoroid'] },

  // ---- Marvel ----
  { id: 9, name: 'Hot Toys Iron Man MK85 1/6 Scale', category: 'Marvel', catKey: 'marvel', price: 18500, discount: 0, rating: 5.0, reviews: 45, stock: 1, isNew: false, isLimited: false, isRare: true, isSoon: false,
    description: 'Колекційна фігурка Залізної Людини MK85 у масштабі 1/6 від Hot Toys. Більше 50 точок артикуляції, текстильний костюм, LED підсвічування. Справжній музейний експонат.',
    specs: { height: '32 см', material: 'Пластик / Метал / Тканина', brand: 'Hot Toys', collection: 'Avengers: Endgame', year: '2024', edition: '1/6 Scale' },
    images: ['images/prod-9-1.svg','images/prod-9-2.svg','images/prod-9-3.svg'],
    tags: ['marvel','ironman','hottoys','rare'] },

  { id: 10, name: 'Marvel Legends Wolverine (Logan)', category: 'Marvel', catKey: 'marvel', price: 1450, discount: 0, rating: 4.5, reviews: 167, stock: 9, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Фігурка Росомахи з серії Marvel Legends від Hasbro. 15 см, 20+ точок артикуляції, з аксесуарами.',
    specs: { height: '15 см', material: 'PVC / ABS', brand: 'Hasbro', collection: 'Marvel Legends', year: '2023', edition: 'Стандартна' },
    images: ['images/prod-10-1.svg','images/prod-10-2.svg','images/prod-10-3.svg'],
    tags: ['marvel','wolverine','legends'] },

  { id: 11, name: 'Funko POP! Deadpool & Wolverine Duo', category: 'Marvel', catKey: 'marvel', price: 1680, discount: 25, rating: 4.9, reviews: 321, stock: 6, isNew: true, isLimited: false, isRare: false, isSoon: false,
    description: 'Ексклюзивний набір двох фігурок Дедпула і Росомахи з однойменного фільму 2024 року. Дует Pack.',
    specs: { height: '10 см', material: 'Вініл', brand: 'Funko', collection: 'Deadpool & Wolverine', year: '2025', edition: '2-Pack' },
    images: ['images/prod-11-1.svg','images/prod-11-2.svg','images/prod-11-3.svg'],
    tags: ['marvel','deadpool','wolverine','funko'] },

  // ---- DC Comics ----
  { id: 12, name: 'McFarlane Toys The Joker (Folie à Deux)', category: 'DC Comics', catKey: 'dc', price: 2100, discount: 0, rating: 4.4, reviews: 78, stock: 11, isNew: true, isLimited: false, isRare: false, isSoon: false,
    description: 'Офіційна фігурка Джокера від McFarlane Toys. Деталізована, рухомі суглоби, з аксесуарами.',
    specs: { height: '18 см', material: 'PVC / ABS', brand: 'McFarlane Toys', collection: 'DC Multiverse', year: '2025', edition: 'Стандартна' },
    images: ['images/prod-12-1.svg','images/prod-12-2.svg','images/prod-12-3.svg'],
    tags: ['dc','joker','mcfarlane'] },

  { id: 13, name: 'Hot Toys Batman (1989) Michael Keaton', category: 'DC Comics', catKey: 'dc', price: 15800, discount: 0, rating: 5.0, reviews: 32, stock: 1, isNew: false, isLimited: false, isRare: true, isSoon: false,
    description: 'Іконічна фігурка Бетмена 1989 року у виконанні Майкла Кітона від Hot Toys. 1/6 масштаб, текстильний костюм, аксесуари.',
    specs: { height: '30 см', material: 'Пластик / Метал / Тканина', brand: 'Hot Toys', collection: 'Batman (1989)', year: '2023', edition: '1/6 Scale' },
    images: ['images/prod-13-1.svg','images/prod-13-2.svg','images/prod-13-3.svg'],
    tags: ['dc','batman','hottoys','rare'] },

  // ---- LEGO ----
  { id: 14, name: 'LEGO Star Wars Millennium Falcon 75257', category: 'LEGO', catKey: 'lego', price: 8900, discount: 0, rating: 4.9, reviews: 445, stock: 4, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Легендарний LEGO Star Wars Millennium Falcon. 1351 деталь, мінімальний вік 9+. Включає персонажів Хана Соло, Чубаки, Рей та ін.',
    specs: { height: '14 см', material: 'ABS Пластик', brand: 'LEGO', collection: 'Star Wars', year: '2023', edition: 'Стандартна' },
    images: ['images/prod-14-1.svg','images/prod-14-2.svg','images/prod-14-3.svg'],
    tags: ['lego','starwars'] },

  { id: 15, name: 'LEGO Icons Botanicals Bouquet 10280', category: 'LEGO', catKey: 'lego', price: 2400, discount: 10, rating: 4.8, reviews: 234, stock: 18, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'LEGO Icons квітковий букет. 756 деталей, красивий декор для дому або офісу. Відмінний подарунок.',
    specs: { height: '21 см', material: 'ABS Пластик', brand: 'LEGO', collection: 'Icons Botanicals', year: '2023', edition: 'Стандартна' },
    images: ['images/prod-15-1.svg','images/prod-15-2.svg','images/prod-15-3.svg'],
    tags: ['lego','botanical'] },

  { id: 16, name: 'LEGO Creator Expert Eiffel Tower 10307', category: 'LEGO', catKey: 'lego', price: 12500, discount: 0, rating: 4.9, reviews: 189, stock: 3, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Іконічна Ейфелева вежа від LEGO Creator Expert. 10001 деталь, висота 149 см! Найбільший LEGO набір.',
    specs: { height: '149 см (у зборі)', material: 'ABS Пластик', brand: 'LEGO', collection: 'Creator Expert', year: '2023', edition: 'Creator Expert' },
    images: ['images/prod-16-1.svg','images/prod-16-2.svg','images/prod-16-3.svg'],
    tags: ['lego','architecture'] },

  // ---- Gaming ----
  { id: 17, name: 'Nendoroid Geralt of Rivia (The Witcher)', category: 'Ігрові персонажі', catKey: 'gaming', price: 3100, discount: 0, rating: 4.8, reviews: 112, stock: 6, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Нендоройд Геральта з Рівії від Good Smile Company. У комплекті 3 обличчя, Цирі-фігурка та аксесуари.',
    specs: { height: '10 см', material: 'ABS / PVC', brand: 'Good Smile Company', collection: 'The Witcher 3', year: '2024', edition: 'DX Version' },
    images: ['images/prod-17-1.svg','images/prod-17-2.svg','images/prod-17-3.svg'],
    tags: ['gaming','witcher','nendoroid'] },

  { id: 18, name: 'Dark Souls — Solaire of Astora Figma', category: 'Ігрові персонажі', catKey: 'gaming', price: 3800, discount: 0, rating: 4.9, reviews: 67, stock: 2, isNew: false, isLimited: false, isRare: true, isSoon: false,
    description: 'Figma фігурка Солера з Астора з Dark Souls. Шарнірна, висока деталізація, у комплекті аксесуари та підставка.',
    specs: { height: '15 см', material: 'ABS / PVC', brand: 'Max Factory', collection: 'Dark Souls', year: '2023', edition: 'Figma' },
    images: ['images/prod-18-1.svg','images/prod-18-2.svg','images/prod-18-3.svg'],
    tags: ['gaming','darksouls','figma','rare'] },

  { id: 19, name: 'Funko POP! Kratos — God of War Ragnarök', category: 'Ігрові персонажі', catKey: 'gaming', price: 950, discount: 0, rating: 4.6, reviews: 143, stock: 14, isNew: true, isLimited: false, isRare: false, isSoon: false,
    description: 'Офіційний Funko POP! Кратоса з God of War Ragnarök. Вінілова фігурка з бойовою позою.',
    specs: { height: '10 см', material: 'Вініл', brand: 'Funko', collection: 'God of War', year: '2024', edition: 'Стандартна' },
    images: ['images/prod-19-1.svg','images/prod-19-2.svg','images/prod-19-3.svg'],
    tags: ['gaming','godofwar','funko'] },

  // ---- Films / Series ----
  { id: 20, name: 'Star Wars Black Series Darth Vader', category: 'Фільми та серіали', catKey: 'films', price: 2200, discount: 0, rating: 4.8, reviews: 289, stock: 10, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Фігурка Дарта Вейдера з серії Black Series від Hasbro. 15 см, деталізована артикуляція, з розсувним червоним мечем.',
    specs: { height: '15 см', material: 'PVC / ABS', brand: 'Hasbro', collection: 'Star Wars Black Series', year: '2024', edition: 'Стандартна' },
    images: ['images/prod-20-1.svg','images/prod-20-2.svg','images/prod-20-3.svg'],
    tags: ['starwars','darthvader','blackseries'] },

  { id: 21, name: 'The Mandalorian & Grogu — 1/6 Scale', category: 'Фільми та серіали', catKey: 'films', price: 9800, discount: 15, rating: 5.0, reviews: 54, stock: 2, isNew: false, isLimited: true, isRare: true, isSoon: false,
    description: 'Лімітований набір Мандалорця і Малюка Йоди у масштабі 1/6 від Hot Toys. Неймовірна деталізація, текстильний одяг.',
    specs: { height: '30 см (Мандалорець), 11 см (Ґрогу)', material: 'Пластик / Метал / Тканина', brand: 'Hot Toys', collection: 'The Mandalorian', year: '2024', edition: '1/6 Scale Set' },
    images: ['images/prod-21-1.svg','images/prod-21-2.svg','images/prod-21-3.svg'],
    tags: ['starwars','mandalorian','hottoys','limited','rare'] },

  // ---- Cars ----
  { id: 22, name: 'Hot Wheels RLC Exclusive Ferrari 250 GTO', category: 'Колекційні машинки', catKey: 'cars', price: 3400, discount: 0, rating: 4.7, reviews: 76, stock: 1, isNew: false, isLimited: true, isRare: true, isSoon: false,
    description: 'Ексклюзивна модель Ferrari 250 GTO з лінії Hot Wheels RLC. Металевий корпус, реалістичне оздоблення, нумерована серія.',
    specs: { height: '5 см', material: 'Лита сталь / Пластик', brand: 'Hot Wheels', collection: 'RLC Exclusive', year: '2024', edition: 'Нумерована' },
    images: ['images/prod-22-1.svg','images/prod-22-2.svg','images/prod-22-3.svg'],
    tags: ['cars','hotwheels','ferrari','limited','rare'] },

  { id: 23, name: 'Matchbox Superfast 1970 Ford Escort', category: 'Колекційні машинки', catKey: 'cars', price: 680, discount: 0, rating: 4.3, reviews: 45, stock: 20, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Вінтажна модель Ford Escort 1970 р. з серії Matchbox Superfast. Відтворення оригінальної моделі 1970-х.',
    specs: { height: '5 см', material: 'Лита сталь', brand: 'Matchbox', collection: 'Superfast Heritage', year: '2023', edition: 'Стандартна' },
    images: ['images/prod-23-1.svg','images/prod-23-2.svg','images/prod-23-3.svg'],
    tags: ['cars','matchbox','vintage'] },

  // ---- Statues ----
  { id: 24, name: 'Iron Studios Batman 1/10 — Art Scale', category: 'Статуетки', catKey: 'statues', price: 5600, discount: 0, rating: 4.9, reviews: 38, stock: 3, isNew: false, isLimited: false, isRare: true, isSoon: false,
    description: 'Преміальна статуетка Бетмена 1/10 від Iron Studios. Ручний розпис, деталізована основа.',
    specs: { height: '21 см', material: 'PVC / Поліуретан', brand: 'Iron Studios', collection: 'DC Comics', year: '2024', edition: 'Art Scale 1/10' },
    images: ['images/prod-24-1.svg','images/prod-24-2.svg','images/prod-24-3.svg'],
    tags: ['dc','batman','ironstudios','rare'] },

  { id: 25, name: 'Sideshow Premium Format The Hulk', category: 'Статуетки', catKey: 'statues', price: 24000, discount: 0, rating: 5.0, reviews: 12, stock: 1, isNew: false, isLimited: true, isRare: true, isSoon: false,
    description: 'Масштабна статуетка Халка від Sideshow Collectibles. Premium Format, 55 см висота, ручний розпис, лімітований тираж 2000 шт.',
    specs: { height: '55 см', material: 'Поліуретанова смола / Тканина', brand: 'Sideshow', collection: 'Marvel', year: '2024', edition: 'Premium Format' },
    images: ['images/prod-25-1.svg','images/prod-25-2.svg','images/prod-25-3.svg'],
    tags: ['marvel','hulk','sideshow','rare','limited'] },

  // ---- Plush ----
  { id: 26, name: 'Pokémon Gengar Plush XXL (45 см)', category: 'М\'які іграшки', catKey: 'plush', price: 890, discount: 0, rating: 4.8, reviews: 312, stock: 25, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Велика м\'яка іграшка Генгара XXL 45 см від Pokémon Center. Офіційний ліцензований товар.',
    specs: { height: '45 см', material: 'Поліестер / Плюш', brand: 'Pokémon Center', collection: 'Pokémon', year: '2024', edition: 'XXL' },
    images: ['images/prod-26-1.svg','images/prod-26-2.svg','images/prod-26-3.svg'],
    tags: ['pokemon','plush','gengar'] },

  { id: 27, name: 'Baby Yoda (Grogu) Plush 30 см', category: 'М\'які іграшки', catKey: 'plush', price: 650, discount: 20, rating: 4.9, reviews: 487, stock: 30, isNew: false, isLimited: false, isRare: false, isSoon: false,
    description: 'Офіційна м\'яка іграшка Малюка Йоди (Ґрогу) 30 см від Hasbro. З мімічними вушками.',
    specs: { height: '30 см', material: 'Поліестер / Плюш', brand: 'Hasbro', collection: 'The Mandalorian', year: '2024', edition: 'Стандартна' },
    images: ['images/prod-27-1.svg','images/prod-27-2.svg','images/prod-27-3.svg'],
    tags: ['starwars','grogu','plush'] },

  // ---- Rare & Limited ----
  { id: 28, name: 'Mezco One:12 Judge Dredd (Comic Edition)', category: 'Рідкісні та лімітовані', catKey: 'rare', price: 7200, discount: 0, rating: 5.0, reviews: 18, stock: 1, isNew: false, isLimited: true, isRare: true, isSoon: false,
    description: 'Ультра рідкісна фігурка Судді Дредда від Mezco у стилі коміксів. 1/12 масштаб, тканинний одяг, зброя.',
    specs: { height: '15 см', material: 'PVC / Метал / Тканина', brand: 'Mezco', collection: 'Judge Dredd', year: '2022', edition: '1/12 Comic Edition' },
    images: ['images/prod-28-1.svg','images/prod-28-2.svg','images/prod-28-3.svg'],
    tags: ['rare','limited','mezco','judgedredd'] },

  { id: 29, name: 'Transformers MPM-12 Optimus Prime', category: 'Рідкісні та лімітовані', catKey: 'rare', price: 11500, discount: 0, rating: 4.8, reviews: 29, stock: 2, isNew: false, isLimited: true, isRare: true, isSoon: false,
    description: 'Офіційна Masterpiece Movie серія Оптимуса Прайма MPM-12. Трансформується, 32 см висота. Лімітований випуск.',
    specs: { height: '32 см', material: 'ABS / PVC / Метал', brand: 'Takara Tomy', collection: 'Transformers Masterpiece', year: '2024', edition: 'MPM-12' },
    images: ['images/prod-29-1.svg','images/prod-29-2.svg','images/prod-29-3.svg'],
    tags: ['rare','limited','transformers'] },

  { id: 30, name: 'Alien Xenomorph Big Chap 1/6 (NECA)', category: 'Рідкісні та лімітовані', catKey: 'rare', price: 8900, discount: 0, rating: 5.0, reviews: 22, stock: 1, isNew: true, isLimited: true, isRare: true, isSoon: false,
    description: 'Іконічна велика фігурка Ксеноморфа від NECA. 46 см висота, рухомий хвіст та щелепа, рідкісний раритет.',
    specs: { height: '46 см', material: 'PVC / Гума', brand: 'NECA', collection: 'Alien', year: '2023', edition: 'Ultimate 1/6' },
    images: ['images/prod-30-1.svg','images/prod-30-2.svg','images/prod-30-3.svg'],
    tags: ['rare','limited','neca','alien'] },

  // ---- Coming Soon ----
  { id: 31, name: 'Funko POP! Dune Part Two Paul Atreides', category: 'Funko POP!', catKey: 'funko', price: 950, discount: 0, rating: 0, reviews: 0, stock: 0, isNew: false, isLimited: false, isRare: false, isSoon: true,
    description: 'Нова фігурка Пола Атрейдеса з Дюни — Частина Два. Очікується незабаром.',
    specs: { height: '10 см', material: 'Вініл', brand: 'Funko', collection: 'Dune Part Two', year: '2025', edition: 'Стандартна' },
    images: ['images/prod-31-1.svg','images/prod-31-2.svg','images/prod-31-3.svg'],
    tags: ['funko','dune','soon'] },

  { id: 32, name: 'Hot Toys Captain America Brave New World', category: 'Marvel', catKey: 'marvel', price: 16500, discount: 0, rating: 0, reviews: 0, stock: 0, isNew: false, isLimited: true, isRare: false, isSoon: true,
    description: 'Нова фігурка 1/6 Капітана Америки з фільму Brave New World від Hot Toys. Прийом передзамовлень.',
    specs: { height: '31 см', material: 'Пластик / Метал / Тканина', brand: 'Hot Toys', collection: 'Captain America: Brave New World', year: '2025', edition: '1/6 Scale' },
    images: ['images/prod-32-1.svg','images/prod-32-2.svg','images/prod-32-3.svg'],
    tags: ['marvel','captain','hottoys','limited','soon'] },

  // ---- Pokémon Cards (TCG) ----
  { id: 33, name: 'Charizard VMAX Shiny — Shining Fates #SV107', category: 'Картки Pokémon', catKey: 'pokemon-cards', price: 6800, discount: 10, rating: 5.0, reviews: 94, stock: 3, isNew: true, isLimited: true, isRare: true, isSoon: false,
    description: 'Оригінальна голографічна картка Charizard VMAX Shiny Vault (#SV107/SV122) із сету Shining Fates. Стан Near Mint / Mint, поставляється у жорсткому протекторі Toploader + Ultra Pro Sleeve.',
    specs: { height: '8.8 × 6.3 см', material: 'Картон Foil Holo', brand: 'The Pokémon Company', collection: 'Shining Fates', year: '2024', edition: 'Secret Rare' },
    tcgMeta: { type: 'fire', typeLabel: '🔥 Fire', rarity: 'Secret Rare', cardNumber: 'SV107/SV122', condition: 'Near Mint (NM)' },
    images: ['images/prod-33-1.svg','images/prod-33-2.svg','images/prod-33-3.svg'],
    tags: ['pokemon','cards','charizard','shiny','rare'] },

  { id: 34, name: 'Pikachu with Grey Felt Hat — Van Gogh Promo', category: 'Картки Pokémon', catKey: 'pokemon-cards', price: 7900, discount: 0, rating: 5.0, reviews: 162, stock: 2, isNew: true, isLimited: true, isRare: true, isSoon: false,
    description: 'Культова ексклюзивна промо-картка Pikachu у сірому фетровому капелюсі (коллаборація Pokémon × Van Gogh Museum Amsterdam, SVP EN 085). Заводська прозора упаковка.',
    specs: { height: '8.8 × 6.3 см', material: 'Колекційний картон', brand: 'The Pokémon Company', collection: 'SV Black Star Promos', year: '2024', edition: 'Museum Promo' },
    tcgMeta: { type: 'electric', typeLabel: '⚡ Electric', rarity: 'Promo', cardNumber: 'SVP EN 085', condition: 'Sealed Mint' },
    images: ['images/prod-34-1.svg','images/prod-34-2.svg','images/prod-34-3.svg'],
    tags: ['pokemon','cards','pikachu','vangogh','promo','limited','rare'] },

  { id: 35, name: 'Umbreon VMAX Alt Art — Evolving Skies #215', category: 'Картки Pokémon', catKey: 'pokemon-cards', price: 29500, discount: 0, rating: 5.0, reviews: 48, stock: 1, isNew: false, isLimited: true, isRare: true, isSoon: false,
    description: 'Легендарна "Moonbreon" — найбажаніша картка сучасної ери Sword & Shield! Umbreon VMAX Secret Alternate Art (#215/203) із сету Evolving Skies. Ідеальне центрування.',
    specs: { height: '8.8 × 6.3 см', material: 'Textured Foil Holo', brand: 'The Pokémon Company', collection: 'Evolving Skies', year: '2023', edition: 'Alt Art Secret Rare' },
    tcgMeta: { type: 'dark', typeLabel: '🌙 Dark', rarity: 'Alt Art', cardNumber: '215/203', condition: 'Mint (M)' },
    images: ['images/prod-35-1.svg','images/prod-35-2.svg','images/prod-35-3.svg'],
    tags: ['pokemon','cards','umbreon','moonbreon','altart','rare'] },

  { id: 36, name: 'Mewtwo & Mew GX Tag Team — Unified Minds #222', category: 'Картки Pokémon', catKey: 'pokemon-cards', price: 4200, discount: 15, rating: 4.9, reviews: 73, stock: 4, isNew: false, isLimited: false, isRare: true, isSoon: false,
    description: 'Дует-картка Mewtwo & Mew GX Tag Team Full Art із сету Sun & Moon Unified Minds. Текстурований голографічний візерунок, англійська мова.',
    specs: { height: '8.8 × 6.3 см', material: 'Textured Foil', brand: 'The Pokémon Company', collection: 'Unified Minds', year: '2023', edition: 'Ultra Rare' },
    tcgMeta: { type: 'psychic', typeLabel: '🔮 Psychic', rarity: 'Ultra Rare', cardNumber: '222/236', condition: 'Near Mint (NM)' },
    images: ['images/prod-36-1.svg','images/prod-36-2.svg','images/prod-36-3.svg'],
    tags: ['pokemon','cards','mewtwo','mew','tagteam'] },

  { id: 37, name: 'Rayquaza VMAX Alt Art — Evolving Skies #218', category: 'Картки Pokémon', catKey: 'pokemon-cards', price: 14900, discount: 0, rating: 4.9, reviews: 57, stock: 2, isNew: false, isLimited: true, isRare: true, isSoon: false,
    description: 'Секретна альтернативна картка Rayquaza VMAX (#218/203) із лісовою ілюстрацією. Текстуроване золото-смарагдове тиснення.',
    specs: { height: '8.8 × 6.3 см', material: 'Textured Foil Holo', brand: 'The Pokémon Company', collection: 'Evolving Skies', year: '2024', edition: 'Secret Alt Art' },
    tcgMeta: { type: 'dragon', typeLabel: '🐉 Dragon', rarity: 'Alt Art', cardNumber: '218/203', condition: 'Near Mint (NM)' },
    images: ['images/prod-37-1.svg','images/prod-37-2.svg','images/prod-37-3.svg'],
    tags: ['pokemon','cards','rayquaza','altart','rare'] },

  { id: 38, name: 'Gengar VMAX Alt Art — Fusion Strike #271', category: 'Картки Pokémon', catKey: 'pokemon-cards', price: 12400, discount: 10, rating: 5.0, reviews: 81, stock: 2, isNew: true, isLimited: true, isRare: true, isSoon: false,
    description: 'Харизматична Alt Art картка Gengar VMAX (#271/264) з сету Fusion Strike. Одна з найпопулярніших карток серед фанатів привидів.',
    specs: { height: '8.8 × 6.3 см', material: 'Textured Foil Holo', brand: 'The Pokémon Company', collection: 'Fusion Strike', year: '2024', edition: 'Secret Alt Art' },
    tcgMeta: { type: 'dark', typeLabel: '🌙 Dark', rarity: 'Alt Art', cardNumber: '271/264', condition: 'Mint (M)' },
    images: ['images/prod-38-1.svg','images/prod-38-2.svg','images/prod-38-3.svg'],
    tags: ['pokemon','cards','gengar','altart','limited'] },

  { id: 39, name: 'Pokémon Scarlet & Violet 151 Booster Box', category: 'Картки Pokémon', catKey: 'pokemon-cards', price: 5400, discount: 12, rating: 4.9, reviews: 215, stock: 9, isNew: true, isLimited: false, isRare: false, isSoon: false,
    description: 'Запечатаний дисплей бустерів легендарного ювілейного сету 151 (оригінальні 151 покемонів Канто). Офіційна заводська плівка, шанс зловити Charizard ex SAR та Master Ball Reverse Holo!',
    specs: { height: '14 × 12 см (Box)', material: 'Запечатаний дисплей', brand: 'The Pokémon Company', collection: 'Scarlet & Violet 151', year: '2025', edition: 'Booster Box' },
    tcgMeta: { type: 'box', typeLabel: '📦 Sealed Box', rarity: 'Booster Box', cardNumber: 'SV2a / 151', condition: 'Factory Sealed' },
    images: ['images/prod-39-1.svg','images/prod-39-2.svg','images/prod-39-3.svg'],
    tags: ['pokemon','cards','151','booster','sealed'] },

  { id: 40, name: 'Lugia V Alt Art — Silver Tempest #186', category: 'Картки Pokémon', catKey: 'pokemon-cards', price: 7200, discount: 0, rating: 4.8, reviews: 64, stock: 5, isNew: false, isLimited: false, isRare: true, isSoon: false,
    description: 'Атмосферна Alternate Art картка Lugia V (#186/195) із сету Silver Tempest. Темні штормові хвилі та сріблястий голографічний блиск.',
    specs: { height: '8.8 × 6.3 см', material: 'Textured Foil Holo', brand: 'The Pokémon Company', collection: 'Silver Tempest', year: '2024', edition: 'Ultra Rare Alt Art' },
    tcgMeta: { type: 'colorless', typeLabel: '⭐ Colorless', rarity: 'Alt Art', cardNumber: '186/195', condition: 'Near Mint (NM)' },
    images: ['images/prod-40-1.svg','images/prod-40-2.svg','images/prod-40-3.svg'],
    tags: ['pokemon','cards','lugia','altart','rare'] },
];

// ---- Categories list ----
const CATEGORIES = [
  { key: 'all', label: 'Всі', icon: '🏪' },
  { key: 'funko', label: 'Funko POP!', icon: '🎭' },
  { key: 'anime', label: 'Аніме', icon: '⛩️' },
  { key: 'pokemon-cards', label: 'Картки Pokémon', icon: '🃏' },
  { key: 'marvel', label: 'Marvel', icon: '🦸' },
  { key: 'dc', label: 'DC Comics', icon: '🦇' },
  { key: 'lego', label: 'LEGO', icon: '🧱' },
  { key: 'gaming', label: 'Ігрові', icon: '🎮' },
  { key: 'films', label: 'Фільми', icon: '🎬' },
  { key: 'cars', label: 'Машинки', icon: '🏎️' },
  { key: 'statues', label: 'Статуетки', icon: '🏛️' },
  { key: 'plush', label: 'М\'які', icon: '🧸' },
  { key: 'rare', label: 'Рідкісні', icon: '💎' },
];

// ---- Seed Demo Users & Orders ----
function seedDemoDataIfNeeded() {
  const users = getUsers();
  let changed = false;
  if (!users.find(u => u.email === 'admin@hub.ua')) {
    users.push({
      id: 1000,
      firstName: 'Адмін',
      lastName: 'Hub',
      email: 'admin@hub.ua',
      password: 'admin123',
      isAdmin: true,
      avatar: '',
      phone: '+380 44 000 0000',
      createdAt: new Date().toISOString(),
      orders: ['CH-DEMO-1', 'CH-DEMO-2']
    });
    changed = true;
  }
  if (!users.find(u => u.email === 'user@hub.ua')) {
    users.push({
      id: 1001,
      firstName: 'Іван',
      lastName: 'Колектор',
      email: 'user@hub.ua',
      password: 'user123',
      isAdmin: false,
      avatar: '',
      phone: '+380 50 123 4567',
      createdAt: new Date().toISOString(),
      orders: ['CH-DEMO-3']
    });
    changed = true;
  }
  if (changed) saveUsers(users);

  const orders = getOrders();
  if (orders.length === 0) {
    saveOrders([
      {
        id: 'CH-DEMO-1',
        userId: 1000,
        userEmail: 'admin@hub.ua',
        firstName: 'Адмін',
        lastName: 'Hub',
        phone: '+380440000000',
        city: 'Київ',
        address: 'вул. Хрещатик, 1',
        items: [
          { id: 1, name: 'Funko POP! Spider-Man No Way Home', category: 'Funko POP!', qty: 2, finalPrice: 757, images: ['images/prod-1-1.svg'] },
          { id: 5, name: 'Figurine Goku Ultra Instinct — MegaHouse', category: 'Аніме-фігурки', qty: 1, finalPrice: 4500, images: ['images/prod-5-1.svg'] }
        ],
        total: 6014,
        status: 'delivered',
        payment: 'Карткою онлайн',
        delivery: 'Нова Пошта',
        date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        promoCode: null
      },
      {
        id: 'CH-DEMO-2',
        userId: 1000,
        userEmail: 'admin@hub.ua',
        firstName: 'Адмін',
        lastName: 'Hub',
        phone: '+380440000000',
        city: 'Київ',
        address: 'вул. Хрещатик, 1',
        items: [
          { id: 9, name: 'Hot Toys Iron Man MK85 1/6 Scale', category: 'Marvel', qty: 1, finalPrice: 18500, images: ['images/prod-9-1.svg'] }
        ],
        total: 18500,
        status: 'processing',
        payment: 'Карткою онлайн',
        delivery: 'Самовивіз (Київ)',
        date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        promoCode: null
      },
      {
        id: 'CH-DEMO-3',
        userId: 1001,
        userEmail: 'user@hub.ua',
        firstName: 'Іван',
        lastName: 'Колектор',
        phone: '+380501234567',
        city: 'Львів',
        address: 'просп. Свободи, 15, відд. №3',
        items: [
          { id: 33, name: 'Charizard VMAX Shiny — Shining Fates #SV107', category: 'Картки Pokémon', qty: 1, finalPrice: 6120, images: ['images/prod-33-1.svg'] },
          { id: 15, name: 'LEGO Icons Botanicals Bouquet 10280', category: 'LEGO', qty: 1, finalPrice: 2160, images: ['images/prod-15-1.svg'] }
        ],
        total: 8280,
        status: 'shipped',
        payment: 'Накладений платіж',
        delivery: 'Нова Пошта',
        date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        promoCode: 'COLLECTOR10'
      }
    ]);
  }
}

// ---- Init shared functionality ----
document.addEventListener('DOMContentLoaded', () => {
  seedDemoDataIfNeeded();
  initTheme();
  updateCartBadge();
  updateFavBadge();
  updateAuthUI();
  initScrollAnim();
  setTimeout(hideLoader, 350);

  // Nav search (desktop & mobile)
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
});
