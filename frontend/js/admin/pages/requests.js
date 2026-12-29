// =====================================================
// BoardEase – Complaints & Requests (list)
// =====================================================
const rq = { type: "Complaint", status: "", list: [] };

document.addEventListener("DOMContentLoaded", () => {
  if (param("type") === "Maintenance") rq.type = "Maintenance";

  document.querySelectorAll(".tab").forEach((tab) =>
    tab.addEventListener("click", () => {
      rq.type = tab.dataset.type;
      syncTabs();
      render();
    })
  );

  // Status dropdown
  const dd = document.getElementById("statusDropdown");
  const btn = document.getElementById("statusBtn");
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = dd.classList.toggle("open");
    btn.setAttribute("aria-expanded", open);
  });
  document.addEventListener("click", () => dd.classList.remove("open"));
  dd.querySelectorAll("[data-status]").forEach((item) =>
    item.addEventListener("click", () => {
      rq.status = item.dataset.status;
      document.getElementById("statusLabel").textContent = item.textContent;
      dd.querySelectorAll("[data-status]").forEach((i) => i.classList.toggle("active", i === item));
      dd.classList.remove("open");
      render();
    })
  );
  dd.querySelector('[data-status=""]').classList.add("active");

  document.getElementById("search").addEventListener("input", render);
  syncTabs();
  load();
});

function syncTabs() {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.type === rq.type));
  history.replaceState(null, "", `?type=${rq.type}`);
}

async function load() {
  try {
    rq.list = await API.requests();
    const open = (t) => rq.list.filter((r) => r.type === t && r.status !== "Resolved").length;
    document.getElementById("cComplaint").textContent = open("Complaint");
    document.getElementById("cMaintenance").textContent = open("Maintenance");
    render();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function render() {
  const q = document.getElementById("search").value.trim().toLowerCase();
  const list = rq.list
    .filter((r) => r.type === rq.type)
    .filter((r) => !rq.status || r.status === rq.status)
    .filter((r) => `${r.tenantName} room ${r.room} ${r.category} ${r.description}`.toLowerCase().includes(q));

  const tbody = document.getElementById("reqRows");
  if (!list.length) {
    tbody.innerHTML = emptyRow(7, `No ${rq.type === "Complaint" ? "complaints" : "maintenance requests"} found.`, "alert");
    return;
  }
  tbody.innerHTML = list
    .map((r) => {
      const last = r.actions.length ? r.actions[r.actions.length - 1].date : null;
      return `<tr>
        <td><div class="person"><div class="concern-icon">${icon(r.type === "Complaint" ? "alert" : "wrench", "icon icon-sm")}</div>
          <div><strong>${escapeHTML(r.category)}</strong><span class="clip">${escapeHTML(r.description)}</span></div></div></td>
        <td>${escapeHTML(r.tenantName)}</td>
        <td>Room ${escapeHTML(r.room)}</td>
        <td class="nowrap">${formatDate(r.date)}</td>
        <td class="nowrap">${last ? formatDate(last) : "—"}</td>
        <td>${badge(r.status)}</td>
        <td><div class="row-actions"><a href="request-details.html?id=${r.id}" title="View details">${icon("eye", "icon icon-sm")}</a></div></td>
      </tr>`;
    })
    .join("");
}
