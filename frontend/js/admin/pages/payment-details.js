// =====================================================
// BoardEase – Payment Details / Payment Verification
// Shown as a receipt. Pending online payments can be confirmed or rejected.
// =====================================================
let payment = null;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("confirmBtn").addEventListener("click", () => reviewModal("confirm"));
  document.getElementById("rejectBtn").addEventListener("click", () => reviewModal("reject"));
  loadPayment();
});

async function loadPayment() {
  try {
    payment = await API.payment(param("id"));
  } catch (err) {
    document.getElementById("pTitle").textContent = "Payment not found";
    showToast(err.message, "error");
    return;
  }
  const p = payment;
  const pending = p.status === "pending";
  const no = String(p.id).padStart(5, "0");
  const set = (id, v) => (document.getElementById(id).textContent = v);

  document.title = `Payment ${no} | BoardEase Admin`;
  set("pageTitle", pending ? "Payment Verification" : "Payment Details");
  set("pageSub", pending
    ? "Review the submitted payment details and proof of payment, then confirm or reject the payment."
    : "Payment record and the submitted proof of online payment.");
  set("pTitle", p.method === "Cash" ? "Cash payment" : "Online payment");
  set("pNo", `No. ${no}`);
  set("pTenant", p.tenantName);
  set("pRoom", p.bill ? `Room ${p.bill.room}` : "—");
  set("pBill", p.bill ? `${p.bill.type === "rent" ? "Rental bill" : "Utility bill"}, ${periodLabel(p.bill.period)}` : "—");
  set("pMethod", p.method);
  document.getElementById("pStatus").innerHTML = badge(PAYMENT_STATUS[p.status]);

  const li = (label, value, cls = "") => `<li class="${cls}"><span>${label}</span><span>${value}</span></li>`;
  let lines = "";
  if (p.bill) {
    lines += li("Bill number", `<a href="bill-details.html?id=${p.bill.id}">No. ${String(p.bill.id).padStart(5, "0")}</a>`);
    lines += li("Amount due", peso(p.bill.amount));
    lines += li("Outstanding balance", peso(p.bill.balance));
  }
  lines += li("Reference number", escapeHTML(p.reference || "—"));
  lines += li("Payment date", formatDate(p.date));
  if (p.verifiedAt) lines += li(p.status === "rejected" ? "Date rejected" : "Date confirmed", formatDate(p.verifiedAt));
  if (p.remarks) lines += li("Remarks", escapeHTML(p.remarks));
  lines += li("Amount paid", peso(p.amount), "grand");
  document.getElementById("pLines").innerHTML = lines;

  // Cash payments have no proof image
  const online = p.method !== "Cash";
  document.getElementById("proofCard").classList.toggle("hidden", !online);
  document.querySelector(".two-col").classList.toggle("single", !online);
  document.getElementById("reviewActions").classList.toggle("hidden", !pending);
}

function reviewModal(decision) {
  const confirm = decision === "confirm";
  openModal({
    title: confirm ? "Confirm payment" : "Reject payment",
    subtitle: `${peso(payment.amount)} from ${payment.tenantName} through ${payment.method}`,
    submitText: confirm ? "Confirm payment" : "Reject payment",
    danger: !confirm,
    body: `<p class="confirm-text" style="margin-bottom:1rem">${
      confirm
        ? "Confirm that this payment was received. The bill status and outstanding balance will be updated, and the tenant will be notified."
        : "A rejected payment is not counted as a completed payment, and the outstanding balance stays the same. The tenant will be notified with your remarks."
    }</p>
    ${fieldHTML({ name: "remarks", label: "Remarks", type: "textarea", required: !confirm, placeholder: confirm ? "Optional" : "e.g. Reference number not found in the GCash records", attrs: 'maxlength="250" style="min-height:90px"' })}`,
    onSubmit: async (data) => {
      await API.verifyPayment(payment.id, { decision, remarks: data.remarks });
      showToast(confirm ? "Payment confirmed." : "Payment rejected.");
      loadPayment();
    },
  });
}
