
'use strict';

/*
 * Sabzineh PWA Service Worker
 * Version: 1
 */

const CACHE_VERSION = 'sabzineh-pwa-v1';
const CACHE_PREFIX = 'sabzineh-pwa-';

const APP_SHELL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

function getAppUrl(path) {
  return new URL(path, self.registration.scope).href;
}

/* نصب و ذخیره فایل‌های اصلی برنامه */
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);

      const urls = APP_SHELL_FILES.map(getAppUrl);

      await cache.addAll(urls);

      await self.skipWaiting();
    })()
  );
});

/* فعال‌سازی و حذف Cache نسخه‌های قدیمی */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();

      await Promise.all(
        cacheNames
          .filter((name) =>
            name.startsWith(CACHE_PREFIX) &&
            name !== CACHE_VERSION
          )
          .map((name) => caches.delete(name))
      );

      await self.clients.claim();
    })()
  );
});

/* مدیریت درخواست‌ها */
self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.method !== 'GET') {
    return;
  }

  const requestUrl = new URL(request.url);
  const appBaseUrl = new URL(self.registration.scope);

  /* فایل‌های خارجی اینترنتی وارد Cache نشوند */
  if (requestUrl.origin !== appBaseUrl.origin) {
    return;
  }

  /* درخواست‌های خارج از مسیر برنامه مدیریت نشوند */
  if (!requestUrl.href.startsWith(appBaseUrl.href)) {
    return;
  }

  /* صفحات HTML: ابتدا شبکه، سپس Cache */
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);

          if (response && response.ok) {
            const cache = await caches.open(CACHE_VERSION);

            await cache.put(
              getAppUrl('./index.html'),
              response.clone()
            );
          }

          return response;
        } catch (error) {
          const cache = await caches.open(CACHE_VERSION);

          const cachedPage = await cache.match(
            getAppUrl('./index.html')
          );

          if (cachedPage) {
            return cachedPage;
          }

          return new Response(
            'برنامه در حال حاضر آفلاین است و نسخه‌ی ذخیره‌شده‌ای از صفحه در دسترس نیست.',
            {
              status: 503,
              headers: {
                'Content-Type': 'text/plain; charset=utf-8'
              }
            }
          );
        }
      })()
    );

    return;
  }

  /* فایل‌های محلی: ابتدا Cache */
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);

      const cachedResponse = await cache.match(request);

      if (cachedResponse) {
        return cachedResponse;
      }

      try {
        const response = await fetch(request);

        if (
          response &&
          response.ok &&
          response.type === 'basic'
        ) {
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        return new Response(
          'این فایل در حالت آفلاین در دسترس نیست.',
          {
            status: 503,
            headers: {
              'Content-Type': 'text/plain; charset=utf-8'
            }
          }
        );
      }
    })()
  );
});
َُُُ