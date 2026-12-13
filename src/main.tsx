import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { lobbyArtUrls } from "./lib/playAssets.ts";
import "./index.css";

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then(() => navigator.serviceWorker.ready)
      .then(
        () =>
          new Promise<void>((resolve) => {
            // On a first visit the page is only routed through the worker once it
            // claims the page; wait for that so the re-fetch below lands in its cache.
            if (navigator.serviceWorker.controller) return resolve();
            navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), {
              once: true,
            });
          })
      )
      .then(() => {
        // The first visit downloaded the app shell before the worker existed, so
        // nothing was cached yet. Re-request the JS/CSS bundle and the small lobby
        // thumbnails (~75 KB) so the lobby opens offline next time. Each game's own
        // art is fetched only when that game is opened (preloadGameArt).
        const shell = [
          ...Array.from(document.querySelectorAll<HTMLScriptElement>("script[src]"), (s) => s.src),
          ...Array.from(
            document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
            (l) => l.href
          ).filter((href) => href.startsWith(location.origin)),
          ...lobbyArtUrls(),
        ];
        shell.forEach((url) => void fetch(url).catch(() => undefined));
      })
      .catch(() => {
        // Non-fatal if browser blocks service workers (e.g., in-app webview)
      });
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
