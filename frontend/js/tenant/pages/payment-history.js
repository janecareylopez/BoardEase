// Tenant Payment History: All / Rental / Utility filter.

let historyFilter = 'all';

function paymentCard(p) {
  const name = p.bill ? `${monthName(p.bill.period)} ${p.bill.type} bill` : 'Payment';
  return `
    <a class="card notif" href="payment-details.html?id=${encodeURIComponent(p.id)}" style="align-items:center">
      <span class="icon-chip lg">${icon('wallet', 20)}</span>
      <span class="body">
        <span style="display:flex;justify-content:space-between;gap:8px">
          <b style="font-size:15px">${esc(name)}</b>
          <b style="color:var(--maroon);font-size:15px">${peso(p.amount)}</b>
        </span>
        <span style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px">
          <small style="color:var(--muted);font-size:13px">${methodLabel(p.method)} · ${fmtDate(p.submitted)}</small>
          ${badge(p.status)}
        </span>
      </span>
      <span class="chev">${icon('chevron', 16)}</span>
    </a>`;
}

function groupByMonth(list) {
  const groups = [];
  list.forEach((p) => {
    const label = toDate(p.submitted).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    let g = groups.find((x) => x.label === label);
    if (!g) { g = { label, items: [] }; groups.push(g); }
    g.items.push(p);
  });
  return groups;
}

function loadHistory() {
  renderPage(async () => {
    const [payments, bills] = await Promise.all([TenantService.getPayments(historyFilter === 'all' ? '' : historyFilter), TenantService.getBills()]);
    const open = bills.filter((b) => b.balance > 0);
    const total = open.reduce((sum, b) => sum + b.balance, 0);
    const pill = (key, label) => `<button class="pill ${historyFilter === key ? 'is-active' : ''}" type="button" data-filter="${key}">${label}</button>`;

    const list = payments.length
      ? groupByMonth(payments).map((g) => `<p class="group-label">${g.label}</p>${g.items.map(paymentCard).join('')}`).join('')
      : '<div class="empty mt">No payments recorded yet.</div>';

    return `
      ${pageHead('Payment History', 'Track submitted and recorded payments.')}
      <section class="hero">
        <p class="label">Total outstanding balance</p>
        <div class="row"><p class="amount">${peso(total)}</p>
          <span class="badge warn" style="font-size:13.5px">${open.length} unpaid bill${open.length === 1 ? '' : 's'}</span></div>
        <p class="meta" style="margin-top:12px">Rental + utility balance</p>
      </section>
      <div class="pills">${pill('all', 'All')}${pill('rental', 'Rental')}${pill('utility', 'Utility')}</div>
      ${list}
      <div class="actions">
        <a class="btn btn-primary" href="submit-payment.html">Submit payment details</a>
        <a class="btn btn-secondary" href="billing-history.html">View billing history</a>
      </div>`;
  }, (el) => {
    el.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => {
      historyFilter = b.dataset.filter;
      loadHistory();
    }));
  });
}

loadHistory();
