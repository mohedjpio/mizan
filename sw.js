/* ميزان — service worker: web push delivery + click routing.
   No offline caching: the app is live data from Supabase, a stale cache would show wrong numbers. */

self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => { event.waitUntil(self.clients.claim()); });

/* local, on-device log of received pushes (last 20) — used for diagnostics */
function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('mizan-push-log', 1);
    req.onupgradeneeded = () => { req.result.createObjectStore('pushes', { autoIncrement: true }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function logPush(rec) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction('pushes', 'readwrite');
    const st = tx.objectStore('pushes');
    st.add(rec);
    st.count().onsuccess = (e) => {
      const n = e.target.result;
      if (n > 20) { const cur = st.openCursor(); cur.onsuccess = (ev) => { const c = ev.target.result; if (c) { st.delete(c.key); c.continue(); } }; }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  }));
}

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {
    try { data = { title: 'ميزان', body: event.data ? event.data.text() : '' }; } catch (e2) { data = {}; }
  }
  const title = data.title || 'ميزان';
  const body = data.body || '';
  const url = data.url || './';
  event.waitUntil((async () => {
    try { await logPush({ title, body, url, at: Date.now() }); } catch (e) {}
    try {
      await self.registration.showNotification(title, {
        body,
        icon: './icon-192.png',
        badge: './icon-32.png',
        lang: 'ar',
        dir: 'rtl',
        tag: data.tag || 'mizan',
        renotify: false,
        data: { url },
      });
    } catch (e) {}
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const url = data.url || './';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) {
        try { await c.focus(); if (c.navigate) { await c.navigate(url); } return; } catch (e) {}
      }
    }
    if (self.clients.openWindow) { await self.clients.openWindow(url); }
  })());
});
