// ValkNet App service worker: offline shell (cache-first for static files, network-only for /api and Solana RPC).
const VERSION = '__VERSION__';
const SHELL = ['/', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png', '/fonts/runic.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open('valknet-' + VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('valknet-') && k !== 'valknet-' + VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return; // relay + RPC always go to the network
  const key = u.pathname === '/index.html' ? '/' : u.pathname;
  if (key === '/') { // network-first for the shell so updates arrive, cache fallback offline
    e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open('valknet-' + VERSION).then((ca) => ca.put('/', c)); return r; }).catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.match(key).then((hit) => hit || fetch(e.request)));
});
