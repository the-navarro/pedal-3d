/* Service worker: deixa o app instalável e abre mesmo com internet ruim. Rede primeiro, cache como reserva. */
const CACHE = 'pedal3d-v1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.hostname === 'script.google.com' || u.hostname.endsWith('googleusercontent.com')) return; // dados: sempre direto
  const heavy = u.hostname === 'cdn.jsdelivr.net'; // three.js: cache primeiro
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (heavy) { const hit = await c.match(r); if (hit) return hit; }
    try { const res = await fetch(r); if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }
    catch (err) { const hit = await c.match(r); if (hit) return hit; throw err; }
  })());
});
