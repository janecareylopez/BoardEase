// =====================================================
// BoardEase – app.js
// Shared code for every page: formatting, icons, forms,
// UI components (modal, badges, pager), admin layout
// (sidebar, dashboard header tools), and PWA setup.
// Load order on each page: api.js → mock.js → app.js → pages/<page>.js
// =====================================================

/* =====================================================
   Formatting helpers
   ===================================================== */
function initials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}
function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso + "T00:00:00").toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}
function formatTime(hhmm) {
  if (!hhmm) return "—";
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}
function peso(n) {
  return "₱" + Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function escapeHTML(str = "") {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function showToast(message, type = "") {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("show"), 3200);
}

/* =====================================================
   Icons (inline SVG, stroke style)
   ===================================================== */
const ICON_PATHS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.7c2.2.6 3.5 2.4 3.5 5.3"/>',
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  bill: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
  droplet: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
  alert: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17h.01"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  file: '<path d="M14 3H6v18h12V7l-4-4Z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
  folder: '<path d="M3 6h6l2 2h10v11H3V6Z"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5 2.5-2.5Z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2Z"/><path d="M10 21h4"/>',
  megaphone: '<path d="M3 10v4h3l7 4V6L6 10H3Z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  logout: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m14 6 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V4H3v13h5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
};

