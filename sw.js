// Service worker. scripts/fastStart.ts fills in the three constants at build time.
const VERSION = "0780049757";
/** The page, all code, the fonts and the lobby pictures. */
const SHELL = ["assets/BombPassGame-Bm96z2nd.js","assets/CaroGame-C95gpPZF.js","assets/ChessGame-DgQdwaR6.js","assets/CompatibilityQuizGame-C3Kallp6.js","assets/DeepTalkGame-vBx2QCDy.js","assets/GuestHubView-1-YPUeXA.js","assets/PairButton-DTeFwJx7.js","assets/PairDare-B4Tvxf5J.js","assets/PairMenu-BrMeQJ35.js","assets/PairQuiz-DBle-qzE.js","assets/PairTalk-rTDtYpSD.js","assets/PairView-EuvI9Tnp.js","assets/PirateBarrelGame-Xjm6nyDc.js","assets/TapDuelGame-CG8OlOnD.js","assets/TapMatch-BECkE44n.js","assets/TruthOrDareGame-XIiqLFIi.js","assets/TugOfWarGame-DkgQ-9uR.js","assets/bombCategories-D0UGL44v.js","assets/coffee-DQf0RByI.js","assets/compatibilityQuiz-DWLFSUfs.js","assets/deckUtils-ci6ckqZN.js","assets/deepTalkDecks-CSpYyhAB.js","assets/flame-DzKtGKgG.js","assets/index-CDRP7dQ1.js","assets/message-circle-CClzbWmz.js","assets/minus-BHIINLrH.js","assets/plus-D5El3ciK.js","assets/refresh-cw-o3ZSQ1gn.js","assets/rotate-ccw-DluzPBGf.js","assets/shuffle-CZnhb3PR.js","assets/sound-CPUwro4N.js","assets/undo-2-DfNimZgq.js","assets/volume-x-CBwMWDn_.js","favicon.svg","fonts/gelasio-700.woff2","fonts/merriweather-sans.woff2","./","manifest.webmanifest","play-assets/ai-hieu-nhau-hon/quiz-thumb.webp","play-assets/co-caro/caro-thumb.webp","play-assets/co-vua/thinking-thumb.webp","play-assets/dau-cham/dau-cham-thumb.webp","play-assets/deep-talk/deep-talk-thumb.webp","play-assets/keo-co/keo-co-thumb.webp","play-assets/that-hay-thach/doors-thumb.webp","play-assets/thung-hai-tac/pirate-thumb.webp","play-assets/truyen-bom/truyen-bom-thumb.webp"];
/** Pictures inside the games, named by their content so an update keeps them. */
const ART = { version: "192ce5139c", files: ["play-assets/animations/pirate-pop.webp","play-assets/co-caro/caro.webp","play-assets/co-caro/line.webp","play-assets/co-caro/o.webp","play-assets/co-caro/trophy.webp","play-assets/co-caro/x.webp","play-assets/co-vua/black-bishop.webp","play-assets/co-vua/black-king.webp","play-assets/co-vua/black-knight.webp","play-assets/co-vua/black-pawn.webp","play-assets/co-vua/black-queen.webp","play-assets/co-vua/black-rook.webp","play-assets/co-vua/thinking.webp","play-assets/co-vua/white-bishop.webp","play-assets/co-vua/white-king.webp","play-assets/co-vua/white-knight.webp","play-assets/co-vua/white-pawn.webp","play-assets/co-vua/white-queen.webp","play-assets/co-vua/white-rook.webp","play-assets/dau-cham/dau-cham.webp","play-assets/deep-talk/deep-talk.webp","play-assets/keo-co/flag.webp","play-assets/keo-co/left.webp","play-assets/keo-co/right.webp","play-assets/keo-co/rope.webp","play-assets/that-hay-thach/doors.webp","play-assets/thung-hai-tac/barrel.webp","play-assets/thung-hai-tac/pirate.webp","play-assets/thung-hai-tac/pop.webp","play-assets/thung-hai-tac/sword-1.webp","play-assets/thung-hai-tac/sword-2.webp","play-assets/thung-hai-tac/sword-3.webp","play-assets/thung-hai-tac/sword-4.webp","play-assets/truyen-bom/explosion.webp","play-assets/truyen-bom/lit.webp","play-assets/truyen-bom/truyen-bom.webp"] };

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
