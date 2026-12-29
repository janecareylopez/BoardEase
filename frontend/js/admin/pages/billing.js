// =====================================================
// BoardEase – Billing & Payments
// Tabs: Rental Bills, Utility Bills, Payments
// Modals: Generate Bills, Record Consumption, Record Cash Payment
// =====================================================
const state = { tab: "rent", bills: [], payments: [], readings: [], rooms: [] };

const STATUS_OPTIONS = {
  bills: [["", "All statuses"], ["Unpaid", "Unpaid"], ["Partial", "Partial"], ["Overdue", "Overdue"], ["Paid", "Paid"]],
  payments: [["", "All statuses"], ["pending", "Pending verification"], ["verified", "Confirmed"], ["rejected", "Rejected"]],
};

document.addEventListener("DOMContentLoaded", () => {
  state.tab = ["rent", "utility", "payments"].includes(param("tab")) ? param("tab") : "rent";

  fillPeriodSelect(document.getElementById("fPeriod"), { months: 12, includeAll: true, selected: "" });
  document.querySelectorAll(".tab").forEach((tab) =>
    tab.addEventListener("click", () => switchTab(tab.dataset.tab))
  );
  ["search", "fPeriod", "fStatus"].forEach((id) => document.getElementById(id).addEventListener("input", render));

  document.getElementById("generateBtn").addEventListener("click", generateModal);
  document.getElementById("consumptionBtn").addEventListener("click", consumptionModal);

  switchTab(state.tab, false);
  loadAll();
});

