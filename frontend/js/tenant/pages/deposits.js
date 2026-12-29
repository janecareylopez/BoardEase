// Tenant Deposit Records

renderPage(async () => {
  const d = await TenantService.getDeposits();
  const deductions = d.deductions.length
    ? d.deductions.map((x) => `
        <div class="stmt-item">
          <div class="line"><b>${esc(x.label)}</b><span class="amt" style="font-size:16px">−${peso(x.amount)}</span></div>
          <p class="reads">Recorded ${fmtDate(x.date)} · ${esc(x.by)}</p>
        </div>`).join('')
    : '<div class="stmt-item"><p class="reads">No deductions recorded.</p></div>';

  return `
    ${pageHead('Deposit Records', 'View your advance payment and security deposit.')}
    <section class="hero">
      <p class="label">Remaining security deposit</p>
      <p class="amount">${peso(d.remaining)}</p>
      <p class="meta" style="margin-top:10px">Room ${esc(d.room)} · Active rental agreement</p>
    </section>

    <div class="section-title"><h2>Recorded deposits</h2></div>
    <div class="card" style="overflow:hidden">
      <div class="money-row"><span>Advance payment</span><b>${peso(d.advance)}</b></div>
      <div class="money-row"><span>Security deposit</span><b>${peso(d.security)}</b></div>
      <div class="money-row total"><span>Total deposits recorded</span><b>${peso(d.total)}</b></div>
    </div>

    <div class="section-title"><h2>Security deposit deductions</h2></div>
    <div class="card" style="overflow:hidden">
      ${deductions}
      <div class="money-row"><span style="color:var(--muted)">Total deductions</span><b>${peso(d.totalDeductions)}</b></div>
      <div class="money-row total"><span>Remaining balance</span><b>${peso(d.remaining)}</b></div>
    </div>

    <div class="note">${icon('clock', 17)}<span>Deductions are recorded by the Administrator/Owner.</span></div>
    <div class="actions"><a class="btn btn-primary" href="contract.html">View rental agreement</a></div>`;
});
