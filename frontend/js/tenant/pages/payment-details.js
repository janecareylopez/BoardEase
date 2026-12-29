// Tenant Payment Details: pending / verified (with receipt) / cash recorded.

if (param('submitted') === '1') {
  showToast('Payment submitted!', 'Waiting for administrator verification.');
  history.replaceState(null, '', `payment-details.html?id=${encodeURIComponent(param('id'))}`);
}

function loadDetails() {
  renderPage(async () => {
    const p = await TenantService.getPayment(param('id'));
    const bill = p.bill;
    const isOnline = p.method !== 'cash';
    const verified = p.status === 'verified';
    const heroBadge = verified
      ? '<span class="badge ok" style="font-size:14px;padding:7px 14px">Verified</span>'
      : '<span class="badge warn" style="font-size:14px;padding:7px 14px">Pending verification</span>';

    const rows = [
      ['Bill type', billLabel(bill)],
      ['Billing period', fmtPeriod(bill.period)],
      ['Room', p.room],
      ['Payment method', methodLabel(p.method)],
      ['Reference no.', p.reference],
      [isOnline ? 'Date submitted' : 'Date recorded', fmtDate(p.submitted)],
    ];
    if (verified && isOnline) rows.push(['Verified on', `${fmtDate(p.verifiedOn)} · ${fmtTime(p.verifiedOn)}`]);

    let receiptSection = '';
    if (isOnline && verified && p.receipt) {
      receiptSection = `
        <div class="section-title"><h2>Administrator-issued receipt</h2></div>
        <a class="file-card" href="receipt.html?id=${encodeURIComponent(p.id)}" style="background:var(--white)">
          <span class="file-thumb" style="width:58px;height:64px;background:#F2E3DA;border:none">${icon('receipt', 24)}<span style="background:none;color:var(--maroon)">PDF</span></span>
          <span style="flex:1;min-width:0"><b style="color:var(--maroon)">Payment receipt</b><b style="font-size:14px">${esc(p.receipt.number)}.pdf</b><small>Issued by Administrator/Owner</small></span>
          <span class="chev" style="color:var(--maroon)">${icon('chevron', 18)}</span>
        </a>`;
    } else if (isOnline && !verified) {
      receiptSection = `
        <div class="section-title"><h2>Payment receipt</h2></div>
        <div class="card card-pad" style="background:#F2E6DC;display:flex;gap:14px">
          <span class="icon-chip lg" style="background:#F6E2C8">${icon('clock', 20)}</span>
          <div><b style="color:var(--maroon);font-size:16px">Not available yet</b>
            <p style="font-size:13.5px;color:var(--body-text);margin-top:4px">Your receipt will appear here once the administrator verifies your payment.</p></div>
        </div>`;
    }

    let footer = '';
    if (isOnline && verified && p.receipt) {
      footer = `
        <div class="actions"><a class="btn btn-primary" href="receipt.html?id=${encodeURIComponent(p.id)}">View receipt</a></div>
        <p class="center-note maroon">Remaining ${bill.type} balance: ${peso(bill.balance)}</p>`;
    } else if (!verified) {
      footer = `
        <div class="note">${icon('clock', 17)}<span>Your ${bill.type} balance remains ${peso(bill.balance)} until payment verification.</span></div>
        <div class="actions"><a class="btn btn-primary" href="payment-history.html">View payment history</a></div>
        ${USE_MOCK ? '<button class="btn btn-demo" type="button" id="demoVerify">Demo only: simulate administrator verification</button>' : ''}`;
    } else {
      footer = `
        <div class="card card-pad mt" style="background:#F7F0EA">
          <div style="display:flex;justify-content:space-between;align-items:center"><b>Payment status</b>${badge('verified')}</div>
          <p style="display:flex;gap:8px;font-size:13.5px;color:var(--body-text);margin-top:10px">${icon('checkCircle', 18)} Cash payment recorded and verified by the administrator.</p>
        </div>
        <div class="actions">
          <a class="btn btn-primary" href="${billPage(bill)}">View associated bill</a>
          <a class="btn btn-secondary" href="payment-history.html">View payment history</a>
        </div>`;
    }

    return `
      ${pageHead('Payment Details', verified ? (isOnline ? 'View your verified payment and receipt.' : 'View your payment record and verification status.') : 'Track your submitted payment.')}
      <section class="hero">
        <p class="label">${verified ? 'Amount paid' : 'Amount submitted'}</p>
        <div class="row"><p class="amount">${peso(p.amount)}</p>${heroBadge}</div>
        <p class="meta" style="margin-top:12px">${billLabel(bill)} · ${fmtPeriod(bill.period)}</p>
      </section>

      <section class="card card-pad mt">
        <p class="card-title" style="font-size:18px">Transaction details</p>
        <div class="kv-group">${rows.map(([k, v]) => `<div class="kv"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
      </section>

      ${isOnline && p.proofName ? `
        <button class="link-row mt" type="button" id="viewProof" style="padding:14px">
          <span class="icon-chip lg">${icon('image', 20)}</span>
          <span class="txt" style="color:var(--maroon)">Your submitted proof<small>${esc(p.proofName)}</small></span>
          <span class="chev" style="color:var(--maroon)">${icon('chevron', 18)}</span>
        </button>` : ''}

      ${receiptSection}
      ${footer}`;
  }, (el) => {
    const proofBtn = el.querySelector('#viewProof');
    if (proofBtn) proofBtn.addEventListener('click', async () => {
      const p = await TenantService.getPayment(param('id'));
      openViewer(p.proofImage, p.proofImage ? p.proofName : 'The proof image is not available in this demo.');
    });

    const demo = el.querySelector('#demoVerify');
    if (demo) demo.addEventListener('click', async () => {
      setLoading(demo, true);
      await TenantService.demoVerifyPayment(param('id'));
      Layout.refreshBell();
      showToast('Payment verified (demo)', 'A notification and receipt were created.');
      loadDetails();
    });
  });
}

loadDetails();
