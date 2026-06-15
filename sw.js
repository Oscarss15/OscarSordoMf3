// ==========================================
// METEOAPP - Service Worker
// Gestiona la caché para funcionalidad offline
// ==========================================

const CACHE_NAME = 'meteoapp-v1';

// Archivos que se cachean al instalar la PWA
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './css/styles.css',
    './js/app.js',
    './manifest.json',
    './icons/icon-192.svg',
    './icons/icon-512.svg',
];

// --- INSTALACIÓN: cachear todos los archivos principales ---
self.addEventListener('install', event => {
    console.log('[SW] Instalando Service Worker...');

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('[SW] Cacheando archivos principales');
                return cache.addAll(ASSETS_TO_CACHE);
            })
            .then(() => {
                console.log('[SW] Instalación completada');
                return self.skipWaiting(); // activar inmediatamente sin esperar
            })
    );
});

// --- ACTIVACIÓN: eliminar cachés antiguas ---
self.addEventListener('activate', event => {
    console.log('[SW] Activando Service Worker...');

    event.waitUntil(
        caches.keys()
            .then(cacheNames => {
                return Promise.all(
                    cacheNames
                        .filter(name => name !== CACHE_NAME)
                        .map(name => {
                            console.log('[SW] Eliminando caché antigua:', name);
                            return caches.delete(name);
                        })
                );
            })
            .then(() => {
                console.log('[SW] Activación completada');
                return self.clients.claim(); // tomar control de las pestañas abiertas
            })
    );
});

// --- FETCH: estrategia de caché según el tipo de recurso ---
self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);

    // Para llamadas a la API de Open-Meteo: Network First (datos siempre frescos)
    if (url.hostname.includes('open-meteo.com')) {
        event.respondWith(
            fetch(event.request)
                .then(response => {
                    console.log('[SW] Respuesta de red para API:', url.pathname);
                    return response;
                })
                .catch(() => {
                    // Sin conexión: indicar al cliente que use los datos del LocalStorage
                    console.warn('[SW] Sin conexión. La app usará datos del LocalStorage.');
                    return new Response(
                        JSON.stringify({ error: 'offline' }),
                        { headers: { 'Content-Type': 'application/json' } }
                    );
                })
        );
        return;
    }

    // Para Google Fonts y Font Awesome: Cache First (recursos estáticos externos)
    if (url.hostname.includes('fonts.googleapis.com') ||
        url.hostname.includes('fonts.gstatic.com') ||
        url.hostname.includes('cdnjs.cloudflare.com')) {
        event.respondWith(
            caches.match(event.request)
                .then(cached => {
                    if (cached) return cached;
                    return fetch(event.request).then(response => {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                        return response;
                    });
                })
        );
        return;
    }

    // Para el resto de archivos locales: Cache First con actualización en red
    event.respondWith(
        caches.match(event.request)
            .then(cached => {
                if (cached) {
                    console.log('[SW] Sirviendo desde caché:', event.request.url);
                    return cached;
                }

                return fetch(event.request)
                    .then(response => {
                        // Solo cachear respuestas válidas del mismo origen
                        if (response && response.status === 200 && response.type === 'basic') {
                            const clone = response.clone();
                            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                        }
                        return response;
                    })
                    .catch(() => {
                        // Si tampoco hay red, devolver la página principal en caché
                        console.warn('[SW] Sin conexión y sin caché para:', event.request.url);
                        return caches.match('./index.html');
                    });
            })
    );
});
