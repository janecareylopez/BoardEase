// =====================================================
// BoardEase – Visitor Records
// =====================================================
let visitorFilter = "today";
let visitorList = [];

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".tab").forEach((tab) =>
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      visitorFilter = tab.dataset.filter;
      renderVisitors();
    })
  );
  document.getElementById("search").addEventListener("input", renderVisitors);
  loadVisitors();
});

async function loadVisitors() {
  try {
    visitorList = await API.visitors();
    const today = todayISO();
    document.getElementById("countToday").textContent = visitorList.filter((v) => v.date === today).length;
    document.getElementById("countAll").textContent = visitorList.length;
    renderVisitors();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function renderVisitors() {
  const q = document.getElementById("search").value.trim().toLowerCase();
  const today = todayISO();
  const rows = visitorList
    .filter((v) => visitorFilter === "all" || v.date === today)
    .filter((v) => `${v.name} ${v.tenantName}`.toLowerCase().includes(q));

  const tbody = document.getElementById("visitorRows");
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">${icon("users")}<p>${
      visitorFilter === "today" ? "No visitors recorded today." : "No visitor records found."
    }</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map(
      (v) => `
      <tr>
        <td><div class="person"><div class="avatar">${initials(v.name)}</div>
          <div><strong>${escapeHTML(v.name)}</strong><span>${escapeHTML(v.contact || "")}</span></div></div></td>
        <td><a class="link" href="tenant-details.html?id=${v.tenantId}&tab=visitors">${escapeHTML(v.tenantName)}</a></td>
        <td>Room ${escapeHTML(v.room)}</td>
        <td>${formatDate(v.date)}</td>
        <td>${formatTime(v.timeIn)}</td>
        <td>${v.timeOut ? formatTime(v.timeOut) : `<span class="muted">Not recorded</span>`}</td>
        <td><div class="row-actions"><a href="visitor-details.html?id=${v.id}" title="View details">${icon("eye", "icon icon-sm")}</a></div></td>
      </tr>`
    )
    .join("");
}
