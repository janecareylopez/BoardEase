// =====================================================
// BoardEase – API layer
// -----------------------------------------------------
// Frontend only for now: there is no backend yet.
// Every page asks for data through API.*, and js/mock.js answers
// with demo data saved in this browser (localStorage).
// =====================================================

/* ---------- Session ---------- */
const Session = {
  get token() { return localStorage.getItem("be_token"); },
  get user() {
    try { return JSON.parse(localStorage.getItem("be_user")) || null; } catch { return null; }
  },
  save(token, user) {
    localStorage.setItem("be_token", token);
    localStorage.setItem("be_user", JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem("be_token");
    localStorage.removeItem("be_user");
  },
};

/* ---------- Core request ---------- */
// Answered by the demo data in js/mock.js (no server calls).
async function apiRequest(path, { method = "GET", body } = {}) {
  return Mock.handle(path, method, body);
}

const qs = (o) => {
  const p = new URLSearchParams();
  Object.entries(o || {}).forEach(([k, v]) => v !== undefined && v !== "" && v !== null && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : "";
};

/* ---------- Endpoints used by the pages ---------- */
const API = {
  // Auth & dashboard
  login: (username, password) => apiRequest("/auth/login", { method: "POST", body: { username, password } }),
  dashboard: (period) => apiRequest(`/dashboard${qs({ period })}`),

  // Tenants
  tenants: (status = "active") => apiRequest(`/tenants${qs({ status })}`),
  tenant: (id) => apiRequest(`/tenants/${id}`),
  registerTenant: (data) => apiRequest("/tenants", { method: "POST", body: data }),
  updateTenant: (id, data) => apiRequest(`/tenants/${id}`, { method: "PUT", body: data }),
  deleteTenant: (id) => apiRequest(`/tenants/${id}`, { method: "DELETE" }),
  tenantProfile: (id) => apiRequest(`/tenants/${id}/profile`),

  // Rooms
  rooms: () => apiRequest("/rooms"),
  room: (id) => apiRequest(`/rooms/${id}`),
  addRoom: (data) => apiRequest("/rooms", { method: "POST", body: data }),
  updateRoom: (id, data) => apiRequest(`/rooms/${id}`, { method: "PUT", body: data }),
  moveOut: (roomId, data) => apiRequest(`/rooms/${roomId}/move-out`, { method: "POST", body: data }),

  // Visitors
  visitors: () => apiRequest("/visitors"),
  visitor: (id) => apiRequest(`/visitors/${id}`),
  addVisitor: (data) => apiRequest("/visitors", { method: "POST", body: data }),
  updateVisitor: (id, data) => apiRequest(`/visitors/${id}`, { method: "PUT", body: data }),

  // Billing
  bills: (filters) => apiRequest(`/bills${qs(filters)}`),
  bill: (id) => apiRequest(`/bills/${id}`),
  generateBills: (data) => apiRequest("/bills/generate", { method: "POST", body: data }),
  addCharge: (id, data) => apiRequest(`/bills/${id}/charges`, { method: "POST", body: data }),
  readings: (filters) => apiRequest(`/readings${qs(filters)}`),
  reading: (id) => apiRequest(`/readings/${id}`),
  recordConsumption: (data) => apiRequest("/readings", { method: "POST", body: data }),

  // Payments
  payments: (filters) => apiRequest(`/payments${qs(filters)}`),
  payment: (id) => apiRequest(`/payments/${id}`),
  recordCashPayment: (data) => apiRequest("/payments", { method: "POST", body: data }),
  verifyPayment: (id, data) => apiRequest(`/payments/${id}/verify`, { method: "POST", body: data }),

  // Agreements & deposits
  agreements: () => apiRequest("/agreements"),
  agreement: (id) => apiRequest(`/agreements/${id}`),
  addAgreement: (data) => apiRequest("/agreements", { method: "POST", body: data }),
  updateAgreement: (id, data) => apiRequest(`/agreements/${id}`, { method: "PUT", body: data }),
  deleteAgreement: (id) => apiRequest(`/agreements/${id}`, { method: "DELETE" }),
  deposits: () => apiRequest("/deposits"),
  deposit: (id) => apiRequest(`/deposits/${id}`),
  updateDeposit: (id, data) => apiRequest(`/deposits/${id}`, { method: "PUT", body: data }),
  addDeduction: (id, data) => apiRequest(`/deposits/${id}/deductions`, { method: "POST", body: data }),

  // Requests, announcements, reports
  requests: (filters) => apiRequest(`/requests${qs(filters)}`),
  request: (id) => apiRequest(`/requests/${id}`),
  updateRequest: (id, data) => apiRequest(`/requests/${id}`, { method: "PUT", body: data }),
  announcements: () => apiRequest("/announcements"),
  announcement: (id) => apiRequest(`/announcements/${id}`),
  addAnnouncement: (data) => apiRequest("/announcements", { method: "POST", body: data }),
  updateAnnouncement: (id, data) => apiRequest(`/announcements/${id}`, { method: "PUT", body: data }),
  deleteAnnouncement: (id) => apiRequest(`/announcements/${id}`, { method: "DELETE" }),
  notifications: (filters) => apiRequest(`/notifications${qs(filters)}`),
  reportOverview: (period) => apiRequest(`/reports/overview${qs({ period })}`),
  report: (type, filters = {}) => apiRequest(`/reports${qs({ type, ...filters })}`),
};

/* =====================================================
   Date helpers (shared)
   ===================================================== */
function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function todayISO() { return isoDate(new Date()); }
function currentPeriod() { return todayISO().slice(0, 7); }
function addDays(iso, n) { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return isoDate(d); }
function addMonths(iso, n) { const d = new Date(iso + "T00:00:00"); d.setMonth(d.getMonth() + n); return isoDate(d); }
function periodRange(period) {
  const [y, m] = period.split("-").map(Number);
  const start = `${period}-01`;
  const end = isoDate(new Date(y, m, 0));
  return { start, end, days: new Date(y, m, 0).getDate() };
}
function daysBetween(a, b) { // inclusive
  return Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000) + 1;
}
function periodLabel(period) {
  if (!period) return "—";
  const [y, m] = period.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-PH", { month: "long", year: "numeric" });
}
