// ============================================================
//  COLLECTOR'S HUB — favorites.js
// ============================================================

(function () {
  'use strict';

  function renderFavorites() {
    const favIds = getFavs();
    const all = getAllProducts();
    const items = all.filter(p => favIds.includes(p.id));

    document.getElementById('fav-title').textContent = `❤️ Обране (${items.length})`;
    const clearBtn = document.getElementById('clear-favs-btn');
    const container = document.getElementById('favs-container');

    if (items.length === 0) {
      clearBtn.classList.add('hidden');
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">💔</div>
          <div class="empty-title">У вас ще немає обраних товарів</div>
          <div class="empty-desc">Натискайте ❤️ на картках фігурок та карток Pokémon, щоб зберегти їх тут.</div>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
            <a href="catalog.html" class="btn btn-gold">Переглянути каталог</a>
            <a href="pokemon-cards.html" class="btn btn-outline">🃏 Картки Pokémon</a>
          </div>
        </div>
      `;
      return;
    }

    clearBtn.classList.remove('hidden');
    container.innerHTML = `<div class="products-grid">${items.map((p, i) => productCardHTML(p, i)).join('')}</div>`;
    initScrollAnim();

    // Live re-render when heart is clicked inside favorites page
    container.querySelectorAll('.product-fav').forEach(btn => {
      btn.addEventListener('click', () => {
        setTimeout(renderFavorites, 50);
      });
    });
  }

  function init() {
    document.getElementById('nav-container').innerHTML = navHTML('');
    document.getElementById('footer-container').innerHTML = footerHTML();

    document.getElementById('clear-favs-btn').addEventListener('click', () => {
      saveFavs([]);
      toast('Список обраного очищено', 'default');
      renderFavorites();
    });

    renderFavorites();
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
