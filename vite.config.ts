import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { fastStart } from "./scripts/fastStart.ts";

// Preact runs the same React code in a tenth of the size, which on weak wifi is most
// of the wait. The preset points every "react" import at it.
export default defineConfig({
  plugins: [preact(), tailwindcss(), fastStart()],
});
