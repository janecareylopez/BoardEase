// Tenant My Room

function roomTile({ dark, label, iconName, value, meta }) {
  return `
    <div class="card stat big ${dark ? 'dark' : ''}">
      <div class="top"><p class="lbl">${label}</p><span class="icon-chip">${icon(iconName, 19)}</span></div>
      <p class="val">${value}</p>
      <p class="meta">${meta}</p>
    </div>`;
}

renderPage(async () => {
  const r = await TenantService.getRoom();
  return `
    ${pageHead('My Room', 'View your assigned room and occupancy details.')}
    <div class="stat-grid mt">
      ${roomTile({ dark: true, label: 'Room number', iconName: 'bed', value: esc(r.number), meta: 'Your assigned room' })}
      ${roomTile({ label: 'Room type', iconName: 'home', value: esc(r.type), meta: 'Rental arrangement' })}
      ${roomTile({ label: 'Monthly rental', iconName: 'wallet', value: peso(r.monthlyRent), meta: 'Per month' })}
      ${roomTile({ label: 'Room capacity', iconName: 'user', value: `${r.capacity} tenants`, meta: 'Maximum occupancy' })}
    </div>

    <section class="card mt" style="overflow:hidden">
      <h2 style="background:var(--maroon);color:#fff;font-size:18px;padding:16px">Occupancy &amp; assignment</h2>
      <div class="info-list">
        <div class="info-row"><span class="icon-chip">${icon('checkCircle', 19)}</span><div><small>Assignment status</small><div style="margin-top:4px">${badge(r.assignmentStatus)}</div></div></div>
        <div class="info-row"><span class="icon-chip">${icon('users', 19)}</span><div><small>Current room occupancy</small><b>${r.occupants} of ${r.capacity} tenants</b></div></div>
        <div class="info-row"><span class="icon-chip">${icon('calendar', 19)}</span><div><small>Move-in date</small><b>${fmtLong(r.moveIn)}</b></div></div>
        <div class="info-row"><span class="icon-chip">${icon('calendar', 19)}</span><div><small>Move-out date</small><b>${r.moveOut ? fmtLong(r.moveOut) : 'Not recorded'}</b></div></div>
      </div>
    </section>`;
});
