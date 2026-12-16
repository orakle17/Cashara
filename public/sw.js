/*
 * Cashara service worker.
 * - Shows a friendly offline page when there's no connection.
 * - Keeps the last copy of Home and Report so a signed-in person can still see their report
 *   offline (docs/SPEC.md → Performance). The app shows "You're offline" on that copy.
 *   The saved copy is deleted on sign-out (SAVED_PAGES_CACHE in src/lib/offline.ts).
 */
const SHELL_CACHE = "cashara-shell-v2";
const SAVED_PAGES_CACHE = "cashara-saved-pages";
const OFFLINE_URL = "/offline";
const SAVED_PATHS = ["/home", "/report"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll([OFFLINE_URL, "/icons/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  const keep = [SHELL_CACHE, SAVED_PAGES_CACHE];
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !keep.includes(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  const url = new URL(request.url);
  const savable = url.origin === self.location.origin && SAVED_PATHS.includes(url.pathname);

  event.respondWith(
    fetch(request)
      .then((response) => {
        // Only keep a real page for a signed-in person (not a redirect to sign-in).
        if (savable && response.ok && !response.redirected) {
          const copy = response.clone();
          caches.open(SAVED_PAGES_CACHE).then((cache) => cache.put(url.pathname, copy));
        }
        return response;
      })
      .catch(async () => {
        if (savable) {
          const saved = await caches.match(url.pathname, { cacheName: SAVED_PAGES_CACHE });
          if (saved) return saved;
        }
        return (await caches.match(OFFLINE_URL)) || Response.error();
      }),
  );
});