function icon(name, cls = "icon") {
  const paths = ICON_PATHS[name] || "";
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

// Replace every <span data-icon="name"></span> with its SVG
function renderIcons(root = document) {
  root.querySelectorAll("[data-icon]").forEach((el) => {
    el.outerHTML = icon(el.dataset.icon, el.dataset.class || "icon");
  });
}

/* =====================================================
   Form validation helpers
   ===================================================== */
// Validate every required/patterned field inside a container.
// Returns true if all valid; shows messages under each field.
function validateFields(container) {
  let ok = true;
  container.querySelectorAll("input, select, textarea").forEach((el) => {
    if (el.readOnly || el.type === "hidden") return;
    const msg = fieldError(el);
    const errorEl = el.closest(".field")?.querySelector(".error-text");
    el.classList.toggle("invalid", !!msg);
    if (errorEl) errorEl.textContent = msg;
    if (msg && ok) { el.focus(); ok = false; }
  });
  return ok;
}

function fieldError(el) {
  const v = el.value.trim();
  if (el.required && !v) return "This field is required.";
  if (!v) return "";
  if (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter a valid email address.";
  if (el.pattern && !new RegExp(el.pattern).test(v)) return el.dataset.patternMsg || "Use the format 09XX XXX XXXX.";
  if (el.type === "number") {
    if (isNaN(Number(v))) return "Enter a valid number.";
    if (el.min !== "" && Number(v) < Number(el.min)) return `Must be at least ${el.min}.`;
    if (el.max !== "" && Number(v) > Number(el.max)) return `Must not exceed ${el.max}.`;
  }
  if (el.type === "date" && el.name === "birthdate" && new Date(v) > new Date()) return "Date cannot be in the future.";
  return "";
}

// Clear the error as soon as the user fixes a field
document.addEventListener("input", (e) => {
  const el = e.target;
  if (!el.classList || !el.classList.contains("invalid")) return;
  if (!fieldError(el)) {
    el.classList.remove("invalid");
    const errorEl = el.closest(".field")?.querySelector(".error-text");
    if (errorEl) errorEl.textContent = "";
  }
});

// Convert a form/container's fields into a plain object
function formData(container) {
  const data = {};
  container.querySelectorAll("[name]").forEach((el) => (data[el.name] = el.value.trim()));
  return data;
}

/* =====================================================
   UI helpers: badges, modal, fields, pager
   ===================================================== */
/* ---------- Status badges ---------- */
const BADGE_CLASS = {
  active: "success", paid: "success", verified: "success", resolved: "success", available: "success", confirmed: "success",
  partial: "warning", pending: "warning", "in progress": "warning", expiring: "warning", "pending verification": "warning",
  unpaid: "danger", overdue: "danger", rejected: "danger", inactive: "danger", full: "neutral",
  vacant: "warning", ended: "neutral",
  published: "success", unread: "warning", read: "neutral",
};
// Payment status words used in the paper (pending verification, confirmed, rejected)
const PAYMENT_STATUS = { pending: "Pending verification", verified: "Confirmed", rejected: "Rejected" };

function badge(text) {
  const cls = BADGE_CLASS[String(text).toLowerCase()] || "neutral";
  return `<span class="badge badge-${cls}">${escapeHTML(text)}</span>`;
}

/* ---------- Room door art (stands in for a room photo) ----------
   An arched door with a number plate showing the room number. */
function doorArt(number, cls = "door-art") {
  const n = escapeHTML(String(number || ""));
  const fs = n.length <= 3 ? 10 : n.length <= 5 ? 8 : 6.5;
  const plateW = n.length <= 3 ? 28 : 34;
  return `<div class="${cls}" aria-hidden="true">
    <svg viewBox="0 0 96 100" preserveAspectRatio="xMidYMax meet">
      <path d="M19 100V37a29 29 0 0 1 58 0v63" fill="none" stroke="#dccdbf" stroke-width="3"/>
      <path d="M24 100V38a24 24 0 0 1 48 0v62Z" fill="#7a1f2b"/>
      <rect x="30" y="56" width="32" height="15" rx="2" fill="#6a1a25"/>
      <rect x="30" y="77" width="32" height="19" rx="2" fill="#6a1a25"/>
      <rect x="${48 - plateW / 2}" y="34" width="${plateW}" height="15" rx="3" fill="#e8d5c4"/>
      <text x="48" y="44.6" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#5c1520" font-family="Public Sans, system-ui, sans-serif">${n}</text>
      <circle cx="66.5" cy="74" r="2.3" fill="#c9a184"/>
    </svg>
  </div>`;
}

/* ---------- Query string ---------- */
function param(name) {
  return new URLSearchParams(location.search).get(name);
}

/* ---------- Empty / loading rows ---------- */
function emptyRow(cols, text, iconName = "folder") {
  return `<tr><td colspan="${cols}"><div class="empty-state">${icon(iconName)}<p>${escapeHTML(text)}</p></div></td></tr>`;
}

/* ---------- Period <select> options (last N months) ---------- */
function fillPeriodSelect(select, { months = 6, includeAll = false, selected } = {}) {
  const now = new Date();
  select.innerHTML = includeAll ? `<option value="">All periods</option>` : "";
  for (let i = 0; i < months; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    select.add(new Option(periodLabel(v), v));
  }
  if (selected !== undefined) select.value = selected;
}

/* ---------- Modal ----------
   openModal({
     title, subtitle, body: "<html with .field inputs>",
     submitText: "Save", danger: false,
     onOpen(form) {}, onSubmit: async (data, form) => {}   // throw to show error
   })
------------------------------------------------------------ */
function openModal({ title, subtitle = "", body, submitText = "Save", cancelText = "Cancel", danger = false, size = "", onOpen, onSubmit }) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <form class="modal ${size}" role="dialog" aria-modal="true" aria-labelledby="modalTitle" novalidate>
      <div class="modal-head">
        <div>
          <h2 id="modalTitle">${escapeHTML(title)}</h2>
          ${subtitle ? `<p>${escapeHTML(subtitle)}</p>` : ""}
        </div>
        <button type="button" class="modal-close" aria-label="Close">${icon("close")}</button>
      </div>
      <div class="modal-body">
        <div class="form-alert hidden" role="alert"></div>
        ${body}
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" data-cancel>${escapeHTML(cancelText)}</button>
        <button type="submit" class="btn ${danger ? "btn-danger" : "btn-primary"}">${escapeHTML(submitText)}</button>
      </div>
    </form>`;

  document.body.appendChild(overlay);
  document.body.classList.add("modal-open");
  renderIcons(overlay);
  requestAnimationFrame(() => overlay.classList.add("show"));

  const form = overlay.querySelector("form");
  const alertBox = overlay.querySelector(".form-alert");
  const submitBtn = form.querySelector('[type="submit"]');

  const close = () => {
    overlay.classList.remove("show");
    document.body.classList.remove("modal-open");
    document.removeEventListener("keydown", onKey);
    setTimeout(() => overlay.remove(), 200);
  };
  const onKey = (e) => e.key === "Escape" && close();
  document.addEventListener("keydown", onKey);

  overlay.querySelector(".modal-close").addEventListener("click", close);
  overlay.querySelector("[data-cancel]").addEventListener("click", close);
  overlay.addEventListener("mousedown", (e) => e.target === overlay && close());

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    alertBox.classList.add("hidden");
    if (!validateFields(form)) return;
    submitBtn.disabled = true;
    const label = submitBtn.textContent;
    submitBtn.textContent = "Please wait…";
    try {
      await onSubmit(formData(form), form);
      close();
    } catch (err) {
      alertBox.textContent = err.message;
      alertBox.classList.remove("hidden");
      submitBtn.disabled = false;
      submitBtn.textContent = label;
    }
  });

  if (onOpen) onOpen(form);
  const first = form.querySelector(".modal-body input:not([type=hidden]):not([readonly]), .modal-body select, .modal-body textarea");
  if (first) setTimeout(() => first.focus(), 60);
  return { close, form };
}

/* Simple confirm dialog built on openModal */
function confirmDialog({ title, message, confirmText = "Confirm", danger = false }) {
  return new Promise((resolve) => {
    let done = false;
    const m = openModal({
      title, body: `<p class="confirm-text">${escapeHTML(message)}</p>`, submitText: confirmText, danger,
      onSubmit: async () => { done = true; resolve(true); },
    });
    const obs = new MutationObserver(() => {
      if (!document.body.contains(m.form)) { obs.disconnect(); if (!done) resolve(false); }
    });
    obs.observe(document.body, { childList: true });
  });
}

/* ---------- Small field builders for modal bodies ---------- */
function fieldHTML({ name, label, type = "text", required = false, value = "", placeholder = "", attrs = "", options, full = false, hint = "" }) {
  const req = required ? "required" : "";
  const star = required ? ' <span class="req">*</span>' : "";
  let control;
  if (type === "select") {
    control = `<select class="select" id="f_${name}" name="${name}" ${req} ${attrs}>${options || ""}</select>`;
  } else if (type === "textarea") {
    control = `<textarea class="textarea" id="f_${name}" name="${name}" placeholder="${escapeHTML(placeholder)}" ${req} ${attrs}>${escapeHTML(value)}</textarea>`;
  } else {
    control = `<input class="input" id="f_${name}" name="${name}" type="${type}" value="${escapeHTML(value)}" placeholder="${escapeHTML(placeholder)}" ${req} ${attrs} />`;
  }
  return `<div class="field ${full ? "full" : ""}"><label for="f_${name}">${escapeHTML(label)}${star}</label>${control}${hint ? `<small class="room-hint">${hint}</small>` : ""}<small class="error-text"></small></div>`;
}


/* ---------- Pager ---------- */
function renderPager(el, total, page, perPage, onChange) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (total <= perPage) { el.innerHTML = ""; return; }
  const from = (page - 1) * perPage + 1, to = Math.min(total, page * perPage);
  el.innerHTML = `<span>Showing ${from}–${to} of ${total}</span>
    <div class="head-buttons">
      <button type="button" class="btn btn-ghost btn-sm" data-pg="prev" ${page <= 1 ? "disabled" : ""}>${icon("arrowLeft", "icon icon-sm")} Prev</button>
      <span class="pager-num">Page ${page} of ${pages}</span>
      <button type="button" class="btn btn-ghost btn-sm" data-pg="next" ${page >= pages ? "disabled" : ""}>Next ${icon("arrowRight", "icon icon-sm")}</button>
    </div>`;
  el.querySelector('[data-pg="prev"]').onclick = () => onChange(page - 1);
  el.querySelector('[data-pg="next"]').onclick = () => onChange(page + 1);
}

/* =====================================================
   Shared modal: Add / Edit room (Rooms, Room details)
   ===================================================== */
function roomModal(room, onSaved) {
  const editing = !!room;
  openModal({
    title: editing ? `Edit Room ${room.number}` : "Add room",
    subtitle: editing ? "Update room information and rental rate." : "Register a new room in the boarding house.",
    submitText: editing ? "Save changes" : "Add room",
    body: `<div class="form-grid">
      ${fieldHTML({ name: "number", label: "Room number", required: true, value: room?.number || "", placeholder: "e.g. 204", attrs: editing ? "readonly" : 'pattern="^[A-Za-z0-9-]{1,10}$" data-pattern-msg="Letters, numbers, or dash only."' })}
      ${fieldHTML({ name: "type", label: "Room type", type: "select", required: true, options: `<option value="Exclusive">Exclusive</option><option value="Shared">Shared</option>`, hint: "Exclusive or shared-room rental arrangement." })}
      ${fieldHTML({ name: "capacity", label: "Maximum occupancy", type: "number", required: true, value: room?.capacity || 1, attrs: 'min="1" max="12"' })}
      ${fieldHTML({ name: "rate", label: "Monthly rental rate per tenant (₱)", type: "number", required: true, value: room?.rate || "", attrs: 'min="1" step="0.01"' })}
      ${fieldHTML({ name: "floor", label: "Floor / location", value: room?.floor || "", placeholder: "e.g. 2nd Floor" })}
      ${fieldHTML({ name: "description", label: "Description", value: room?.description || "", placeholder: "e.g. With private CR" })}
    </div>
    <div class="note">${icon("info", "icon icon-sm")} Exclusive rooms are rented by one tenant only. Shared rooms are billed per tenant without bed assignments.</div>`,
    onOpen: (form) => {
      form.type.value = room?.type || "Exclusive";
      const sync = () => {
        if (form.type.value === "Exclusive") { form.capacity.value = 1; form.capacity.readOnly = true; }
        else { form.capacity.readOnly = false; if (+form.capacity.value < 2) form.capacity.value = 2; }
      };
      form.type.addEventListener("change", sync);
      if (!editing || room.type === "Exclusive") sync();
    },
    onSubmit: async (data) => {
      if (editing) await API.updateRoom(room.id, data);
      else await API.addRoom(data);
      showToast(editing ? "Room updated." : `Room ${data.number} added.`);
      if (onSaved) onSaved(); else loadRooms();
    },
  });
}

/* =====================================================
   Shared modal: Record cash payment (Billing, Bill details)
   ===================================================== */
function cashPaymentModal(bill, onSaved) {
  openModal({
    title: "Record cash payment",
    subtitle: `${bill.tenantName}, ${bill.type === "rent" ? "rent" : "utility"} for ${periodLabel(bill.period)}`,
    submitText: "Record payment",
    body: `<ul class="kv" style="margin-bottom:1rem">
        <li><span>Amount Due</span><span>${peso(bill.amount)}</span></li>
        <li><span>Paid</span><span>${peso(bill.paid)}</span></li>
        <li class="total"><span>Outstanding Balance</span><span>${peso(bill.balance)}</span></li>
      </ul>
      <div class="form-grid">
        ${fieldHTML({ name: "amount", label: "Amount received (₱)", type: "number", required: true, value: bill.balance, attrs: `min="0.01" max="${bill.balance}" step="0.01"` })}
        ${fieldHTML({ name: "date", label: "Date received", type: "date", required: true, value: todayISO(), attrs: `max="${todayISO()}"` })}
        ${fieldHTML({ name: "reference", label: "Official receipt no.", placeholder: "Optional" })}
        ${fieldHTML({ name: "remarks", label: "Remarks", placeholder: "Optional" })}
      </div>
      <div class="note">${icon("info", "icon icon-sm")} Cash payments are recorded as verified immediately. Partial payments are allowed; the balance is updated automatically.</div>`,
    onSubmit: async (data) => {
      await API.recordCashPayment({ ...data, billId: bill.id });
      showToast(`Cash payment of ${peso(data.amount)} recorded.`);
      if (onSaved) onSaved();
    },
  });
}

/* =====================================================
   Shared modal: Edit tenant (Tenants list, Tenant profile)
   ===================================================== */
function tenantEditModal(t, onSaved) {
  const em = t.emergencyContact || {};
  const phone = 'pattern="^(09|\\+639)\\d{2}\\s?\\d{3}\\s?\\d{4}$"';
  openModal({
    title: "Edit tenant information",
    subtitle: `${t.firstName} ${t.lastName}, username ${t.username}`,
    submitText: "Save changes",
    size: "lg",
    body: `<h4 class="modal-subhead" style="margin-top:0">${icon("user", "icon icon-sm")} Personal information</h4>
    <div class="form-grid">
      ${fieldHTML({ name: "firstName", label: "First name", required: true, value: t.firstName })}
      ${fieldHTML({ name: "lastName", label: "Last name", required: true, value: t.lastName })}
      ${fieldHTML({ name: "birthdate", label: "Date of birth", type: "date", value: t.birthdate || "", attrs: `max="${todayISO()}"` })}
      ${fieldHTML({ name: "sex", label: "Sex", type: "select", options: `<option value="">Select…</option><option>Female</option><option>Male</option>` })}
    </div>
    <h4 class="modal-subhead">${icon("phone", "icon icon-sm")} Contact information</h4>
    <div class="form-grid">
      ${fieldHTML({ name: "contact", label: "Mobile number", type: "tel", required: true, value: t.contact, attrs: phone })}
      ${fieldHTML({ name: "email", label: "Email address", type: "email", required: true, value: t.email })}
      ${fieldHTML({ name: "address", label: "Home address", value: t.address || "", full: true })}
    </div>
    <h4 class="modal-subhead">${icon("shield", "icon icon-sm")} Emergency contact</h4>
    <div class="form-grid three">
      ${fieldHTML({ name: "emName", label: "Full name", required: true, value: em.name || "" })}
      ${fieldHTML({ name: "emRelation", label: "Relationship", required: true, value: em.relationship || "" })}
      ${fieldHTML({ name: "emContact", label: "Mobile number", type: "tel", required: true, value: em.contact || "", attrs: phone })}
    </div>
    <h4 class="modal-subhead">${icon("lock", "icon icon-sm")} Account</h4>
    <div class="form-grid">
      ${fieldHTML({ name: "status", label: "Account status", type: "select", options: `<option value="active">Active, can log in</option><option value="inactive">Inactive, cannot log in</option>`, hint: t.moveOut ? "This tenant has moved out, so the account stays inactive." : "" })}
    </div>`,
    onOpen: (form) => {
      form.status.value = t.status;
      form.sex.value = t.sex || "";
      if (t.moveOut) form.status.disabled = true;
    },
    onSubmit: async (d) => {
      const data = {
        firstName: d.firstName, lastName: d.lastName, birthdate: d.birthdate, sex: d.sex,
        contact: d.contact, email: d.email, address: d.address,
        emergencyContact: { name: d.emName, relationship: d.emRelation, contact: d.emContact },
      };
      if (!t.moveOut) data.status = d.status;
      await API.updateTenant(t.id, data);
      showToast("Tenant information saved.");
      if (onSaved) onSaved();
    },
  });
}

/* =====================================================
   Admin layout: auth guard, sidebar, header tools
   Admin pages use:
     <body class="admin" data-page="tenants">
     <aside class="sidebar" id="sidebar"></aside>
     <main class="main"><div class="content">…</div></main>
   ===================================================== */
const ADMIN_NAV = [
  { key: "dashboard", label: "Dashboard", icon: "dashboard", href: "dashboard.html" },
  { key: "tenants", label: "Tenant Management", icon: "user", href: "tenants.html" },
  { key: "visitors", label: "Visitor Records", icon: "users", href: "visitors.html" },
  { key: "rooms", label: "Room Management", icon: "home", href: "rooms.html" },
  { key: "billing", label: "Billing and Payments", icon: "card", href: "billing.html" },
  { key: "agreements", label: "Rental Agreements and Deposits", icon: "file", href: "agreements.html" },
  { key: "requests", label: "Complaints and Maintenance Requests", icon: "wrench", href: "requests.html" },
  { key: "announcements", label: "Announcements and Notifications", icon: "bell", href: "announcements.html" },
  { key: "reports", label: "Reports", icon: "chart", href: "reports.html" },
];

const isAdminPage = () => document.body && document.body.classList.contains("admin");

// Role-based access: admin pages are for the Administrator/Owner only
if (isAdminPage()) {
  const user = Session.user;
  if (!Session.token || !user || user.role !== "admin") location.replace("login.html?role=admin");
}

function renderSidebar() {
  const sidebar = document.getElementById("sidebar");
  if (!sidebar) return;
  const current = document.body.dataset.page;
  const links = ADMIN_NAV.map((item) => {
    const on = item.key === current;
    return `<a href="${item.href}" class="${on ? "active" : ""}" ${on ? 'aria-current="page"' : ""}>${icon(item.icon)}<span>${item.label}</span></a>`;
  }).join("");

  sidebar.innerHTML = `
    <a href="dashboard.html" class="logo" aria-label="BoardEase dashboard">
      <img class="logo-mark" src="../assets/icons/logo.svg" alt="" width="40" height="33" />
      <span class="logo-text">Board<span>Ease</span></span>
    </a>
    <nav class="side-nav" aria-label="Main">${links}</nav>
    <div class="side-footer">
      <a href="logout.html" class="${current === "logout" ? "active" : ""}">${icon("logout")}<span>Log out</span></a>
    </div>`;

  const backdrop = document.createElement("div");
  backdrop.className = "sidebar-backdrop";
  sidebar.after(backdrop);
  backdrop.addEventListener("click", () => sidebar.classList.remove("open"));

  // Menu button for small screens, placed in the page header
  const headLeft = document.querySelector(".page-head-left");
  if (headLeft) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "menu-btn";
    btn.setAttribute("aria-label", "Open menu");
    btn.innerHTML = icon("menu");
    btn.addEventListener("click", () => sidebar.classList.add("open"));
    headLeft.prepend(btn);
  }
}

/* ---------- Dashboard header: notifications bell + admin avatar ---------- */
function renderHeaderTools() {
  const box = document.getElementById("headerTools");
  if (!box) return;
  const user = Session.user || { name: "Administrator" };
  box.innerHTML = `
    <div class="dropdown" data-dropdown>
      <button type="button" class="icon-btn round" data-dropdown-toggle aria-label="Notifications" aria-expanded="false">
        ${icon("bell")}<span class="count-dot hidden" id="attnCount"></span>
      </button>
      <div class="dropdown-menu attn-menu" id="attnMenu"><p class="menu-empty">Loading…</p></div>
    </div>
    <div class="dropdown" data-dropdown>
      <button type="button" class="avatar-btn" data-dropdown-toggle aria-label="Account" aria-expanded="false">
        <span class="avatar avatar-sm">${initials(user.name)}</span>
      </button>
      <div class="dropdown-menu">
        <div class="menu-head"><strong>${escapeHTML(user.name)}</strong><small>Administrator/Owner</small></div>
        <a href="logout.html" class="danger">${icon("logout", "icon icon-sm")} Log out</a>
      </div>
    </div>`;
  loadAttention();
}

// Items submitted by tenants that wait for the admin's review
async function loadAttention() {
  const menu = document.getElementById("attnMenu");
  const count = document.getElementById("attnCount");
  try {
    const [payments, requests] = await Promise.all([API.payments({ status: "pending" }), API.requests({ status: "Pending" })]);
    const total = payments.length + requests.length;
    count.textContent = total > 9 ? "9+" : total;
    count.classList.toggle("hidden", !total);
    const rows = [
      ...payments.slice(0, 4).map((p) => `<a href="payment-details.html?id=${p.id}">${icon("card", "icon icon-sm")}<span><strong>${escapeHTML(p.tenantName)}</strong> sent proof of a ${escapeHTML(p.method)} payment, ${peso(p.amount)}</span></a>`),
      ...requests.slice(0, 4).map((r) => `<a href="request-details.html?id=${r.id}">${icon("alert", "icon icon-sm")}<span><strong>${escapeHTML(r.tenantName)}</strong> submitted ${/^[aeiou]/i.test(r.category) ? "an" : "a"} ${escapeHTML(r.category.toLowerCase())} ${r.type === "Complaint" ? "complaint" : "request"}</span></a>`),
    ];
    menu.innerHTML =
      `<div class="menu-head"><strong>Notifications</strong><small>Submissions waiting for verification or review</small></div>` +
      (rows.length ? rows.join("") : `<p class="menu-empty">Nothing waiting for review.</p>`);
  } catch {
    menu.innerHTML = `<p class="menu-empty">Couldn't load notifications. Check your connection.</p>`;
  }
}

