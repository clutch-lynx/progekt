// ============================================================
//  COLLECTOR'S HUB — Admin Panel (admin.js)
// ============================================================

// ---- Constants ----
const ADMIN_EMAIL = 'admin@hub.ua';
const PER_PAGE = 10;

// ---- State ----
let currentSection = 'dashboard';
let productPage = 1;
let productSearch = '';
let productStatusFilter = 'all';
let orderStatusFilter = 'all';
let pendingDeleteFn = null;

// ---- LocalStorage helpers ----
function getCustomProducts() {
  return JSON.parse(localStorage.getItem('ch_custom_products') || '[]');
}
function saveCustomProducts(arr) {
  localStorage.setItem('ch_custom_products', JSON.stringify(arr));
}
function getProductOverrides() {
  return JSON.parse(localStorage.getItem('ch_product_overrides') || '{}');
}
function saveProductOverrides(obj) {
  localStorage.setItem('ch_product_overrides', JSON.stringify(obj));
}

// ---- Merge products (base + custom, apply overrides/deletes) ----
function getAllProducts() {
  const overrides = getProductOverrides();
  const custom = getCustomProducts();
  const base = PRODUCTS
    .filter(p => !overrides[p.id] || !overrides[p.id].__deleted)
    .map(p => overrides[p.id] ? { ...p, ...overrides[p.id] } : p);
  return [...base, ...custom];
}

// ---- Status helpers ----
function statusLabel(s) {
  const map = {
    processing: 'Обробляється',
    shipped: 'Відправлено',
    delivered: 'Доставлено',
    cancelled: 'Скасовано',
  };
  return map[s] || s;
}
function statusClass(s) {
  const map = {
    processing: 'status-processing',
    shipped: 'status-shipped',
    delivered: 'status-delivered',
    cancelled: 'status-cancelled',
  };
  return map[s] || '';
}
function statusBadge(s) {
  return `<span class="status-badge ${statusClass(s)}">${statusLabel(s)}</span>`;
}

// ---- Date formatter ----
function fmtDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch { return iso; }
}

// ---- Access Control ----
function checkAdmin() {
  const user = getCurrentUser();
  if (!user || user.isAdmin !== true) {
    toast('Доступ заборонено. Увійдіть як адміністратор.', 'error', 4000);
    setTimeout(() => { window.location.href = 'login.html'; }, 1500);
    return false;
  }
  return true;
}

// ---- Sidebar ----
function renderSidebar() {
  const links = [
    { id: 'dashboard',   icon: '📊', label: 'Дашборд' },
    { id: 'products',    icon: '📦', label: 'Товари' },
    { id: 'add-product', icon: '➕', label: 'Додати товар' },
    { id: 'orders',      icon: '🛒', label: 'Замовлення' },
    { id: 'users',       icon: '👥', label: 'Користувачі' },
    { id: 'categories',  icon: '🏷️', label: 'Категорії' },
  ];

  const sidebar = document.getElementById('admin-sidebar');
  sidebar.innerHTML = `
    <div class="admin-logo">
      ADMIN PANEL
      <div class="admin-logo-subtitle">COLLECTOR'S HUB</div>
    </div>
    <nav>
      ${links.map(l => `
        <a href="#" class="admin-nav-link ${currentSection === l.id ? 'active' : ''}" data-section="${l.id}">
          <span>${l.icon}</span> ${l.label}
        </a>
      `).join('')}
      <div class="admin-nav-sep"></div>
      <a href="index.html" class="admin-nav-link">
        <span>🔗</span> Повернутись до сайту
      </a>
      <a href="#" class="admin-nav-link" onclick="adminLogout(event)">
        <span>🚪</span> Вийти
      </a>
    </nav>
  `;

  sidebar.querySelectorAll('[data-section]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      navigate(el.dataset.section);
    });
  });
}

function adminLogout(e) {
  e.preventDefault();
  logout();
}

// ---- Navigation ----
function navigate(section) {
  currentSection = section;
  renderSidebar();
  renderSection();
}

function renderSection() {
  const main = document.getElementById('admin-main');
  switch (currentSection) {
    case 'dashboard':   renderDashboard(main); break;
    case 'products':    renderProducts(main);  break;
    case 'add-product': renderAddProduct(main); break;
    case 'orders':      renderOrders(main);    break;
    case 'users':       renderUsers(main);     break;
    case 'categories':  renderCategories(main); break;
    default:            renderDashboard(main);
  }
}

