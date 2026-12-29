// Shared helpers for the BoardEase tenant pages.

// Where each role goes after logging in (relative to frontend/tenant/).
const ROUTES = {
  tenant: 'dashboard.html',
  admin: '../admin/index.html',
};

const STORAGE = {
  session: 'be_session',            // localStorage: logged-in session
  resetId: 'be_reset_identifier',   // sessionStorage: username/email used in Forgot Password
  resetEmail: 'be_reset_email',     // sessionStorage: masked email shown on Verify page
  recovery: 'be_recovery_token',    // sessionStorage: short-lived token used on Reset page
};

function getSession() {
  try { return JSON.parse(localStorage.getItem(STORAGE.session)); } catch { return null; }
}
function saveSession(session) {
  localStorage.setItem(STORAGE.session, JSON.stringify(session));
}
function clearSession() {
  localStorage.removeItem(STORAGE.session);
}
function goToHome(role) {
  window.location.replace(ROUTES[role] || ROUTES.tenant);
}

// Removes "?sent=1" and similar from the address bar without reloading.
function cleanUrl() {
  history.replaceState(null, '', window.location.pathname);
}

// Button spinner while waiting.
function setLoading(button, loading) {
  button.classList.toggle('is-loading', loading);
  button.disabled = loading;
}

// Red alert box at the top of a form.
function showAlert(alertEl, message) {
  alertEl.querySelector('span').textContent = message;
  alertEl.hidden = false;
}
function hideAlert(alertEl) {
  alertEl.hidden = true;
}

// Dark toast at the bottom of the screen. Hides itself after a few seconds.
let toastTimer;
function showToast(title, message = '', type = 'success') {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <span class="toast-icon"></span>
      <div><strong></strong><small></small></div>`;
    document.body.appendChild(toast);
  }
  toast.classList.toggle('is-error', type === 'error');
  toast.querySelector('.toast-icon').innerHTML = type === 'error'
    ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"><path d="M12 7v6M12 17h.01"/></svg>'
    : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
  toast.querySelector('strong').textContent = title;
  toast.querySelector('small').textContent = message;
  toast.querySelector('small').hidden = !message;

  requestAnimationFrame(() => toast.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}

// Show/hide password buttons: <button data-toggle-password="inputId">
function bindPasswordToggles() {
  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.togglePassword);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.classList.toggle('is-visible', show);
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
  });
}

// Service worker for the PWA (works on localhost / 127.0.0.1 and HTTPS).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

document.addEventListener('DOMContentLoaded', bindPasswordToggles);
