// =====================================================
// BoardEase – Bill Details (rental / utility), shown as a receipt
// =====================================================
let bill = null;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("payBtn").addEventListener("click", () => bill && cashPaymentModal(bill, loadBill));
  document.getElementById("chargeBtn").addEventListener("click", chargeModal);
  loadBill();
});

async function loadBill() {
  try {
    bill = await API.bill(param("id"));
  } catch (err) {
    document.getElementById("bTitle").textContent = "Bill not found";
    showToast(err.message, "error");
    return;
  }
  const isUtil = bill.type === "utility";
  const set = (id, v) => (document.getElementById(id).textContent = v);

  document.title = `${isUtil ? "Utility" : "Rental"} bill ${billNo(bill.id)} | BoardEase Admin`;
  set("pageTitle", isUtil ? "Utility Bill Details" : "Rental Bill Details");
  set("bTitle", isUtil ? "Utility bill" : "Rental bill");
  set("bNo", `No. ${billNo(bill.id)}`);
  set("bTenant", bill.tenantName);
  set("bRoom", `Room ${bill.room}`);
  set("bPeriod", periodLabel(bill.period));
  set("bDue", formatDate(bill.dueDate));
  document.getElementById("bStatus").innerHTML = badge(bill.status) + (bill.pendingVerification ? " " + badge("Pending verification") : "");

  // Receipt lines
  const li = (label, value, { cls = "", note = "" } = {}) =>
    `<li class="${cls}"><span>${label}${note ? `<small>${note}</small>` : ""}</span><span>${value}</span></li>`;
  let lines = "";
  if (isUtil && bill.reading) {
    const r = bill.reading;
    lines += li("Electricity", peso(r.elecCharge), { note: `${r.elecUse} kWh room consumption × ${peso(r.elecRate)}` });
    lines += li("Water", peso(r.waterCharge), { note: `${r.waterUse} cu. m room consumption × ${peso(r.waterRate)}` });
    lines += li("Total room utility charge", peso(r.total), { cls: "subtotal" });
    lines += li("Occupancy days", `${bill.days} of ${bill.totalDays}`, { note: "Basis for allocating the shared room charge" });
    lines += li("Individual utility charge", peso(bill.baseAmount));
  } else {
    lines += li("Monthly rental rate", peso(bill.baseAmount));
  }
  (bill.charges || []).forEach((c) => (lines += li(escapeHTML(c.label), peso(c.amount), { note: "Applicable charge" })));
  lines += li("Amount due", peso(bill.amount), { cls: "subtotal" });
  lines += li("Confirmed payments", `− ${peso(bill.paid)}`);
  lines += li("Outstanding balance", peso(bill.balance), { cls: "grand" });
  document.getElementById("bLines").innerHTML = lines;

  const paid = bill.status === "Paid";

  const bd = document.getElementById("breakdownBtn");
  bd.classList.toggle("hidden", !isUtil);
  if (isUtil) bd.href = `utility-breakdown.html?id=${bill.readingId}`;
  document.getElementById("chargeBtn").classList.toggle("hidden", isUtil || paid);
  document.getElementById("payBtn").classList.toggle("hidden", bill.balance <= 0);

  const tbody = document.getElementById("payRows");
  tbody.innerHTML = bill.payments.length
    ? bill.payments
        .map(
          (p) => `<tr>
          <td>${formatDate(p.date)}</td>
          <td>${escapeHTML(p.method)}</td>
          <td>${escapeHTML(p.reference || "—")}</td>
          <td><strong>${peso(p.amount)}</strong></td>
          <td>${badge(PAYMENT_STATUS[p.status])}</td>
          <td><div class="row-actions"><a href="payment-details.html?id=${p.id}" title="View payment">${icon("eye", "icon icon-sm")}</a></div></td>
        </tr>`
        )
        .join("")
    : emptyRow(6, "No payments recorded for this bill yet.", "card");
}

function billNo(id) {
  return String(id).padStart(5, "0");
}

function chargeModal() {
  openModal({
    title: "Add applicable charge",
    subtitle: "The amount due of this rental bill will be updated.",
    submitText: "Add charge",
    body: `<div class="form-grid">
      ${fieldHTML({ name: "label", label: "Description", required: true, placeholder: "e.g. Extra appliance fee", full: true })}
      ${fieldHTML({ name: "amount", label: "Amount (₱)", type: "number", required: true, attrs: 'min="1" step="0.01"', full: true })}
    </div>`,
    onSubmit: async (data) => {
      await API.addCharge(bill.id, data);
      showToast("Applicable charge added. The amount due was updated.");
      loadBill();
    },
  });
}
