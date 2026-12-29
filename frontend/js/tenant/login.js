// Tenant Login page.

const form = document.getElementById('loginForm');
const alertEl = document.getElementById('alert');
const usernameEl = document.getElementById('username');
const passwordEl = document.getElementById('password');
const loginBtn = document.getElementById('loginBtn');
const wraps = [usernameEl, passwordEl].map((el) => el.closest('.input-wrap'));

// Coming back from Reset Password.
if (new URLSearchParams(location.search).get('reset') === '1') {
  showToast('Password updated!', 'Log in with your new password.');
  cleanUrl();
}

function setError(on) {
  wraps.forEach((w) => w.classList.toggle('is-error', on));
}

// Clear the red state as soon as the tenant starts typing again.
[usernameEl, passwordEl].forEach((el) => el.addEventListener('input', () => {
  setError(false);
  hideAlert(alertEl);
}));

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(alertEl);

  const username = usernameEl.value.trim();
  const password = passwordEl.value;
  if (!username || !password) {
    showAlert(alertEl, 'Please enter your username and password.');
    setError(true);
    return;
  }

  setLoading(loginBtn, true);
  try {
    const session = await AuthService.login(username, password);
    saveSession(session);

    // New tenants must replace the temporary password first.
    if (session.must_change_password) {
      window.location.replace('reset-password.html?mode=first');
    } else {
      goToHome(session.role);
    }
  } catch (err) {
    showAlert(alertEl, err.message);
    setError(true);
    setLoading(loginBtn, false);
  }
});
