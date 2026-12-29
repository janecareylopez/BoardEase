// Tenant data: profile, room, contract, bills, payments, notifications, announcements, requests.
//
// FOR NOW (frontend only): uses the demo data below. Changes (submitted payments, requests,
// read notifications…) are saved in the browser so every button can be tested.
//
// WHEN THE BACKEND IS READY: set USE_MOCK = false in auth-service.js and build these routes.
// Every function below shows the route it will call. The pages don't need to change.
//
// Needs auth-service.js loaded first (USE_MOCK, request(), wait()).

const TENANT_DEMO_KEY = 'be_tenant_demo';

// ---------- Demo data ----------
const TENANT_SEED = {
  profile: {
    fullName: 'Juan Dela Cruz',
    username: 'jdelacruz',
    email: 'juan.delacruz@example.com',
    contact: '0917 000 0204',
    status: 'active',
    emergencyName: 'Maria Dela Cruz',
    emergencyContact: '0918 000 0204',
  },
  admin: {
    name: 'Administrator/Owner',
    phone: '0917 000 0000',
    email: 'admin@boardease.example',
    paymentNote: 'GCash · BoardEase Boarding House',
  },
  room: {
    number: '204',
    type: 'Shared',
    typeLabel: 'Shared room',
    monthlyRent: 3500,
    capacity: 2,
    occupants: 2,
    assignmentStatus: 'active',
    moveIn: '2026-08-01',
    moveOut: null,
  },
  contract: {
    number: 'AG-2026-0204',
    status: 'active',
    start: '2026-08-01',
    end: '2027-01-31',
    durationMonths: 6,
    monthlyRate: 3500,
    file: {
      name: 'Rental Agreement.pdf',
      uploadedBy: 'administrator',
      uploadedOn: '2026-08-01',
      url: '../assets/docs/sample-rental-agreement.pdf',
    },
  },
  deposits: {
    advance: 3500,
    security: 3500,
    deductions: [
      { label: 'Replacement key', amount: 300, date: '2026-12-10', by: 'Administrator' },
    ],
  },
  bills: [
    { id: 'R-2026-12', type: 'rental', period: '2026-12', amount: 3500, due: '2026-12-22' },
    { id: 'U-2026-11', type: 'utility', period: '2026-11', amount: 475, due: '2026-12-22',
      utility: {
        electricity: { previous: 1240, current: 1290, rate: 12 },
        water: { previous: 150, current: 160, rate: 35 },
        tenantDays: 30, totalTenantDays: 60,
        supportingFile: '../assets/docs/sample-meter-reading.pdf',
      } },
    { id: 'R-2026-11', type: 'rental', period: '2026-11', amount: 3500, due: '2026-11-22' },
    { id: 'U-2026-10', type: 'utility', period: '2026-10', amount: 460, due: '2026-11-22',
      utility: {
        electricity: { previous: 1175, current: 1240, rate: 12 },
        water: { previous: 146, current: 150, rate: 35 },
        tenantDays: 31, totalTenantDays: 62,
        supportingFile: '../assets/docs/sample-meter-reading.pdf',
      } },
  ],
  payments: [
    { id: 'PAY-2026-0204', billId: 'R-2026-11', method: 'cash', amount: 3500, reference: 'PAY-2026-0204',
      submitted: '2026-12-14T10:20:00', status: 'verified', verifiedOn: '2026-12-14T10:20:00' },
    { id: 'PAY-2026-0198', billId: 'U-2026-10', method: 'cash', amount: 460, reference: 'PAY-2026-0198',
      submitted: '2026-11-22T09:00:00', status: 'verified', verifiedOn: '2026-11-22T09:00:00' },
  ],
  notifications: [
    { id: 'n1', icon: 'clock', title: 'Rent payment reminder', body: 'Your ₱3,500 rent is due on Dec 22. Please settle your balance on or before the due date.', time: '2026-12-19T08:00:00', read: false, link: 'rental-bills.html' },
    { id: 'n2', icon: 'bolt', title: 'Utility bill generated', body: 'Your November utility share of ₱475.00 is now available.', time: '2026-12-19T07:30:00', read: false, link: 'utility-bills.html' },
    { id: 'n3', icon: 'megaphone', title: 'Water supply advisory', body: 'Water service may be interrupted on Dec 19 due to scheduled maintenance.', time: '2026-12-18T16:15:00', read: true, link: 'announcement.html?id=a1' },
    { id: 'n4', icon: 'checkCircle', title: 'Payment verified', body: 'Your November rent payment of ₱3,500.00 has been verified.', time: '2026-12-14T10:20:00', read: true, link: 'payment-details.html?id=PAY-2026-0204' },
    { id: 'n5', icon: 'wrench', title: 'Request status updated', body: 'Your reported leaking faucet is now In Progress.', time: '2026-12-12T14:10:00', read: true, link: 'requests.html' },
    { id: 'n6', icon: 'doc', title: 'Rental agreement reminder', body: 'Your rental agreement ends on January 31, 2027.', time: '2026-12-10T09:00:00', read: true, link: 'contract.html' },
  ],
  announcements: [
    { id: 'a1', icon: 'megaphone', title: 'Water supply advisory', summary: 'Scheduled water service maintenance on Dec 19.',
      body: ['Dear tenants,', 'Water service may be interrupted on December 19 due to scheduled maintenance.', 'Please prepare water in advance for your needs and keep faucets closed when not in use.', 'Thank you for your cooperation.'],
      postedBy: 'Administrator', posted: '2026-12-18T16:15:00' },
    { id: 'a2', icon: 'calendar', title: 'Holiday office hours', summary: 'Check the updated administrator office schedule.',
      body: ['Dear tenants,', 'The administrator office will be open from 9:00 AM to 3:00 PM from December 24 to January 1.', 'For urgent concerns, please submit a request in the app.', 'Happy holidays!'],
      postedBy: 'Administrator', posted: '2026-12-15T10:00:00' },
    { id: 'a3', icon: 'home', title: 'Common area reminder', summary: 'Keep shared spaces clean and organized.',
      body: ['Dear tenants,', 'Please keep the kitchen, hallway and other shared spaces clean and organized after use.', 'Thank you for helping keep our boarding house a pleasant place to stay.'],
      postedBy: 'Administrator', posted: '2026-12-10T09:00:00' },
  ],
  requests: [
    { id: 'REQ-0001', category: 'Plumbing', title: 'Leaking faucet', description: 'The bathroom faucet keeps dripping even when fully closed.',
      submitted: '2026-12-12T13:00:00', status: 'in_progress', note: 'Awaiting administrator follow-up.' },
  ],
  profileRequest: null,
};

