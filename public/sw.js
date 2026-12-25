// Кеш за отваряне без мрежа. Заявките към Supabase и картата не минават оттук.
const CACHE = 'smartmedia-shell-v2';
const SHELL = ['./', './manifest.json', './favicon.svg'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(names => Promise.all(names.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Страницата изпраща заредените файлове, за да са налични още след първото отваряне
self.addEventListener('message', event => {
  const files = event.data?.files;
  if (!Array.isArray(files)) return;
  event.waitUntil(caches.open(CACHE).then(async cache => {
    await Promise.all(files.map(async url => {
      if (!(await cache.match(url))) await cache.add(url).catch(() => undefined);
    }));
    // Старите версии на компилираните файлове се махат
    const old = (await cache.keys()).filter(r => r.url.includes('/assets/') && !files.includes(r.url));
    await Promise.all(old.map(r => cache.delete(r)));
  }));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  const save = response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request.mode === 'navigate' ? './' : request, copy));
    }
    return response;
  };

  // Компилираните файлове имат уникални имена: първо кешът
  if (url.pathname.includes('/assets/')) {
    event.respondWith(caches.match(request).then(hit => hit || fetch(request).then(save)));
    return;
  }
  // Останалото: първо мрежата, за да се виждат новите версии
  event.respondWith(
    fetch(request).then(save)
      .catch(() => caches.match(request.mode === 'navigate' ? './' : request).then(hit => hit || Response.error()))
  );
});
