import { lazyPart, type LazyPart } from "./lazyPart.ts";
import type { PairGameId } from "./pairGame.ts";
import type { PairInvite } from "./pairing.ts";
import type { AppView, QrGuestContext } from "../types/play.ts";

export type LazyView = Exclude<AppView, "lobby">;

/** Everything a screen may need from the app. Each one takes the parts it uses. */
export interface ViewProps {
  qrContext: QrGuestContext;
  invite: PairInvite | null;
  gameId: PairGameId;
  headerSlot: HTMLElement | null;
  onPair: () => void;
  onLeave: () => void;
}

/** One small file per screen, so the lobby does not wait for all of them. */
export const VIEWS: Record<LazyView, LazyPart<ViewProps>> = {
  "compatibility-quiz": lazyPart(() =>
    import("../components/CompatibilityQuizGame.tsx").then((m) => m.CompatibilityQuizGame)
  ),
  "deep-talk": lazyPart(() => import("../components/DeepTalkGame.tsx").then((m) => m.DeepTalkGame)),
  "truth-or-dare": lazyPart(() =>
    import("../components/TruthOrDareGame.tsx").then((m) => m.TruthOrDareGame)
  ),
  "pirate-barrel": lazyPart(() =>
    import("../components/PirateBarrelGame.tsx").then((m) => m.PirateBarrelGame)
  ),
  "tug-of-war": lazyPart(() => import("../components/TugOfWarGame.tsx").then((m) => m.TugOfWarGame)),
  "tap-duel": lazyPart(() => import("../components/TapDuelGame.tsx").then((m) => m.TapDuelGame)),
  "bomb-pass": lazyPart(() => import("../components/BombPassGame.tsx").then((m) => m.BombPassGame)),
  caro: lazyPart(() => import("../components/CaroGame.tsx").then((m) => m.CaroGame)),
  chess: lazyPart(() => import("../components/ChessGame.tsx").then((m) => m.ChessGame)),
  "guest-hub": lazyPart(() => import("../components/GuestHubView.tsx").then((m) => m.GuestHubView)),
  pair: lazyPart(() => import("../components/pair/PairView.tsx").then((m) => m.PairView)),
};

export const isLazyView = (view: string | undefined): view is LazyView =>
  view !== undefined && view in VIEWS;

/** Called when a finger lands on a card, a moment before the tap counts. */
export function prefetchView(view: LazyView): void {
  VIEWS[view].load().catch(() => undefined);
}

/** After the lobby is up: fetch every screen, so a tap opens it with no wait. */
export async function loadAllViews(): Promise<void> {
  for (const part of Object.values(VIEWS)) await part.load().catch(() => undefined);
}
