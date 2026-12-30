# Fish Play (`fish-guest-experience`)

QR-accessed, offline-capable in-room web game & light guest hub for **Fish Homestay** (Phase 7 of the Fish Homestay Digital Ecosystem).

A static site with no login and no database. Every game works on one phone, offline. The three card games can also run on two phones, see [Two phones](#two-phones).

## V1 Experiences

1. **Deep Talk (Thẻ Trò Chuyện)** — 4 original Vietnamese decks (*Đôi mình*, *Hội bạn thân*, *Đêm muộn*, *Nhiệt hơn chút*) with intensity filters, shuffle-without-repeats, in-session favorites, and judgment-free skip.
2. **Thật hay Thách (Truth or Dare)** — Pass-and-play for 2–8 players, *Táo bạo* (18+), *Tiệc đêm* or *Chill* modes, random spinner, consent-first skip/lite alternative, and in-session custom prompt composer.
3. **Ai Hiểu Nhau Hơn? (Compatibility Quiz)** — 2-player quiz on one phone. Two styles: *Hợp nhau cỡ nào?* (both answer the same questions) and *Ai hiểu ai hơn?* (half the questions are about each person and the other guesses). Each person answers a whole turn, so the phone changes hands once. Then the answers open side by side and a report shows the result. Three topics, 6/10/16 questions, optional 20-second timer. Skipped questions are not scored.
4. **Phân thắng bại (Versus games)**
   - **Thùng Hải Tặc (Pirate Barrel):** 2 to 6 players take turns pushing swords into 12 or 16 slots. The secret slot launches Fish and gives a penalty.
   - **Kéo Co (Tug of War):** Split-screen tapping for two, with the top side rotated 180°.
   - **Đấu Chạm (Tap Duel):** Two players tap their own half and push their colour across the screen. The tap areas never move, so no tap counts for the other side.
   - **Truyền Bom (Bomb Pass):** Hidden 12 to 26 second fuse with Web Audio ticking (mute toggle) and Vietnamese word categories. Every pass burns 1.2 seconds off the fuse, and the next player holds the bomb for at least 0.8 seconds, so a round lasts 3 to 8 passes at a normal pace and never more than 14 (`src/lib/bombEngine.ts`).
   - **Cờ Caro:** Five in a row on an 11×11 or 13×13 board.
   - **Cờ Vua (Chess):** Full rules with move hints, undo and an optional board flip.
5. **Góc Khách Lưu Trú (Light Guest Hub)** — Non-sensitive room tips, check-out reminder, Zalo/Hotline support links, and QR context badge (`?branch=189-nguyen-ngoc-vu&room=401-NNV`).

## Two phones

*Ai Hiểu Nhau Hơn?*, *Deep Talk* and *Thật hay Thách* have a "Chơi hai máy" button. The first phone shows a QR code, the second one scans it, and both screens stay in step. In the quiz both people answer at the same time.

- The phones do not need the same wifi. Messages pass through a small Cloudflare Worker in `relay/`.
- The relay stores nothing and cannot read the messages. They are encrypted with a key that exists only in the invite link, after the `#`, which browsers never send to a server.
- A phone that locks, reloads or loses signal rejoins on its own and gets the current state from the other phone.
- `src/lib/pairGame.ts` holds the rules, `pairSync.ts` keeps the two copies equal, and `pairLink.ts` handles the connection and the encryption.

The relay runs at `fish-play-relay.fishhomestay.workers.dev` on Cloudflare's free plan. `.env.production` tells the build that address, and without it the button stays hidden. After changing anything in `relay/`, publish it again:

```bash
npm --prefix relay install
npm --prefix relay run deploy
```

Add any new site address to `ALLOWED_ORIGINS` in `relay/wrangler.jsonc`.

## How it loads fast

- The app is written as React code and bundled with Preact.
- `scripts/fastStart.ts` runs at the end of the build. It writes the lobby and the styles into `index.html` and lists every file in `sw.js`.
- Each game is its own file. The rest download in the background once the lobby is up.
- After one visit the service worker (`src/sw.js`) opens the site from the phone and every game works offline. A new release downloads in the background and shows on the next visit.
- The fonts in `public/fonts` are cut down to Vietnamese and basic Latin.

## Publishing

The live site is `https://fish-play.fishhomestay.workers.dev`, on the same Cloudflare account as the relay. Use this address for QR codes and links.

```bash
npm --prefix relay install   # once, for Cloudflare's wrangler tool
relay/node_modules/.bin/wrangler login   # once per computer
npm run deploy
```

It takes about three minutes. Cloudflare's servers switch to a new version one by one, so `scripts/publish.ts` first adds the new files next to the live ones and only then switches the page. Do not run `wrangler deploy` by hand for the site, or guests can meet a page whose files are not there yet.

Guests who have opened the site before see the new version on their next visit.

The first address, `https://hedgynoah.github.io/fish-play/`, still works for old links. It is GitHub Pages, served from the `gh-pages` branch, which holds only build output. To update it, run `npm run build -- --base=/fish-play/`, replace everything on `gh-pages` with the contents of `dist/` plus an empty `.nojekyll`, and push.

## QR URL Parameters (Display Only — Not Auth)

Example printed QR link for a room:

```text
https://fish-play.fishhomestay.workers.dev/?brand=fish&branch=189-nguyen-ngoc-vu&room=401-NNV
```

- `brand`: `fish` (default) or `nymstay`
- `branch`: `189-nguyen-ngoc-vu` | `14-ngo-67-thai-thinh` | `duong-quang-ham` | `219-nguyen-ngoc-vu` | `trung-kinh`
- `room`: sanitized room label (max 20 alphanumeric/dash/space chars)

## Local Development

```bash
npm install
npm run dev
npm run relay   # second terminal, only for two-phone play (run `npm --prefix relay install` once)
```

Open `http://localhost:5175`.

To try two real phones on your wifi, start the site with `npm run dev -- --host` and open the "Network" address it prints. Over plain http the browser offers no encryption, so this development setup sends game messages unencrypted inside your wifi. A real build refuses to do that.

## Verification

```bash
npm run typecheck
npm test   # needs a Node version that runs .ts files, tested on 24
npm run build
```
