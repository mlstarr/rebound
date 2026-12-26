/* Rebound offline copy. The network always wins, so updates show up right away.
   The saved copy is only used when there is no connection, or it takes too long. */
const CACHE = 'rebound-1', WAIT = 5000;
const FILES = ['./', 'clues.txt', 'manifest.webmanifest', 'icon-192.png'];
const LIBS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('rebound-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin && u.href.startsWith(self.registration.scope)) e.respondWith(fresh(e.request, e.request.mode === 'navigate' ? './' : e.request.url.split('?')[0]));
  else if (LIBS.includes(u.hostname)) e.respondWith(saved(e.request));
});

async function fresh(req, key) { // network first
  const c = await caches.open(CACHE), old = await c.match(key);
  const net = fetch(req).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
  if (!old) return net;
  net.catch(() => {});
  return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(() => ok(old), WAIT))]);
}
async function saved(req) { // fonts and libraries never change at one address
  const c = await caches.open(CACHE), old = await c.match(req);
  if (old) return old;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') c.put(req, r.clone());
  return r;
}
