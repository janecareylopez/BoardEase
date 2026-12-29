// =====================================================
// BoardEase – Deposit Details, Edit Deposit, Record Deduction
// (one file, each page runs only its part)
// =====================================================
async function loadDeposit() {
  try {
    return await API.deposit(param("id"));
  } catch (err) {
    showToast(err.message, "error");
    return null;
  }
}

/* ---------- Deposit Details page ---------- */
async function initDepositDetails() {
  const d = await loadDeposit();
  if (!d) { document.getElementById("dTitle").textContent = "Deposit record not found"; return; }
  const li = (k, v, cls = "") => `<li class="${cls}"><span>${k}</span><span>${v}</span></li>`;
  document.getElementById("dTitle").textContent = d.tenantName;
  document.getElementById("dSub").textContent = `Room ${d.room}`;
  document.getElementById("dStatus").innerHTML = badge(d.agreementStatus);
  document.getElementById("dLines").innerHTML =
    li("Advance payment", peso(d.advance)) +
    li("Security deposit", peso(d.security)) +
    li("Deductions", `− ${peso(d.deducted)}`) +
    li("Remaining deposit balance", peso(d.remaining), "total");

  document.getElementById("dRows").innerHTML = d.deductions.length
    ? d.deductions.map((x) => `<tr><td>${formatDate(x.date)}</td><td>${escapeHTML(x.reason)}</td><td style="color:var(--danger)">− ${peso(x.amount)}</td></tr>`).join("")
    : emptyRow(3, "No deposit deductions recorded.", "card");

  document.getElementById("editDepBtn").href = `edit-deposit.html?id=${d.id}`;
  const ded = document.getElementById("dedBtn");
  ded.href = `record-deduction.html?id=${d.id}`;
  ded.classList.toggle("hidden", d.remaining <= 0);
}

/* ---------- Edit Deposit page ---------- */
async function initEditDeposit() {
  const d = await loadDeposit();
  if (!d) return;
  const form = document.getElementById("depForm");
  const back = `deposit-details.html?id=${d.id}`;
  document.getElementById("cancelBtn").href = back;
  document.querySelector(".back-link").href = back;
  document.getElementById("depFor").innerHTML = `${icon("card", "icon icon-sm")} ${escapeHTML(d.tenantName)}, Room ${escapeHTML(d.room)}`;
  form.advance.value = d.advance;
  form.security.value = d.security;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateFields(form)) return;
    const data = formData(form);
    if (+data.security < d.deducted) {
      form.security.classList.add("invalid");
      form.security.closest(".field").querySelector(".error-text").textContent = `Cannot be lower than recorded deductions (${peso(d.deducted)}).`;
      return;
    }
    try {
      await API.updateDeposit(d.id, data);
      showToast("Deposit record updated.");
      setTimeout(() => (location.href = back), 600);
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

/* ---------- Record Deduction page ---------- */
async function initRecordDeduction() {
  const d = await loadDeposit();
  if (!d) return;
  const form = document.getElementById("dedForm");
  const back = `deposit-details.html?id=${d.id}`;
  document.getElementById("cancelBtn").href = back;
  document.querySelector(".back-link").href = back;
  document.getElementById("dedFor").innerHTML = `${icon("card", "icon icon-sm")} ${escapeHTML(d.tenantName)}, Room ${escapeHTML(d.room)}`;
  document.getElementById("dedRemaining").innerHTML = `${icon("info", "icon icon-sm")} Remaining security deposit: <strong style="margin-left:.25rem">${peso(d.remaining)}</strong>. Deductions are subject to the approval of the boarding house management.`;
  form.date.value = todayISO();
  form.amount.max = d.remaining;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateFields(form)) return;
    try {
      await API.addDeduction(d.id, formData(form));
      showToast("Deposit deduction recorded. The remaining deposit balance was updated.");
      setTimeout(() => (location.href = back), 600);
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("dLines")) initDepositDetails();
  if (document.getElementById("depForm")) initEditDeposit();
  if (document.getElementById("dedForm")) initRecordDeduction();
});
