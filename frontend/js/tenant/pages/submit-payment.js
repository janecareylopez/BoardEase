// Tenant Submit Payment: choose bill, online (proof upload) or cash.

let payMethod = 'online';
let proof = null; // { name, dataUrl }

function billOptionLabel(b) {
  return `${b.type === 'utility' ? 'Utility' : 'Rental'} · ${fmtPeriod(b.period, true)}`;
}

renderPage(async () => {
  const [bills, admin] = await Promise.all([TenantService.getBills(), TenantService.getAdminContact()]);
  const payable = bills.filter((b) => b.balance > 0 && !b.pendingPaymentId).sort((a, b) => a.due.localeCompare(b.due) || a.period.localeCompare(b.period));
  const head = pageHead('Submit Payment', 'Submit your payment details for verification.');

  if (!payable.length) {
    const waiting = bills.find((b) => b.pendingPaymentId);
    return `
      ${head}
      <div class="empty mt">${waiting ? 'Your payments are waiting for administrator verification.' : 'You have no unpaid bills. 🎉'}</div>
      <div class="actions"><a class="btn btn-primary" href="payment-history.html">View payment history</a></div>`;
  }

  const selected = payable.find((b) => b.id === param('bill')) || payable[0];
  return `
    ${head}
    <section class="hero">
      <div class="row top">
        <div>
          <p class="label">Selected bill</p>
          <label class="bill-select" for="billSelect">
            <span id="billLabel">${billOptionLabel(selected)}</span> ${icon('chevron', 18)}
            <select id="billSelect" aria-label="Selected bill">
              ${payable.map((b) => `<option value="${esc(b.id)}" data-amount="${b.balance}" ${b.id === selected.id ? 'selected' : ''}>${billOptionLabel(b)} – ${peso(b.balance)}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="right"><p class="label">Outstanding amount</p><p class="amount" id="outstanding" style="font-size:26px;margin-top:10px">${peso(selected.balance)}</p></div>
      </div>
    </section>

    <div class="seg" role="tablist">
      <button type="button" class="is-active" data-method="online" role="tab">${icon('wallet', 19)} Online payment</button>
      <button type="button" data-method="cash" role="tab">${icon('cash', 19)} Cash payment</button>
    </div>

    <div id="onlinePane">
      <section class="card ext-pay">
        <div class="qr"><div class="box">${icon('qr', 46, 1.6)}</div><small>QR placeholder</small></div>
        <div>
          <b>External payment</b>
          <p>Use the payment account or QR code provided by your administrator.</p>
          <p style="font-weight:700;color:var(--ink)">${esc(admin.paymentNote)}</p>
          <span class="link">Pay outside BoardEase</span>
        </div>
      </section>

      <form id="payForm" novalidate>
        <p class="f-section" style="margin-top:20px;margin-bottom:10px">Proof of payment</p>
        <input type="file" id="proofInput" accept="image/png,image/jpeg" hidden>
        <div id="proofBox"></div>
        <p class="f-error" id="proofError" hidden></p>

        <div class="f-grid">
          <div>
            <label class="f-label" for="amount">Amount paid</label>
            <div class="control-wrap prefix"><span class="pre">₱</span>
              <input class="control" id="amount" inputmode="decimal" value="${selected.balance.toFixed(2)}" autocomplete="off"></div>
          </div>
          <div>
            <label class="f-label" for="reference">Reference number</label>
            <input class="control" id="reference" placeholder="Enter reference" autocomplete="off" autocapitalize="characters">
          </div>
        </div>
        <p class="f-error" id="formError" hidden></p>

        <button class="btn btn-primary actions" type="submit" id="submitBtn"><span>Submit proof of payment</span></button>
      </form>
      <div class="note">${icon('clock', 17)}<span>Payment stays pending until verified by the administrator.</span></div>
    </div>

    <div id="cashPane" hidden>
      <section class="card card-pad mt">
        <div style="display:flex;gap:12px">
          <span class="icon-chip lg">${icon('cash', 20)}</span>
          <div>
            <b style="font-size:16px">Pay in cash to your administrator</b>
            <p class="sub" style="margin-top:4px;color:var(--body-text)">Hand your payment to the ${esc(admin.name)}. They will record it in BoardEase, and it will appear in your payment history once verified.</p>
          </div>
        </div>
        <a class="link-row mt" href="tel:${esc(admin.phone.replace(/\s/g, ''))}">
          <span class="icon-chip">${icon('phone', 18)}</span><span class="txt">Call administrator<small>${esc(admin.phone)}</small></span><span class="chev">${icon('chevron', 18)}</span>
        </a>
      </section>
      <div class="note">${icon('info', 17)}<span>No need to submit anything here for cash payments.</span></div>
      <div class="actions"><a class="btn btn-primary" href="payment-history.html">View payment history</a></div>
    </div>`;
}, (el) => {
  const select = el.querySelector('#billSelect');
  if (!select) return; // nothing to pay

  const amountEl = el.querySelector('#amount');
  const refEl = el.querySelector('#reference');
  const proofInput = el.querySelector('#proofInput');
  const proofBox = el.querySelector('#proofBox');
  const proofError = el.querySelector('#proofError');
  const formError = el.querySelector('#formError');
  const btn = el.querySelector('#submitBtn');
  const showErr = (node, msg) => { node.textContent = msg; node.hidden = !msg; };

  // Bill picker
  select.addEventListener('change', () => {
    const opt = select.selectedOptions[0];
    const balance = Number(opt.dataset.amount);
    el.querySelector('#billLabel').textContent = opt.textContent.split(' – ')[0];
    el.querySelector('#outstanding').textContent = peso(balance);
    amountEl.value = balance.toFixed(2);
  });

  // Online / Cash
  el.querySelectorAll('[data-method]').forEach((b) => b.addEventListener('click', () => {
    payMethod = b.dataset.method;
    el.querySelectorAll('[data-method]').forEach((x) => x.classList.toggle('is-active', x === b));
    el.querySelector('#onlinePane').hidden = payMethod !== 'online';
    el.querySelector('#cashPane').hidden = payMethod !== 'cash';
  }));

  // Proof upload
  function drawProof() {
    proofBox.innerHTML = proof
      ? `<div class="card upload-preview">
           <img src="${proof.dataUrl}" alt="Proof of payment preview">
           <span class="txt"><b>${esc(proof.name)}</b><small>Ready to submit</small></span>
           <button type="button" id="changeProof">Change</button>
         </div>`
      : `<label class="upload" for="proofInput" id="uploadBox">
           ${icon('image', 40, 1.6)}<b>Upload receipt or screenshot</b><small>JPG or PNG</small>
         </label>`;
    const change = proofBox.querySelector('#changeProof');
    if (change) change.addEventListener('click', () => proofInput.click());
  }
  drawProof();

  proofInput.addEventListener('change', async () => {
    const file = proofInput.files[0];
    proofInput.value = '';
    if (!file) return;
    const problem = checkImageFile(file);
    if (problem) { showErr(proofError, problem); return; }
    try {
      proof = { name: file.name, dataUrl: await readImage(file) };
      showErr(proofError, '');
      drawProof();
    } catch (err) {
      showErr(proofError, err.message);
    }
  });

  [amountEl, refEl].forEach((i) => i.addEventListener('input', () => {
    i.classList.remove('is-error');
    showErr(formError, '');
  }));

  // Submit
  el.querySelector('#payForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const balance = Number(select.selectedOptions[0].dataset.amount);
    const amount = Math.round(parseFloat(amountEl.value.replace(/,/g, '')) * 100) / 100;
    const reference = refEl.value.trim().toUpperCase();

    if (!proof) {
      showErr(proofError, 'Please upload your receipt or screenshot.');
      const box = proofBox.querySelector('.upload');
      if (box) box.classList.add('is-error');
      return;
    }
    if (!amount || amount <= 0) { amountEl.classList.add('is-error'); showErr(formError, 'Please enter the amount you paid.'); return; }
    if (amount > balance) { amountEl.classList.add('is-error'); showErr(formError, `Amount paid cannot be more than ${peso(balance)}.`); return; }
    if (reference.length < 4) { refEl.classList.add('is-error'); showErr(formError, 'Please enter the reference number from your receipt.'); return; }

    setLoading(btn, true);
    try {
      const { id } = await TenantService.submitPayment({
        billId: select.value, amount, reference, proofName: proof.name, proofImage: proof.dataUrl,
      });
      window.location.replace(`payment-details.html?id=${encodeURIComponent(id)}&submitted=1`);
    } catch (err) {
      showErr(formError, err.message);
      setLoading(btn, false);
    }
  });
});
