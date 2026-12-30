import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

/**
 * Publishes dist/ without a moment where a guest's page asks for a file that is not
 * there. Cloudflare's servers switch to a new version one by one, for a minute or two,
 * and a page from one can ask another for its files. So:
 * 1. publish the new files next to the live ones, with the live page still in charge;
 * 2. once they have spread, switch the page. The last release's files stay for one more
 *    round, for guests who have it open.
 */
const SITE = "https://fish-play.fishhomestay.workers.dev/";
const DIST = path.resolve(import.meta.dirname, "../dist");
const SPREAD_MS = 90_000;
/** The files that decide which release a guest gets. */
const SWITCH = ["index.html", "sw.js"];

const inDist = (file: string) => path.join(DIST, file);

async function live(file: string): Promise<Buffer> {
  const url = new URL(file === "index.html" ? "./" : file, SITE);
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      if (!response.ok) throw new Error(`${url} answered ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 4) throw error;
      await sleep(attempt * 2000);
    }
  }
}

/** The files a release needs, which its sw.js lists. */
function filesOf(sw: string): string[] {
  const list = /const SHELL = (\[.*?\]);/s.exec(sw);
  if (!list) throw new Error("sw.js has no file list");
  return (JSON.parse(list[1]) as string[]).filter((file) => file !== "./");
}

function deploy(): void {
  const root = path.resolve(DIST, "..");
  execFileSync(path.join(root, "relay/node_modules/.bin/wrangler"), ["deploy"], { cwd: root, stdio: "inherit" });
}

const next = await Promise.all(SWITCH.map((file) => readFile(inDist(file))));
const current = await Promise.all(SWITCH.map(live));

for (const file of filesOf(current[1].toString())) {
  if (existsSync(inDist(file))) continue;
  await mkdir(path.dirname(inDist(file)), { recursive: true });
  await writeFile(inDist(file), await live(file));
}

const put = (contents: Buffer[]) => Promise.all(SWITCH.map((file, i) => writeFile(inDist(file), contents[i])));

try {
  await put(current);
  deploy();
} finally {
  await put(next);
}

console.log(`Waiting ${SPREAD_MS / 1000} seconds for the new files to spread`);
await sleep(SPREAD_MS);
await Promise.all(filesOf(next[1].toString()).map(live));

deploy();
console.log(`Published ${SITE}`);
