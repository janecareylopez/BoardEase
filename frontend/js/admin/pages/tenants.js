// =====================================================
// BoardEase – Tenant Management
// =====================================================
let tenantStatus = "active";
let tenantList = [];

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".tab").forEach((tab) =>
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      tenantStatus = tab.dataset.status;
      loadTenants();
    })
  );

  document.getElementById("search").addEventListener("input", renderTenants);

  // Opened from the global search: ?q=<name>&status=<active|inactive>
  if (param("q")) document.getElementById("search").value = param("q");
  if (param("status") === "inactive") {
    tenantStatus = "inactive";
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.status === "inactive"));
  }
  loadTenants();
  loadCounts();
});

async function loadCounts() {
  const [active, inactive] = await Promise.all([API.tenants("active"), API.tenants("inactive")]);
  document.getElementById("countActive").textContent = active.length;
  document.getElementById("countInactive").textContent = inactive.length;
}

async function loadTenants() {
  try {
    tenantList = await API.tenants(tenantStatus);
    renderTenants();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function renderTenants() {
  const q = document.getElementById("search").value.trim().toLowerCase();
  const rows = tenantList.filter((t) =>
    `${t.firstName} ${t.lastName} ${t.email} ${t.room}`.toLowerCase().includes(q)
  );
  const tbody = document.getElementById("tenantRows");

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">${icon("user")}<p>No tenants found.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((t) => {
      const name = `${t.firstName} ${t.lastName}`;
      const status = t.status === "active"
        ? `<span class="badge badge-success">Active</span>`
        : `<span class="badge badge-danger">Inactive</span>`;
      return `
        <tr>
          <td><div class="person"><div class="avatar">${initials(name)}</div>
            <div><strong><a href="tenant-details.html?id=${t.id}">${escapeHTML(name)}</a></strong><span>${escapeHTML(t.email || "")}</span></div></div></td>
          <td>Room ${escapeHTML(t.room || "—")}</td>
          <td>${escapeHTML(t.contact || "—")}</td>
          <td>${formatDate(t.moveIn)}</td>
          <td><code>${escapeHTML(t.username || "—")}</code></td>
          <td>${status}</td>
          <td>
            <div class="row-actions">
              <a href="tenant-details.html?id=${t.id}" title="View profile">${icon("eye", "icon icon-sm")}</a>
              <button type="button" title="Edit" data-edit="${t.id}">${icon("edit", "icon icon-sm")}</button>
              ${t.status === "active" ? `<button type="button" class="danger" title="Deactivate" data-del="${t.id}">${icon("trash", "icon icon-sm")}</button>` : ""}
            </div>
          </td>
        </tr>`;
    })
    .join("");

  tbody.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => editTenant(b.dataset.edit)));
  tbody.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => deactivate(b.dataset.del)));
}

async function deactivate(id) {
  const t = tenantList.find((x) => x.id === Number(id));
  const ok = await confirmDialog({
    title: "Deactivate tenant account",
    message: `Deactivate ${t.firstName} ${t.lastName}'s account? They will no longer be able to log in. To record a move-out, use Rooms & Occupancy instead.`,
    confirmText: "Deactivate",
    danger: true,
  });
  if (!ok) return;
  try {
    await API.deleteTenant(id);
    showToast("Tenant account deactivated.");
    loadTenants();
    loadCounts();
  } catch (err) {
    showToast(err.message, "error");
  }
}

/* ---------- Edit tenant (shared modal in app.js) ---------- */
function editTenant(id) {
  const t = tenantList.find((x) => x.id === Number(id));
  tenantEditModal(t, () => { loadTenants(); loadCounts(); });
}
