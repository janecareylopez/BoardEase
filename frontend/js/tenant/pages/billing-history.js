// Tenant Billing History: rental and utility records.

function billRows(bills) {
  if (!bills.length) return '<div class="stmt-item"><p class="reads">No records yet.</p></div>';
  return bills.map((b) => `
    <a class="trow" href="${billPage(b)}">
      <span><b>${fmtPeriod(b.period, true)}</b><small>Due ${fmtShort(b.due)}</small></span>
      <span class="amt">${peso(b.amount)}</span>
      ${billStatusBadge(b)}
      <span class="chev">${icon('chevron', 16)}</span>
    </a>`).join('');
}

function billTable(id, title, bills) {
  return `
    <section class="card mt" id="${id}" style="overflow:hidden">
      <div class="card-head" style="border:none"><p class="card-title" style="font-size:18px">${title}</p></div>
      <div class="thead"><span>Billing period</span><span>Amount</span><span>Status</span><span></span></div>
      ${billRows(bills)}
    </section>`;
}

renderPage(async () => {
  const [bills, room] = await Promise.all([TenantService.getBills(), TenantService.getRoom()]);
  const byNewest = (a, b) => b.period.localeCompare(a.period);
  const rental = bills.filter((b) => b.type === 'rental').sort(byNewest);
  const utility = bills.filter((b) => b.type === 'utility').sort(byNewest);
  const open = bills.filter((b) => b.balance > 0);
  const total = open.reduce((sum, b) => sum + b.balance, 0);

  return `
    ${pageHead('Billing History', 'View your rental and utility billing records.')}
    <section class="hero">
      <p class="label">Total outstanding balance</p>
      <div class="row"><p class="amount">${peso(total)}</p>
        <span class="badge warn" style="font-size:13.5px">${open.length} unpaid bill${open.length === 1 ? '' : 's'}</span></div>
      <div class="rule"></div>
      <div class="row"><p class="meta">Room ${esc(room.number)} · ${esc(room.typeLabel)}</p><p class="meta">As of ${fmtDate(new Date())}</p></div>
    </section>

    ${billTable('rental', 'Rental billing records', rental)}
    ${billTable('utility', 'Utility billing records', utility)}

    <div class="btn-row actions">
      <a class="btn btn-secondary" href="rental-bills.html">View rental bill</a>
      <a class="btn btn-secondary" href="utility-bills.html">View utility bill</a>
    </div>
    <a class="btn btn-primary" href="payment-history.html">View payment history</a>`;
}, () => {
  // Opened from "Rental history" / "Utility history": scroll to that table.
  const target = window.location.hash && document.querySelector(window.location.hash);
  if (target) target.scrollIntoView({ block: 'start' });
});
