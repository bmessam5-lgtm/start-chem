// start chem ERP - service worker
// Bump CACHE when you change index.html so phones pick up the new version.
const CACHE = 'startchem-erp-v3';
const SHELL = ['./', 'index.html', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png'];
const CDN_HOSTS = ['cdn.tailwindcss.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  // Never touch the cloud database / any other API: always live, never cached.
  if (!sameOrigin && !CDN_HOSTS.includes(url.hostname)) return;

  const store = (resp) => {
    if (resp && (resp.ok || resp.type === 'opaque')) {
      const copy = resp.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
    }
    return resp;
  };

  if (req.mode === 'navigate') {
    // Pages: network first (always newest version), cached copy when offline.
    e.respondWith(
      fetch(req).then(store).catch(() => caches.match(req).then(r => r || caches.match('index.html') || caches.match('./')))
    );
    return;
  }
  // Assets: cached copy instantly, refreshed in the background.
  e.respondWith(
    caches.match(req).then(cached => {
      const fresh = fetch(req).then(store).catch(() => cached);
      return cached || fresh;
    })
  );
});
