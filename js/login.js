// ============================================================
//  COLLECTOR'S HUB — login.js
// ============================================================

(function () {
  // ---- Init theme ----
  initTheme();

  // ---- Seed demo users if not exist ----
  seedDemoData();

  // ---- Redirect if already logged in ----
  if (getCurrentUser()) {
    window.location.href = 'account.html';
    return;
  }

  // ---- DOM refs ----
  const form = document.getElementById('login-form');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const errorMsg = document.getElementById('error-msg');
  const submitBtn = document.getElementById('submit-btn');

  // ---- Form submit ----
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    hideError();

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (!email || !password) {
      showError('Будь ласка, заповніть всі поля.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Вхід...';

    setTimeout(function () {
      const result = login(email, password);
      if (result.ok) {
        toast('Ласкаво просимо, ' + (result.user.firstName || result.user.email) + '! 🎉', 'success');

        // Check if admin
        if (result.user.isAdmin || result.user.email === 'admin@hub.ua') {
          setTimeout(function () {
            window.location.href = 'admin.html';
          }, 600);
        } else {
          // Check if there's a "return to" page stored
          const returnTo = sessionStorage.getItem('ch_return_to');
          sessionStorage.removeItem('ch_return_to');
          setTimeout(function () {
            window.location.href = returnTo || 'account.html';
          }, 600);
        }
      } else {
        showError(result.error || 'Невірний email або пароль.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Увійти';
      }
    }, 400);
  });

  // ---- Helper: show / hide error ----
  function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.style.display = 'block';
  }

  function hideError() {
    errorMsg.style.display = 'none';
    errorMsg.textContent = '';
  }

  // ---- Seed demo users ----
  function seedDemoData() {
    const users = getUsers();

    const adminExists = users.find(function (u) { return u.email === 'admin@hub.ua'; });
    const userExists = users.find(function (u) { return u.email === 'user@hub.ua'; });

    if (!adminExists) {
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
    }

    if (!userExists) {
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
    }

    saveUsers(users);

    // Seed demo orders if none exist
    const orders = getOrders();
    if (orders.length === 0) {
      const demoOrders = [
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
            { id: 1, name: 'Funko POP! Spider-Man No Way Home', category: 'Funko POP!', qty: 2, finalPrice: 756.5 },
            { id: 5, name: 'Figurine Goku Ultra Instinct', category: 'Аніме-фігурки', qty: 1, finalPrice: 4500 }
          ],
          total: 6013,
          status: 'delivered',
          paymentMethod: 'card',
          deliveryMethod: 'novaposhta',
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
            { id: 9, name: 'Hot Toys Iron Man MK85 1/6 Scale', category: 'Marvel', qty: 1, finalPrice: 18500 }
          ],
          total: 18500,
          status: 'processing',
          paymentMethod: 'card',
          deliveryMethod: 'courier',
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
          address: 'просп. Свободи, 15',
          items: [
            { id: 3, name: 'Funko POP! Naruto Uzumaki (Chrome)', category: 'Funko POP!', qty: 1, finalPrice: 1250 },
            { id: 15, name: 'LEGO Icons Botanicals Bouquet 10280', category: 'LEGO', qty: 1, finalPrice: 2160 }
          ],
          total: 3410,
          status: 'shipped',
          paymentMethod: 'cash',
          deliveryMethod: 'novaposhta',
          date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          promoCode: 'COLLECTOR10'
        }
      ];
      saveOrders(demoOrders);
    }
  }
})();

// ---- Password toggle (global so onclick works) ----
function togglePassword() {
  const inp = document.getElementById('password');
  const btn = document.getElementById('toggle-pass');
  if (inp.type === 'password') {
    inp.type = 'text';
    btn.textContent = '🙈';
  } else {
    inp.type = 'password';
    btn.textContent = '👁';
  }
}

// ---- Fill demo credentials ----
function fillDemo(type) {
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  if (type === 'admin') {
    emailInput.value = 'admin@hub.ua';
    passwordInput.value = 'admin123';
  } else {
    emailInput.value = 'user@hub.ua';
    passwordInput.value = 'user123';
  }
  toast('Дані заповнено — натисніть «Увійти»', 'default');
}

// ---- Forgot password ----
function handleForgotPassword(e) {
  e.preventDefault();
  toast('Відновлення паролю: зверніться до підтримки support@collectorshub.ua', 'default', 5000);
}
