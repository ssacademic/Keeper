/* keeper service worker — v9 */
const CACHE = 'keeper-v10';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
/* network-first for navigations (so updates ship immediately), cache as offline fallback */
self.addEventListener('fetch', (e) => {
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
    );
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});

/* ---- tiny IndexedDB (shared contract with the page: db "keeper-idb", store "kv") ---- */
function idb() {
  return new Promise((res, rej) => {
    const req = indexedDB.open('keeper-idb', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
async function kvGet(key) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction('kv', 'readonly').objectStore('kv').get(key);
    tx.onsuccess = () => res(tx.result ?? null);
    tx.onerror = () => rej(tx.error);
  });
}
async function kvSet(key, val) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction('kv', 'readwrite').objectStore('kv').put(val, key);
    tx.onsuccess = () => res(true);
    tx.onerror = () => rej(tx.error);
  });
}

/* fire any due, unfired, non-stale scheduled moments */
async function checkAndNotify() {
  try {
    const sched = (await kvGet('schedule')) || [];
    const now = Date.now();
    let changed = false;
    for (const item of sched) {
      if (!item.fired && item.at <= now && (now - item.at) < 6 * 3600 * 1000) {
        await self.registration.showNotification('keeper', {
          body: item.body,
          tag: item.id,
          icon: './icon-192.png',
          badge: './icon-192.png',
          silent: false
        });
        item.fired = true;
        changed = true;
      }
    }
    if (changed) await kvSet('schedule', sched);
  } catch (e) { /* stay silent; the page catches up on next open */ }
}

self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'keeper-check') e.waitUntil(checkAndNotify());
});
/* page can also ask us to check (e.g. right before it hides) */
self.addEventListener('message', (e) => {
  if (e.data === 'keeper-check') e.waitUntil ? checkAndNotify() : checkAndNotify();
});

/* v9b-ready: when a push server exists (e.g. free Cloudflare Worker), this already works */
self.addEventListener('push', (e) => {
  let body = 'One thing, when you have a breath.';
  try { const d = e.data && e.data.json(); if (d && d.body) body = d.body; } catch (_) { try { body = e.data.text(); } catch (_) {} }
  e.waitUntil(self.registration.showNotification('keeper', {
    body, icon: './icon-192.png', badge: './icon-192.png', tag: 'keeper-push'
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) { if ('focus' in c) return c.focus(); }
      return self.clients.openWindow('./');
    })
  );
});