// ==============================================================
//  DASHBOARD
// ==============================================================
function renderDashboard(main) {
  const products = getAllProducts();
  const orders   = getOrders();
  const users    = getUsers();
  const revenue  = orders.reduce((s, o) => s + (o.total || 0), 0);

  // Best-selling by reviews
  const topProducts = [...products].sort((a, b) => (b.reviews || 0) - (a.reviews || 0)).slice(0, 5);

  // Low stock
  const lowStock = products.filter(p => p.stock > 0 && p.stock < 3);

  // Category counts
  const catCounts = {};
  CATEGORIES.filter(c => c.key !== 'all').forEach(c => {
    catCounts[c.label] = products.filter(p => p.catKey === c.key).length;
  });
  const maxCat = Math.max(...Object.values(catCounts), 1);

  // Recent orders (last 5)
  const recentOrders = orders.slice(0, 5);

  main.innerHTML = `
    <div class="section-header">
      <h2>📊 Дашборд</h2>
      <span style="font-size:0.85rem;color:var(--text2);">${new Date().toLocaleDateString('uk-UA', {weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span>
    </div>

    <!-- Stats -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-card-icon">📦</div>
        <div class="stat-card-value">${products.length}</div>
        <div class="stat-card-label">Товарів</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">🛒</div>
        <div class="stat-card-value">${orders.length}</div>
        <div class="stat-card-label">Замовлень</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">👥</div>
        <div class="stat-card-value">${users.length}</div>
        <div class="stat-card-label">Користувачів</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">💰</div>
        <div class="stat-card-value">${formatPrice(revenue)}</div>
        <div class="stat-card-label">Загальний дохід</div>
      </div>
    </div>

    <div class="dash-grid">
      <!-- Recent Orders -->
      <div class="dash-card" style="grid-column:1/-1;">
        <div class="dash-card-title">🕐 Останні замовлення</div>
        ${recentOrders.length === 0 ? '<div class="tbl-empty">Замовлень поки немає</div>' : `
        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Покупець</th>
                <th>Дата</th>
                <th>Статус</th>
                <th>Сума</th>
              </tr>
            </thead>
            <tbody>
              ${recentOrders.map(o => `
                <tr>
                  <td><strong style="color:var(--gold)">${o.id}</strong></td>
                  <td>${escHtml((o.firstName || '') + ' ' + (o.lastName || ''))}</td>
                  <td>${fmtDate(o.date)}</td>
                  <td>${statusBadge(o.status)}</td>
                  <td>${formatPrice(o.total || 0)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>`}
      </div>

      <!-- Best Selling -->
      <div class="dash-card">
        <div class="dash-card-title">🏆 Топ товарів (за відгуками)</div>
        ${topProducts.map((p, i) => `
          <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border);font-size:0.85rem;">
            <span style="color:var(--gold);font-weight:700;width:20px;">${i + 1}</span>
            <img src="${p.images && p.images[0] ? p.images[0] : ''}" class="tbl-img" style="width:32px;height:40px;" onerror="this.src='https://placehold.co/32x40/1a1a1a/c9a84c?text=?'" alt="">
            <span style="flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">${escHtml(p.name)}</span>
            <span style="color:var(--gold);white-space:nowrap;">⭐ ${p.reviews || 0}</span>
          </div>
        `).join('')}
      </div>

      <!-- Low Stock -->
      <div class="dash-card">
        <div class="dash-card-title">⚠️ Малий залишок (< 3 шт.)</div>
        ${lowStock.length === 0
          ? '<div style="color:var(--green);font-size:0.9rem;padding:12px 0;">✅ Всі товари в достатній кількості</div>'
          : lowStock.map(p => `
            <div class="warn-item">
              <span style="overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:200px;">${escHtml(p.name)}</span>
              <span class="warn-stock">⚠️ ${p.stock} шт.</span>
            </div>
          `).join('')}
      </div>

      <!-- Category chart -->
      <div class="dash-card" style="grid-column:1/-1;">
        <div class="dash-card-title">📊 Товари за категоріями</div>
        ${Object.entries(catCounts).filter(([,c]) => c > 0).sort((a,b) => b[1]-a[1]).map(([label, count]) => `
          <div class="cat-bar-row">
            <div class="cat-bar-label">${label}</div>
            <div class="cat-bar-track">
              <div class="cat-bar-fill" style="width:${Math.round(count/maxCat*100)}%"></div>
            </div>
            <div class="cat-bar-count">${count}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// ==============================================================
//  PRODUCTS
// ==============================================================
function renderProducts(main) {
  const allProducts = getAllProducts();
  const filtered = allProducts.filter(p => {
    const q = productSearch.toLowerCase();
    return !q || p.name.toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q);
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  if (productPage > totalPages) productPage = 1;
  const slice = filtered.slice((productPage - 1) * PER_PAGE, productPage * PER_PAGE);

  main.innerHTML = `
    <div class="section-header">
      <h2>📦 Товари</h2>
      <button class="btn btn-gold btn-sm" onclick="navigate('add-product')">➕ Додати товар</button>
    </div>

    <div class="table-toolbar">
      <input type="text" class="table-search" placeholder="🔍 Пошук за назвою або категорією..." value="${escHtml(productSearch)}" oninput="onProductSearch(this.value)">
      <span style="font-size:0.85rem;color:var(--text2);">Знайдено: <strong>${total}</strong></span>
    </div>

    <div class="table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>Фото</th>
            <th>Назва</th>
            <th>Категорія</th>
            <th>Ціна</th>
            <th>Знижка</th>
            <th>Залишок</th>
            <th>Статус</th>
            <th>Дії</th>
          </tr>
        </thead>
        <tbody>
          ${slice.length === 0 ? `<tr><td colspan="8" class="tbl-empty">Товарів не знайдено</td></tr>` :
            slice.map(p => {
              const finalPrice = p.discount ? p.price * (1 - p.discount / 100) : p.price;
              const stockStr = p.stock === 0
                ? `<span style="color:var(--red);">❌ 0</span>`
                : p.stock < 3
                  ? `<span style="color:#f39c12;">⚠️ ${p.stock}</span>`
                  : `<span style="color:var(--green);">✓ ${p.stock}</span>`;
              const statusStr = p.isSoon
                ? '<span class="status-badge" style="background:rgba(14,165,233,0.15);color:#0ea5e9;">Скоро</span>'
                : p.stock === 0
                  ? '<span class="status-badge" style="background:rgba(231,76,60,0.15);color:var(--red);">Немає</span>'
                  : '<span class="status-badge" style="background:rgba(39,174,96,0.15);color:var(--green);">В наявності</span>';
              const isCustom = p.__custom === true;
              return `
                <tr>
                  <td><img src="${p.images && p.images[0] ? p.images[0] : ''}" class="tbl-img" onerror="this.src='https://placehold.co/40x50/1a1a1a/c9a84c?text=?'" alt=""></td>
                  <td style="max-width:220px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;" title="${escHtml(p.name)}">${escHtml(p.name)}</td>
                  <td style="color:var(--text2);">${escHtml(p.category || '')}</td>
                  <td style="color:var(--gold);font-weight:600;">${formatPrice(finalPrice)}</td>
                  <td>${p.discount ? `<span style="color:var(--red);">-${p.discount}%</span>` : '—'}</td>
                  <td>${stockStr}</td>
                  <td>${statusStr}</td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      <button class="btn btn-dark btn-sm" onclick="openEditModal(${p.id}, ${isCustom})">✏️</button>
                      <button class="btn btn-red btn-sm" onclick="confirmDeleteProduct(${p.id}, ${isCustom})">🗑️</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')
          }
        </tbody>
      </table>
    </div>

    ${renderPagination(totalPages, productPage, 'goProductPage')}
  `;
}

function onProductSearch(val) {
  productSearch = val;
  productPage = 1;
  renderProducts(document.getElementById('admin-main'));
}

function goProductPage(page) {
  productPage = page;
  renderProducts(document.getElementById('admin-main'));
  document.getElementById('admin-main').scrollIntoView({ behavior: 'smooth' });
}

function renderPagination(totalPages, currentPage, fnName) {
  if (totalPages <= 1) return '';
  let html = '<div class="admin-pagination">';
  if (currentPage > 1) html += `<button class="admin-page-btn" onclick="${fnName}(${currentPage - 1})">‹</button>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<button class="admin-page-btn ${i === currentPage ? 'active' : ''}" onclick="${fnName}(${i})">${i}</button>`;
  }
  if (currentPage < totalPages) html += `<button class="admin-page-btn" onclick="${fnName}(${currentPage + 1})">›</button>`;
  html += '</div>';
  return html;
}

// ---- Delete product ----
function confirmDeleteProduct(id, isCustom) {
  pendingDeleteFn = () => deleteProduct(id, isCustom);
  document.getElementById('confirm-text').textContent = `Видалити товар #${id}? Цю дію не можна скасувати.`;
  openConfirmModal();
}

function deleteProduct(id, isCustom) {
  if (isCustom) {
    const custom = getCustomProducts().filter(p => p.id !== id);
    saveCustomProducts(custom);
  } else {
    const overrides = getProductOverrides();
    overrides[id] = { ...(overrides[id] || {}), __deleted: true };
    saveProductOverrides(overrides);
  }
  toast('Товар видалено', 'success');
  renderProducts(document.getElementById('admin-main'));
}

// ==============================================================
//  ADD PRODUCT
// ==============================================================
function renderAddProduct(main) {
  main.innerHTML = `
    <div class="section-header">
      <h2>➕ Додати товар</h2>
    </div>
    <div style="background:var(--card);border:1px solid var(--border);border-radius:var(--radius);padding:32px;">
      ${productFormHTML('add')}
      <div style="display:flex;gap:12px;margin-top:28px;">
        <button class="btn btn-gold" onclick="submitAddProduct()">💾 Зберегти товар</button>
        <button class="btn btn-dark" onclick="resetProductForm('add')">🔄 Очистити</button>
      </div>
    </div>
  `;
  attachImagePreview('add');
}

function productFormHTML(prefix, data) {
  const d = data || {};
  const catOptions = CATEGORIES.filter(c => c.key !== 'all').map(c =>
    `<option value="${c.key}" ${d.catKey === c.key ? 'selected' : ''}>${c.label}</option>`
  ).join('');

  return `
    <div class="form-section-title">📌 Основна інформація</div>
    <div class="form-grid-2">
      <div class="form-group">
        <label class="form-label">Назва товару *</label>
        <input type="text" class="form-control" id="${prefix}-name" placeholder="Введіть назву..." value="${escHtml(d.name || '')}">
      </div>
      <div class="form-group">
        <label class="form-label">Категорія *</label>
        <select class="form-control form-select" id="${prefix}-catKey">
          <option value="">— Оберіть —</option>
          ${catOptions}
        </select>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">Опис</label>
      <textarea class="form-control" id="${prefix}-description" rows="4" placeholder="Опис товару...">${escHtml(d.description || '')}</textarea>
    </div>

    <div class="form-section-title">💰 Ціна та залишок</div>
    <div class="form-grid-3">
      <div class="form-group">
        <label class="form-label">Ціна (грн) *</label>
        <input type="number" class="form-control" id="${prefix}-price" min="0" placeholder="0" value="${d.price || ''}">
      </div>
      <div class="form-group">
        <label class="form-label">Знижка % (0–90)</label>
        <input type="number" class="form-control" id="${prefix}-discount" min="0" max="90" placeholder="0" value="${d.discount || 0}">
      </div>
      <div class="form-group">
        <label class="form-label">Залишок (шт.) *</label>
        <input type="number" class="form-control" id="${prefix}-stock" min="0" placeholder="0" value="${d.stock !== undefined ? d.stock : ''}">
      </div>
    </div>

    <div class="form-section-title">📐 Характеристики</div>
    <div class="form-grid-3">
      <div class="form-group">
        <label class="form-label">Висота</label>
        <input type="text" class="form-control" id="${prefix}-height" placeholder="напр. 10 см" value="${escHtml((d.specs && d.specs.height) || '')}">
      </div>
      <div class="form-group">
        <label class="form-label">Матеріал</label>
        <input type="text" class="form-control" id="${prefix}-material" placeholder="напр. PVC" value="${escHtml((d.specs && d.specs.material) || '')}">
      </div>
      <div class="form-group">
        <label class="form-label">Бренд</label>
        <input type="text" class="form-control" id="${prefix}-brand" placeholder="напр. Funko" value="${escHtml((d.specs && d.specs.brand) || '')}">
      </div>
      <div class="form-group">
        <label class="form-label">Колекція</label>
        <input type="text" class="form-control" id="${prefix}-collection" placeholder="напр. Marvel" value="${escHtml((d.specs && d.specs.collection) || '')}">
      </div>
      <div class="form-group">
        <label class="form-label">Рік</label>
        <input type="number" class="form-control" id="${prefix}-year" placeholder="2024" value="${(d.specs && d.specs.year) || ''}">
      </div>
      <div class="form-group">
        <label class="form-label">Видання</label>
        <input type="text" class="form-control" id="${prefix}-edition" placeholder="напр. Лімітована" value="${escHtml((d.specs && d.specs.edition) || '')}">
      </div>
    </div>

    <div class="form-section-title">🏷️ Мітки</div>
    <div class="checkbox-row">
      <label class="check-item">
        <input type="checkbox" id="${prefix}-isNew" ${d.isNew ? 'checked' : ''}> Новинка
      </label>
      <label class="check-item">
        <input type="checkbox" id="${prefix}-isLimited" ${d.isLimited ? 'checked' : ''}> Лімітована
      </label>
      <label class="check-item">
        <input type="checkbox" id="${prefix}-isRare" ${d.isRare ? 'checked' : ''}> Рідкісна
      </label>
      <label class="check-item">
        <input type="checkbox" id="${prefix}-isSoon" ${d.isSoon ? 'checked' : ''}> Скоро
      </label>
    </div>

    <div class="form-section-title">🖼️ Зображення (URL або завантаження файлу)</div>
    <div class="form-grid-3">
      <div class="form-group">
        <label class="form-label">Зображення 1 *</label>
        <input type="text" class="form-control" id="${prefix}-img1" placeholder="URL або завантажте файл" value="${escHtml((d.images && d.images[0]) || '')}" oninput="updateImgPreview('${prefix}')">
        <label class="btn btn-dark btn-sm" style="margin-top:8px;cursor:pointer;">
          📁 Завантажити фото
          <input type="file" accept="image/*" style="display:none;" onchange="handleAdminImageUpload(event, '${prefix}', 1)">
        </label>
        <img id="${prefix}-img-preview" class="img-preview ${(d.images && d.images[0]) ? '' : 'hidden'}" src="${(d.images && d.images[0]) ? escHtml(d.images[0]) : ''}" alt="Preview">
      </div>
      <div class="form-group">
        <label class="form-label">Зображення 2</label>
        <input type="text" class="form-control" id="${prefix}-img2" placeholder="URL або завантажте файл" value="${escHtml((d.images && d.images[1]) || '')}">
        <label class="btn btn-dark btn-sm" style="margin-top:8px;cursor:pointer;">
          📁 Завантажити фото
          <input type="file" accept="image/*" style="display:none;" onchange="handleAdminImageUpload(event, '${prefix}', 2)">
        </label>
      </div>
      <div class="form-group">
        <label class="form-label">Зображення 3</label>
        <input type="text" class="form-control" id="${prefix}-img3" placeholder="URL або завантажте файл" value="${escHtml((d.images && d.images[2]) || '')}">
        <label class="btn btn-dark btn-sm" style="margin-top:8px;cursor:pointer;">
          📁 Завантажити фото
          <input type="file" accept="image/*" style="display:none;" onchange="handleAdminImageUpload(event, '${prefix}', 3)">
        </label>
      </div>
    </div>
  `;
}

function handleAdminImageUpload(event, prefix, slot) {
  const file = event.target.files[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) {
    toast('Максимальний розмір файлу — 2 МБ', 'error');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const inp = document.getElementById(`${prefix}-img${slot}`);
    if (inp) inp.value = reader.result;
    if (slot === 1) updateImgPreview(prefix);
    toast('Фото завантажено ✅', 'success');
  };
  reader.readAsDataURL(file);
}

function attachImagePreview(prefix) {
  const img1 = document.getElementById(`${prefix}-img1`);
  if (img1) img1.addEventListener('input', () => updateImgPreview(prefix));
}

function updateImgPreview(prefix) {
  const url = document.getElementById(`${prefix}-img1`).value.trim();
  const preview = document.getElementById(`${prefix}-img-preview`);
  if (!preview) return;
  if (url) {
    preview.src = url;
    preview.classList.remove('hidden');
  } else {
    preview.classList.add('hidden');
  }
}

function getFormData(prefix) {
  const name = document.getElementById(`${prefix}-name`).value.trim();
  const catKey = document.getElementById(`${prefix}-catKey`).value;
  const price = parseFloat(document.getElementById(`${prefix}-price`).value);
  const discount = parseInt(document.getElementById(`${prefix}-discount`).value) || 0;
  const stock = parseInt(document.getElementById(`${prefix}-stock`).value);
  const description = document.getElementById(`${prefix}-description`).value.trim();
  const height = document.getElementById(`${prefix}-height`).value.trim();
  const material = document.getElementById(`${prefix}-material`).value.trim();
  const brand = document.getElementById(`${prefix}-brand`).value.trim();
  const collection = document.getElementById(`${prefix}-collection`).value.trim();
  const year = document.getElementById(`${prefix}-year`).value.trim();
  const edition = document.getElementById(`${prefix}-edition`).value.trim();
  const isNew = document.getElementById(`${prefix}-isNew`).checked;
  const isLimited = document.getElementById(`${prefix}-isLimited`).checked;
  const isRare = document.getElementById(`${prefix}-isRare`).checked;
  const isSoon = document.getElementById(`${prefix}-isSoon`).checked;
  const img1 = document.getElementById(`${prefix}-img1`).value.trim();
  const img2 = document.getElementById(`${prefix}-img2`).value.trim();
  const img3 = document.getElementById(`${prefix}-img3`).value.trim();

  return { name, catKey, price, discount, stock, description, height, material, brand, collection, year, edition, isNew, isLimited, isRare, isSoon, img1, img2, img3 };
}

function validateProductData(d) {
  if (!d.name) return 'Введіть назву товару';
  if (!d.catKey) return 'Оберіть категорію';
  if (isNaN(d.price) || d.price < 0) return 'Введіть коректну ціну';
  if (isNaN(d.stock) || d.stock < 0) return 'Введіть коректний залишок';
  if (!d.img1) return 'Введіть URL першого зображення';
  if (d.discount < 0 || d.discount > 90) return 'Знижка від 0 до 90%';
  return null;
}

function buildProductObject(d, id) {
  const catObj = CATEGORIES.find(c => c.key === d.catKey);
  const images = [d.img1, d.img2, d.img3].filter(Boolean);
  return {
    id,
    name: d.name,
    catKey: d.catKey,
    category: catObj ? catObj.label : d.catKey,
    price: d.price,
    discount: d.discount,
    stock: d.stock,
    description: d.description,
    specs: {
      height: d.height,
      material: d.material,
      brand: d.brand,
      collection: d.collection,
      year: d.year,
      edition: d.edition,
    },
    isNew: d.isNew,
    isLimited: d.isLimited,
    isRare: d.isRare,
    isSoon: d.isSoon,
    images,
    tags: [d.catKey],
    rating: 0,
    reviews: 0,
    __custom: true,
  };
}

function submitAddProduct() {
  const d = getFormData('add');
  const err = validateProductData(d);
  if (err) { toast(err, 'error'); return; }

  const newId = Date.now();
  const product = buildProductObject(d, newId);
  const custom = getCustomProducts();
  custom.push(product);
  saveCustomProducts(custom);
  toast('Товар успішно додано! 🎉', 'success');
  resetProductForm('add');
}

function resetProductForm(prefix) {
  ['name','catKey','price','discount','stock','description','height','material','brand','collection','year','edition','img1','img2','img3'].forEach(f => {
    const el = document.getElementById(`${prefix}-${f}`);
    if (el) el.value = '';
  });
  ['isNew','isLimited','isRare','isSoon'].forEach(f => {
    const el = document.getElementById(`${prefix}-${f}`);
    if (el) el.checked = false;
  });
  const preview = document.getElementById(`${prefix}-img-preview`);
  if (preview) { preview.src = ''; preview.classList.add('hidden'); }
}

// ==============================================================
//  EDIT MODAL
// ==============================================================
function openEditModal(id, isCustom) {
  const all = getAllProducts();
  const product = all.find(p => p.id === id);
  if (!product) { toast('Товар не знайдено', 'error'); return; }

  const container = document.getElementById('edit-form-container');
  container.innerHTML = productFormHTML('edit', product);
  container.innerHTML += `
    <input type="hidden" id="edit-product-id" value="${id}">
    <input type="hidden" id="edit-is-custom" value="${isCustom ? '1' : '0'}">
    <div style="display:flex;gap:12px;margin-top:24px;">
      <button class="btn btn-gold" onclick="submitEditProduct()">✅ Оновити</button>
      <button class="btn btn-dark" onclick="closeEditModal()">Скасувати</button>
    </div>
  `;

  attachImagePreview('edit');
  document.getElementById('edit-modal').classList.add('open');
}

function closeEditModal() {
  document.getElementById('edit-modal').classList.remove('open');
}

function submitEditProduct() {
  const d = getFormData('edit');
  const err = validateProductData(d);
  if (err) { toast(err, 'error'); return; }

  const id = parseInt(document.getElementById('edit-product-id').value);
  const isCustom = document.getElementById('edit-is-custom').value === '1';
  const updatedProduct = buildProductObject(d, id);

  if (isCustom) {
    const custom = getCustomProducts();
    const idx = custom.findIndex(p => p.id === id);
    if (idx >= 0) custom[idx] = updatedProduct;
    else custom.push(updatedProduct);
    saveCustomProducts(custom);
  } else {
    const overrides = getProductOverrides();
    overrides[id] = { ...overrides[id], ...updatedProduct, __deleted: false };
    saveProductOverrides(overrides);
  }

  toast('Товар оновлено! ✅', 'success');
  closeEditModal();
  renderProducts(document.getElementById('admin-main'));
}

// ==============================================================
//  ORDERS
// ==============================================================
function renderOrders(main) {
  const allOrders = getOrders();
  const filtered = orderStatusFilter === 'all'
    ? allOrders
    : allOrders.filter(o => o.status === orderStatusFilter);

  main.innerHTML = `
    <div class="section-header">
      <h2>🛒 Замовлення</h2>
      <span style="font-size:0.85rem;color:var(--text2);">Всього: ${allOrders.length}</span>
    </div>

    <div class="table-toolbar">
      <select class="form-control form-select" style="max-width:220px;" onchange="onOrderStatusFilter(this.value)">
        <option value="all" ${orderStatusFilter==='all'?'selected':''}>Всі статуси</option>
        <option value="processing" ${orderStatusFilter==='processing'?'selected':''}>Обробляється</option>
        <option value="shipped" ${orderStatusFilter==='shipped'?'selected':''}>Відправлено</option>
        <option value="delivered" ${orderStatusFilter==='delivered'?'selected':''}>Доставлено</option>
        <option value="cancelled" ${orderStatusFilter==='cancelled'?'selected':''}>Скасовано</option>
      </select>
      <span style="font-size:0.85rem;color:var(--text2);">Знайдено: <strong>${filtered.length}</strong></span>
    </div>

    <div class="table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>ID замовлення</th>
            <th>Покупець</th>
            <th>Дата</th>
            <th>Товарів</th>
            <th>Сума</th>
            <th>Статус</th>
            <th>Змінити статус</th>
          </tr>
        </thead>
        <tbody>
          ${filtered.length === 0 ? `<tr><td colspan="7" class="tbl-empty">Замовлень не знайдено</td></tr>` :
            filtered.map(o => `
              <tr>
                <td><strong style="color:var(--gold);">${o.id}</strong></td>
                <td>${escHtml((o.firstName || '') + ' ' + (o.lastName || ''))}</td>
                <td>${fmtDate(o.date)}</td>
                <td>${(o.items || []).length} шт.</td>
                <td style="color:var(--gold);font-weight:600;">${formatPrice(o.total || 0)}</td>
                <td>${statusBadge(o.status)}</td>
                <td>
                  <select class="status-select" onchange="changeOrderStatus('${o.id}', this.value)">
                    <option value="processing" ${o.status==='processing'?'selected':''}>Обробляється</option>
                    <option value="shipped" ${o.status==='shipped'?'selected':''}>Відправлено</option>
                    <option value="delivered" ${o.status==='delivered'?'selected':''}>Доставлено</option>
                    <option value="cancelled" ${o.status==='cancelled'?'selected':''}>Скасовано</option>
                  </select>
                </td>
              </tr>
            `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function onOrderStatusFilter(val) {
  orderStatusFilter = val;
  renderOrders(document.getElementById('admin-main'));
}

function changeOrderStatus(orderId, newStatus) {
  const orders = getOrders();
  const idx = orders.findIndex(o => o.id === orderId);
  if (idx < 0) { toast('Замовлення не знайдено', 'error'); return; }
  orders[idx].status = newStatus;
  saveOrders(orders);
  toast(`Статус змінено: ${statusLabel(newStatus)}`, 'success');
  renderOrders(document.getElementById('admin-main'));
}

// ==============================================================
//  USERS
// ==============================================================
function renderUsers(main) {
  const users = getUsers();
  const orders = getOrders();

  main.innerHTML = `
    <div class="section-header">
      <h2>👥 Користувачі</h2>
      <span style="font-size:0.85rem;color:var(--text2);">Всього: ${users.length}</span>
    </div>

    <div class="table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Ім'я</th>
            <th>Email</th>
            <th>Зареєстровано</th>
            <th>Замовлень</th>
            <th>Адмін</th>
            <th>Дії</th>
          </tr>
        </thead>
        <tbody>
          ${users.length === 0 ? `<tr><td colspan="7" class="tbl-empty">Користувачів немає</td></tr>` :
            users.map(u => {
              const userOrders = orders.filter(o =>
                (u.orders && u.orders.includes(o.id)) ||
                (o.email && o.email === u.email)
              );
              return `
                <tr>
                  <td style="color:var(--text2);font-size:0.78rem;">${u.id}</td>
                  <td><strong>${escHtml((u.firstName || '') + ' ' + (u.lastName || ''))}</strong></td>
                  <td style="color:var(--gold);">${escHtml(u.email || '')}</td>
                  <td>${fmtDate(u.createdAt)}</td>
                  <td>${userOrders.length}</td>
                  <td>${u.isAdmin ? '✅ Так' : '—'}</td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      <button class="btn btn-dark btn-sm" onclick="showUserOrders(${u.id})">📋 Замовлення</button>
                      <button class="btn btn-red btn-sm" onclick="confirmDeleteUser(${u.id})">🗑️</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function showUserOrders(userId) {
  const users = getUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return;

  const orders = getOrders();
  const userOrders = orders.filter(o =>
    (user.orders && user.orders.includes(o.id)) ||
    (o.email && o.email === user.email)
  );

  const container = document.getElementById('user-orders-container');
  container.innerHTML = `
    <p style="color:var(--text2);margin-bottom:16px;font-size:0.88rem;">${escHtml(user.firstName || '')} ${escHtml(user.lastName || '')} · ${escHtml(user.email || '')}</p>
    ${userOrders.length === 0 ? '<div class="tbl-empty">Замовлень немає</div>' :
      userOrders.map(o => `
        <div class="order-card">
          <div class="order-header">
            <span class="order-id">${o.id}</span>
            <span class="order-date">${fmtDate(o.date)}</span>
            ${statusBadge(o.status)}
          </div>
          <ul class="order-items-mini">
            ${(o.items || []).slice(0, 5).map(item => `<li>• ${escHtml(item.name || '')} × ${item.qty}</li>`).join('')}
            ${(o.items || []).length > 5 ? `<li style="color:var(--text2);">...ще ${o.items.length - 5} товарів</li>` : ''}
          </ul>
          <div style="margin-top:8px;font-weight:600;color:var(--gold);">${formatPrice(o.total || 0)}</div>
        </div>
      `).join('')}
  `;

  document.getElementById('user-orders-modal').classList.add('open');
}

function closeUserOrdersModal() {
  document.getElementById('user-orders-modal').classList.remove('open');
}

function confirmDeleteUser(userId) {
  const currentUser = getCurrentUser();
  if (currentUser && currentUser.id === userId) {
    toast('Не можна видалити поточного користувача', 'error');
    return;
  }
  pendingDeleteFn = () => deleteUser(userId);
  document.getElementById('confirm-text').textContent = `Видалити користувача #${userId}? Цю дію не можна скасувати.`;
  openConfirmModal();
}

function deleteUser(userId) {
  const users = getUsers().filter(u => u.id !== userId);
  saveUsers(users);
  toast('Користувача видалено', 'success');
  renderUsers(document.getElementById('admin-main'));
}

// ==============================================================
//  CATEGORIES
// ==============================================================
function renderCategories(main) {
  const products = getAllProducts();

  main.innerHTML = `
    <div class="section-header">
      <h2>🏷️ Категорії</h2>
    </div>
    <div style="background:var(--card);border:1px solid var(--border);border-radius:var(--radius);padding:24px;">
      <div class="table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Іконка</th>
              <th>Назва категорії</th>
              <th>Ключ</th>
              <th>Кількість товарів</th>
              <th>Графік</th>
            </tr>
          </thead>
          <tbody>
            ${CATEGORIES.filter(c => c.key !== 'all').map(cat => {
              const count = products.filter(p => p.catKey === cat.key).length;
              const maxCount = Math.max(...CATEGORIES.filter(c => c.key !== 'all').map(c => products.filter(p => p.catKey === c.key).length), 1);
              return `
                <tr>
                  <td style="font-size:1.5rem;">${cat.icon}</td>
                  <td><strong>${cat.label}</strong></td>
                  <td style="color:var(--text2);font-family:monospace;">${cat.key}</td>
                  <td><span style="color:var(--gold);font-weight:600;">${count}</span></td>
                  <td style="min-width:150px;">
                    <div class="cat-bar-track">
                      <div class="cat-bar-fill" style="width:${Math.round(count/maxCount*100)}%"></div>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ==============================================================
//  MODALS — Confirm
// ==============================================================
function openConfirmModal() {
  document.getElementById('confirm-modal').classList.add('open');
  document.getElementById('confirm-ok-btn').onclick = () => {
    if (typeof pendingDeleteFn === 'function') pendingDeleteFn();
    closeConfirmModal();
  };
}
function closeConfirmModal() {
  document.getElementById('confirm-modal').classList.remove('open');
  pendingDeleteFn = null;
}

// Close modals on backdrop click
document.addEventListener('click', e => {
  if (e.target.id === 'edit-modal') closeEditModal();
  if (e.target.id === 'user-orders-modal') closeUserOrdersModal();
  if (e.target.id === 'confirm-modal') closeConfirmModal();
});

// Close modals on Escape
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeEditModal();
    closeUserOrdersModal();
    closeConfirmModal();
  }
});

// ==============================================================
//  Helpers
// ==============================================================
function escHtml(str) {
  if (typeof str !== 'string') return String(str || '');
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ==============================================================
//  INIT
// ==============================================================
document.addEventListener('DOMContentLoaded', () => {
  // Apply theme
  initTheme();

  // Access control
  if (!checkAdmin()) return;

  // Ensure admin user exists in users list (for demo)
  const users = getUsers();
  if (!users.find(u => u.email === ADMIN_EMAIL)) {
    users.push({
      id: 1,
      firstName: 'Admin',
      lastName: '',
      email: ADMIN_EMAIL,
      password: 'admin123',
      isAdmin: true,
      createdAt: new Date().toISOString(),
      orders: [],
    });
    saveUsers(users);
  }

  // Render layout
  renderSidebar();
  renderSection();
});
