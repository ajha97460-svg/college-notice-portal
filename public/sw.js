// Service worker: shows a notification when the server pushes a new notice,
// even if the site is closed. Clicking it opens the notice.
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: 'New notice', body: event.data?.text() || '' }; }
  event.waitUntil(self.registration.showNotification(data.title || 'New notice', {
    body: data.body || '',
    data: { url: data.url || '/' },
    tag: data.url || 'notice',
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = event.notification.data?.url || '/';
  event.waitUntil((async () => {
    const wins = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if ('focus' in w) { await w.navigate(url); return w.focus(); }
    }
    return clients.openWindow(url);
  })());
});