const REQUEST_CATEGORIES = [
  'Maintenance / repair', 'Plumbing', 'Electrical', 'Furniture & fixtures',
  'Cleanliness', 'Noise or neighbor concern', 'Security', 'Other',
];

// ---------- Demo storage ----------
function tenantState() {
  try {
    const saved = JSON.parse(localStorage.getItem(TENANT_DEMO_KEY));
    if (saved) return saved;
  } catch { /* fall through */ }
  return JSON.parse(JSON.stringify(TENANT_SEED));
}
function saveTenantState(state) {
  try {
    localStorage.setItem(TENANT_DEMO_KEY, JSON.stringify(state));
  } catch {
    throw new Error('Not enough space to save this. Try a smaller image.');
  }
}
function quick() { return wait(250); }
function sessionToken() { const s = getSession(); return s && s.access_token; }

// Adds balance and status to a bill, based on its verified/pending payments.
function withBillStatus(bill, payments) {
  const own = payments.filter((p) => p.billId === bill.id);
  const paid = own.filter((p) => p.status === 'verified').reduce((sum, p) => sum + p.amount, 0);
  const pending = own.find((p) => p.status === 'pending') || null;
  const balance = Math.max(bill.amount - paid, 0);
  let status = balance === 0 ? 'paid' : 'unpaid';
  if (balance > 0 && pending) status = 'pending';

  const result = { ...bill, paid, balance, status, pendingPaymentId: pending ? pending.id : null };
  const lastVerified = own.filter((p) => p.status === 'verified').pop();
  result.lastPaymentId = lastVerified ? lastVerified.id : null;

  if (bill.utility) {
    const u = bill.utility;
    const elecUse = u.electricity.current - u.electricity.previous;
    const waterUse = u.water.current - u.water.previous;
    const elecTotal = elecUse * u.electricity.rate;
    const waterTotal = waterUse * u.water.rate;
    const share = u.tenantDays / u.totalTenantDays;
    result.breakdown = {
      elecUse, waterUse, elecTotal, waterTotal,
      roomTotal: elecTotal + waterTotal,
      sharePct: Math.round(share * 100),
      elecShare: Math.round(elecTotal * share * 100) / 100,
      waterShare: Math.round(waterTotal * share * 100) / 100,
    };
  }
  return result;
}

function withPaymentInfo(payment, state) {
  const bill = state.bills.find((b) => b.id === payment.billId);
  return { ...payment, bill: bill ? withBillStatus(bill, state.payments) : null, room: state.room.number };
}

