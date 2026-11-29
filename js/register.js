// ============================================================
//  COLLECTOR'S HUB — register.js
// ============================================================

(function () {
  // ---- Init theme ----
  initTheme();

  // ---- Redirect if already logged in ----
  if (getCurrentUser()) {
    window.location.href = 'account.html';
    return;
  }

  // ---- DOM refs ----
  const form = document.getElementById('register-form');
  const firstNameInput = document.getElementById('firstName');
  const lastNameInput = document.getElementById('lastName');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const confirmPasswordInput = document.getElementById('confirmPassword');
  const termsCheckbox = document.getElementById('terms');
  const errorMsg = document.getElementById('error-msg');
  const submitBtn = document.getElementById('submit-btn');

  // ---- Form submit ----
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    hideError();

    const firstName = firstNameInput.value.trim();
    const lastName = lastNameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    const termsAccepted = termsCheckbox.checked;

    // Validation
    if (!firstName) { showError("Будь ласка, введіть ім'я."); firstNameInput.focus(); return; }
    if (!lastName) { showError('Будь ласка, введіть прізвище.'); lastNameInput.focus(); return; }
    if (!email) { showError('Будь ласка, введіть email.'); emailInput.focus(); return; }
    if (!isValidEmail(email)) { showError('Введіть коректний email.'); emailInput.focus(); return; }
    if (!password) { showError('Будь ласка, введіть пароль.'); passwordInput.focus(); return; }
    if (password.length < 6) { showError('Пароль повинен містити мінімум 6 символів.'); passwordInput.focus(); return; }
    if (password !== confirmPassword) { showError('Паролі не співпадають.'); confirmPasswordInput.focus(); return; }
    if (!termsAccepted) { showError('Будь ласка, погодьтесь з умовами використання.'); return; }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Реєстрація...';

    setTimeout(function () {
      const result = register(firstName, lastName, email, password);
      if (result.ok) {
        toast('Акаунт створено! Ласкаво просимо, ' + firstName + '! 🎉', 'success');
        setTimeout(function () {
          window.location.href = 'account.html';
        }, 700);
      } else {
        showError(result.error || 'Помилка реєстрації. Спробуйте ще раз.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Зареєструватись';
      }
    }, 400);
  });

  // ---- Helpers ----
  function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.style.display = 'block';
    errorMsg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hideError() {
    errorMsg.style.display = 'none';
    errorMsg.textContent = '';
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
})();

// ---- Password toggle (global so onclick works) ----
function togglePassword(fieldId) {
  const inp = document.getElementById(fieldId);
  if (inp.type === 'password') {
    inp.type = 'text';
  } else {
    inp.type = 'password';
  }
}
