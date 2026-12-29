// Tenant Dashboard

function statCard({ href, iconName, label, value, meta }) {
  return `
    <a class="card stat" href="${href}">
      <div class="top"><span class="icon-chip sm">${icon(iconName, 17)}</span><span class="chev">${icon('chevron', 16)}</span></div>
      <p class="lbl">${label}</p>
      <p class="val">${value}</p>
      <p class="meta">${meta}</p>
    </a>`;
}

function quickLink(href, iconName, label) {
  return `<a class="link-row" href="${href}"><span class="icon-chip">${icon(iconName, 18)}</span><span class="txt">${label}</span><span class="chev">${icon('chevron', 18)}</span></a>`;
}

renderPage(async () => {
  const s = await TenantService.getSummary();
  const dueText = (x) => (x.due ? `Due ${fmtShort(x.due)}` : 'All paid');
  const requestMeta = s.openRequests ? (s.latestRequest.status === 'in_progress' ? 'In progress' : 'Waiting for review') : 'No open requests';

  return `
    <section class="hero welcome" aria-label="Welcome">
      <p class="label">Welcome back,</p>
      <p class="name">${esc(s.profile.fullName)}</p>
      <p>Here's what's happening with your stay.</p>
      <div class="rule"></div>
      <div class="row">
        <div><p class="meta">Your assigned room</p><p class="strong">Room ${esc(s.room.number)} · ${esc(s.room.typeLabel)}</p></div>
        <span class="badge dot on-hero">Active tenant</span>
      </div>
    </section>

    <div class="section-title"><h2>Overview</h2><span>${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span></div>
    <div class="stat-grid">
      ${statCard({ href: 'rental-bills.html', iconName: 'receipt', label: 'Rental balance', value: peso(s.rental.balance), meta: dueText(s.rental) })}
      ${statCard({ href: 'utility-bills.html', iconName: 'bolt', label: 'Utility balance', value: peso(s.utility.balance), meta: dueText(s.utility) })}
      ${statCard({ href: 'contract.html', iconName: 'doc', label: 'Contract ends', value: fmtDate(s.contract.end), meta: 'View agreement' })}
      ${statCard({ href: 'requests.html', iconName: 'wrench', label: 'Open requests', value: `${s.openRequests} request${s.openRequests === 1 ? '' : 's'}`, meta: requestMeta })}
    </div>

    <div class="section-title"><h2>Quick access</h2></div>
    <div class="stack">
      ${quickLink('room.html', 'bed', 'My Room')}
      ${quickLink('rental-bills.html', 'receipt', 'Rental Bills')}
      ${quickLink('utility-bills.html', 'bolt', 'Utility Bills')}
      ${quickLink('payment-history.html', 'wallet', 'Payment History')}
      ${quickLink('contract.html', 'doc', 'Agreement & Deposits')}
      ${quickLink('requests.html', 'wrench', 'My Requests')}
    </div>`;
});
