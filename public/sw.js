// Minimal service worker: it exists so the registration in layout.tsx succeeds (it used to 404)
// and so reminder notifications have a worker to show through. It never caches: the app ships
// its own offline media handling, and a stale cache here would be worse than no cache at all.
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => { event.waitUntil(self.clients.claim()); });
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const client of list) { if ('focus' in client) return client.focus(); }
    if (self.clients.openWindow) return self.clients.openWindow('/');
  }));
});
