import { createHash } from "node:crypto";
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build, type Plugin, type ResolvedConfig } from "vite";

/**
 * Runs at the end of `vite build` and makes the first screen need one file:
 * 1. renders the lobby into index.html, so it shows before any script has loaded;
 * 2. moves the stylesheet into the page;
 * 3. writes sw.js with the exact list of files to keep for offline play.
 */
export function fastStart(): Plugin {
  let config: ResolvedConfig;

  return {
    name: "fish-play-fast-start",
    apply: (_, { command, isSsrBuild }) => command === "build" && !isSsrBuild,
    configResolved(resolved) {
      config = resolved;
    },
    async closeBundle() {
      const { root, base, mode } = config;
      const dist = path.resolve(root, config.build.outDir);

      const lobby = await renderLobby(root, base, mode);
      const page = path.join(dist, "index.html");
      const html = await inlineStyles(await readFile(page, "utf8"), base, dist);
      const slot = '<div id="root"></div>';
      if (!html.includes(slot)) throw new Error("index.html has no empty #root to fill");
      await writeFile(page, html.replace(slot, () => `<div id="root">${lobby}</div>`));

      await writeServiceWorker(root, dist);
    },
  };
}

async function renderLobby(root: string, base: string, mode: string): Promise<string> {
  const outDir = path.join(root, "node_modules/.cache/fish-play-prerender");
  await build({
    root,
    base,
    mode,
    logLevel: "warn",
    // Everything bundled, so icons use the same Preact as the app.
    ssr: { noExternal: true },
    build: { ssr: "src/prerender.tsx", outDir, emptyOutDir: true, copyPublicDir: false },
  });
  const entry = pathToFileURL(path.join(outDir, "prerender.js")).href;
  const { lobbyHtml } = (await import(`${entry}?t=${Date.now()}`)) as { lobbyHtml: () => string };
  return lobbyHtml();
}

async function inlineStyles(html: string, base: string, dist: string): Promise<string> {
  const link = /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/.exec(html);
  if (!link) throw new Error("index.html has no stylesheet to inline");
  const file = path.join(dist, link[1].slice(base.length));
  const css = await readFile(file, "utf8");
  await rm(file);
  return html.replace(link[0], () => `<style>${css.trim()}</style>`);
}

/** Files that guests never load, so they must not be on the offline list. */
const NOT_FOR_OFFLINE = ["sw.js", "_headers"];

async function writeServiceWorker(root: string, dist: string): Promise<void> {
  const files = (await readdir(dist, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && !entry.name.startsWith(".") && !NOT_FOR_OFFLINE.includes(entry.name))
    .map((entry) => path.relative(dist, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .sort();
  const isArt = (file: string) => file.startsWith("play-assets/") && !file.endsWith("-thumb.webp");
  const shell = files.filter((file) => !isArt(file));
  const art = files.filter(isArt);

  const fingerprint = async (names: string[]) => {
    const hash = createHash("sha256");
    for (const name of names) hash.update(name).update(await readFile(path.join(dist, name)));
    return hash.digest("hex").slice(0, 10);
  };

  const template = await readFile(path.join(root, "src/sw.js"), "utf8");
  const asList = (names: string[]) =>
    JSON.stringify(names.map((name) => (name === "index.html" ? "./" : name)));
  const worker = template
    .replace("__VERSION__", await fingerprint(shell))
    .replace("__SHELL__", asList(shell))
    .replace("__ART_VERSION__", await fingerprint(art))
    .replace("__ART__", asList(art));
  await writeFile(path.join(dist, "sw.js"), worker);
}