/* ---------- Generic dropdowns ([data-dropdown]) ---------- */
document.addEventListener("click", (e) => {
  const toggle = e.target.closest("[data-dropdown-toggle]");
  document.querySelectorAll("[data-dropdown].open").forEach((d) => {
    if (!toggle || !d.contains(toggle)) {
      d.classList.remove("open");
      const t = d.querySelector("[data-dropdown-toggle]");
      if (t) t.setAttribute("aria-expanded", "false");
    }
  });
  if (toggle) {
    const dd = toggle.closest("[data-dropdown]");
    const open = dd.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") document.querySelectorAll("[data-dropdown].open").forEach((d) => d.classList.remove("open"));
});

/* =====================================================
   Public pages (Home / Menu): mobile navigation
   ===================================================== */
function setupPublicNav() {
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // Home: the navigation sits over the photo and turns solid after scrolling
  const overNav = document.querySelector(".site-nav.on-photo");
  if (overNav) {
    const sync = () => overNav.classList.toggle("scrolled", window.scrollY > 40 || document.getElementById("siteLinks")?.classList.contains("open"));
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    document.getElementById("navToggle")?.addEventListener("click", () => setTimeout(sync));
  }

  const navToggle = document.getElementById("navToggle");
  const siteLinks = document.getElementById("siteLinks");
  if (navToggle && siteLinks) {
    navToggle.addEventListener("click", () => {
      const open = siteLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open);
    });
    siteLinks.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => siteLinks.classList.remove("open")));
  }
}

/* =====================================================
   PWA: service worker + connection status
   ===================================================== */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch((err) => console.warn("Service worker registration failed:", err));
  });
}
window.addEventListener("offline", () => showToast("You're offline. Reconnect to keep working.", "error"));
window.addEventListener("online", () => showToast("Back online."));

/* =====================================================
   Boot
   ===================================================== */
document.addEventListener("DOMContentLoaded", () => {
  if (isAdminPage()) {
    renderSidebar();
    renderHeaderTools();
  } else {
    setupPublicNav();
  }
  renderIcons();
});
