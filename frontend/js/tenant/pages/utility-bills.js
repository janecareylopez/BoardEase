// Tenant Utility Bills: electricity + water statement and the tenant's share.

renderPage(async () => {
  const bills = await TenantService.getBills('utility');
  const head = pageHead('Utility Bills', 'View your water and electricity charges.');
  const bill = pickBill(bills);
  if (!bill) return `${head}<div class="empty mt">No utility bills yet.</div>`;

  const room = await TenantService.getRoom();
  const u = bill.utility;
  const b = bill.breakdown;
  const n = (x) => x.toLocaleString('en-US');

  return `
    ${head}
    <section class="hero">
      <div class="row top">
        <div><p class="label">Billing period</p><p class="title">${fmtPeriod(bill.period)}</p></div>
        ${heroBillBadge(bill)}
      </div>
      <div class="rule"></div>
      <div class="row" style="align-items:flex-end">
        <div><p class="label">Your total utility bill</p><p class="amount" style="font-size:38px">${peso(bill.amount)}</p></div>
        <div class="right"><p class="label">Due date</p><p class="strong" style="font-size:17px">${fmtDate(bill.due)}</p></div>
      </div>
    </section>

    <section class="card mt" style="overflow:hidden">
      <div class="card-head"><p class="card-title">Utility statement · Room ${esc(room.number)}</p></div>
      <div class="stmt-item">
        <div class="line"><b>Electricity</b><span class="amt">${peso(b.elecTotal)}</span></div>
        <p class="calc">${n(b.elecUse)} kWh × ${peso(u.electricity.rate)}/kWh</p>
        <p class="reads"><span>Previous: ${n(u.electricity.previous)} kWh</span><span>Current: ${n(u.electricity.current)} kWh</span></p>
      </div>
      <div class="stmt-item">
        <div class="line"><b>Water</b><span class="amt">${peso(b.waterTotal)}</span></div>
        <p class="calc">${n(b.waterUse)} m³ × ${peso(u.water.rate)}/m³</p>
        <p class="reads"><span>Previous: ${n(u.water.previous)} m³</span><span>Current: ${n(u.water.current)} m³</span></p>
      </div>
      <div class="money-row total"><span>Total room charges</span><b>${peso(b.roomTotal)}</b></div>
    </section>

    <section class="card mt" style="overflow:hidden">
      <div class="card-head" style="border:none"><p class="card-title">Your share of utility charges</p></div>
      <div class="share-head"><span>${u.tenantDays} of ${u.totalTenantDays} total tenant-days</span><b>${b.sharePct}% share</b></div>
      <div class="money-row"><span style="color:var(--muted)">Electricity</span><b>${peso(b.elecShare)}</b></div>
      <div class="money-row"><span style="color:var(--muted)">Water</span><b>${peso(b.waterShare)}</b></div>
      <div class="money-row total"><span>Total amount due</span><b>${peso(bill.amount)}</b></div>
    </section>

    <a class="link-row maroon mt" href="${u.supportingFile}" target="_blank" rel="noopener">
      <span class="icon-chip">${icon('receipt', 18)}</span>
      <span class="txt">Supporting utility bill<small>Meter reading record</small></span>
      <span class="chev" style="color:var(--maroon)">${icon('chevron', 18)}</span>
    </a>

    ${bill.status === 'pending' ? `<div class="note">${icon('clock', 17)}<span>Your payment is waiting for administrator verification. Your balance will update once it is verified.</span></div>` : ''}

    <div class="btn-row actions">
      <a class="btn btn-secondary" href="billing-history.html#utility">Utility history</a>
      <a class="btn btn-secondary" href="payment-history.html">Payment history</a>
    </div>
    ${billPrimaryAction(bill)}`;
});
