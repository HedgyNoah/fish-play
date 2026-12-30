import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { App } from "./App.tsx";

/** The lobby as every guest first sees it, written into index.html at build time. */
export const lobbyHtml = (): string =>
  renderToString(
    <StrictMode>
      <App search="" first="lobby" invite={null} />
    </StrictMode>
  );
