// Bully-Manager Offline-Speicher. Bei jeder neuen Spielversion VERSION erhöhen.
const VERSION = 'v78-1';
const CACHE = 'bully-manager-' + VERSION;
const CORE = ['./', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('bully-manager-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Spielseite: erst online versuchen (neue Version), sonst aus dem Speicher.
  if (req.mode === 'navigate') {
    // Fehlerseiten (z. B. 404) nie speichern, dann lieber das gespeicherte Spiel starten.
    e.respondWith(fetch(req).then(res => {
      if (!res.ok) return caches.match('./index.html').then(hit => hit || res);
      const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // Alles andere (Icons, Schriften): aus dem Speicher, sonst laden und merken.
  if (url.origin === location.origin || url.hostname.endsWith('gstatic.com') || url.hostname.endsWith('googleapis.com')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
