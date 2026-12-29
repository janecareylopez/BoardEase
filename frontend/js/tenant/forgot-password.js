// Forgot Password: ask for username or email, then send a 6-digit code.

const form = document.getElementById('forgotForm');
const alertEl = document.getElementById('alert');
const idEl = document.getElementById('identifier');
const sendBtn = document.getElementById('sendBtn');
const wrap = idEl.closest('.input-wrap');

idEl.addEventListener('input', () => {
  wrap.classList.remove('is-error');
  hideAlert(alertEl);
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const identifier = idEl.value.trim();
  if (!identifier) {
    showAlert(alertEl, 'Please enter your username or email.');
    wrap.classList.add('is-error');
    return;
  }

  setLoading(sendBtn, true);
  try {
    const { masked_email } = await AuthService.sendResetCode(identifier);
    sessionStorage.setItem(STORAGE.resetId, identifier);
    sessionStorage.setItem(STORAGE.resetEmail, masked_email);
    window.location.href = 'verify-code.html?sent=1';
  } catch (err) {
    showAlert(alertEl, err.message);
    wrap.classList.add('is-error');
    setLoading(sendBtn, false);
  }
});
