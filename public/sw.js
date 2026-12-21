/* Prime Shifa admin service worker: receives push notifications for new bookings. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { /* ignore */ }
  event.waitUntil(
    self.registration.showNotification(data.title || 'New booking', {
      body: data.body || 'Open the app to see the details.',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: data.tag || 'booking',
      renotify: true,
      vibrate: [200, 100, 200],
      data: { url: '/admin' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) if (c.url.includes('/admin') && 'focus' in c) return c.focus();
      return self.clients.openWindow('/admin');
    }),
  );
});
