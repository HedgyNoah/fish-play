import { useEffect, useState } from "react";
import type { AppView } from "../types/play.ts";
import { isLazyView, type LazyView } from "./views.ts";

/**
 * The open screen, kept in the browser history: Back leaves a game for the lobby
 * instead of closing the site, and a reload stays in the game.
 */
interface Entry {
  view: LazyView;
}

const viewOf = (state: unknown): AppView => (state as Entry | null)?.view ?? "lobby";

export function firstView(hasInvite: boolean): AppView {
  if (!hasInvite) return viewOf(window.history.state);
  // Taking the invite out of the address keeps its key out of links shared later.
  // The lobby goes underneath, so Back has somewhere to land.
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  window.history.pushState({ view: "pair" } satisfies Entry, "");
  return "pair";
}

declare global {
  interface Window {
    fishPlayReady?: boolean;
    fishPlayEarlyTap?: string;
  }
}

/** The card somebody tapped before the app was running (see index.html). Read once. */
function takeEarlyTap(): LazyView | null {
  const tapped = window.fishPlayEarlyTap;
  window.fishPlayReady = true;
  delete window.fishPlayEarlyTap;
  return isLazyView(tapped) ? tapped : null;
}

export function useView(first: AppView): [AppView, (next: AppView) => void] {
  const [view, setView] = useState(first);

  useEffect(() => {
    const early = takeEarlyTap();
    if (early) go(early);
    const onPop = (event: PopStateEvent) => setView(viewOf(event.state));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = (next: AppView) => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (next === "lobby") return window.history.back();
    const entry: Entry = { view: next };
    // From one game straight into another, Back should still mean the lobby.
    if (view === "lobby") window.history.pushState(entry, "");
    else window.history.replaceState(entry, "");
    setView(next);
  };

  return [view, go];
}
