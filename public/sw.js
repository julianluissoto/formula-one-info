// Service worker de Fórmula Info (lo registra components/sw-register.tsx).
// - Archivos de /_next/static: se guardan la primera vez (tienen hash, nunca cambian).
// - Páginas: siempre de la red; se guarda una copia para verlas sin conexión.
//   Sin red y sin copia, se muestra /offline.html.
// - /api (datos en vivo, contador): no se tocan.
// Al cambiar este archivo, subir VERSION para descartar las copias viejas.

const VERSION = "v1";
const STATIC = `estaticos-${VERSION}`;
const PAGES = `paginas-${VERSION}`;
const MAX_PAGES = 40;
// La portada también, para que la app instalada siempre abra sin conexión.
const PRECACHE = ["/", "/offline.html", "/icono/192", "/icono/512"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC && k !== PAGES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(cache) {
  const keys = await cache.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_PAGES))) await cache.delete(k);
}

async function page(request) {
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(request);
    if (res.ok && res.type === "basic" && !res.redirected) {
      await cache.put(request, res.clone());
      trim(cache);
    }
    return res;
  } catch {
    return (await caches.match(request, { ignoreSearch: true })) ?? (await caches.match("/offline.html"));
  }
}

async function asset(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok) (await caches.open(STATIC)).put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") event.respondWith(page(request));
  else if (url.pathname.startsWith("/_next/static/")) event.respondWith(asset(request));
  // Imágenes (como el ícono de /offline.html): de la red y, sin conexión, la copia guardada si hay.
  else if (request.destination === "image") event.respondWith(fetch(request).catch(async () => (await caches.match(request)) ?? Response.error()));
});
