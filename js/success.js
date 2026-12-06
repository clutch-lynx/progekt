// ============================================================
//  COLLECTOR'S HUB — success.js
// ============================================================

(function () {
  'use strict';

  function init() {
    const lastId = localStorage.getItem('ch_last_order');
    const orders = getOrders();
    const order = orders.find(o => o.id === lastId);

    if (!order) {
      window.location.href = 'index.html';
      return;
    }

    document.getElementById('nav-container').innerHTML = navHTML('');
    document.getElementById('footer-container').innerHTML = footerHTML();

    const estDate = new Date(Date.now() + 3 * 86400000).toLocaleDateString('uk-UA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    document.getElementById('success-container').innerHTML = `
      <div class="success-icon">🎉</div>
      <h1 class="success-title">Дякуємо за замовлення!</h1>
      <p class="text-muted">Ваше замовлення успішно прийнято та передано в обробку. Підтвердження надіслано на <strong>${order.email || 'ваш email'}</strong>.</p>

      <div class="success-order" style="text-align:left;">
        <div class="spec-row"><span class="spec-label">Номер замовлення</span><span class="spec-value" style="color:var(--gold);">${order.id}</span></div>
        <div class="spec-row"><span class="spec-label">Отримувач</span><span class="spec-value">${order.firstName} ${order.lastName}</span></div>
        <div class="spec-row"><span class="spec-label">Доставка</span><span class="spec-value">${order.delivery || 'Нова Пошта'} · ${order.city}, ${order.address}</span></div>
        <div class="spec-row"><span class="spec-label">Оплата</span><span class="spec-value">${order.payment || 'Карткою онлайн'}</span></div>
        <div class="spec-row"><span class="spec-label">Орієнтовна доставка</span><span class="spec-value">${estDate}</span></div>
        <div class="spec-row"><span class="spec-label">Сума до сплати</span><span class="spec-value" style="color:var(--gold);font-size:1.1rem;">${formatPrice(order.total || 0)}</span></div>
      </div>

      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:28px;">
        <a href="index.html" class="btn btn-gold">На головну</a>
        <a href="account.html#orders" class="btn btn-outline">Мої замовлення</a>
        <a href="catalog.html" class="btn btn-dark">Продовжити покупки</a>
      </div>
    `;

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
