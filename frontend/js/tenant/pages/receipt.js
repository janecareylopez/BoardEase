// Tenant Payment Receipt (issued after the administrator verifies a payment).

renderPage(async () => {
  const p = await TenantService.getPayment(param('id'));
  if (!p.receipt) {
    window.location.replace(`payment-details.html?id=${encodeURIComponent(p.id)}`);
    return '';
  }
  const bill = p.bill;
  const rows = [
    ['Issued to', p.tenantName],
    ['Room', p.room],
    ['Bill', `${bill.type === 'utility' ? 'Utility' : 'Rental'} · ${fmtPeriod(bill.period, true)}`],
    ['Payment method', methodLabel(p.method)],
    ['Transaction reference', p.reference],
    ['Date issued', fmtDate(p.receipt.issued)],
  ];

  return `
    <div class="no-print">${pageHead('Payment Receipt', 'Receipt issued by the Administrator/Owner.')}</div>
    <section class="card receipt">
      <div class="brand-row">
        <span class="logo-tile"><img src="../assets/icons/logo.svg" alt=""></span>
        <div><b>BoardEase</b><small>Boarding House Management</small></div>
      </div>
      <div class="rtitle">
        <h2>PAYMENT RECEIPT</h2>
        <small>${esc(p.receipt.number)}</small>
        <span class="badge ok" style="font-size:14px;padding:7px 16px">Verified payment</span>
      </div>
      ${rows.map(([k, v]) => `<div class="kv"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}
      <div class="amount-box">
        <div><small>Amount received</small><b>${peso(p.amount)}</b></div>
        <div class="right"><small>${bill.type === 'utility' ? 'Utility' : 'Rental'} balance</small><b>${peso(bill.balance)}</b></div>
      </div>
      <p class="issuer">Issued by Administrator/Owner</p>
      ${USE_MOCK ? '<p class="center-note" style="margin-top:6px">Sample receipt · For UI demonstration</p>' : ''}
    </section>
    <div class="actions no-print">
      <button class="btn btn-primary" type="button" id="downloadBtn">${icon('download', 19)} <span>Download receipt (PDF)</span></button>
      <a class="btn btn-secondary" href="payment-details.html?id=${encodeURIComponent(p.id)}">View payment details</a>
    </div>
    <p class="center-note no-print">On the print screen, choose <b>Save as PDF</b>.</p>`;
}, (el) => {
  const btn = el.querySelector('#downloadBtn');
  if (btn) btn.addEventListener('click', () => window.print());
});
