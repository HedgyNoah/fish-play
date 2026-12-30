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
    "tap-duel": a("dau-cham/dau-cham-thumb.webp", 168, 71),
    "bomb-pass": a("truyen-bom/truyen-bom-thumb.webp", 168, 125),
  },
  truthOrDare: {
    hero: a("that-hay-thach/doors.webp", 400, 295),
  },
  pirate: {
    barrel: a("thung-hai-tac/barrel.webp", 351, 400),
    pop: a("thung-hai-tac/pop.webp", 217, 400),
    popAnim: a("animations/pirate-pop.webp", 369, 480),
    swords: [1, 2, 3, 4].map((n) =>
      a(`thung-hai-tac/sword-${n}.webp`, 150, 400)
    ),
  },
  caro: {
    x: a("co-caro/x.webp", 160, 160),
    o: a("co-caro/o.webp", 160, 160),
    line: a("co-caro/line.webp", 480, 66),
    trophy: a("co-caro/trophy.webp", 400, 373),
  },
  chess: {
    hero: a("co-vua/thinking.webp", 400, 341),
  },
  tug: {
    rope: a("keo-co/rope.webp", 400, 75),
    flag: a("keo-co/flag.webp", 336, 400),
  },
  tapDuel: {
    hero: a("dau-cham/dau-cham.webp", 400, 170),
  },
  /** The two headband Fish: the tug-of-war teams, and the player portraits in other games. */
  team: {
    red: a("keo-co/left.webp", 400, 263),
    blue: a("keo-co/right.webp", 400, 264),
  },
  bomb: {
    hero: a("truyen-bom/truyen-bom.webp", 400, 299),
    lit: a("truyen-bom/lit.webp", 310, 400),
    explosion: a("truyen-bom/explosion.webp", 400, 376),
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

const GAME_ART_GROUPS: Record<AppGameView | "pair", () => string[]> = {
  pair: () => collect(ART.team, []),
  "deep-talk": () => [],
  "truth-or-dare": () => collect(ART.truthOrDare, []),
  "compatibility-quiz": () => collect(ART.team, []),
  "pirate-barrel": () => collect(ART.pirate, []),
  caro: () => collect([ART.caro, ART.team], []),
  chess: () => {
    const out = collect([ART.chess, ART.team], []);
    for (const c of ["w", "b"] as const)
      for (const t of Object.keys(CHESS_PIECE_NAMES) as (keyof typeof CHESS_PIECE_NAMES)[])
        out.push(chessPieceArt(c, t).src);
    return out;
  },
  "tug-of-war": () => collect([ART.tug, ART.team], []),
  "tap-duel": () => collect([ART.tapDuel, ART.team], []),
  "bomb-pass": () => collect(ART.bomb, []),
};

export type AppGameView = keyof typeof ART.lobby;

const requested = new Set<string>();

/**
 * Fetches every picture one game uses when it opens, including the end-of-round art
 * nobody has reached yet, so nothing pops in halfway through a round. The service
 * worker does the same for all games in the background.
 */
export function preloadGameArt(view: string): void {
  for (const url of GAME_ART_GROUPS[view as AppGameView]?.() ?? []) {
    if (requested.has(url)) continue;
    requested.add(url);
    fetch(url).catch(() => requested.delete(url));
  }
}
