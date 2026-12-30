// Website only: keeps a copy of the app so it also opens without internet. Notes are not touched here.
// Newest version first; the saved copy is used when the network is missing or slower than 3 seconds.
const CACHE = 'uomega-calendar-10', FILES = ['./', 'index.html', 'css/app.css', 'fonts/looking-glass.ttf', 'js/font.js', 'js/engine.js', 'js/sky.js', 'js/steam-backs.js', 'js/steam.js', 'js/gears.js', 'js/blooms.js', 'js/nature.js', 'js/higanbana.js', 'js/mosaic.js', 'js/tail.js', 'js/store.js', 'js/editor.js', 'js/sync.js', 'js/lock.js', 'js/app.js', 'sky.webp', 'leaves.webp', 'soon/pinhole-wide.webp', 'soon/pinhole-tall.webp', 'soon/leaves-wide.webp', 'soon/leaves-tall.webp', 'soon/below-wide.webp', 'soon/below-tall.webp', 'soon/thread-wide.webp', 'soon/thread-tall.webp', 'soon/torn-wide.webp', 'soon/torn-tall.webp', 'soon/plates-wide.webp', 'soon/plates-tall.webp', 'soon/shore-wide.webp', 'soon/shore-tall.webp', 'soon/mosaic-wide.webp', 'soon/mosaic-tall.webp', 'icon.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('uomega-calendar-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  const fresh = fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; });
  e.respondWith(Promise.race([fresh, new Promise(r => setTimeout(r, 3000))]).then(r => r || saved().then(s => s || fresh), () => saved().then(s => s || Response.error())));
});