// ---------- Service ----------
const TenantService = {
  // GET /api/tenant/profile
  async getProfile() {
    if (!USE_MOCK) return request('/tenant/profile', { method: 'GET', token: sessionToken() });
    await quick();
    const s = tenantState();
    return { ...s.profile, room: s.room.number, roomType: s.room.typeLabel, moveIn: s.room.moveIn, pendingUpdate: s.profileRequest };
  },

  // POST /api/tenant/profile-update-requests { fullName, email, contact, emergencyName, emergencyContact }
  async requestProfileUpdate(changes) {
    if (!USE_MOCK) return request('/tenant/profile-update-requests', { body: changes, token: sessionToken() });
    await wait();
    const s = tenantState();
    s.profileRequest = { ...changes, submitted: new Date().toISOString(), status: 'pending' };
    saveTenantState(s);
    return { ok: true };
  },

  // GET /api/tenant/admin-contact
  async getAdminContact() {
    if (!USE_MOCK) return request('/tenant/admin-contact', { method: 'GET', token: sessionToken() });
    await quick();
    return tenantState().admin;
  },

  // GET /api/tenant/room
  async getRoom() {
    if (!USE_MOCK) return request('/tenant/room', { method: 'GET', token: sessionToken() });
    await quick();
    return tenantState().room;
  },

  // GET /api/tenant/contract
  async getContract() {
    if (!USE_MOCK) return request('/tenant/contract', { method: 'GET', token: sessionToken() });
    await quick();
    const s = tenantState();
    return { ...s.contract, room: s.room };
  },

  // GET /api/tenant/deposits
  async getDeposits() {
    if (!USE_MOCK) return request('/tenant/deposits', { method: 'GET', token: sessionToken() });
    await quick();
    const s = tenantState();
    const d = s.deposits;
    const totalDeductions = d.deductions.reduce((sum, x) => sum + x.amount, 0);
    return { ...d, room: s.room.number, total: d.advance + d.security, totalDeductions, remaining: d.security - totalDeductions };
  },

  // GET /api/tenant/bills?type=rental|utility
  async getBills(type) {
    if (!USE_MOCK) return request(`/tenant/bills${type ? `?type=${type}` : ''}`, { method: 'GET', token: sessionToken() });
    await quick();
    const s = tenantState();
    return s.bills.filter((b) => !type || b.type === type).map((b) => withBillStatus(b, s.payments));
  },

  // GET /api/tenant/bills/:id
  async getBill(id) {
    if (!USE_MOCK) return request(`/tenant/bills/${encodeURIComponent(id)}`, { method: 'GET', token: sessionToken() });
    await quick();
    const s = tenantState();
    const bill = s.bills.find((b) => b.id === id);
    if (!bill) throw new Error('Bill not found.');
    return { ...withBillStatus(bill, s.payments), room: s.room };
  },

  // GET /api/tenant/summary  (dashboard numbers)
  async getSummary() {
    if (!USE_MOCK) return request('/tenant/summary', { method: 'GET', token: sessionToken() });
    await quick();
    const s = tenantState();
    const bills = s.bills.map((b) => withBillStatus(b, s.payments));
    const sumFor = (type) => {
      const open = bills.filter((b) => b.type === type && b.balance > 0).sort((a, b) => a.due.localeCompare(b.due));
      return { balance: open.reduce((sum, b) => sum + b.balance, 0), due: open.length ? open[0].due : null };
    };
    return {
      profile: s.profile,
      room: s.room,
      contract: s.contract,
      rental: sumFor('rental'),
      utility: sumFor('utility'),
      openRequests: s.requests.filter((r) => r.status !== 'resolved').length,
      latestRequest: s.requests[0] || null,
    };
  },

  // GET /api/tenant/payments?type=rental|utility
  async getPayments(type) {
    if (!USE_MOCK) return request(`/tenant/payments${type ? `?type=${type}` : ''}`, { method: 'GET', token: sessionToken() });
    await quick();
    const s = tenantState();
    return s.payments
      .map((p) => withPaymentInfo(p, s))
      .filter((p) => !type || (p.bill && p.bill.type === type))
      .sort((a, b) => b.submitted.localeCompare(a.submitted));
  },

  // GET /api/tenant/payments/:id
  async getPayment(id) {
    if (!USE_MOCK) return request(`/tenant/payments/${encodeURIComponent(id)}`, { method: 'GET', token: sessionToken() });
    await quick();
    const s = tenantState();
    const payment = s.payments.find((p) => p.id === id);
    if (!payment) throw new Error('Payment not found.');
    return { ...withPaymentInfo(payment, s), tenantName: s.profile.fullName };
  },

  // POST /api/tenant/payments  (multipart: billId, amount, reference, proof image)
  async submitPayment({ billId, amount, reference, proofName, proofImage }) {
    if (!USE_MOCK) {
      return request('/tenant/payments', { body: { billId, amount, reference, proofName, proofImage }, token: sessionToken() });
    }
    await wait();
    const s = tenantState();
    const bill = s.bills.find((b) => b.id === billId);
    if (!bill) throw new Error('Please select a bill.');
    const info = withBillStatus(bill, s.payments);
    if (info.pendingPaymentId) throw new Error('You already have a payment waiting for verification for this bill.');
    if (amount > info.balance) throw new Error('Amount paid cannot be more than the outstanding amount.');

    const id = `PAY-${new Date().getFullYear()}-${String(s.payments.length + 205).padStart(4, '0')}`;
    s.payments.push({
      id, billId, method: 'gcash', amount, reference,
      submitted: new Date().toISOString(), status: 'pending', proofName, proofImage,
    });
    saveTenantState(s);
    return { id };
  },

  // DEMO ONLY – in the real system the Administrator verifies payments on the admin side.
  async demoVerifyPayment(id) {
    await wait();
    const s = tenantState();
    const p = s.payments.find((x) => x.id === id);
    if (!p) throw new Error('Payment not found.');
    const bill = s.bills.find((b) => b.id === p.billId);
    const seq = s.payments.filter((x) => x.receipt).length + 1;
    p.status = 'verified';
    p.verifiedOn = new Date().toISOString();
    p.receipt = { number: `RCPT-${new Date().getFullYear()}-${s.room.number}-${String(seq).padStart(3, '0')}`, issued: p.verifiedOn };
    const kind = bill.type === 'utility' ? 'utility' : 'rent';
    s.notifications.unshift({
      id: `n${Date.now()}`, icon: 'checkCircle', title: 'Payment verified',
      body: `Your ${peso(p.amount)} ${kind} payment has been verified by the administrator. Your payment receipt is now available.`,
      time: p.verifiedOn, read: false, link: `payment-details.html?id=${p.id}`, cta: 'View payment details and receipt',
    });
    saveTenantState(s);
    return { ok: true };
  },

  // GET /api/tenant/notifications
  async getNotifications() {
    if (!USE_MOCK) return request('/tenant/notifications', { method: 'GET', token: sessionToken() });
    await quick();
    return tenantState().notifications.slice().sort((a, b) => b.time.localeCompare(a.time));
  },

  // Unread count for the bell dot (no delay so the header shows it right away).
  unreadCountSync() {
    if (!USE_MOCK) return 0;
    return tenantState().notifications.filter((n) => !n.read).length;
  },

  // POST /api/tenant/notifications/:id/read
  async markNotificationRead(id) {
    if (!USE_MOCK) return request(`/tenant/notifications/${encodeURIComponent(id)}/read`, { token: sessionToken() });
    const s = tenantState();
    const n = s.notifications.find((x) => x.id === id);
    if (n) n.read = true;
    saveTenantState(s);
    return { ok: true };
  },

  // POST /api/tenant/notifications/read-all
  async markAllNotificationsRead() {
    if (!USE_MOCK) return request('/tenant/notifications/read-all', { token: sessionToken() });
    const s = tenantState();
    s.notifications.forEach((n) => { n.read = true; });
    saveTenantState(s);
    return { ok: true };
  },

  // GET /api/tenant/announcements
  async getAnnouncements() {
    if (!USE_MOCK) return request('/tenant/announcements', { method: 'GET', token: sessionToken() });
    await quick();
    return tenantState().announcements.slice().sort((a, b) => b.posted.localeCompare(a.posted));
  },

  // GET /api/tenant/announcements/:id
  async getAnnouncement(id) {
    if (!USE_MOCK) return request(`/tenant/announcements/${encodeURIComponent(id)}`, { method: 'GET', token: sessionToken() });
    await quick();
    const a = tenantState().announcements.find((x) => x.id === id);
    if (!a) throw new Error('Announcement not found.');
    return a;
  },

  // GET /api/tenant/requests
  async getRequests() {
    if (!USE_MOCK) return request('/tenant/requests', { method: 'GET', token: sessionToken() });
    await quick();
    const s = tenantState();
    return s.requests.slice().sort((a, b) => b.submitted.localeCompare(a.submitted)).map((r) => ({ ...r, room: s.room.number }));
  },

  // POST /api/tenant/requests  (multipart: category, title, description, image)
  async submitRequest({ category, title, description, imageName, image }) {
    if (!USE_MOCK) return request('/tenant/requests', { body: { category, title, description, imageName, image }, token: sessionToken() });
    await wait();
    const s = tenantState();
    s.requests.push({
      id: `REQ-${String(s.requests.length + 1).padStart(4, '0')}`,
      category, title, description, imageName, image,
      submitted: new Date().toISOString(), status: 'pending', note: 'Waiting for administrator review.',
    });
    saveTenantState(s);
    return { ok: true };
  },
};
