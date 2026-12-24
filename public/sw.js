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
      data: { url: new URL(data.url || '/admin', self.location.origin).href },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || new URL('/admin', self.location.origin).href;
  event.waitUntil(
    (async () => {
      const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      // the admin app is already open (installed app or a browser tab): bring it to the front
      for (const c of list) {
        if (new URL(c.url).origin === self.location.origin && c.url.includes('/admin') && 'focus' in c) {
          c.postMessage({ type: 'open', url: target });
          return c.focus();
        }
      }
      // closed: open it. Inside the installed app's scope this launches the app, not a browser tab.
      return self.clients.openWindow(target);
    })(),
  );
});
