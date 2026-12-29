// Minimal service worker: it exists so the registration in layout.tsx succeeds and so reminder
// notifications have a worker to show through. It never caches: the app ships its own offline
// media handling, and a stale cache here would be worse than no cache at all.
//
// 2.0.56: no self.skipWaiting() on install and no clients.claim() on activate. Taking control in
// the middle of a page load made the client reload while React was hydrating (React #418 and the
// "التطبيق ما قدرش يفتح" screen). Now a new worker waits, and the page asks it to take over
// explicitly with {type:'SKIP_WAITING'}; the page never reloads itself for a worker change.
self.addEventListener('install', () => {});
self.addEventListener('activate', (event) => { event.waitUntil(Promise.resolve()); });
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') { self.skipWaiting(); }
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const client of list) { if ('focus' in client) return client.focus(); }
    if (self.clients.openWindow) return self.clients.openWindow('/');
  }));
});
