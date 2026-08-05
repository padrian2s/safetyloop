/* SafetyLoop service worker.
 *
 * Scope is deliberately narrow: keep the app shell openable with no network so
 * an inspector can start and finish an inspection in a basement. The inspection
 * data itself lives in IndexedDB (see src/lib/offline), not here — the SW only
 * makes sure the code that reads that data can load.
 *
 * We do NOT use the Background Sync API: iOS Safari does not support it, and
 * relying on it would make the offline story silently weaker on half the fleet.
 * Sync is foreground-triggered instead (sync.ts).
 */

const VERSION = "v1";
const SHELL_CACHE = `safetyloop-shell-${VERSION}`;
const DATA_CACHE = `safetyloop-data-${VERSION}`;

// Routes an inspector needs reachable offline.
const SHELL_ROUTES = ["/", "/inspect/new", "/inspections", "/actions", "/offline"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ROUTES).catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== SHELL_CACHE && k !== DATA_CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".ico") ||
    url.pathname.endsWith(".webmanifest")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // never interfere with sync POSTs

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Build assets are content-hashed — cache first, forever.
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(request, copy));
            return res;
          }),
      ),
    );
    return;
  }

  // API reads — network first so data is fresh, cache as a fallback so lists
  // still render on a dead connection.
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(DATA_CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() =>
          caches
            .match(request)
            .then(
              (hit) =>
                hit ||
                new Response(JSON.stringify({ error: "offline" }), {
                  status: 503,
                  headers: { "Content-Type": "application/json" },
                }),
            ),
        ),
    );
    return;
  }

  // Page navigations — network first, fall back to the cached shell, then to
  // the dedicated offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const root = await caches.match("/");
          if (root) return root;
          return (
            (await caches.match("/offline")) ||
            new Response("Fără conexiune", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })
          );
        }),
    );
  }
});

self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting();
});