async function loadAll() {
  try {
    [state.bills, state.payments, state.readings, state.rooms] = await Promise.all([API.bills(), API.payments(), API.readings(), API.rooms()]);
    document.getElementById("cPending").textContent = state.payments.filter((p) => p.status === "pending").length;
    render();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function switchTab(tab, doRender = true) {
  state.tab = tab;
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
  const opts = STATUS_OPTIONS[tab === "payments" ? "payments" : "bills"];
  document.getElementById("fStatus").innerHTML = opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
  history.replaceState(null, "", `?tab=${tab}`);
  if (doRender) render();
}

/* ---------- Render ---------- */
function render() {
  const period = document.getElementById("fPeriod").value;
  renderSummary(period);
  if (state.tab === "payments") renderPayments(period);
  else renderBills(period);
}

function renderSummary(period) {
  const list = state.bills.filter((b) => !period || b.period === period);
  const sum = (k) => list.reduce((s, b) => s + b[k], 0);
  document.getElementById("lblBilled").textContent = period ? `Total billed for ${periodLabel(period)}` : "Total billed, all periods";
  document.getElementById("sumBilled").textContent = peso(sum("amount"));
  document.getElementById("sumCollected").textContent = peso(sum("paid"));
  document.getElementById("sumOutstanding").textContent = peso(sum("balance"));
}

function renderBills(period) {
  const q = document.getElementById("search").value.trim().toLowerCase();
  const status = document.getElementById("fStatus").value;
  const list = state.bills
    .filter((b) => b.type === state.tab)
    .filter((b) => !period || b.period === period)
    .filter((b) => !status || b.status === status)
    .filter((b) => `${b.tenantName} room ${b.room}`.toLowerCase().includes(q));

  document.getElementById("billHead").innerHTML =
    `<tr><th>Tenant</th><th>Billing period</th><th>Amount due</th><th>Amount paid</th><th>Outstanding balance</th><th>Due date</th><th>Payment status</th><th>Action</th></tr>`;
  const tbody = document.getElementById("billRows");
  if (!list.length) {
    tbody.innerHTML = emptyRow(8, state.tab === "rent" ? "No rental bills for this period yet. Choose “Generate rental bills” to create them." : "No utility bills for this period yet. Choose “Record utility consumption” to compute the charges.", "bill");
    return;
  }

  tbody.innerHTML = list
    .map((b) => {
      const pending = state.payments.find((p) => p.billId === b.id && p.status === "pending");
      const extra = b.type === "utility" ? `<span>${b.days} day${b.days > 1 ? "s" : ""} occupancy</span>` : `<span>Room ${escapeHTML(b.room)}</span>`;
      let action = "";
      if (pending) action = `<a class="btn btn-primary btn-sm" href="payment-details.html?id=${pending.id}">Review</a>`;
      else if (b.balance > 0) action = `<button type="button" class="btn btn-outline btn-sm" data-pay="${b.id}">Record payment</button>`;
      return `
      <tr>
        <td><div class="person"><div class="avatar">${initials(b.tenantName)}</div><div><strong><a href="tenant-details.html?id=${b.tenantId}&tab=billing">${escapeHTML(b.tenantName)}</a></strong>${extra}</div></div></td>
        <td>${periodLabel(b.period)}${b.type === "utility" ? `<br><span class="muted" style="font-size:.78rem">Room ${escapeHTML(b.room)}</span>` : ""}</td>
        <td>${peso(b.amount)}</td>
        <td>${peso(b.paid)}</td>
        <td><strong>${peso(b.balance)}</strong></td>
        <td class="nowrap">${formatDate(b.dueDate)}</td>
        <td>${badge(b.status)}${pending ? `<br>${badge("Pending verification")}` : ""}</td>
        <td><div class="cell-actions">
          ${action}
          <div class="row-actions">
            <a href="bill-details.html?id=${b.id}" title="View bill">${icon("eye", "icon icon-sm")}</a>
            ${b.type === "utility" ? `<a href="utility-breakdown.html?id=${b.readingId}" title="Utility breakdown">${icon("bolt", "icon icon-sm")}</a>` : ""}
          </div>
        </div></td>
      </tr>`;
    })
    .join("");

  tbody.querySelectorAll("[data-pay]").forEach((btn) =>
    btn.addEventListener("click", () => cashPaymentModal(state.bills.find((b) => b.id === +btn.dataset.pay), loadAll))
  );
}

function renderPayments(period) {
  const q = document.getElementById("search").value.trim().toLowerCase();
  const status = document.getElementById("fStatus").value;
  const list = state.payments
    .filter((p) => !period || (p.bill && p.bill.period === period))
    .filter((p) => !status || p.status === status)
    .filter((p) => `${p.tenantName} ${p.reference} ${p.method}`.toLowerCase().includes(q));

  document.getElementById("billHead").innerHTML =
    `<tr><th>Payment date</th><th>Tenant</th><th>Bill</th><th>Payment method</th><th>Reference number</th><th>Amount paid</th><th>Payment status</th><th>Action</th></tr>`;
  const tbody = document.getElementById("billRows");
  if (!list.length) {
    tbody.innerHTML = emptyRow(8, "No payments found.", "card");
    return;
  }
  const statusLabel = PAYMENT_STATUS;
  tbody.innerHTML = list
    .map(
      (p) => `
      <tr>
        <td class="nowrap">${formatDate(p.date)}</td>
        <td><div class="person"><div class="avatar">${initials(p.tenantName)}</div><div><strong>${escapeHTML(p.tenantName)}</strong></div></div></td>
        <td>${p.bill ? `${p.bill.type === "rent" ? "Rent" : "Utility"} – ${periodLabel(p.bill.period)}` : "—"}</td>
        <td>${escapeHTML(p.method)}</td>
        <td>${escapeHTML(p.reference || "—")}</td>
        <td><strong>${peso(p.amount)}</strong></td>
        <td>${badge(statusLabel[p.status])}</td>
        <td>${p.status === "pending"
          ? `<a class="btn btn-primary btn-sm" href="payment-details.html?id=${p.id}">Review</a>`
          : `<div class="row-actions"><a href="payment-details.html?id=${p.id}" title="View payment">${icon("eye", "icon icon-sm")}</a></div>`}</td>
      </tr>`
    )
    .join("");
}

/* ---------- Generate rental bills ---------- */
function generateModal() {
  openModal({
    title: "Generate rental bills",
    subtitle: "Generates a rental bill for every active tenant based on the established rental rate.",
    submitText: "Generate bills",
    body: `<div class="form-grid">
      ${fieldHTML({ name: "period", label: "Billing period", type: "select", required: true, full: true })}
      ${fieldHTML({ name: "dueDate", label: "Payment due date", type: "date", required: true, full: true })}
    </div>
    <div class="note">${icon("info", "icon icon-sm")} Tenants already billed for this period are skipped. Tenants are notified, and a reminder is sent 3 days before the due date.</div>`,
    onOpen: (form) => {
      // current + next 2 months, and previous month
      const now = new Date();
      const opts = [1, 0, -1, -2].map((n) => {
        const d = new Date(now.getFullYear(), now.getMonth() + n, 1);
        const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        return `<option value="${v}">${periodLabel(v)}</option>`;
      });
      form.period.innerHTML = opts.reverse().join("");
      form.period.value = currentPeriod();
      const syncDue = () => (form.dueDate.value = `${form.period.value}-05`);
      form.period.addEventListener("change", syncDue);
      syncDue();
    },
    onSubmit: async (data) => {
      const res = await API.generateBills(data);
      showToast(`${res.created} rental bill${res.created > 1 ? "s" : ""} generated for ${periodLabel(data.period)}.`);
      switchTab("rent");
      loadAll();
    },
  });
}

/* ---------- Record utility consumption ---------- */
// Pre-fill the rate with the one used in the latest recorded reading
function lastRate(key) {
  const last = [...state.readings].sort((a, b) => b.period.localeCompare(a.period))[0];
  return last ? last[key] : "";
}

function consumptionModal() {
  const roomOpts = state.rooms.map((r) => `<option value="${r.number}">Room ${r.number} – ${r.type} (${r.occupants}/${r.capacity})</option>`).join("");
  openModal({
    title: "Record utility consumption",
    subtitle: "Enter the room submeter readings and utility rates for the billing period.",
    submitText: "Compute and save",
    size: "lg",
    body: `<div class="form-grid">
      ${fieldHTML({ name: "room", label: "Room", type: "select", required: true, options: `<option value="">Select room…</option>${roomOpts}` })}
      ${fieldHTML({ name: "period", label: "Billing period", type: "select", required: true })}
    </div>
    <h4 class="modal-subhead">${icon("bolt", "icon icon-sm")} Electricity (kWh)</h4>
    <div class="form-grid three">
      ${fieldHTML({ name: "elecPrev", label: "Previous reading", type: "number", required: true, attrs: 'min="0" step="0.01"' })}
      ${fieldHTML({ name: "elecCurr", label: "Current reading", type: "number", required: true, attrs: 'min="0" step="0.01"' })}
      ${fieldHTML({ name: "elecRate", label: "Utility rate (₱ per kWh)", type: "number", required: true, value: lastRate("elecRate"), attrs: 'min="0" step="0.01"' })}
    </div>
    <h4 class="modal-subhead">${icon("droplet", "icon icon-sm")} Water (cu. m)</h4>
    <div class="form-grid three">
      ${fieldHTML({ name: "waterPrev", label: "Previous reading", type: "number", required: true, attrs: 'min="0" step="0.01"' })}
      ${fieldHTML({ name: "waterCurr", label: "Current reading", type: "number", required: true, attrs: 'min="0" step="0.01"' })}
      ${fieldHTML({ name: "waterRate", label: "Utility rate (₱ per cu. m)", type: "number", required: true, value: lastRate("waterRate"), attrs: 'min="0" step="0.01"' })}
    </div>
    <div class="form-grid">
      ${fieldHTML({ name: "dueDate", label: "Payment due date", type: "date", required: true, value: addDays(todayISO(), 10) })}
    </div>
    <div class="calc-preview" id="calcPreview">Enter readings to see the computed room charge.</div>`,
    onOpen: (form) => {
      const now = new Date();
      form.period.innerHTML = [0, -1, -2, -3].map((n) => {
        const d = new Date(now.getFullYear(), now.getMonth() + n, 1);
        const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        return `<option value="${v}">${periodLabel(v)}</option>`;
      }).join("");
      form.period.value = form.period.options[1].value; // previous month by default

      // Auto-fill previous reading from the last recorded reading of the room
      form.room.addEventListener("change", () => {
        const last = state.readings.filter((r) => r.room === form.room.value).sort((a, b) => b.period.localeCompare(a.period))[0];
        form.elecPrev.value = last ? last.elecCurr : "";
        form.waterPrev.value = last ? last.waterCurr : "";
        if (last) { form.elecRate.value = last.elecRate; form.waterRate.value = last.waterRate; }
        preview();
      });

      const preview = () => {
        const n = (k) => parseFloat(form[k].value);
        const e = n("elecCurr") - n("elecPrev"), w = n("waterCurr") - n("waterPrev");
        const box = form.querySelector("#calcPreview");
        if ([e, w, n("elecRate"), n("waterRate")].some(isNaN)) { box.textContent = "Enter the readings and rates to see the total room charge."; return; }
        if (e < 0 || w < 0) { box.innerHTML = `<span style="color:var(--danger)">Current reading cannot be lower than the previous reading.</span>`; return; }
        const ec = e * n("elecRate"), wc = w * n("waterRate");
        box.innerHTML = `Electricity: ${e.toFixed(2)} kWh × ${peso(n("elecRate"))} = <strong>${peso(ec)}</strong><br>
          Water: ${w.toFixed(2)} cu. m × ${peso(n("waterRate"))} = <strong>${peso(wc)}</strong><br>
          Total room charge: <strong style="color:var(--burgundy)">${peso(ec + wc)}</strong> — allocated to tenants by occupancy days.`;
      };
      form.addEventListener("input", preview);
    },
    onSubmit: async (data) => {
      const res = await API.recordConsumption(data);
      showToast("Utility charges computed and allocated by occupancy days.");
      setTimeout(() => (location.href = `utility-breakdown.html?id=${res.id}`), 600);
    },
  });
}
