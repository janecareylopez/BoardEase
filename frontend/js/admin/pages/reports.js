// =====================================================
// BoardEase – Reports (overview charts + generated reports)
// =====================================================
let currentReport = null;
const RANGE_TYPES = ["billing", "payments", "requests"];
const STATUS_COLUMNS = ["Status", "Account status", "Room availability", "Payment status", "Request status"];

document.addEventListener("DOMContentLoaded", () => {
  const periodSel = document.getElementById("repPeriod");
  fillPeriodSelect(periodSel, { months: 12, selected: currentPeriod() });
  periodSel.addEventListener("change", loadOverview);
  document.getElementById("repDate").textContent = formatDate(todayISO());

  document.querySelectorAll("#repTabs .tab").forEach((t) => t.addEventListener("click", () => openTab(t.dataset.type)));

  // Generate Report card → opens the report tab with the date range
  document.getElementById("genForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const type = document.getElementById("gType").value;
    document.getElementById("rFrom").value = document.getElementById("gFrom").value;
    document.getElementById("rTo").value = document.getElementById("gTo").value;
    openTab(type);
  });
  document.getElementById("applyRange").addEventListener("click", () => loadReport(currentType()));

  document.getElementById("printBtn").addEventListener("click", () => window.print());
  document.getElementById("downloadBtn").addEventListener("click", downloadReport);

  const start = param("type");
  openTab(start && start !== "overview" ? start : "overview");
  loadOverview();
});

const currentType = () => document.querySelector("#repTabs .tab.active").dataset.type;

function openTab(type) {
  document.querySelectorAll("#repTabs .tab").forEach((t) => t.classList.toggle("active", t.dataset.type === type));
  const overview = type === "overview";
  document.querySelector('[data-panel="overview"]').classList.toggle("hidden", !overview);
  document.querySelector('[data-panel="table"]').classList.toggle("hidden", overview);
  history.replaceState(null, "", `?type=${type}`);
  if (!overview) {
    document.getElementById("rangeBar").classList.toggle("hidden", !RANGE_TYPES.includes(type));
    loadReport(type);
  }
}

/* ---------- Overview ---------- */
async function loadOverview() {
  const period = document.getElementById("repPeriod").value;
  try {
    const o = await API.reportOverview(period);
    document.getElementById("kTenants").textContent = o.kpis.tenants;
    document.getElementById("kOcc").textContent = `${o.kpis.occupiedRooms} of ${o.kpis.totalRooms}`;
    document.getElementById("kCollected").textContent = peso(o.kpis.collected);
    document.getElementById("kCollectedLbl").textContent = `Total collected, ${periodLabel(period)}`;
    document.getElementById("kOutstanding").textContent = peso(o.kpis.outstanding);
    document.getElementById("kRequests").textContent = o.kpis.openRequests;
    renderBars(o.collections);
    renderRoomDonut(o.occupancy);
  } catch (err) {
    showToast(err.message, "error");
  }
}

function renderBars(data) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.billed, d.collected)));
  const short = (p) => periodLabel(p).replace(/^(\w{3})\w*\s(\d{4})$/, "$1 $2");
  const chart = document.getElementById("barChart");
  chart.innerHTML = data
    .map(
      (d) => `<div class="bar-group" tabindex="0" aria-label="${periodLabel(d.period)}: billed ${peso(d.billed)}, collected ${peso(d.collected)}">
        <div class="bar billed" style="height:${(d.billed / max) * 100}%"></div>
        <div class="bar collected" style="height:${(d.collected / max) * 100}%"></div>
        <div class="chart-tip"><strong>${periodLabel(d.period)}</strong><br>Billed: ${peso(d.billed)}<br>Collected: ${peso(d.collected)}</div>
      </div>`
    )
    .join("");
  let labels = chart.nextElementSibling;
  if (!labels || !labels.classList.contains("bar-labels")) {
    labels = document.createElement("div");
    labels.className = "bar-labels";
    chart.after(labels);
  }
  labels.innerHTML = data.map((d) => `<span>${short(d.period)}</span>`).join("");

  // Accessible table view of the same data
  document.getElementById("barTable").innerHTML =
    `<caption>Billed vs collected per month</caption><tr><th>Month</th><th>Billed</th><th>Collected</th></tr>` +
    data.map((d) => `<tr><td>${periodLabel(d.period)}</td><td>${peso(d.billed)}</td><td>${peso(d.collected)}</td></tr>`).join("");
}

function renderRoomDonut(o) {
  // One hue (burgundy), light → dark: vacant → with space → full
  const segs = [
    { label: "Full", value: o.full, color: "#7a1f2b" },
    { label: "Available", value: o.partial, color: "#b9606a" },
    { label: "Vacant", value: o.vacant, color: "#ecc9c9" },
  ];
  const roomCount = segs.reduce((s, x) => s + x.value, 0);
  const total = roomCount || 1;
  let acc = 0;
  const gap = 1.2; // surface gap between segments (degrees)
  const stops = [];
  segs.forEach((s) => {
    if (!s.value) return;
    const from = (acc / total) * 360;
    acc += s.value;
    const to = (acc / total) * 360;
    stops.push(`${s.color} ${from}deg ${Math.max(from, to - gap)}deg`, `#fff ${Math.max(from, to - gap)}deg ${to}deg`);
  });
  document.getElementById("repDonut").style.background = stops.length ? `conic-gradient(${stops.join(",")})` : "#efe3d7";
  document.getElementById("repRooms").textContent = roomCount;
  document.getElementById("repLegend").innerHTML = segs
    .map((s) => `<li><span class="swatch" style="background:${s.color}"></span>${s.label}<strong>${s.value}</strong></li>`)
    .join("");
}

/* ---------- Generated report table ---------- */
async function loadReport(type) {
  const filters = {};
  if (RANGE_TYPES.includes(type)) {
    const from = document.getElementById("rFrom").value;
    const to = document.getElementById("rTo").value;
    if (from && to && from > to) return showToast("“From” date must be before “To” date.", "error");
    if (from || to) Object.assign(filters, { from, to });
    else if (type !== "requests") filters.period = document.getElementById("repPeriod").value;
  }
  try {
    const r = await API.report(type, filters);
    currentReport = r;
    document.getElementById("repTitle").textContent = r.title;
    document.getElementById("repSummary").innerHTML = r.summary.map(([k, v]) => `<div><span>${escapeHTML(k)}:</span><strong>${escapeHTML(v)}</strong></div>`).join("");
    document.getElementById("repHead").innerHTML = `<tr>${r.columns.map((c) => `<th>${escapeHTML(c)}</th>`).join("")}</tr>`;
    document.getElementById("repRows").innerHTML = r.rows.length
      ? r.rows.map((row) => `<tr>${row.map((c, i) => `<td>${STATUS_COLUMNS.includes(r.columns[i]) ? badge(c) : escapeHTML(c)}</td>`).join("")}</tr>`).join("")
      : emptyRow(r.columns.length, "No records found for this report.", "chart");
  } catch (err) {
    showToast(err.message, "error");
  }
}

/* ---------- Download the generated report (CSV, opens in Excel) ---------- */
function downloadReport() {
  if (!currentReport) return;
  const r = currentReport;
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [
    [r.title], [`Generated on ${formatDate(todayISO())}`], [],
    r.columns, ...r.rows, [],
    ...r.summary,
  ].map((row) => row.map(cell).join(","));
  const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `BoardEase ${r.title.replace(/[^\w\s-]/g, "").replace(/\s+/g, " ").trim()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  showToast("Report downloaded.");
}
