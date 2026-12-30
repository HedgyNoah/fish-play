import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { readInvite } from "./lib/pairing.ts";
import { firstView } from "./lib/useView.ts";
import { loadAllViews } from "./lib/views.ts";
import "./index.css";

const root = document.getElementById("root")!;
const invite = readInvite(window.location.hash);
const first = firstView(invite !== null);
const app = (
  <StrictMode>
    <App search={window.location.search} first={first} invite={invite} />
  </StrictMode>
);

// The build writes the lobby into index.html, so it shows before this script runs
// (scripts/postbuild.mjs). Any other first screen starts from an empty page.
if (first === "lobby" && root.hasChildNodes()) {
  hydrateRoot(root, app);
} else {
  root.replaceChildren();
  createRoot(root).render(app);
}

const whenIdle = (run: () => void) =>
  "requestIdleCallback" in window ? requestIdleCallback(run, { timeout: 2000 }) : setTimeout(run, 300);

window.addEventListener("load", () => {
  whenIdle(() => void loadAllViews());
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then(() => navigator.serviceWorker.ready)
      .then((worker) => whenIdle(() => worker.active?.postMessage("fetch-art")))
      // In-app browsers may refuse. The site then simply needs a connection.
      .catch(() => undefined);
  }
});
