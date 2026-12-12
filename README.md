# Fish Play (`fish-guest-experience`)

QR-accessed, offline-capable in-room web game & light guest hub for **Fish Homestay** (Phase 7 of the Fish Homestay Digital Ecosystem).

100% static and client-side in V1 — zero backend load, zero login required, no private guest answers stored or transmitted.

## V1 Experiences

1. **Deep Talk (Thẻ Trò Chuyện)** — 4 original Vietnamese decks (*Đôi mình*, *Hội bạn thân*, *Đêm muộn*, *Nhiệt hơn chút*) with intensity filters, shuffle-without-repeats, in-session favorites, and judgment-free skip.
2. **Thật hay Thách (Truth or Dare)** — Pass-and-play for 2–8 players, *Chill & Vui* or *Tiệc đêm* modes, random spinner, consent-first skip/lite alternative, and in-session custom prompt composer.
3. **Ai Hiểu Nhau Hơn? (Compatibility Quiz)** — 2-player pass-the-phone quiz across 3 themed packs with anti-peek screen guards, instant match reveal, and final compatibility summary.
4. **Mini-Games Chạm & Hẹn Giờ**
   - **Đấu Chạm (Tap Duel):** Split-screen 2-player multi-touch tug-of-war (top player rotated 180°).
   - **Truyền Bom (Bomb Pass):** Randomized hidden countdown timer with synthesized Web Audio ticking/pop (mute toggle) and Vietnamese word categories.
5. **Góc Khách Lưu Trú (Light Guest Hub)** — Non-sensitive room tips, check-out reminder, Zalo/Hotline support links, and QR context badge (`?branch=189-nguyen-ngoc-vu&room=401-NNV`).

## QR URL Parameters (Display Only — Not Auth)

Example printed QR link for a room:

```text
https://play.fishhomestay.vn/?brand=fish&branch=189-nguyen-ngoc-vu&room=401-NNV
```

- `brand`: `fish` (default) or `nymstay`
- `branch`: `189-nguyen-ngoc-vu` | `14-ngo-67-thai-thinh` | `duong-quang-ham` | `219-nguyen-ngoc-vu` | `trung-kinh`
- `room`: sanitized room label (max 20 alphanumeric/dash/space chars)

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5175`.

## Verification

```bash
npm run typecheck
npm test
npm run build
```
