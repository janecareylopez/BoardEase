// Tenant Change Password (from My Profile)

const MIN_PASSWORD = 8;

function pwField(id, label, placeholder, autocomplete) {
  return `
    <label class="field-label" for="${id}">${label}</label>
    <div class="input-wrap">
      ${icon('lock', 20)}
      <input id="${id}" type="password" placeholder="${placeholder}" autocomplete="${autocomplete}" required>
      <button class="eye" type="button" data-toggle-password="${id}" aria-label="Show password">
        <svg class="ic-eye-off" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg>
        <svg class="ic-eye" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>
      </button>
    </div>`;
}

renderPage(async () => `
  ${pageHead('Change Password', 'Keep your BoardEase account secure.')}
  <form class="form" id="pwForm" novalidate style="margin-top:28px">
    <div class="alert" id="alert" role="alert" hidden>${icon('info', 18, 2)}<span></span></div>
    ${pwField('currentPassword', 'Current Password', 'Enter current password', 'current-password')}
    ${pwField('newPassword', 'New Password', 'Enter new password', 'new-password')}
    ${pwField('confirmPassword', 'Confirm New Password', 'Re-enter new password', 'new-password')}
    <p class="hint" id="hint"><i>!</i><span>Use at least ${MIN_PASSWORD} characters.</span></p>
    <button class="btn btn-primary" type="submit" id="saveBtn"><span>Save Password</span></button>
    <a class="btn btn-secondary" href="profile.html" style="margin-top:12px">Cancel</a>
  </form>`, (el) => {
  bindPasswordToggles();
  const form = el.querySelector('#pwForm');
  const alertEl = el.querySelector('#alert');
  const hint = el.querySelector('#hint');
  const btn = el.querySelector('#saveBtn');
  const wrapOf = (id) => el.querySelector(`#${id}`).closest('.input-wrap');

  form.querySelectorAll('input').forEach((i) => i.addEventListener('input', () => {
    form.querySelectorAll('.input-wrap').forEach((w) => w.classList.remove('is-error'));
    hint.classList.remove('is-error');
    hideAlert(alertEl);
  }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const current = el.querySelector('#currentPassword').value;
    const next = el.querySelector('#newPassword').value;
    const confirm = el.querySelector('#confirmPassword').value;

    if (!current) { showAlert(alertEl, 'Please enter your current password.'); wrapOf('currentPassword').classList.add('is-error'); return; }
    if (next.length < MIN_PASSWORD) { hint.classList.add('is-error'); wrapOf('newPassword').classList.add('is-error'); return; }
    if (next !== confirm) { showAlert(alertEl, 'Passwords do not match.'); wrapOf('confirmPassword').classList.add('is-error'); return; }

    setLoading(btn, true);
    try {
      await AuthService.changePassword(getSession().access_token, current, next);
      window.location.replace('profile.html?password=1');
    } catch (err) {
      showAlert(alertEl, err.message);
      if (err.message === MESSAGES.wrongCurrent) wrapOf('currentPassword').classList.add('is-error');
      setLoading(btn, false);
    }
  });
});
