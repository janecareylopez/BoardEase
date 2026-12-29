// =====================================================
// BoardEase – Utility Breakdown (room reading + allocation)
// =====================================================
document.addEventListener("DOMContentLoaded", async () => {
  let r;
  try {
    r = await API.reading(param("id"));
  } catch (err) {
    document.getElementById("uTitle").textContent = "Record not found";
    showToast(err.message, "error");
    return;
  }

  document.getElementById("uTitle").textContent = `Room ${r.room}, ${r.roomType.toLowerCase()} room`;
  document.getElementById("uPeriod").textContent = `Billing period: ${periodLabel(r.period)} (${r.periodDays} days)`;
  document.getElementById("uDue").textContent = `Due date: ${formatDate(r.dueDate)}`;

  document.getElementById("uReadings").innerHTML = `
    <tr><td><strong>Electricity</strong></td><td>${r.elecPrev} kWh</td><td>${r.elecCurr} kWh</td><td>${r.elecUse} kWh</td><td>${peso(r.elecRate)} / kWh</td><td>${peso(r.elecCharge)}</td></tr>
    <tr><td><strong>Water</strong></td><td>${r.waterPrev} cu. m</td><td>${r.waterCurr} cu. m</td><td>${r.waterUse} cu. m</td><td>${peso(r.waterRate)} / cu. m</td><td>${peso(r.waterCharge)}</td></tr>
    <tr style="background:var(--nude-light)"><td colspan="5"><strong>Total Room Utility Charge</strong></td><td><strong style="color:var(--burgundy)">${peso(r.total)}</strong></td></tr>`;

  const { start, end } = periodRange(r.period);
  document.getElementById("uShares").innerHTML = r.shares.length
    ? r.shares
        .map((s) => {
          const from = s.moveIn > start ? s.moveIn : start;
          const to = s.moveOut && s.moveOut < end ? s.moveOut : end;
          return `<tr>
            <td><div class="person"><div class="avatar">${initials(s.tenantName)}</div><div><strong>${escapeHTML(s.tenantName)}</strong>
              ${s.moveIn > start ? "<span>Moved in this period</span>" : s.moveOut && s.moveOut <= end ? "<span>Moved out this period</span>" : ""}</div></div></td>
            <td>${formatDate(from)} – ${formatDate(to)}</td>
            <td>${s.days}</td>
            <td><span class="share-bar"><span style="width:${s.percent}%"></span></span>${s.percent}%</td>
            <td><strong>${peso(s.amount)}</strong></td>
          </tr>`;
        })
        .join("") +
      `<tr style="background:var(--nude-light)"><td colspan="2"><strong>Total</strong></td><td><strong>${r.totalDays}</strong></td><td>100%</td><td><strong>${peso(r.shares.reduce((a, s) => a + s.amount, 0))}</strong></td></tr>`
    : emptyRow(5, "No tenants occupied this room during the period.", "user");

  if (r.shares.length === 1) {
    document.getElementById("uFormula").textContent = "Only one tenant occupied this room during the billing period, so the full room charge is assigned to that tenant.";
  }
});
