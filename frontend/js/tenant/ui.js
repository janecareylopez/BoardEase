// UI helpers shared by the tenant pages: icons, formatting, badges, image handling.

// ---------- Icons (24x24 line icons) ----------
const ICON_PATHS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  bell: '<path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 003.4 0"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',
  bed: '<path d="M3 18V7M21 18v-5a3 3 0 00-3-3H9v5"/><path d="M3 14h18"/><circle cx="6.5" cy="11" r="1.5"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  wallet: '<path d="M4 7a2 2 0 012-2h11v4"/><path d="M4 7v11a2 2 0 002 2h14V9H6a2 2 0 01-2-2z"/><path d="M16 14h2"/>',
  doc: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  megaphone: '<path d="M3 11v2a1 1 0 001 1h2l5 4V6L6 10H4a1 1 0 00-1 1z"/><path d="M15 8a5 5 0 010 8"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 2.9-6 6.5-6s6.5 2.5 6.5 6"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14c2 .8 3.5 2.8 3.5 6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 7l9 6 9-6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/>',
  logout: '<path d="M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h4"/><path d="M14 16l4-4-4-4M18 12H9"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.5-1.5 1-1.5 2M12 16.5h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5L5 20"/>',
  qr: '<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3"/><rect x="8" y="8" width="3" height="3"/><rect x="13" y="8" width="3" height="3"/><rect x="8" y="13" width="3" height="3"/><path d="M13 13h3v3"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
};

function icon(name, size = 20, stroke = 1.8) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
}

// ---------- Text & numbers ----------
// Escapes text before putting it in HTML (always use for text typed by users).
function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function peso(amount) {
  return `₱${Number(amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function toDate(value) {
  if (value instanceof Date) return value;
  // "2026-12-22" -> local date (not UTC)
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(value);
}
const fmtShort = (v) => toDate(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });                    // Dec 22
const fmtDate = (v) => toDate(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });    // Dec 22, 2026
const fmtLong = (v) => toDate(v).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });     // December 22, 2026
const fmtTime = (v) => toDate(v).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });                 // 8:15 PM
function fmtPeriod(period, short = false) {                                                                           // November 2026 / Nov 2026
  const [y, m] = period.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: short ? 'short' : 'long', year: 'numeric' });
}
function monthName(period) {
  const [y, m] = period.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long' });
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
// "Today, 8:00 AM" / "Yesterday, 4:15 PM" / "Dec 14, 10:20 AM"
function fmtRelative(value) {
  const d = toDate(value);
  const today = new Date();
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
  if (isSameDay(d, today)) return `Today, ${fmtTime(d)}`;
  if (isSameDay(d, yesterday)) return `Yesterday, ${fmtTime(d)}`;
  return `${fmtShort(d)}, ${fmtTime(d)}`;
}

// "Juan Dela Cruz" -> "JD"
function initials(name) {
  return String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

function billLabel(bill) {
  return `${bill.type === 'utility' ? 'Utility' : 'Rental'} bill`;
}
function billPage(bill) {
  return `${bill.type === 'utility' ? 'utility-bills' : 'rental-bills'}.html?id=${encodeURIComponent(bill.id)}`;
}
function methodLabel(method) {
  return { cash: 'Cash', gcash: 'GCash', bank: 'Bank transfer' }[method] || method;
}

// ---------- Badges ----------
const STATUS = {
  active: ['Active', 'ok dot'],
  paid: ['Paid', 'ok'],
  verified: ['Verified', 'ok'],
  resolved: ['Resolved', 'ok'],
  unpaid: ['Unpaid', 'warn'],
  pending: ['Pending', 'warn'],
  in_progress: ['In progress', 'warn'],
  inactive: ['Inactive', 'muted'],
};
function badge(status, text) {
  const [label, cls] = STATUS[status] || [status, 'muted'];
  return `<span class="badge ${cls}">${esc(text || label)}</span>`;
}

// ---------- URL ----------
function param(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// ---------- Images ----------
// Shrinks a photo so it can be saved in the demo (and uploads faster later).
function readImage(file, maxSize = 900) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('This file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function checkImageFile(file) {
  if (!file) return 'Please choose an image.';
  if (!['image/jpeg', 'image/png'].includes(file.type)) return 'Please upload a JPG or PNG image.';
  if (file.size > 5 * 1024 * 1024) return 'Image is too large. Maximum size is 5 MB.';
  return '';
}

// Full-screen image preview.
function openViewer(src, caption) {
  const el = document.createElement('div');
  el.className = 'viewer';
  el.setAttribute('role', 'dialog');
  el.innerHTML = `
    ${src ? `<img src="${src}" alt="">` : ''}
    <p>${esc(caption || '')}</p>
    <button class="btn btn-secondary" type="button">Close</button>`;
  const close = () => el.remove();
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('button')) close(); });
  document.body.appendChild(el);
}

// ---------- Bills ----------
// Main button for a bill: pay it, see the pending payment, or see the verified payment.
function billPrimaryAction(bill, payLabel = 'Choose payment method') {
  if (bill.pendingPaymentId) {
    return `<a class="btn btn-primary" href="payment-details.html?id=${encodeURIComponent(bill.pendingPaymentId)}">View pending payment</a>`;
  }
  if (bill.balance > 0) {
    return `<a class="btn btn-primary" href="submit-payment.html?bill=${encodeURIComponent(bill.id)}">${payLabel}</a>`;
  }
  if (bill.lastPaymentId) {
    return `<a class="btn btn-primary" href="payment-details.html?id=${encodeURIComponent(bill.lastPaymentId)}">View payment details</a>`;
  }
  return '';
}

function billStatusBadge(bill) {
  if (bill.status === 'pending') return '<span class="badge warn">Pending</span>';
  return badge(bill.status);
}

// Bill status on the maroon hero card.
function heroBillBadge(bill) {
  const text = { unpaid: 'Unpaid', pending: 'Pending verification', paid: 'Paid' }[bill.status];
  const style = bill.status === 'paid' ? 'background:#E4ECE3;color:#4F7552' : 'background:#F6E2C8;color:#8A5527';
  return `<span class="badge" style="${style};font-size:14px;padding:7px 14px">${text}</span>`;
}

// Picks ?id=... from the list, or the newest bill.
function pickBill(bills) {
  const wanted = param('id');
  const sorted = bills.slice().sort((a, b) => b.period.localeCompare(a.period));
  return sorted.find((b) => b.id === wanted) || sorted[0] || null;
}
