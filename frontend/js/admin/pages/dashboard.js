// =====================================================
// BoardEase – Admin Dashboard
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  setGreeting();
  buildPeriodOptions();
  loadDashboard();
  document.getElementById("period").addEventListener("change", loadDashboard);
});

function setGreeting() {
  const h = new Date().getHours();
  const part = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  document.getElementById("pageTitle").textContent = `${part}, Administrator`;
}

// Last 6 billing periods (months)
function buildPeriodOptions() {
  fillPeriodSelect(document.getElementById("period"));
}

async function loadDashboard() {
  try {
    const data = await API.dashboard(document.getElementById("period").value);
    renderStats(data.stats);
    renderOccupancy(data.occupancy);
    renderActivity(data.activity);
    document.getElementById("sumBilled").textContent = peso(data.billing.billed);
    document.getElementById("sumCollected").textContent = peso(data.billing.collected);
    document.getElementById("sumOutstanding").textContent = peso(data.billing.outstanding);
    renderAgreements(data.agreements);
    renderOpenRequests(await API.requests());
  } catch (err) {
    showToast(err.message, "error");
  }
}

function renderStats(stats) {
  document.querySelectorAll(".stat-value").forEach((el) => {
    countUp(el, Number(stats[el.dataset.key]) || 0);
  });
}

function countUp(el, target) {
  const start = performance.now();
  const step = (now) => {
    const p = Math.min((now - start) / 700, 1);
    el.textContent = Math.round(p * target);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderOccupancy(o) {
  const total = o.total || 1;
  const segs = [
    { label: "Full", value: o.full, color: "#7a1f2b" },
    { label: "Available", value: o.partial, color: "#c9a184" },
    { label: "Vacant", value: o.vacant, color: "#e8d5c4" },
  ];
  // Donut drawn with a conic gradient; thin white gaps separate the segments
  let acc = 0;
  const stops = [];
  segs.forEach((s) => {
    if (!s.value) return;
    const from = (acc / total) * 360;
    acc += s.value;
    const to = (acc / total) * 360;
    const gap = Math.max(from, to - 1.2);
    stops.push(`${s.color} ${from}deg ${gap}deg`, `#fff ${gap}deg ${to}deg`);
  });
  document.getElementById("donut").style.background = stops.length ? `conic-gradient(${stops.join(",")})` : "#efe3d7";
  document.getElementById("occRate").textContent = o.total;

  document.getElementById("legend").innerHTML = segs
    .map((s) => `<li><span class="swatch" style="background:${s.color}"></span>${s.label}<strong>${s.value}</strong></li>`)
    .join("") + `<li class="legend-note">${o.full + o.partial} of ${o.total} rooms have tenants</li>`;
}

function renderActivity(items) {
  const list = document.getElementById("activity");
  if (!items.length) {
    list.innerHTML = `<li class="muted">No recent payments.</li>`;
    return;
  }
  list.innerHTML = items
    .map(
      (a) => `
      <li>
        <div class="avatar">${initials(a.name)}</div>
        <div class="meta"><strong><a href="${a.href}">${escapeHTML(a.name)}</a></strong><span>${escapeHTML(a.text)}</span></div>
        <div class="amount">${peso(a.amount)}<br>${badge(PAYMENT_STATUS[a.status] || a.status)}</div>
      </li>`
    )
    .join("");
}

function renderAgreements(a) {
  document.getElementById("agrSummary").textContent =
    `${a.active} active agreement${a.active === 1 ? "" : "s"}, ${peso(a.depositsHeld)} in advance payments and deposits held.`;
  const list = document.getElementById("agrList");
  list.innerHTML = a.expiring.length
    ? a.expiring.map((x) => `<li>
        <a href="agreement-details.html?id=${x.id}"><strong>${escapeHTML(x.tenantName)}</strong><span>Room ${escapeHTML(x.room)}</span></a>
        <span>Ends ${formatDate(x.endDate)}</span>
      </li>`).join("")
    : `<li><span>No agreements end in the next few weeks.</span></li>`;
}

function renderOpenRequests(all) {
  const open = all.filter((r) => r.status !== "Resolved").slice(0, 4);
  document.getElementById("reqList").innerHTML = open.length
    ? open.map((r) => `<li>
        <a href="request-details.html?id=${r.id}"><strong>${escapeHTML(r.category)}, Room ${escapeHTML(r.room)}</strong><span>${escapeHTML(r.tenantName)}, ${formatDate(r.date)}</span></a>
        ${badge(r.status)}
      </li>`).join("")
    : `<li><span>No open complaints or requests.</span></li>`;
}
