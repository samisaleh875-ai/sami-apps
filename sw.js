/* service worker: طلبات التنقّل (HTML) network-first — التحديث بيظهر على طول، والكاش احتياطي أوفلاين */
var V = 'site-v1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then(function (r) {
        var c = r.clone();
        caches.open(V).then(function (x) { x.put(req, c); }).catch(function () {});
        return r;
      }).catch(function () {
        return caches.match(req).then(function (m) { return m || caches.match('/'); });
      })
    );
  }
});
