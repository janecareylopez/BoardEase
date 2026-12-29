// Tenant Rental Bills

renderPage(async () => {
  const bills = await TenantService.getBills('rental');
  const head = pageHead('Rental Bills', 'View your monthly rent charges.');
  const bill = pickBill(bills);
  if (!bill) return `${head}<div class="empty mt">No rental bills yet.</div>`;

  const room = await TenantService.getRoom();
  const [y, m] = bill.period.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();

  return `
    ${head}
    <section class="hero">
      <div class="row top">
        <div><p class="label">Billing period</p><p class="title">${fmtPeriod(bill.period)}</p></div>
        ${heroBillBadge(bill)}
      </div>
      <div class="rule"></div>
      <div class="row" style="align-items:flex-end">
        <div><p class="label">Your rental bill</p><p class="amount" style="font-size:38px">${peso(bill.amount)}</p></div>
        <div class="right"><p class="label">Due date</p><p class="strong" style="font-size:17px">${fmtDate(bill.due)}</p></div>
      </div>
    </section>

    <section class="card mt" style="overflow:hidden">
      <div class="card-head"><p class="card-title">Rental statement · Room ${esc(room.number)}</p></div>
      <div class="money-row"><span>Monthly rental rate</span><b>${peso(bill.amount)}</b></div>
      <div class="money-row"><span>Covered period</span><b>${monthName(bill.period).slice(0, 3)} 1 – ${lastDay}, ${y}</b></div>
      <div class="money-row"><span>Room</span><b>${esc(room.number)} · ${esc(room.typeLabel)}</b></div>
      ${bill.paid > 0 ? `<div class="money-row"><span>Verified payments</span><b>−${peso(bill.paid)}</b></div>` : ''}
      <div class="money-row total"><span>Balance due</span><b>${peso(bill.balance)}</b></div>
    </section>

    ${bill.status === 'pending' ? `<div class="note">${icon('clock', 17)}<span>Your payment is waiting for administrator verification. Your balance will update once it is verified.</span></div>` : ''}

    <div class="btn-row actions">
      <a class="btn btn-secondary" href="billing-history.html#rental">Rental history</a>
      <a class="btn btn-secondary" href="payment-history.html">Payment history</a>
    </div>
    ${billPrimaryAction(bill)}`;
});
