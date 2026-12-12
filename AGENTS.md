# fish-guest-experience (Fish Play) — Engineering Guidelines

- **Scope:** Standalone QR-accessed in-room guest experience & party/couple web games for **Fish Homestay** (and future Nymstay) — Phase 7 of the Fish Homestay Digital Ecosystem.
- **Zero backend & PMS isolation (V1):** Runs 100% client-side with static assets and local in-memory state. Never connect to PMS Supabase, PMS APIs, or Marketing Supabase from V1.
- **QR context is NOT authentication:** URL parameters (`?brand=`, `?branch=`, `?room=`) are strictly sanitized display hints for welcome messaging. Never expose door access codes, private Wi-Fi credentials, booking records, or guest PII via QR links or static bundles.
- **Privacy & consent:** Do not retain or transmit private guest answers, player names, or game outcomes. Always provide judgment-free skip options in conversation/challenge games.
- **Content originality:** All Vietnamese card decks, prompts, quizzes, and game rules must be original — never reproduce proprietary board-game decks.
- **Offline resilience:** Keep bundle lightweight and maintain the versioned service worker (`public/sw.js`) so guests can continue playing after initial load even if room signal fluctuates.
- **Design:** Cozy Night-Mode Lounge aesthetic (`#111612` deep sage-charcoal canvas, warm obsidian cards `#182019`, cream text `#F2F4EE`, terracotta glow `#E07A42`, sage `#789575`), Vietnamese UI, no emojis in UI. Game icons are the Fish mascot scenes from the approved concept canvas (flat, two colours: cream or night-ink line plus one terracotta/sage accent; no gloss, gradients, sparkles or sticker outlines; Fish is the only character). Outlined Lucide icons remain for UI controls (navigation, close, mute, etc.), tactile mobile-first interactions with `prefers-reduced-motion` support.
- **Git workflow:** `main` is the production branch. Create feature/fix branches (`feat/...`, `fix/...`) for changes and get owner approval before merging.
