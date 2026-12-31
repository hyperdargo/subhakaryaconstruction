// Lets the trip app open without internet. Data never goes through here.
const CACHE = 'skc-track-3';
const FILES = ['/crm/track/', '/crm/track/track.js', '/crm/track/logic.js', '/crm/track/manifest.webmanifest', '/crm/assets/app.css', '/crm/assets/install.js', '/crm/assets/anek-latin.woff2', '/favicon.svg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('skc-track-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const { pathname } = new URL(e.request.url);
  if (e.request.method !== 'GET' || !FILES.includes(pathname)) return;
  // Newest first; the saved copy when there is no connection or it is very slow.
  const saved = () => caches.match(pathname);
  const slow = new Promise((done) => { setTimeout(() => saved().then((r) => r && done(r)), 3000); });
  const fresh = fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(pathname, copy))); }
    return r;
  }).catch(saved);
  e.respondWith(Promise.race([fresh, slow]));
});
