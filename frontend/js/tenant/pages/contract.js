// Tenant My Contract (Agreement & Deposits)

function contractField(iconName, label, value) {
  return `<p class="f-cap">${label}</p><div class="field-box">${icon(iconName, 20)} ${value}</div>`;
}

renderPage(async () => {
  const c = await TenantService.getContract();
  return `
    ${pageHead('My Contract', 'View your rental agreement and contract details.')}
    <section class="card card-pad mt">
      <div class="tile-grid">
        <div class="tile"><small>Contract number</small><b>${esc(c.number)}</b></div>
        <div class="tile"><small>Contract status</small>${badge(c.status)}</div>
      </div>

      <p class="f-section" style="margin-top:20px">Rental details</p>
      ${contractField('bed', 'Assigned room', `Room ${esc(c.room.number)} · ${esc(c.room.typeLabel)}`)}
      ${contractField('calendar', 'Start date', fmtLong(c.start))}
      ${contractField('calendar', 'End date', fmtLong(c.end))}
      ${contractField('doc', 'Contract duration', `${c.durationMonths} months`)}
      ${contractField('wallet', 'Monthly rental rate', peso(c.monthlyRate))}

      <p class="f-section" style="margin-top:20px;margin-bottom:10px">Signed rental agreement</p>
      <a class="file-card" href="${c.file.url}" target="_blank" rel="noopener">
        <span class="file-thumb">${icon('doc', 30)}<span>PDF</span></span>
        <span>
          <b>${esc(c.file.name)}</b>
          <small>Uploaded by ${esc(c.file.uploadedBy)}</small>
          <small>${fmtLong(c.file.uploadedOn)}</small>
          <span class="ok-line">${icon('checkCircle', 16)} On file</span>
        </span>
      </a>

      <div class="btn-row actions" style="grid-template-columns: 1fr 1.4fr">
        <a class="btn btn-secondary" href="deposits.html">View deposits</a>
        <a class="btn btn-primary" href="${c.file.url}" target="_blank" rel="noopener">View agreement</a>
      </div>
    </section>`;
});
