// Paths to the Fish Play illustration pack (optimized WebP copies of the
// Fish-Play-8 PNG pack; its GIFs re-encoded as animated WebP) served from
// /public/play-assets. Art is grouped per game so a game's files are fetched only
// when that game is opened (see preloadGameArt).
// Dimensions are the intrinsic pixel sizes of the trimmed WebP files, so <img>
// tags reserve the right aspect ratio before the image arrives.

export interface PlayAsset {
  src: string;
  w: number;
  h: number;
}

const a = (path: string, w: number, h: number): PlayAsset => ({
  src: `${import.meta.env.BASE_URL}play-assets/${path}`,
  w,
  h,
});

export const ART = {
  lobby: {
    "deep-talk": a("deep-talk/deep-talk-thumb.webp", 168, 148),
    "truth-or-dare": a("that-hay-thach/doors-thumb.webp", 168, 123),
    "compatibility-quiz": a("ai-hieu-nhau-hon/quiz-thumb.webp", 168, 166),
    "pirate-barrel": a("thung-hai-tac/pirate-thumb.webp", 160, 168),
    caro: a("co-caro/caro-thumb.webp", 168, 113),
    chess: a("co-vua/thinking-thumb.webp", 168, 143),
    "tug-of-war": a("keo-co/keo-co-thumb.webp", 168, 63),
    "bomb-pass": a("truyen-bom/truyen-bom-thumb.webp", 168, 125),
  },
  deepTalk: {
    shuffle: a("animations/shuffle.webp", 280, 240),
    cardFront: a("deep-talk/card-front.webp", 300, 400),
    cardBack: a("deep-talk/card-back.webp", 301, 400),
    decks: {
      flirty: a("deep-talk/deck-spicy.webp", 294, 400),
      couple: a("deep-talk/deck-couple.webp", 294, 400),
      besties: a("deep-talk/deck-besties.webp", 294, 400),
      "late-night": a("deep-talk/deck-night.webp", 294, 400),
    },
    intensity: {
      light: a("deep-talk/light.webp", 480, 146),
      deep: a("deep-talk/deep.webp", 480, 146),
      bold: a("deep-talk/bold.webp", 480, 146),
    },
    saved: a("deep-talk/saved.webp", 400, 333),
  },
  truthOrDare: {
    hero: a("that-hay-thach/doors.webp", 400, 295),
    truth: a("that-hay-thach/truth.webp", 294, 400),
    dare: a("that-hay-thach/dare.webp", 294, 400),
    modes: {
      chill: a("that-hay-thach/chill.webp", 480, 146),
      party: a("that-hay-thach/party.webp", 480, 146),
      spicy: a("that-hay-thach/spicy-mode.webp", 480, 146),
    },
    spinner: a("that-hay-thach/spinner.webp", 381, 400),
    players: Array.from({ length: 8 }, (_, i) =>
      a(`that-hay-thach/player-${i + 1}.webp`, 480, 133)
    ),
  },
  quiz: {
    hero: a("ai-hieu-nhau-hon/quiz.webp", 400, 394),
    handoff: a("ai-hieu-nhau-hon/handoff.webp", 400, 385),
    answers: (["a", "b", "c", "d"] as const).map((k) =>
      a(`ai-hieu-nhau-hon/answer-${k}.webp`, 480, 120)
    ),
    match: a("ai-hieu-nhau-hon/match.webp", 480, 146),
    miss: a("ai-hieu-nhau-hon/miss.webp", 480, 146),
    summary: a("ai-hieu-nhau-hon/summary.webp", 400, 241),
  },
  pirate: {
    barrel: a("thung-hai-tac/barrel.webp", 351, 400),
    pop: a("thung-hai-tac/pop.webp", 217, 400),
    popAnim: a("animations/pirate-pop.webp", 369, 480),
    penalty: a("thung-hai-tac/pirate-penalty.webp", 303, 400),
    swords: [1, 2, 3, 4].map((n) =>
      a(`thung-hai-tac/sword-${n}.webp`, 150, 400)
    ),
  },
  caro: {
    board: a("co-caro/caro-board.webp", 1014, 1024),
    x: a("co-caro/x.webp", 160, 160),
    o: a("co-caro/o.webp", 160, 160),
    line: a("co-caro/line.webp", 480, 66),
    scoreBar: a("co-caro/score-bar.webp", 480, 101),
    trophy: a("co-caro/trophy.webp", 400, 373),
  },
  chess: {
    hero: a("co-vua/thinking.webp", 400, 341),
    board: a("co-vua/chess-board.webp", 1017, 1024),
    check: a("co-vua/check.webp", 480, 146),
    mate: a("co-vua/mate.webp", 480, 146),
    draw: a("co-vua/draw.webp", 480, 146),
    promote: {
      w: a("co-vua/promote-white.webp", 400, 148),
      b: a("co-vua/promote-black.webp", 400, 148),
    },
  },
  tug: {
    hero: a("keo-co/keo-co.webp", 400, 156),
    anim: a("animations/tug-of-war.webp", 560, 247),
    left: a("keo-co/left.webp", 400, 263),
    right: a("keo-co/right.webp", 400, 264),
    rope: a("keo-co/rope.webp", 400, 75),
    flag: a("keo-co/flag.webp", 336, 400),
    limitLeft: a("keo-co/limit-left.webp", 400, 74),
    limitRight: a("keo-co/limit-right.webp", 400, 74),
    counts: {
      1: a("keo-co/count-1.webp", 400, 400),
      2: a("keo-co/count-2.webp", 400, 400),
      3: a("keo-co/count-3.webp", 400, 400),
    } as Record<number, PlayAsset>,
    winner: a("keo-co/winner.webp", 400, 254),
  },
  bomb: {
    hero: a("truyen-bom/truyen-bom.webp", 400, 299),
    lit: a("truyen-bom/lit.webp", 310, 400),
    explosion: a("truyen-bom/explosion.webp", 400, 376),
    topic: a("truyen-bom/topic.webp", 303, 400),
    penalty: a("truyen-bom/bomb-penalty.webp", 303, 400),
  },
} as const;

