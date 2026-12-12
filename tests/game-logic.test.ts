import test from "node:test";
import assert from "node:assert/strict";
import { parseQrGuestContext } from "../src/lib/qrContext.ts";
import {
  drawWithoutRepeat,
  generateBombDurationMs,
  getCompatibilityVerdict,
  pickNextDistinct,
  shuffleItems,
} from "../src/lib/deckUtils.ts";
import { DEEP_TALK_CARDS } from "../src/data/deepTalkDecks.ts";
import { TRUTH_OR_DARE_PROMPTS } from "../src/data/truthOrDare.ts";
import { QUIZ_QUESTIONS } from "../src/data/compatibilityQuiz.ts";
import { BOMB_CATEGORIES } from "../src/data/bombCategories.ts";
import { createPirateBarrel, stabPirateSlot } from "../src/lib/pirateEngine.ts";
import { checkCaroWinner, createCaroBoard } from "../src/lib/caroEngine.ts";
import {
  applyChessMove,
  createInitialChessState,
  getAllLegalMoves,
  getChessStatus,
} from "../src/lib/chessEngine.ts";

test("parseQrGuestContext parses valid Fish Homestay QR parameters", () => {
  const ctx = parseQrGuestContext(
    "?brand=fish&branch=189-nguyen-ngoc-vu&room=401-NNV"
  );
  assert.equal(ctx.brandKey, "fish");
  assert.equal(ctx.brandName, "Fish Homestay");
  assert.equal(ctx.branchSlug, "189-nguyen-ngoc-vu");
  assert.equal(ctx.branchLabel, "189 Nguyễn Ngọc Vũ");
  assert.equal(ctx.roomLabel, "401-NNV");
  assert.equal(ctx.hasQrContext, true);
});

test("parseQrGuestContext sanitizes untrusted room input and ignores unknown branch", () => {
  const ctx = parseQrGuestContext(
    "?brand=nymstay&branch=unknown-branch&room=<script>alert(1)</script>402"
  );
  assert.equal(ctx.brandKey, "nymstay");
  assert.equal(ctx.brandName, "Nymstay");
  assert.equal(ctx.branchSlug, null);
  assert.equal(ctx.branchLabel, null);
  assert.ok(ctx.roomLabel !== null);
  assert.ok(!ctx.roomLabel.includes("<"));
  assert.ok(!ctx.roomLabel.includes(">"));
  assert.ok(ctx.roomLabel.length <= 20);
});

test("parseQrGuestContext defaults cleanly with empty query", () => {
  const ctx = parseQrGuestContext("");
  assert.equal(ctx.brandKey, "fish");
  assert.equal(ctx.branchLabel, null);
  assert.equal(ctx.roomLabel, null);
  assert.equal(ctx.hasQrContext, false);
});

test("shuffleItems preserves elements without mutating input", () => {
  const input = [1, 2, 3, 4, 5];
  const output = shuffleItems(input, () => 0.42);
  assert.deepEqual(input, [1, 2, 3, 4, 5]);
  assert.deepEqual([...output].sort((a, b) => a - b), [1, 2, 3, 4, 5]);
});

test("drawWithoutRepeat exhausts every card before reshuffling and avoids back-to-back repeat", () => {
  const pool = [{ id: "1" }, { id: "2" }, { id: "3" }];
  let seen: string[] = [];
  let lastId: string | null = null;
  const firstCycle: string[] = [];

  for (let i = 0; i < 3; i += 1) {
    const res = drawWithoutRepeat(pool, seen, lastId, () => 0);
    assert.ok(res.item);
    assert.equal(res.reshuffled, false);
    firstCycle.push(res.item.id);
    seen = res.nextSeenIds;
    lastId = res.item.id;
  }

  assert.deepEqual([...firstCycle].sort(), ["1", "2", "3"]);

  // 4th draw triggers reshuffle and does not repeat the 3rd card immediately
  const nextCycle = drawWithoutRepeat(pool, seen, lastId, () => 0);
  assert.equal(nextCycle.reshuffled, true);
  assert.ok(nextCycle.item);
  assert.notEqual(nextCycle.item.id, lastId);
  assert.deepEqual(nextCycle.nextSeenIds, [nextCycle.item.id]);
});

test("pickNextDistinct avoids immediate repeat when multiple items exist", () => {
  const pool = [{ id: "a" }, { id: "b" }];
  const picked = pickNextDistinct(pool, "a", () => 0);
  assert.equal(picked?.id, "b");
  assert.equal(pickNextDistinct([], null), null);
  assert.equal(pickNextDistinct([{ id: "only" }], "only")?.id, "only");
});

