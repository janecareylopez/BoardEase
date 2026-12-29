// Tenant authentication calls.
//
// FOR NOW (frontend only): USE_MOCK = true. Everything runs in the browser with demo accounts,
// so the screens can be tested without the backend or database.
//
// WHEN THE BACKEND IS READY: set USE_MOCK = false and make the Express routes below.
// (USE_MOCK, API_BASE, request() and wait() are also used by tenant-service.js,
//  so load this file first on every page.)
// The pages don't need to change, they only call AuthService.
//
//   POST /api/auth/login          { username, password }  -> { access_token, role, must_change_password }
//   POST /api/auth/forgot-password { identifier }          -> { masked_email }
//   POST /api/auth/verify-code    { identifier, code }     -> { recovery_token }
//   POST /api/auth/reset-password { password } + "Authorization: Bearer <token>" -> { ok: true }
//   POST /api/auth/change-password { currentPassword, newPassword } + Bearer token -> { ok: true }
//
// Errors: respond with a 4xx status and { "error": "Message to show the tenant" }.

const USE_MOCK = true;
const API_BASE = 'http://localhost:5000/api';

const MESSAGES = {
  wrongLogin: 'Incorrect username or password. Please try again.',
  inactive: 'Your account is not active. Please contact the boarding house administrator.',
  notFound: "We couldn't find an account with that username or email.",
  badCode: 'Invalid or expired code. Please try again.',
  expired: 'Your session has expired. Please start again.',
  samePassword: 'Your new password must be different from your old password.',
  wrongCurrent: 'Your current password is incorrect.',
};

// ---------- Real backend ----------
async function request(path, { method = 'POST', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: method === 'GET' ? undefined : JSON.stringify(body || {}),
    });
  } catch {
    throw new Error('No internet connection. Please check your connection and try again.');
  }

  let data = {};
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

// ---------- Demo data (USE_MOCK = true) ----------
//   jdelacruz  / password123  -> goes straight to the dashboard
//   newtenant  / temp1234     -> first login, must set a new password
//   inactive   / password123  -> blocked account
//   Verification code for Forgot Password: 123456
const DEMO_CODE = '123456';
const DEMO_USERS_KEY = 'be_demo_users';
const DEMO_USERS = [
  { username: 'jdelacruz', email: 'jdelacruz@gmail.com', password: 'password123', role: 'tenant', status: 'active', mustChangePassword: false },
  { username: 'newtenant', email: 'newtenant@gmail.com', password: 'temp1234', role: 'tenant', status: 'active', mustChangePassword: true },
  { username: 'inactive', email: 'inactive@gmail.com', password: 'password123', role: 'tenant', status: 'inactive', mustChangePassword: false },
];

function demoUsers() {
  try { return JSON.parse(localStorage.getItem(DEMO_USERS_KEY)) || DEMO_USERS; } catch { return DEMO_USERS; }
}
function saveDemoUsers(users) {
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
}
function findDemoUser(users, identifier) {
  const value = String(identifier || '').trim().toLowerCase();
  return users.find((u) => u.username.toLowerCase() === value || u.email === value);
}
function wait(ms = 700) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// "jdelacruz@gmail.com" -> "jd•••••••@gmail.com"
function maskEmail(email) {
  const [name, domain] = email.split('@');
  return `${name.slice(0, 2)}${'•'.repeat(Math.max(name.length - 2, 3))}@${domain}`;
}

const AuthService = {
  async login(username, password) {
    if (!USE_MOCK) return request('/auth/login', { body: { username, password } });

    await wait();
    const user = findDemoUser(demoUsers(), username);
    if (!user || user.password !== password) throw new Error(MESSAGES.wrongLogin);
    if (user.status !== 'active') throw new Error(MESSAGES.inactive);
    return {
      access_token: `demo-session-${user.username}`,
      role: user.role,
      must_change_password: user.mustChangePassword,
    };
  },

  async sendResetCode(identifier) {
    if (!USE_MOCK) return request('/auth/forgot-password', { body: { identifier } });

    await wait();
    const user = findDemoUser(demoUsers(), identifier);
    if (!user) throw new Error(MESSAGES.notFound);
    console.info(`[BoardEase demo] Verification code: ${DEMO_CODE}`);
    return { masked_email: maskEmail(user.email) };
  },

  async verifyCode(identifier, code) {
    if (!USE_MOCK) return request('/auth/verify-code', { body: { identifier, code } });

    await wait();
    const user = findDemoUser(demoUsers(), identifier);
    if (!user || code !== DEMO_CODE) throw new Error(MESSAGES.badCode);
    return { recovery_token: `demo-recovery-${user.username}` };
  },

  async resetPassword(token, password) {
    if (!USE_MOCK) return request('/auth/reset-password', { body: { password }, token });

    await wait();
    const users = demoUsers();
    const username = String(token || '').replace(/^demo-(session|recovery)-/, '');
    const user = findDemoUser(users, username);
    if (!user) throw new Error(MESSAGES.expired);
    if (user.password === password) throw new Error(MESSAGES.samePassword);
    user.password = password;
    user.mustChangePassword = false;
    saveDemoUsers(users);
    return { ok: true };
  },

  async changePassword(token, currentPassword, newPassword) {
    if (!USE_MOCK) {
      return request('/auth/change-password', { body: { currentPassword, newPassword }, token });
    }

    await wait();
    const users = demoUsers();
    const username = String(token || '').replace(/^demo-(session|recovery)-/, '');
    const user = findDemoUser(users, username);
    if (!user) throw new Error(MESSAGES.expired);
    if (user.password !== currentPassword) throw new Error(MESSAGES.wrongCurrent);
    if (currentPassword === newPassword) throw new Error(MESSAGES.samePassword);
    user.password = newPassword;
    saveDemoUsers(users);
    return { ok: true };
  },
};
