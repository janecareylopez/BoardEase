// BoardEase tenant service worker.
// Network first, cached copy as fallback. API calls are never cached.
// Change CACHE (e.g. 'boardease-tenant-v2') when you want phones to drop old files.

const CACHE = 'boardease-tenant-v3';
const ASSETS = [
  './', 'manifest.json',
  'index.html', 'login.html', 'forgot-password.html', 'verify-code.html', 'reset-password.html', 'dashboard.html',
  'notifications.html', 'profile.html', 'edit-profile.html', 'change-password.html', 'room.html', 'contract.html', 'deposits.html', 'rental-bills.html', 'utility-bills.html',
  'billing-history.html', 'payment-history.html', 'submit-payment.html', 'payment-details.html', 'receipt.html', 'requests.html', 'announcements.html', 'announcement.html', 'support.html',
  '../css/tenant.css',
  '../js/tenant/common.js', '../js/tenant/auth-service.js', '../js/tenant/tenant-service.js', '../js/tenant/ui.js', '../js/tenant/layout.js',
  '../js/tenant/welcome.js', '../js/tenant/login.js', '../js/tenant/forgot-password.js', '../js/tenant/verify-code.js', '../js/tenant/reset-password.js',
  '../js/tenant/pages/dashboard.js', '../js/tenant/pages/notifications.js', '../js/tenant/pages/profile.js', '../js/tenant/pages/edit-profile.js', '../js/tenant/pages/change-password.js', '../js/tenant/pages/room.js', '../js/tenant/pages/contract.js',
  '../js/tenant/pages/deposits.js', '../js/tenant/pages/rental-bills.js', '../js/tenant/pages/utility-bills.js', '../js/tenant/pages/billing-history.js', '../js/tenant/pages/payment-history.js', '../js/tenant/pages/submit-payment.js', '../js/tenant/pages/payment-details.js', '../js/tenant/pages/receipt.js', '../js/tenant/pages/requests.js', '../js/tenant/pages/announcements.js', '../js/tenant/pages/announcement.js', '../js/tenant/pages/support.js',
  '../assets/icons/logo.svg', '../assets/icons/icon-192.png', '../assets/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