const CHESS_PIECE_NAMES = {
  k: "king",
  q: "queen",
  r: "rook",
  b: "bishop",
  n: "knight",
  p: "pawn",
} as const;

const CHESS_PIECE_SIZES: Record<keyof typeof CHESS_PIECE_NAMES, [number, number]> = {
  k: [146, 192],
  q: [154, 192],
  r: [157, 192],
  b: [143, 192],
  n: [148, 192],
  p: [161, 192],
};

export function chessPieceArt(
  color: "w" | "b",
  type: keyof typeof CHESS_PIECE_NAMES
): PlayAsset {
  const [w, h] = CHESS_PIECE_SIZES[type];
  return a(
    `co-vua/${color === "w" ? "white" : "black"}-${CHESS_PIECE_NAMES[type]}.webp`,
    w,
    h
  );
}

function collect(v: unknown, out: string[]): string[] {
  if (v && typeof v === "object") {
    if ("src" in v && typeof (v as PlayAsset).src === "string") {
      out.push((v as PlayAsset).src);
    } else {
      Object.values(v).forEach((x) => collect(x, out));
    }
  }
  return out;
}

const GAME_ART_GROUPS: Record<AppGameView, () => string[]> = {
  "deep-talk": () => collect(ART.deepTalk, []),
  "truth-or-dare": () => collect(ART.truthOrDare, []),
  "compatibility-quiz": () => collect(ART.quiz, []),
  "pirate-barrel": () => collect(ART.pirate, []),
  caro: () => collect(ART.caro, []),
  chess: () => {
    const out = collect(ART.chess, []);
    for (const c of ["w", "b"] as const)
      for (const t of Object.keys(CHESS_PIECE_NAMES) as (keyof typeof CHESS_PIECE_NAMES)[])
        out.push(chessPieceArt(c, t).src);
    return out;
  },
  "tug-of-war": () => collect(ART.tug, []),
  "bomb-pass": () => collect(ART.bomb, []),
};

export type AppGameView = keyof typeof ART.lobby;

/** The lobby thumbnails: small, needed by every guest. */
export function lobbyArtUrls(): string[] {
  return collect(ART.lobby, []);
}

const requested = new Set<string>();

/**
 * Fetch every picture one game uses (including end-of-round art the guest has not
 * reached yet) when that game is opened. Requests go through the service worker,
 * which keeps a copy, so the game still has all its art if room signal drops.
 */
export function preloadGameArt(view: string): void {
  const group = GAME_ART_GROUPS[view as AppGameView];
  if (!group) return;
  const urls = group().filter((url) => !requested.has(url));
  if (urls.length === 0) return;
  urls.forEach((url) => requested.add(url));
  const run = () =>
    urls.forEach((url) => void fetch(url).catch(() => requested.delete(url)));
  const sw = "serviceWorker" in navigator ? navigator.serviceWorker : null;
  if (!import.meta.env.PROD || !sw || sw.controller) {
    run();
    return;
  }
  // First visit, worker not in control yet: the images on screen load straight
  // from the network now, and this copy is fetched again once the worker takes
  // over so it lands in the offline cache (3 s fallback if it never does).
  let done = false;
  const once = () => {
    if (done) return;
    done = true;
    run();
  };
  sw.addEventListener("controllerchange", once, { once: true });
  window.setTimeout(once, 3000);
}
