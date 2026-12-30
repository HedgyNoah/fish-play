import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { fastStart } from "./scripts/fastStart.ts";

// Preact runs the same React code in a tenth of the size, which on weak wifi is most
// of the wait. The preset points every "react" import at it.
export default defineConfig({
  plugins: [preact(), tailwindcss(), fastStart()],
  // One stylesheet, which fastStart moves into the page. Split styles would make lazy
  // screens wait for a file that is no longer there.
  build: {
    cssCodeSplit: false,
    // Not "assets": for one evening in December 2026 browsers were told to keep answers
    // from that folder for a year, "not found" included.
    assetsDir: "app",
  },
});
