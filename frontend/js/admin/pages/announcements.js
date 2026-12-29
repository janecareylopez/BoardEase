// =====================================================
// BoardEase – Announcements & Notifications
// =====================================================
const an = { tab: "announcements", announcements: [], notifications: [], page: 1 };
const PER_PAGE = 12;
const NOTIF_LABEL = {
  Bill: "New bill", Payment: "Payment verification", Reminder: "Payment reminder",
  Contract: "Contract expiration", Request: "Request update", Announcement: "Announcement",
};

document.addEventListener("DOMContentLoaded", () => {
  an.tab = param("tab") === "notifications" ? "notifications" : "announcements";
  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => switchTab(t.dataset.tab)));
  document.getElementById("annSearch").addEventListener("input", renderAnnouncements);
  ["nType", "nStatus", "nSearch"].forEach((id) => document.getElementById(id).addEventListener("input", () => { an.page = 1; renderNotifications(); }));
  switchTab(an.tab);
  load();
});

function switchTab(tab) {
  an.tab = tab;
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
  document.querySelectorAll("[data-panel]").forEach((p) => p.classList.toggle("hidden", p.dataset.panel !== tab));
  history.replaceState(null, "", `?tab=${tab}`);
}

async function load() {
  try {
    [an.announcements, an.notifications] = await Promise.all([API.announcements(), API.notifications()]);
    const month = currentPeriod();
    document.getElementById("sPublished").textContent = an.announcements.length;
    document.getElementById("sMonth").textContent = an.announcements.filter((a) => a.date.startsWith(month)).length;
    document.getElementById("sNotif").textContent = an.notifications.filter((n) => n.date.startsWith(month)).length;
    renderAnnouncements();
    renderNotifications();
  } catch (err) {
    showToast(err.message, "error");
  }
}

/* ---------- Announcements ---------- */
function renderAnnouncements() {
  const q = document.getElementById("annSearch").value.trim().toLowerCase();
  const list = an.announcements.filter((a) => `${a.title} ${a.body} ${a.category}`.toLowerCase().includes(q));
  const tbody = document.getElementById("annRows");
  if (!list.length) { tbody.innerHTML = emptyRow(5, "No announcements found.", "megaphone"); return; }
  tbody.innerHTML = list
    .map(
      (a) => `<tr>
      <td><div class="person"><div class="concern-icon">${icon("megaphone", "icon icon-sm")}</div>
        <div><strong>${escapeHTML(a.title)}</strong><span class="clip">${escapeHTML(a.body)}</span></div></div></td>
      <td><span class="badge badge-neutral">${escapeHTML(a.category)}</span></td>
      <td>${a.eventDate ? formatDate(a.eventDate) : "—"}</td>
      <td>${formatDate(a.date)}</td>
      <td><div class="row-actions">
        <button type="button" title="View" data-view="${a.id}">${icon("eye", "icon icon-sm")}</button>
        <a href="announcement-form.html?id=${a.id}" title="Edit">${icon("edit", "icon icon-sm")}</a>
        <button type="button" class="danger" title="Delete" data-del="${a.id}">${icon("trash", "icon icon-sm")}</button>
      </div></td>
    </tr>`
    )
    .join("");
  tbody.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => viewAnnouncement(+b.dataset.view)));
  tbody.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => removeAnnouncement(+b.dataset.del)));
}

function viewAnnouncement(id) {
  const a = an.announcements.find((x) => x.id === id);
  openModal({
    title: a.title,
    subtitle: `${a.category}, published ${formatDate(a.date)}${a.eventDate ? `, for ${formatDate(a.eventDate)}` : ""}`,
    submitText: "Edit",
    cancelText: "Close",
    body: `<p style="white-space:pre-line;color:var(--brown-light)">${escapeHTML(a.body)}</p>`,
    onSubmit: async () => { location.href = `announcement-form.html?id=${a.id}`; },
  });
}

async function removeAnnouncement(id) {
  const a = an.announcements.find((x) => x.id === id);
  const ok = await confirmDialog({ title: "Delete announcement", message: `Delete “${a.title}”? Tenants will no longer see it.`, confirmText: "Delete", danger: true });
  if (!ok) return;
  await API.deleteAnnouncement(id);
  showToast("Announcement deleted.");
  load();
}

/* ---------- Notifications ---------- */
function renderNotifications() {
  const type = document.getElementById("nType").value;
  const status = document.getElementById("nStatus").value;
  const q = document.getElementById("nSearch").value.trim().toLowerCase();
  const list = an.notifications
    .filter((n) => !type || n.type === type)
    .filter((n) => !status || n.status === status)
    .filter((n) => `${n.tenantName} ${n.message}`.toLowerCase().includes(q));
  const tbody = document.getElementById("notifRows");
  renderPager(document.getElementById("notifPager"), list.length, an.page, PER_PAGE, (pg) => { an.page = pg; renderNotifications(); });
  if (!list.length) { tbody.innerHTML = emptyRow(6, "No notifications found.", "bell"); return; }
  tbody.innerHTML = list
    .slice((an.page - 1) * PER_PAGE, an.page * PER_PAGE)
    .map(
      (n) => `<tr>
      <td><div class="person"><div class="avatar">${initials(n.tenantName)}</div><div><strong>${escapeHTML(n.tenantName)}</strong></div></div></td>
      <td><span class="badge badge-neutral">${escapeHTML(NOTIF_LABEL[n.type] || n.type)}</span></td>
      <td><span class="clip" style="max-width:320px">${escapeHTML(n.message)}</span></td>
      <td class="nowrap">${formatDate(n.date)}</td>
      <td>${badge(n.status)}</td>
      <td><button type="button" class="btn btn-outline btn-sm" data-open="${n.id}">View</button></td>
    </tr>`
    )
    .join("");
  tbody.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => viewNotification(+b.dataset.open)));
}

function viewNotification(id) {
  const n = an.notifications.find((x) => x.id === id);
  openModal({
    title: NOTIF_LABEL[n.type] || n.type,
    subtitle: `Sent to ${n.tenantName} on ${formatDate(n.date)}`,
    submitText: "Close",
    cancelText: "Back",
    body: `<p style="color:var(--brown-light)">${escapeHTML(n.message)}</p>
      <div class="note" style="margin-top:1rem">${icon("info", "icon icon-sm")} Sent automatically by BoardEase. Status: ${n.status.toLowerCase()}.</div>`,
    onSubmit: async () => {},
  });
}
