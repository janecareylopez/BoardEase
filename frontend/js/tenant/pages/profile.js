// Tenant My Profile

function infoRow(iconName, label, value) {
  return `<div class="info-row"><span class="icon-chip">${icon(iconName, 19)}</span><div><small>${label}</small><b>${esc(value)}</b></div></div>`;
}

if (param('updated') === '1') {
  showToast('Update request sent!', 'Your administrator will review the changes.');
  cleanUrl();
}
if (param('password') === '1') {
  showToast('Password changed!', 'Use your new password next time you log in.');
  cleanUrl();
}

renderPage(async () => {
  const p = await TenantService.getProfile();
  return `
    ${pageHead('My Profile', 'Manage your account and view your details.')}

    <section class="card profile-card">
      <div class="avatar lg">${initials(p.fullName)}</div>
      <h2>${esc(p.fullName)}</h2>
      <small>@${esc(p.username)}</small>
      ${badge(p.status, p.status === 'active' ? 'Active tenant' : 'Inactive')}
    </section>

    ${p.pendingUpdate ? `<div class="note">${icon('clock', 17)}<span>Your profile update request from ${fmtDate(p.pendingUpdate.submitted)} is waiting for administrator review.</span></div>` : ''}

    <div class="section-title"><h2>Personal information</h2></div>
    <div class="card info-list">
      ${infoRow('user', 'Full name', p.fullName)}
      ${infoRow('mail', 'Email address', p.email)}
      ${infoRow('phone', 'Contact number', p.contact)}
    </div>

    <div class="section-title"><h2>Accommodation</h2></div>
    <div class="card info-list">
      ${infoRow('bed', 'Assigned room', `Room ${p.room} · ${p.roomType}`)}
      ${infoRow('clock', 'Move-in date', fmtLong(p.moveIn))}
    </div>

    <div class="section-title"><h2>Account</h2></div>
    <div class="stack">
      <a class="link-row" href="edit-profile.html"><span class="icon-chip">${icon('edit', 18)}</span><span class="txt">Edit profile</span><span class="chev">${icon('chevron', 18)}</span></a>
      <a class="link-row" href="change-password.html"><span class="icon-chip">${icon('lock', 18)}</span><span class="txt">Change password</span><span class="chev">${icon('chevron', 18)}</span></a>
    </div>

    <div class="actions">
      <button class="btn btn-outline" type="button" id="logoutPage">${icon('logout', 20)} <span>Log Out</span></button>
    </div>
    <p class="center-note">For changes to your personal details,<br>contact your administrator.</p>`;
}, (el) => {
  el.querySelector('#logoutPage').addEventListener('click', () => Layout.logout());
});
