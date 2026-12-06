// ============================================================
//  COLLECTOR'S HUB — checkout.js
// ============================================================

(function () {
  'use strict';

  function getItemPrice(p) {
    return p.discount ? Math.round(p.price * (1 - p.discount / 100)) : p.price;
  }

  function getSelectedDelivery() {
    const checked = document.querySelector('input[name="delivery"]:checked');
    const name = checked ? checked.value : 'Нова Пошта';
    const baseCost = checked ? Number(checked.dataset.cost || 0) : 150;
    return { name, baseCost };
  }

  function calcTotals() {
    const all = getAllProducts();
    const resolved = getCart()
      .map(item => ({ item, product: all.find(p => p.id === item.id) }))
      .filter(x => x.product);

    const subtotal = resolved.reduce((s, { item, product }) => s + getItemPrice(product) * item.qty, 0);
    const promo = getPromo();
    const promoDiscount = promo ? Math.round(subtotal * (promo.discount / 100)) : 0;
    const afterPromo = Math.max(0, subtotal - promoDiscount);
    const delivery = getSelectedDelivery();
    const deliveryCost = (delivery.baseCost === 0 || afterPromo >= 2000) ? 0 : delivery.baseCost;
    const total = afterPromo + deliveryCost;

    return { resolved, subtotal, promo, promoDiscount, afterPromo, deliveryCost, total };
  }

  function renderSummary() {
    const { resolved, subtotal, promo, promoDiscount, afterPromo, deliveryCost, total } = calcTotals();

    const npEl = document.getElementById('np-price');
    const upEl = document.getElementById('up-price');
    if (npEl) npEl.textContent = afterPromo >= 2000 ? 'Безкоштовно' : '150 ₴';
    if (upEl) upEl.textContent = afterPromo >= 2000 ? 'Безкоштовно' : '90 ₴';

    document.getElementById('checkout-summary').innerHTML = `
      <h3>Ваше замовлення</h3>
      <div style="max-height:300px;overflow-y:auto;margin-bottom:16px;">
        ${resolved.map(({ item, product }) => {
          const price = getItemPrice(product);
          const imgSrc = (product.images && product.images[0]) ? product.images[0] : fallbackImg(product.name);
          return `
            <div class="checkout-mini-item">
              <img src="${imgSrc}" alt="${product.name}">
              <div style="flex:1;min-width:0;">
                <div style="font-size:0.86rem;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${product.name}</div>
                <div style="font-size:0.78rem;color:var(--text2);">${item.qty} × ${formatPrice(price)}</div>
              </div>
              <strong style="font-size:0.88rem;color:var(--gold);">${formatPrice(price * item.qty)}</strong>
            </div>
          `;
        }).join('')}
      </div>

      <div class="summary-row">
        <span class="text-muted">Товари</span>
        <span>${formatPrice(subtotal)}</span>
      </div>
      ${promo ? `
        <div class="summary-row">
          <span style="color:var(--gold);">Промокод ${promo.code} (−${promo.discount}%)</span>
          <span style="color:var(--green);">−${formatPrice(promoDiscount)}</span>
        </div>
      ` : ''}
      <div class="summary-row">
        <span class="text-muted">Доставка</span>
        <span>${deliveryCost === 0 ? '<span style="color:var(--green);">Безкоштовно</span>' : formatPrice(deliveryCost)}</span>
      </div>
      <div class="summary-row summary-total">
        <span>До сплати</span>
        <span>${formatPrice(total)}</span>
      </div>
    `;
  }

  function setupRadioCards(containerId, onChange) {
    const wrap = document.getElementById(containerId);
    if (!wrap) return;
    wrap.querySelectorAll('.radio-card').forEach(card => {
      card.addEventListener('click', () => {
        wrap.querySelectorAll('.radio-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        const input = card.querySelector('input[type="radio"]');
        if (input) input.checked = true;
        if (onChange) onChange();
      });
    });
  }

  function init() {
    if (getCart().length === 0) {
      window.location.href = 'cart.html';
      return;
    }

    document.getElementById('nav-container').innerHTML = navHTML('');
    document.getElementById('footer-container').innerHTML = footerHTML();

    const user = getCurrentUser();
    if (!user) {
      const notice = document.getElementById('guest-notice');
      notice.classList.remove('hidden');
      document.getElementById('checkout-login-link').addEventListener('click', () => {
        sessionStorage.setItem('ch_return_to', 'checkout.html');
      });
    } else {
      document.getElementById('co-firstName').value = user.firstName || '';
      document.getElementById('co-lastName').value = user.lastName || '';
      document.getElementById('co-email').value = user.email || '';
      document.getElementById('co-phone').value = user.phone || '';
    }

    setupRadioCards('delivery-options', renderSummary);
    setupRadioCards('payment-options');
    renderSummary();

    document.getElementById('checkout-form').addEventListener('submit', e => {
      e.preventDefault();
      const firstName = document.getElementById('co-firstName').value.trim();
      const lastName = document.getElementById('co-lastName').value.trim();
      const phone = document.getElementById('co-phone').value.trim();
      const email = document.getElementById('co-email').value.trim();
      const city = document.getElementById('co-city').value.trim();
      const address = document.getElementById('co-address').value.trim();
      const comment = document.getElementById('co-comment').value.trim();

      if (!firstName || !lastName || !phone || !email || !city || !address) {
        toast('Будь ласка, заповніть усі обов\'язкові поля (*)', 'error');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast('Введіть коректний email', 'error');
        return;
      }

      const totals = calcTotals();
      const delivery = getSelectedDelivery().name;
      const paymentEl = document.querySelector('input[name="payment"]:checked');
      const payment = paymentEl ? paymentEl.value : 'Карткою онлайн';

      placeOrder({
        firstName,
        lastName,
        phone,
        email,
        city,
        address,
        comment,
        delivery,
        payment,
        deliveryCost: totals.deliveryCost,
        promoCode: totals.promo ? totals.promo.code : null,
        discountAmount: totals.promoDiscount,
        finalTotal: totals.total,
      });

      window.location.href = 'success.html';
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
