// Reset Password page.
// Two ways to get here:
//   1. Forgot Password -> Verify -> here (uses the recovery token)
//   2. First login with a temporary password -> here?mode=first (uses the login session)

const MIN_LENGTH = 8;

const firstLogin = new URLSearchParams(location.search).get('mode') === 'first';
const session = getSession();
const token = firstLogin
  ? session && session.access_token
  : sessionStorage.getItem(STORAGE.recovery);

if (!token) window.location.replace(firstLogin ? 'login.html' : 'forgot-password.html');

const form = document.getElementById('resetForm');
const alertEl = document.getElementById('alert');
const pwEl = document.getElementById('newPassword');
const confirmEl = document.getElementById('confirmPassword');
const hint = document.getElementById('hint');
const resetBtn = document.getElementById('resetBtn');
const wraps = [pwEl, confirmEl].map((el) => el.closest('.input-wrap'));

if (firstLogin) {
  document.getElementById('title').textContent = 'Set a New Password';
  document.getElementById('subtitle').innerHTML =
    'Please change your temporary password<br>before you continue.';
  resetBtn.querySelector('span').textContent = 'Save Password';
  document.getElementById('backBtn').addEventListener('click', clearSession);
}

[pwEl, confirmEl].forEach((el) => el.addEventListener('input', () => {
  wraps.forEach((w) => w.classList.remove('is-error'));
  hint.classList.remove('is-error');
  hideAlert(alertEl);
}));

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = pwEl.value;

  if (password.length < MIN_LENGTH) {
    hint.classList.add('is-error');
    wraps[0].classList.add('is-error');
    return;
  }
  if (password !== confirmEl.value) {
    showAlert(alertEl, 'Passwords do not match.');
    wraps[1].classList.add('is-error');
    return;
  }

  setLoading(resetBtn, true);
  try {
    await AuthService.resetPassword(token, password);

    if (firstLogin) {
      saveSession({ ...session, must_change_password: false });
      goToHome(session.role);
    } else {
      sessionStorage.removeItem(STORAGE.recovery);
      sessionStorage.removeItem(STORAGE.resetId);
      sessionStorage.removeItem(STORAGE.resetEmail);
      window.location.replace('login.html?reset=1');
    }
  } catch (err) {
    showAlert(alertEl, err.message);
    setLoading(resetBtn, false);
  }
});
