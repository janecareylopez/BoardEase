// =====================================================
// BoardEase – Agreement Details
// =====================================================
document.addEventListener("DOMContentLoaded", async () => {
  let a;
  try {
    a = await API.agreement(param("id"));
  } catch (err) {
    document.getElementById("aTitle").textContent = "Agreement not found";
    showToast(err.message, "error");
    return;
  }
  const li = (k, v, cls = "") => `<li class="${cls}"><span>${k}</span><span>${v}</span></li>`;

  document.getElementById("aTitle").textContent = `Rental agreement of ${a.tenantName}`;
  document.getElementById("aSub").textContent = `Room ${a.room}`;
  document.getElementById("aStatus").innerHTML = badge(a.status);
  document.getElementById("aLines").innerHTML =
    li("Tenant", escapeHTML(a.tenantName)) +
    li("Room", `Room ${escapeHTML(a.room)}`) +
    li("Rental rate", `${peso(a.rate)} per month`) +
    li("Start date", formatDate(a.startDate)) +
    li("End date", formatDate(a.endDate)) +
    li("Contract duration", `${a.months} month${a.months > 1 ? "s" : ""}`) +
    (a.remarks ? li("Remarks", escapeHTML(a.remarks)) : "");

  document.getElementById("aFile").innerHTML = a.fileName
    ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap">
         <span class="file-chip">${icon("file", "icon icon-sm")} ${escapeHTML(a.fileName)}</span>
         <a class="btn btn-outline btn-sm" href="view-agreement.html?id=${a.id}">View signed agreement</a>
       </div>`
    : `<p class="muted">No signed copy uploaded yet. <a href="agreement-form.html?id=${a.id}" style="color:var(--burgundy)">Upload one</a>.</p>`;

  const d = a.deposit;
  if (d) {
    document.getElementById("aDepositLink").href = `deposit-details.html?id=${d.id}`;
    document.getElementById("aDeposit").innerHTML =
      li("Advance payment", peso(d.advance)) +
      li("Security deposit", peso(d.security)) +
      li("Deductions", `− ${peso(d.deducted)}`) +
      li("Remaining deposit balance", peso(d.remaining), "total");
  } else {
    document.getElementById("aDepositCard").classList.add("hidden");
  }

  document.getElementById("editAgrBtn").href = `agreement-form.html?id=${a.id}`;
});
