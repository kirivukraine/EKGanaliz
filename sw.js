// sw.js — Service Worker для Кардіоаналізатора
const CACHE_NAME = 'cardio-ecg-v1';

// Файли, які кешуємо для роботи офлайн
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  'https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'
];

// Встановлення: кешуємо ресурси
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS).catch(err => {
        // Зовнішні ресурси можуть не кешуватись через CORS — ігноруємо
        console.warn('Деякі ресурси не закешовано:', err);
      });
    })
  );
  self.skipWaiting();
});

// Активація: видаляємо старі кеші
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: спочатку з кешу, потім з мережі
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        // Кешуємо успішні GET-запити до наших файлів
        if (response && response.status === 200 && event.request.method === 'GET') {
          const toCache = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, toCache));
        }
        return response;
      }).catch(() => {
        // Якщо офлайн і нічого не знайдено — повертаємо index.html
        if (event.request.destination === 'document') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
