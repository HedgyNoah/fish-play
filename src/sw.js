// Service worker. scripts/fastStart.ts fills in the three constants at build time.
const VERSION = "__VERSION__";
/** The page, all code, the fonts and the lobby pictures. */
const SHELL = __SHELL__;
/** Pictures inside the games, named by their content so an update keeps them. */
const ART = { version: "__ART_VERSION__", files: __ART__ };

const SHELL_CACHE = `fish-play-${VERSION}`;
const ART_CACHE = `fish-play-art-${ART.version}`;
const PAGE = new URL("./", self.location).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        cache.addAll(
          // Files in assets/ carry a hash and never change. The rest is checked again.
          SHELL.map(
            (url) => new Request(url, { cache: url.startsWith("assets/") ? "default" : "no-cache" })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        const old = keys.filter((key) => key !== SHELL_CACHE && key !== ART_CACHE);
        // A page opened before the update still needs its own files, so the newest old
        // version stays until the next one.
        const previous = old.filter((key) => !key.startsWith("fish-play-art-")).pop();
        return Promise.all(old.filter((key) => key !== previous).map((key) => caches.delete(key)));
      })
      .then(() => self.clients.claim())
  );
});

/** Sent by the page once it is idle, so the pictures never compete with the first screen. */
self.addEventListener("message", (event) => {
  if (event.data === "fetch-art") event.waitUntil(fetchArt());
});

async function fetchArt() {
  const cache = await caches.open(ART_CACHE);
  const have = new Set((await cache.keys()).map((request) => request.url));
  const missing = ART.files.filter((url) => !have.has(new URL(url, self.location).href));
  const worker = async () => {
    for (let url = missing.shift(); url; url = missing.shift()) {
      await cache.add(url).catch(() => undefined);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // The saved page opens at once, with or without signal. A new release installs in the
  // background meanwhile and shows on the next visit.
  if (request.mode === "navigate") {
    if (url.origin + url.pathname !== PAGE) return;
    event.respondWith(
      caches
        .open(SHELL_CACHE)
        .then((cache) => cache.match(PAGE))
        .then((page) => page ?? fetch(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreVary: true }).then(
      (saved) =>
        saved ??
        fetch(request).then((response) => {
          if (response.ok && url.pathname.includes("/play-assets/")) {
            const copy = response.clone();
            event.waitUntil(caches.open(ART_CACHE).then((cache) => cache.put(request, copy)));
          }
          return response;
        })
    )
  );
});
