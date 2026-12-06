// ============================================================
//  COLLECTOR'S HUB — account.js
// ============================================================

(function () {
  'use strict';

  function statusInfo(status) {
    const map = {
      processing: { label: 'Обробляється', cls: 'status-processing' },
      shipped: { label: 'Відправлено', cls: 'status-shipped' },
      delivered: { label: 'Доставлено', cls: 'status-delivered' },
      cancelled: { label: 'Скасовано', cls: 'status-cancelled' },
    };
    return map[status] || { label: status, cls: 'status-processing' };
  }

  function renderAvatarHTML(user) {
    if (user.avatar) {
      return `<img src="${user.avatar}" alt="${user.firstName || 'User'}" class="account-avatar">`;
    }
    const initials = ((user.firstName || user.email || 'U')[0] + (user.lastName ? user.lastName[0] : '')).toUpperCase();
    return `<div class="avatar-initials">${initials}</div>`;
  }

  function renderSidebar(user) {
    document.getElementById('sidebar-user').innerHTML = `
      ${renderAvatarHTML(user)}
      <div class="account-name">${(user.firstName || '') + ' ' + (user.lastName || '')}</div>
      <div class="account-email">${user.email}</div>
      ${user.isAdmin ? '<div style="margin-top:8px;"><span class="badge badge-new">Адміністратор</span></div>' : ''}
    `;

    const adminLink = document.getElementById('admin-panel-link');
    if (adminLink) adminLink.classList.toggle('hidden', !user.isAdmin);
  }

  function renderProfile(user) {
    const sec = document.getElementById('sec-profile');
    sec.innerHTML = `
      <h2 style="font-family:var(--font);font-size:1.8rem;margin-bottom:24px;">👤 Особисті дані</h2>

      <div class="avatar-upload-wrap">
        ${renderAvatarHTML(user)}
        <div style="flex:1;min-width:200px;">
          <div style="font-weight:600;margin-bottom:4px;">Фото профілю</div>
          <div style="font-size:0.8rem;color:var(--text2);margin-bottom:10px;">JPG, PNG або WebP. Зберігається локально у вашому браузері.</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <label class="btn btn-outline btn-sm" style="cursor:pointer;">
              📷 Завантажити фото
              <input type="file" id="avatar-file-input" accept="image/*" style="display:none;">
            </label>
            ${user.avatar ? '<button type="button" class="btn btn-dark btn-sm" id="remove-avatar-btn">Видалити фото</button>' : ''}
          </div>
        </div>
      </div>

      <form id="profile-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="prof-firstName">Ім'я</label>
            <input type="text" id="prof-firstName" class="form-control" value="${user.firstName || ''}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="prof-lastName">Прізвище</label>
            <input type="text" id="prof-lastName" class="form-control" value="${user.lastName || ''}" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="prof-email">Email</label>
            <input type="email" id="prof-email" class="form-control" value="${user.email || ''}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="prof-phone">Телефон</label>
            <input type="tel" id="prof-phone" class="form-control" value="${user.phone || ''}" placeholder="+380 (50) 123-45-67">
          </div>
        </div>
        <button type="submit" class="btn btn-gold">💾 Зберегти зміни</button>
      </form>
    `;

    document.getElementById('avatar-file-input').addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        toast('Максимальний розмір фото — 2 МБ', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        updateUserRecord(u => ({ ...u, avatar: reader.result }));
        toast('Аватар оновлено! ✨', 'success');
      };
      reader.readAsDataURL(file);
    });

    const remBtn = document.getElementById('remove-avatar-btn');
    if (remBtn) {
      remBtn.addEventListener('click', () => {
        updateUserRecord(u => ({ ...u, avatar: '' }));
        toast('Фото профілю видалено', 'default');
      });
    }

    document.getElementById('profile-form').addEventListener('submit', e => {
      e.preventDefault();
      const firstName = document.getElementById('prof-firstName').value.trim();
      const lastName = document.getElementById('prof-lastName').value.trim();
      const email = document.getElementById('prof-email').value.trim().toLowerCase();
      const phone = document.getElementById('prof-phone').value.trim();
      if (!firstName || !lastName || !email) {
        toast('Заповніть ім\'я, прізвище та email', 'error');
        return;
      }
      updateUserRecord(u => ({ ...u, firstName, lastName, email, phone }));
      toast('Профіль збережено ✅', 'success');
    });
  }

  function renderOrders(user) {
    const allOrders = getOrders();
    const myOrders = allOrders.filter(o =>
      (user.orders && user.orders.includes(o.id)) ||
      (o.userId && o.userId === user.id) ||
      (o.userEmail && o.userEmail.toLowerCase() === user.email.toLowerCase()) ||
      (o.email && o.email.toLowerCase() === user.email.toLowerCase())
    );

    const sec = document.getElementById('sec-orders');
    if (myOrders.length === 0) {
      sec.innerHTML = `
        <h2 style="font-family:var(--font);font-size:1.8rem;margin-bottom:24px;">📦 Мої замовлення</h2>
        <div class="empty-state" style="padding:40px 20px;">
          <div class="empty-icon">📦</div>
          <div class="empty-title">У вас ще немає замовлень</div>
          <div class="empty-desc">Оберіть фігурки або картки Pokémon у каталозі та оформіть перше замовлення.</div>
          <a href="catalog.html" class="btn btn-gold">Перейти до каталогу</a>
        </div>
      `;
      return;
    }

    sec.innerHTML = `
      <h2 style="font-family:var(--font);font-size:1.8rem;margin-bottom:24px;">📦 Мої замовлення (${myOrders.length})</h2>
      ${myOrders.map(o => {
        const st = statusInfo(o.status);
        const dt = o.date ? new Date(o.date).toLocaleDateString('uk-UA', { day: '2-digit', month: 'long', year: 'numeric' }) : '—';
        return `
          <div class="order-card">
            <div class="order-header" style="flex-wrap:wrap;gap:8px;">
              <div>
                <span class="order-id">${o.id}</span>
                <span class="order-date" style="margin-left:10px;">${dt}</span>
              </div>
              <span class="order-status ${st.cls}">${st.label}</span>
            </div>
            <div style="font-size:0.82rem;color:var(--text2);margin-bottom:10px;">
              🚚 ${o.delivery || o.deliveryMethod || 'Нова Пошта'} · ${o.city || ''}, ${o.address || ''}
            </div>
            <div class="order-items-list">
              ${(o.items || []).map(item => `
                <div class="order-item-row">
                  <img src="${(item.images && item.images[0]) ? item.images[0] : fallbackImg(item.name)}" alt="${item.name}">
                  <a href="product.html?id=${item.id}" style="flex:1;">${item.name}</a>
                  <span class="text-muted">${item.qty} шт.</span>
                  <strong style="color:var(--gold);">${formatPrice((item.finalPrice || 0) * (item.qty || 1))}</strong>
                </div>
              `).join('')}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border);">
              <span style="font-size:0.82rem;color:var(--text2);">Оплата: ${o.payment || o.paymentMethod || 'Карткою'}</span>
              <strong style="font-family:var(--font);font-size:1.25rem;color:var(--gold);">Разом: ${formatPrice(o.total || 0)}</strong>
            </div>
          </div>
        `;
      }).join('')}
    `;
  }

  function renderFavorites() {
    const favIds = getFavs();
    const items = getAllProducts().filter(p => favIds.includes(p.id));
    const sec = document.getElementById('sec-favorites');

    sec.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:12px;">
        <h2 style="font-family:var(--font);font-size:1.8rem;">❤️ Обране (${items.length})</h2>
        <a href="favorites.html" class="btn btn-outline btn-sm">Відкрити на окремій сторінці →</a>
      </div>
      ${items.length === 0 ? `
        <div class="empty-state" style="padding:40px 20px;">
          <div class="empty-icon">💔</div>
          <div class="empty-title">Список обраного порожній</div>
          <div class="empty-desc">Додавайте улюблені фігурки та картки Pokémon серцем ❤️</div>
          <a href="catalog.html" class="btn btn-gold">До каталогу</a>
        </div>
      ` : `<div class="products-grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr));">${items.map((p, i) => productCardHTML(p, i)).join('')}</div>`}
    `;

    initScrollAnim();
    sec.querySelectorAll('.product-fav').forEach(btn => {
      btn.addEventListener('click', () => setTimeout(renderFavorites, 50));
    });
  }

  function renderSettings(user) {
    const theme = document.documentElement.getAttribute('data-theme') || 'dark';
    const sec = document.getElementById('sec-settings');
    sec.innerHTML = `
      <h2 style="font-family:var(--font);font-size:1.8rem;margin-bottom:24px;">⚙️ Налаштування</h2>

      <div style="background:var(--bg3);border:1px solid var(--border);border-radius:var(--radius);padding:20px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <div style="font-weight:600;">Тема оформлення</div>
          <div style="font-size:0.82rem;color:var(--text2);">Поточна тема: <strong id="theme-name-label">${theme === 'dark' ? 'Темна (Графіт & Золото)' : 'Світла (Мармур & Золото)'}</strong></div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="acc-theme-btn">Перемкнути тему</button>
      </div>

      <form id="password-form" style="background:var(--bg3);border:1px solid var(--border);border-radius:var(--radius);padding:20px;margin-bottom:24px;">
        <h3 style="font-family:var(--font);font-size:1.3rem;margin-bottom:16px;">Зміна пароля</h3>
        <div class="form-group">
          <label class="form-label" for="old-pass">Поточний пароль</label>
          <input type="password" id="old-pass" class="form-control" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="new-pass">Новий пароль (мін. 6 символів)</label>
            <input type="password" id="new-pass" class="form-control" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="conf-pass">Підтвердьте новий пароль</label>
            <input type="password" id="conf-pass" class="form-control" required>
          </div>
        </div>
        <button type="submit" class="btn btn-gold btn-sm">Оновити пароль</button>
      </form>

      <div style="background:rgba(231,76,60,0.08);border:1px solid rgba(231,76,60,0.25);border-radius:var(--radius);padding:20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <div style="font-weight:600;color:var(--red);">Небезпечна зона</div>
          <div style="font-size:0.82rem;color:var(--text2);">Видалення акаунту призведе до втрати історії входу.</div>
        </div>
        <button type="button" class="btn btn-red btn-sm" id="open-del-acc-btn">Видалити акаунт</button>
      </div>
    `;

    document.getElementById('acc-theme-btn').addEventListener('click', () => {
      toggleTheme();
      const next = document.documentElement.getAttribute('data-theme');
      document.getElementById('theme-name-label').textContent = next === 'dark' ? 'Темна (Графіт & Золото)' : 'Світла (Мармур & Золото)';
    });

    document.getElementById('password-form').addEventListener('submit', e => {
      e.preventDefault();
      const oldP = document.getElementById('old-pass').value;
      const newP = document.getElementById('new-pass').value;
      const confP = document.getElementById('conf-pass').value;
      if (oldP !== user.password) { toast('Невірний поточний пароль', 'error'); return; }
      if (newP.length < 6) { toast('Новий пароль має містити мінімум 6 символів', 'error'); return; }
      if (newP !== confP) { toast('Нові паролі не співпадають', 'error'); return; }
      updateUserRecord(u => ({ ...u, password: newP }));
      toast('Пароль успішно змінено ✅', 'success');
      e.target.reset();
    });

    document.getElementById('open-del-acc-btn').addEventListener('click', () => {
      document.getElementById('delete-acc-modal').classList.add('open');
    });
  }

  function updateUserRecord(updater) {
    const current = getCurrentUser();
    if (!current) return;
    const users = getUsers();
    const idx = users.findIndex(u => u.id === current.id);
    const updated = updater(idx >= 0 ? users[idx] : current);
    if (idx >= 0) users[idx] = updated;
    else users.push(updated);
    saveUsers(users);
    setCurrentUser(updated);
    renderSidebar(updated);
    renderProfile(updated);
    renderSettings(updated);
  }

  function switchSection(sectionName) {
    document.querySelectorAll('#account-nav [data-section]').forEach(link => {
      link.classList.toggle('active', link.dataset.section === sectionName);
    });
    document.querySelectorAll('.account-section').forEach(sec => {
      sec.classList.toggle('active', sec.id === `sec-${sectionName}`);
    });
    if (sectionName === 'favorites') renderFavorites();
  }

  function init() {
    const user = getCurrentUser();
    if (!user) {
      sessionStorage.setItem('ch_return_to', 'account.html');
      window.location.href = 'login.html';
      return;
    }

    document.getElementById('nav-container').innerHTML = navHTML('');
    document.getElementById('footer-container').innerHTML = footerHTML();

    renderSidebar(user);
    renderProfile(user);
    renderOrders(user);
    renderFavorites();
    renderSettings(user);

    document.querySelectorAll('#account-nav [data-section]').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        const sec = link.dataset.section;
        history.replaceState(null, '', '#' + sec);
        switchSection(sec);
      });
    });

    document.getElementById('logout-btn').addEventListener('click', logout);

    const modal = document.getElementById('delete-acc-modal');
    document.getElementById('close-del-modal').addEventListener('click', () => modal.classList.remove('open'));
    document.getElementById('cancel-del-acc').addEventListener('click', () => modal.classList.remove('open'));
    document.getElementById('confirm-del-acc').addEventListener('click', () => {
      const users = getUsers().filter(u => u.id !== user.id);
      saveUsers(users);
      logout();
    });

    const hash = window.location.hash.replace('#', '');
    if (['profile', 'orders', 'favorites', 'settings'].includes(hash)) {
      switchSection(hash);
    }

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
