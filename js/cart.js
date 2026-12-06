// ============================================================
//  COLLECTOR'S HUB — cart.js
// ============================================================

(function () {
  'use strict';

  function getItemPrice(p) {
    return p.discount ? Math.round(p.price * (1 - p.discount / 100)) : p.price;
  }

  function renderCart() {
    const cart = getCart();
    const all = getAllProducts();
    const container = document.getElementById('cart-content');
    const clearBtn = document.getElementById('clear-cart-btn');

    const resolved = cart
      .map(item => ({ item, product: all.find(p => p.id === item.id) }))
      .filter(x => x.product);

    if (resolved.length === 0) {
      clearBtn.classList.add('hidden');
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🛒</div>
          <div class="empty-title">Ваш кошик порожній</div>
          <div class="empty-desc">Додайте фігурки, LEGO або картки Pokémon з нашого каталогу, щоб оформити замовлення.</div>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
            <a href="catalog.html" class="btn btn-gold btn-lg">Перейти до каталогу</a>
            <a href="pokemon-cards.html" class="btn btn-outline btn-lg">🃏 Картки Pokémon</a>
          </div>
        </div>
      `;
      return;
    }

    clearBtn.classList.remove('hidden');

    let rawTotal = 0;
    let subtotal = 0;
    resolved.forEach(({ item, product }) => {
      rawTotal += product.price * item.qty;
      subtotal += getItemPrice(product) * item.qty;
    });
    const productSavings = rawTotal - subtotal;

    const promo = getPromo();
    const promoDiscount = promo ? Math.round(subtotal * (promo.discount / 100)) : 0;
    const afterPromo = Math.max(0, subtotal - promoDiscount);
    const deliveryCost = afterPromo >= 2000 ? 0 : 150;
    const total = afterPromo + deliveryCost;

    container.innerHTML = `
      <div class="cart-layout">
        <div class="cart-items">
          ${resolved.map(({ item, product }) => {
            const unitPrice = getItemPrice(product);
            const lineTotal = unitPrice * item.qty;
            const imgSrc = (product.images && product.images[0]) ? product.images[0] : fallbackImg(product.name);
            return `
              <div class="cart-item">
                <a href="product.html?id=${product.id}" class="cart-item-img">
                  <img src="${imgSrc}" alt="${product.name}" onerror="this.onerror=null;this.src=fallbackImg('${product.name.replace(/'/g, '')}')">
                </a>
                <div class="cart-item-info">
                  <div class="cart-item-cat">${product.category}</div>
                  <a href="product.html?id=${product.id}" class="cart-item-name" style="display:block;">${product.name}</a>
                  <div style="display:flex;align-items:center;gap:10px;margin:6px 0;">
                    <span class="cart-item-price">${formatPrice(unitPrice)}</span>
                    ${product.discount ? `<span class="price-old" style="font-size:0.85rem;">${formatPrice(product.price)}</span>` : ''}
                  </div>
                  <div class="cart-item-actions" style="justify-content:space-between;flex-wrap:wrap;">
                    <div style="display:flex;align-items:center;gap:12px;">
                      <div class="qty-selector" style="margin-bottom:0;">
                        <button type="button" class="qty-btn" data-dec="${product.id}">−</button>
                        <span class="qty-num">${item.qty}</span>
                        <button type="button" class="qty-btn" data-inc="${product.id}">+</button>
                      </div>
                      <button type="button" class="cart-remove" data-remove="${product.id}">🗑️ Видалити</button>
                    </div>
                    <strong style="font-family:var(--font);font-size:1.2rem;color:var(--text);">
                      ${formatPrice(lineTotal)}
                    </strong>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <aside class="cart-summary">
          <h3>Підсумок замовлення</h3>

          <div class="summary-row">
            <span class="text-muted">Товарів (${resolved.reduce((s, x) => s + x.item.qty, 0)} шт.)</span>
            <span>${formatPrice(rawTotal)}</span>
          </div>

          ${productSavings > 0 ? `
            <div class="summary-row">
              <span class="text-muted">Знижки на товари</span>
              <span style="color:var(--green);">−${formatPrice(productSavings)}</span>
            </div>
          ` : ''}

          <div class="promo-input">
            <input type="text" id="promo-code-input" placeholder="Промокод (напр. COLLECTOR10)" value="${promo ? promo.code : ''}">
            <button type="button" class="btn btn-outline btn-sm" id="apply-promo-btn">Застосувати</button>
          </div>
          <div style="font-size:0.75rem;color:var(--text2);margin-bottom:12px;">
            Доступні коди: <code style="color:var(--gold);">COLLECTOR10</code>, <code style="color:var(--gold);">POKEMON15</code>, <code style="color:var(--gold);">RARE20</code>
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

          ${afterPromo < 2000 ? `
            <div style="font-size:0.78rem;color:var(--text2);padding:8px 0;">
              До безкоштовної доставки не вистачає <strong style="color:var(--gold);">${formatPrice(2000 - afterPromo)}</strong>
            </div>
          ` : ''}

          <div class="summary-row summary-total" style="margin-top:8px;">
            <span>До сплати</span>
            <span>${formatPrice(total)}</span>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;margin-top:20px;">
            <a href="checkout.html" class="btn btn-gold btn-full">Оформити замовлення →</a>
            <a href="catalog.html" class="btn btn-dark btn-full">Продовжити покупки</a>
          </div>
        </aside>
      </div>
    `;

    // Bind item controls
    container.querySelectorAll('[data-dec]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.dec);
        const cur = getCart().find(i => i.id === id);
        if (cur) updateCartQty(id, cur.qty - 1);
        renderCart();
      });
    });

    container.querySelectorAll('[data-inc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.inc);
        const cur = getCart().find(i => i.id === id);
        const prod = getProductById(id);
        if (cur && prod && cur.qty >= prod.stock) {
          toast(`Максимум на складі: ${prod.stock} шт.`, 'error');
          return;
        }
        if (cur) updateCartQty(id, cur.qty + 1);
        renderCart();
      });
    });

    container.querySelectorAll('[data-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        removeFromCart(Number(btn.dataset.remove));
        toast('Товар видалено з кошика', 'default');
        renderCart();
      });
    });

    document.getElementById('apply-promo-btn').addEventListener('click', () => {
      const code = document.getElementById('promo-code-input').value.trim();
      if (!code) {
        localStorage.removeItem('ch_promo');
        toast('Промокод очищено', 'default');
        renderCart();
        return;
      }
      const res = applyPromo(code);
      if (res.ok) {
        toast(`Промокод ${res.code} застосовано (−${res.discount}%) 🎉`, 'success');
      } else {
        toast('Невірний промокод', 'error');
      }
      renderCart();
    });
  }

  function init() {
    document.getElementById('nav-container').innerHTML = navHTML('');
    document.getElementById('footer-container').innerHTML = footerHTML();

    document.getElementById('clear-cart-btn').addEventListener('click', () => {
      saveCart([]);
      toast('Кошик очищено', 'default');
      renderCart();
    });

    renderCart();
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
