// =====================================================
// BoardEase Service Worker (Home, Get started, Log in and admin pages)
// The tenant app has its own service worker in tenant/sw.js.
// Caches the app shell so the PWA is installable and loads fast.
// API requests always go to the network – BoardEase requires an
// internet connection for its core functions.
// =====================================================
const CACHE_NAME = "boardease-admin-v31";
const CORE = [
  "./",
  "index.html",
  "menu.html",
  "login.html",
  "manifest.json",
  "../css/admin.css",
  "../js/admin/api.js",
  "../js/admin/mock.js",
  "../js/admin/app.js",
  "../assets/icons/logo.svg",
  "../assets/icons/logo-light.svg",
  "../assets/icons/icon-192.png",
  "../assets/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Network first; cached copy only as a fallback (other pages are cached as you visit them)
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin || url.pathname.includes("/api/")) return;

  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return res;
      })
      .catch(() => caches.match(request, { ignoreSearch: true }))
  );
});
