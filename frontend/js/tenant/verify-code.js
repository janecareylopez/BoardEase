// Verification page: 6-digit code boxes, resend timer and toast.

const RESEND_SECONDS = 60;

const identifier = sessionStorage.getItem(STORAGE.resetId);
if (!identifier) window.location.replace('forgot-password.html');

const form = document.getElementById('verifyForm');
const alertEl = document.getElementById('alert');
const otpEl = document.getElementById('otp');
const boxes = [...otpEl.querySelectorAll('input')];
const verifyBtn = document.getElementById('verifyBtn');
const resendBtn = document.getElementById('resendBtn');

document.getElementById('maskedEmail').textContent =
  sessionStorage.getItem(STORAGE.resetEmail) || 'your email';

// Show the "code sent" toast when arriving from Forgot Password.
if (new URLSearchParams(location.search).get('sent') === '1') {
  showToast('Verification code sent!', 'Check your inbox or spam folder.');
  cleanUrl();
}

// ---------- Code boxes ----------
function code() {
  return boxes.map((b) => b.value).join('');
}
function refresh() {
  boxes.forEach((b) => b.classList.toggle('filled', b.value !== ''));
  otpEl.classList.remove('is-error');
  hideAlert(alertEl);
}
// Puts digits into the boxes starting at `start` (used for typing, paste and autofill).
function fill(start, digits) {
  digits.split('').forEach((d, j) => { if (boxes[start + j]) boxes[start + j].value = d; });
  const next = Math.min(start + digits.length, boxes.length - 1);
  boxes[next].focus();
}

boxes.forEach((box, i) => {
  box.addEventListener('input', () => {
    const digits = box.value.replace(/\D/g, '');
    box.value = '';
    if (digits) fill(i, digits.slice(0, boxes.length - i));
    refresh();
    if (code().length === boxes.length) form.requestSubmit();
  });

  box.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && !box.value && i > 0) {
      e.preventDefault();
      boxes[i - 1].value = '';
      boxes[i - 1].focus();
      refresh();
    } else if (e.key === 'ArrowLeft' && i > 0) {
      boxes[i - 1].focus();
    } else if (e.key === 'ArrowRight' && i < boxes.length - 1) {
      boxes[i + 1].focus();
    }
  });

  box.addEventListener('paste', (e) => {
    const digits = (e.clipboardData.getData('text') || '').replace(/\D/g, '');
    if (!digits) return;
    e.preventDefault();
    fill(0, digits.slice(0, boxes.length));
    refresh();
    if (code().length === boxes.length) form.requestSubmit();
  });

  box.addEventListener('focus', () => box.select());
});

// ---------- Verify ----------
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (verifyBtn.disabled) return;
  const token = code();
  if (token.length !== boxes.length) {
    showAlert(alertEl, 'Please enter the 6-digit code.');
    otpEl.classList.add('is-error');
    return;
  }

  setLoading(verifyBtn, true);
  try {
    const { recovery_token } = await AuthService.verifyCode(identifier, token);
    sessionStorage.setItem(STORAGE.recovery, recovery_token);
    window.location.replace('reset-password.html');
  } catch (err) {
    showAlert(alertEl, err.message);
    otpEl.classList.add('is-error');
    boxes.forEach((b) => { b.value = ''; b.classList.remove('filled'); });
    boxes[0].focus();
    setLoading(verifyBtn, false);
  }
});

// ---------- Resend timer ----------
let timerId;
function startTimer() {
  let left = RESEND_SECONDS;
  resendBtn.disabled = true;
  const render = () => {
    const mm = String(Math.floor(left / 60)).padStart(2, '0');
    const ss = String(left % 60).padStart(2, '0');
    resendBtn.innerHTML = `<span>Resend code in <b>${mm}:${ss}</b></span>`;
  };
  render();
  clearInterval(timerId);
  timerId = setInterval(() => {
    left -= 1;
    if (left <= 0) {
      clearInterval(timerId);
      resendBtn.disabled = false;
      resendBtn.innerHTML = '<span>Resend Code</span>';
    } else {
      render();
    }
  }, 1000);
}

resendBtn.addEventListener('click', async () => {
  resendBtn.disabled = true;
  try {
    const { masked_email } = await AuthService.sendResetCode(identifier);
    sessionStorage.setItem(STORAGE.resetEmail, masked_email);
    showToast('Verification code sent!', 'Check your inbox or spam folder.');
    startTimer();
  } catch (err) {
    showToast('Could not resend code', err.message, 'error');
    resendBtn.disabled = false;
  }
});

startTimer();
boxes[0].focus();
