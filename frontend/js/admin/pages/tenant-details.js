// =====================================================
// BoardEase – Tenant profile
// Personal and contact details, room assignment, bills and
// payments, visitor records (kept under the tenant profile),
// agreement and deposit, complaints and requests.
// =====================================================
let profile = null;

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("#profileTabs .tab").forEach((t) => t.addEventListener("click", () => showTab(t.dataset.tab)));
  document.getElementById("editTenantBtn").addEventListener("click", () => profile && tenantEditModal(profile.tenant, load));
  showTab(["billing", "visitors", "agreement", "requests"].includes(param("tab")) ? param("tab") : "overview");
  load();
});

function showTab(tab) {
  document.querySelectorAll("#profileTabs .tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
  document.querySelectorAll("[data-panel]").forEach((p) => p.classList.toggle("hidden", p.dataset.panel !== tab));
  history.replaceState(null, "", `?id=${param("id")}&tab=${tab}`);
}

async function load() {
  try {
    profile = await API.tenantProfile(param("id"));
  } catch (err) {
    document.getElementById("pageTitle").textContent = "Tenant not found";
    showToast(err.message, "error");
    return;
  }
  const { tenant: t, bills, payments, visitors, agreement, deposit, requests } = profile;
  const active = t.status === "active" && !t.moveOut;

  document.title = `${t.name} | BoardEase Admin`;
  document.getElementById("pageTitle").textContent = t.name;
  document.getElementById("pageSub").textContent = t.moveOut
    ? `Moved out of Room ${t.room} on ${formatDate(t.moveOut)}`
    : `Room ${t.room}, tenant since ${formatDate(t.moveIn)}`;

  // Summary strip
  const balance = bills.reduce((s, b) => s + b.balance, 0);
  document.getElementById("tRoom").textContent = active ? t.room : "—";
  document.getElementById("tBalance").textContent = peso(balance);
  document.getElementById("tAgrEnd").textContent = agreement ? formatDate(agreement.endDate) : "—";
  document.getElementById("tDeposit").textContent = deposit ? peso(deposit.remaining) : "—";
  document.getElementById("cBills").textContent = bills.filter((b) => b.balance > 0).length;
  document.getElementById("cVisitors").textContent = visitors.length;
  document.getElementById("cRequests").textContent = requests.filter((r) => r.status !== "Resolved").length;

  // Overview
  const dd = (k, v) => `<div><dt>${k}</dt><dd>${v || "—"}</dd></div>`;
  document.getElementById("tPersonal").innerHTML =
    dd("Full name", escapeHTML(t.name)) +
    dd("Sex", escapeHTML(t.sex)) +
    dd("Date of birth", t.birthdate ? formatDate(t.birthdate) : "") +
    dd("Mobile number", escapeHTML(t.contact)) +
    `<div class="full"><dt>Email address</dt><dd>${escapeHTML(t.email || "—")}</dd></div>` +
    `<div class="full"><dt>Home address</dt><dd>${escapeHTML(t.address || "—")}</dd></div>`;
  const em = t.emergencyContact || {};
  document.getElementById("tEmergency").innerHTML =
    dd("Full name", escapeHTML(em.name)) + dd("Relationship", escapeHTML(em.relationship)) + dd("Mobile number", escapeHTML(em.contact));
  document.getElementById("tAccount").innerHTML =
    dd("Username", `<code>${escapeHTML(t.username)}</code>`) + dd("Account status", badge(t.status === "active" ? "Active" : "Inactive"));

  const stay = t.stays[0];
  document.getElementById("tRoomInfo").innerHTML =
    dd("Room", `Room ${escapeHTML(t.room)}`) +
    dd("Move-in date", formatDate(stay.from)) +
    dd("Move-out date", stay.to ? formatDate(stay.to) : "Still staying") +
    dd("Occupancy days", String(daysBetween(stay.from, stay.to || todayISO())));

  // Bills & payments
  document.getElementById("tBills").innerHTML = bills.length
    ? bills.map((b) => `<tr>
        <td><strong>${b.type === "rent" ? "Rent" : "Utility"}</strong> #${String(b.id).padStart(5, "0")}</td>
        <td>${periodLabel(b.period)}</td>
        <td>${peso(b.amount)}</td>
        <td>${peso(b.paid)}</td>
        <td><strong>${peso(b.balance)}</strong></td>
        <td>${formatDate(b.dueDate)}</td>
        <td>${badge(b.status)}</td>
        <td><div class="row-actions"><a href="bill-details.html?id=${b.id}" title="View bill">${icon("eye", "icon icon-sm")}</a></div></td>
      </tr>`).join("")
    : emptyRow(8, "No rental or utility bills yet.", "bill");
  const pLabel = PAYMENT_STATUS;
  document.getElementById("tPayments").innerHTML = payments.length
    ? payments.map((x) => `<tr>
        <td>${formatDate(x.date)}</td>
        <td>${x.bill ? `${x.bill.type === "rent" ? "Rent" : "Utility"}, ${periodLabel(x.bill.period)}` : "—"}</td>
        <td>${escapeHTML(x.method)}</td>
        <td>${escapeHTML(x.reference || "—")}</td>
        <td><strong>${peso(x.amount)}</strong></td>
        <td>${badge(pLabel[x.status])}</td>
        <td><div class="row-actions"><a href="payment-details.html?id=${x.id}" title="View payment">${icon("eye", "icon icon-sm")}</a></div></td>
      </tr>`).join("")
    : emptyRow(7, "No payments recorded yet.", "card");

  // Visitors (recorded under this tenant)
  const addV = document.getElementById("addVisitorBtn");
  addV.href = `add-visitor.html?tenant=${t.id}`;
  addV.classList.toggle("hidden", !active);
  document.getElementById("tVisitors").innerHTML = visitors.length
    ? visitors.map((v) => `<tr>
        <td><div class="person"><div class="avatar">${initials(v.name)}</div><div><strong>${escapeHTML(v.name)}</strong><span>${escapeHTML(v.contact || "")}</span></div></div></td>
        <td>${formatDate(v.date)}</td>
        <td>${formatTime(v.timeIn)}</td>
        <td>${v.timeOut ? formatTime(v.timeOut) : badge("Still inside")}</td>
        <td><span class="clip">${escapeHTML(v.purpose)}</span></td>
        <td><div class="row-actions"><a href="visitor-details.html?id=${v.id}" title="View visit">${icon("eye", "icon icon-sm")}</a></div></td>
      </tr>`).join("")
    : emptyRow(6, "No visitors recorded for this tenant.", "users");

  // Agreement & deposit
  const li = (k, v, cls = "") => `<li class="${cls}"><span>${k}</span><span>${v}</span></li>`;
  const agrLink = document.getElementById("tAgrLink");
  if (agreement) {
    agrLink.href = `agreement-details.html?id=${agreement.id}`;
    document.getElementById("tAgreement").innerHTML =
      li("Contract status", badge(agreement.status)) + li("Room", `Room ${escapeHTML(agreement.room)}`) + li("Rental rate", peso(agreement.rate)) +
      li("Start date", formatDate(agreement.startDate)) + li("End date", formatDate(agreement.endDate)) +
      li("Copy of signed agreement", agreement.fileName ? escapeHTML(agreement.fileName) : "Not uploaded");
  } else {
    agrLink.href = `agreement-form.html?tenant=${t.id}`;
    agrLink.textContent = "Record rental agreement";
    document.getElementById("tAgreement").innerHTML = `<li><span>No rental agreement on file.</span><span></span></li>`;
  }
  const depLink = document.getElementById("tDepLink");
  if (deposit) {
    depLink.href = `deposit-details.html?id=${deposit.id}`;
    document.getElementById("tDepositKv").innerHTML =
      li("Advance payment", peso(deposit.advance)) + li("Security deposit", peso(deposit.security)) +
      li("Deductions", `− ${peso(deposit.deducted)}`) + li("Remaining deposit balance", peso(deposit.remaining), "total");
  } else {
    depLink.classList.add("hidden");
    document.getElementById("tDepositKv").innerHTML = `<li><span>No deposit recorded.</span><span></span></li>`;
  }

  // Requests
  document.getElementById("tRequests").innerHTML = requests.length
    ? requests.map((r) => `<tr>
        <td><div class="person"><div class="concern-icon">${icon(r.type === "Complaint" ? "alert" : "wrench", "icon icon-sm")}</div>
          <div><strong>${escapeHTML(r.category)}</strong><span class="clip">${escapeHTML(r.description)}</span></div></div></td>
        <td>${r.type === "Complaint" ? "Complaint" : "Maintenance"}</td>
        <td>${formatDate(r.date)}</td>
        <td>${badge(r.status)}</td>
        <td><div class="row-actions"><a href="request-details.html?id=${r.id}" title="View">${icon("eye", "icon icon-sm")}</a></div></td>
      </tr>`).join("")
    : emptyRow(5, "No complaints or requests from this tenant.", "alert");
}