test("getCompatibilityVerdict handles boundaries and zero total safely", () => {
  assert.equal(getCompatibilityVerdict(5, 5).percent, 100);
  assert.equal(getCompatibilityVerdict(5, 5).title, "Tâm đầu ý hợp");
  assert.equal(getCompatibilityVerdict(0, 0).percent, 0);
  assert.equal(getCompatibilityVerdict(3, 5).title, "Cực kỳ ăn ý");
  assert.equal(getCompatibilityVerdict(1, 5).title, "Hai thế giới thú vị");
});

test("generateBombDurationMs stays within configured bounds", () => {
  assert.equal(generateBombDurationMs(12000, 26000, () => 0), 12000);
  assert.equal(generateBombDurationMs(12000, 26000, () => 0.5), 19000);
  assert.equal(generateBombDurationMs(12000, 26000, () => 1), 26000);
});

test("content packs have unique IDs and valid structures", () => {
  const checkUnique = (ids: string[], label: string) => {
    assert.equal(new Set(ids).size, ids.length, `Duplicate IDs in ${label}`);
  };
  checkUnique(DEEP_TALK_CARDS.map((c) => c.id), "DEEP_TALK_CARDS");
  checkUnique(TRUTH_OR_DARE_PROMPTS.map((p) => p.id), "TRUTH_OR_DARE_PROMPTS");
  checkUnique(QUIZ_QUESTIONS.map((q) => q.id), "QUIZ_QUESTIONS");
  checkUnique(BOMB_CATEGORIES.map((b) => b.id), "BOMB_CATEGORIES");

  for (const q of QUIZ_QUESTIONS) {
    assert.equal(q.options.length, 4);
    for (const opt of q.options) {
      assert.ok(opt.trim().length > 0);
    }
  }

  // Enforce >= 20 items per deck / mode+type / quiz pack / bomb categories
  for (const deckId of ["flirty", "couple", "besties", "late-night"] as const) {
    const count = DEEP_TALK_CARDS.filter((c) => c.deckId === deckId).length;
    assert.ok(count >= 20, `Deep Talk deck ${deckId} has only ${count} cards`);
  }

  for (const mode of ["spicy", "party", "chill"] as const) {
    for (const type of ["truth", "dare"] as const) {
      const count = TRUTH_OR_DARE_PROMPTS.filter(
        (p) => p.mode === mode && p.type === type
      ).length;
      assert.ok(
        count >= 20,
        `Truth or Dare ${mode}/${type} has only ${count} prompts`
      );
    }
  }

  for (const packId of ["romance", "daily", "travel"] as const) {
    const count = QUIZ_QUESTIONS.filter((q) => q.packId === packId).length;
    assert.ok(count >= 20, `Quiz pack ${packId} has only ${count} questions`);
  }

  assert.ok(
    BOMB_CATEGORIES.length >= 20,
    `Bomb categories has only ${BOMB_CATEGORIES.length} items`
  );
});

test("pirateEngine triggers pop only on secret trap slot and ignores duplicate stabs", () => {
  // rng = 0.25 with 12 slots -> trapSlot = 3
  let state = createPirateBarrel(12, () => 0.25);
  assert.equal(state.trapSlot, 3);

  state = stabPirateSlot(state, 0);
  assert.equal(state.popped, false);
  assert.deepEqual(state.stabbedSlots, [0]);

  // Duplicate stab is a no-op
  state = stabPirateSlot(state, 0);
  assert.deepEqual(state.stabbedSlots, [0]);

  // Stabbing trap slot triggers pop
  state = stabPirateSlot(state, 3);
  assert.equal(state.popped, true);
  assert.equal(state.poppedSlot, 3);
});

test("caroEngine detects 5-in-a-row diagonal win", () => {
  const board = createCaroBoard(11);
  for (let i = 0; i < 4; i += 1) {
    board[2 + i][2 + i] = "X";
  }
  assert.equal(checkCaroWinner(board, 5, 5, 5), null);

  board[6][6] = "X";
  const result = checkCaroWinner(board, 6, 6, 5);
  assert.ok(result);
  assert.equal(result.winner, "X");
  assert.equal(result.line.length, 5);
});

test("chessEngine generates 20 opening moves and detects Fool's Mate checkmate", () => {
  let state = createInitialChessState();
  assert.equal(getAllLegalMoves(state).length, 20);
  assert.equal(getChessStatus(state), "playing");

  // 1. f3 e5 2. g4 Qh4#
  state = applyChessMove(state, { from: { r: 6, c: 5 }, to: { r: 5, c: 5 } });
  state = applyChessMove(state, { from: { r: 1, c: 4 }, to: { r: 3, c: 4 } });
  state = applyChessMove(state, { from: { r: 6, c: 6 }, to: { r: 4, c: 6 } });
  state = applyChessMove(state, { from: { r: 0, c: 3 }, to: { r: 4, c: 7 } });

  assert.equal(getChessStatus(state), "checkmate");
});
