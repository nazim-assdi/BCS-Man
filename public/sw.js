const CACHE_NAME = 'bcs-man-offline-v1';
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest'];
const LOCAL_PDFS = [
  'pdf-bd-1.pdf', 'pdf-bd-2.pdf', 'pdf-bd-3.pdf',
  'pdf-bn-1.pdf', 'pdf-bn-2.pdf', 'pdf-bn-3.pdf',
  'pdf-en-1.pdf', 'pdf-en-2.pdf', 'pdf-en-3.pdf',
  'pdf-eth-1.pdf', 'pdf-eth-2.pdf', 'pdf-eth-3.pdf',
  'pdf-geo-1.pdf', 'pdf-geo-2.pdf', 'pdf-geo-3.pdf',
  'pdf-intl-1.pdf', 'pdf-intl-2.pdf', 'pdf-intl-3.pdf',
  'pdf-it-1.pdf', 'pdf-it-2.pdf', 'pdf-it-3.pdf',
  'pdf-math-1.pdf', 'pdf-math-2.pdf', 'pdf-math-3.pdf',
  'pdf-qb-bank-govt.pdf', 'pdf-qb-bcs-10-39.pdf', 'pdf-qb-bcs-40-46.pdf',
  'pdf-qb-ntrca-all.pdf', 'pdf-qb-primary-all.pdf', 'pdf-qb-science-ethics-psc.pdf',
  'pdf-sci-1.pdf', 'pdf-sci-2.pdf', 'pdf-sci-3.pdf',
].map((name) => '/pdfs/' + name);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const shellResponse = await fetch('/index.html');
    if (shellResponse.ok) {
      const html = await shellResponse.clone().text();
      await cache.put('/index.html', shellResponse);
      await cache.put('/', new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
      const assets = [...html.matchAll(/(?:src|href)=["']([^"']+\\.(?:js|css)(?:\\?[^"']*)?)["']/g)]
        .map((match) => new URL(match[1], self.location.origin).pathname);
      await Promise.allSettled([...APP_SHELL, ...assets].map((url) => cache.add(url)));
    } else {
      await cache.addAll(APP_SHELL);
    }
    await Promise.allSettled(LOCAL_PDFS.map((url) => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('bcs-man-offline-') && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/pdfs/')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return new Response('এই PDF-টি এখনো offline cache-এ নেই। একবার online অবস্থায় PDF খুলুন।', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })());
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        const cache = await caches.open(CACHE_NAME);
        if (response.ok) await cache.put('/index.html', response.clone());
        return response;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match('/index.html')) || (await cache.match('/'));
      }
    })());
  }
});
