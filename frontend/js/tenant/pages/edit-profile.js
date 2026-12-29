// Tenant Edit Profile – sends an update request that the administrator reviews.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PH_MOBILE_RE = /^(09|\+639)\d{9}$/;

function field(id, label, value, opts = {}) {
  return `
    <label class="f-label" for="${id}">${label}</label>
    <div class="control-wrap">
      <input class="control" id="${id}" name="${id}" value="${esc(value)}" ${opts.readonly ? 'readonly' : ''}
             type="${opts.type || 'text'}" ${opts.inputmode ? `inputmode="${opts.inputmode}"` : ''} autocomplete="${opts.autocomplete || 'off'}">
      ${opts.readonly ? icon('lock', 18) : ''}
    </div>
    <p class="f-error" id="${id}Error" hidden></p>`;
}

renderPage(async () => {
  const p = await TenantService.getProfile();
  const v = p.pendingUpdate || p;
  return `
    ${pageHead('Edit Profile', 'Request an update to your registered information.')}
    <form class="card card-pad mt" id="editForm" novalidate>
      <div class="edit-head">
        <div class="avatar lg">${initials(p.fullName)}</div>
        <div><h2>${esc(p.fullName)}</h2><small>@${esc(p.username)}</small>${badge('active', 'Active tenant')}</div>
      </div>

      <p class="f-section">Personal information</p>
      ${field('fullName', 'Full name', v.fullName, { autocomplete: 'name' })}
      ${field('username', 'Username', p.username, { readonly: true })}
      ${field('email', 'Email address', v.email, { type: 'email', autocomplete: 'email' })}
      ${field('contact', 'Contact number', v.contact, { type: 'tel', inputmode: 'tel', autocomplete: 'tel' })}

      <p class="f-section">Emergency contact</p>
      ${field('emergencyName', 'Contact name', v.emergencyName)}
      ${field('emergencyContact', 'Contact number', v.emergencyContact, { type: 'tel', inputmode: 'tel' })}

      <div class="note">${icon('help', 17)}<span>Changes need to be reviewed by your administrator before they take effect.</span></div>

      <div class="btn-row actions" style="grid-template-columns: 1fr 1.6fr">
        <a class="btn btn-secondary" href="profile.html">Cancel</a>
        <button class="btn btn-primary" type="submit" id="submitBtn"><span>Submit changes</span></button>
      </div>
    </form>`;
}, (el) => {
  const form = el.querySelector('#editForm');
  const btn = el.querySelector('#submitBtn');

  const setError = (id, msg) => {
    const input = form.querySelector(`#${id}`);
    const err = form.querySelector(`#${id}Error`);
    input.classList.toggle('is-error', Boolean(msg));
    err.textContent = msg;
    err.hidden = !msg;
  };
  form.querySelectorAll('.control').forEach((c) => c.addEventListener('input', () => setError(c.id, '')));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = (id) => form.querySelector(`#${id}`).value.trim();
    const digits = (id) => val(id).replace(/[\s-]/g, '');
    let ok = true;
    const check = (id, msg) => { if (msg) { setError(id, msg); ok = false; } };

    check('fullName', val('fullName').length < 3 ? 'Please enter your full name.' : '');
    check('email', !EMAIL_RE.test(val('email')) ? 'Please enter a valid email address.' : '');
    check('contact', !PH_MOBILE_RE.test(digits('contact')) ? 'Use an 11-digit mobile number, e.g. 0917 000 0204.' : '');
    check('emergencyName', !val('emergencyName') ? 'Please enter an emergency contact name.' : '');
    check('emergencyContact', !PH_MOBILE_RE.test(digits('emergencyContact')) ? 'Use an 11-digit mobile number, e.g. 0918 000 0204.' : '');
    if (!ok) { form.querySelector('.is-error').focus(); return; }

    setLoading(btn, true);
    try {
      await TenantService.requestProfileUpdate({
        fullName: val('fullName'), email: val('email').toLowerCase(), contact: val('contact'),
        emergencyName: val('emergencyName'), emergencyContact: val('emergencyContact'),
      });
      window.location.replace('profile.html?updated=1');
    } catch (err) {
      showToast('Could not send request', err.message, 'error');
      setLoading(btn, false);
    }
  });
});
