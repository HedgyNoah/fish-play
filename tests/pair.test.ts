import test from "node:test";
import assert from "node:assert/strict";
import { DEEP_TALK_CARDS } from "../src/data/deepTalkDecks.ts";
import { QUIZ_QUESTIONS } from "../src/data/compatibilityQuiz.ts";
import { TRUTH_OR_DARE_PROMPTS } from "../src/data/truthOrDare.ts";
import { scoreQuiz, type Seat } from "../src/lib/quizEngine.ts";
import {
  dealStage,
  newPairState,
  pairReducer,
  quizGameOf,
  type PairAction,
  type PairChoice,
  type PairState,
} from "../src/lib/pairGame.ts";
import { createPairSync, type PairSync, type SyncMessage } from "../src/lib/pairSync.ts";

const CONTENT = { questions: QUIZ_QUESTIONS, cards: DEEP_TALK_CARDS };

function begin(patch: Partial<PairChoice>): PairState {
  const state = newPairState("compatibility-quiz");
  const choice = { ...state.choice, ...patch };
  return pairReducer({ ...state, choice }, { type: "begin", stage: dealStage(choice, CONTENT) });
}

const run = (state: PairState, ...actions: PairAction[]) => actions.reduce(pairReducer, state);

test("both people answer at once, in any order, and nothing opens until both are done", () => {
  let state = begin({ gameId: "compatibility-quiz", count: 6 });
  const pick = (seat: Seat, round: number, option: number): PairAction => ({
    type: "pick",
    seat,
    round,
    pick: option,
  });
  state = run(state, pick(1, 0, 2), pick(1, 1, 2), pick(0, 0, 2), pick(1, 2, 0));
  assert.equal(run(state, { type: "open", from: 0 }), state);

  for (const seat of [0, 1] as Seat[])
    for (let round = 0; round < 6; round += 1) state = run(state, pick(seat, round, seat));
  assert.ok(state.stage.kind === "quiz");
  assert.deepEqual(state.stage.picks, [
    [2, 0, 0, 0, 0, 0],
    [2, 2, 0, 1, 1, 1],
  ]);
  const game = quizGameOf(state.stage, QUIZ_QUESTIONS);
  assert.ok(game);
  assert.equal(scoreQuiz(game).matches, 2);
});

test("two people tapping next together move one step, not two", () => {
  const talk = begin({ gameId: "deep-talk" });
  const next: PairAction = { type: "nextCard", from: 0 };
  const after = run(talk, next, next);
  assert.ok(after.stage.kind === "talk");
  assert.equal(after.stage.index, 1);

  const dare = run(begin({ gameId: "truth-or-dare" }), {
    type: "draw",
    turn: 1,
    prompt: TRUTH_OR_DARE_PROMPTS[0],
    seenIds: [],
  });
  const passed = run(dare, { type: "passTurn", turn: 1 }, { type: "passTurn", turn: 1 });
  assert.ok(dare.stage.kind === "dare" && passed.stage.kind === "dare");
  assert.equal(passed.stage.turn, 2);
  assert.notEqual(passed.stage.active, dare.stage.active);
});

test("a second start cannot wipe a game that is under way", () => {
  const state = begin({ gameId: "deep-talk" });
  assert.equal(run(state, { type: "begin", stage: dealStage(state.choice, CONTENT) }), state);
});

test("a round from a newer version of the content is reported, not shown broken", () => {
  const state = begin({ gameId: "compatibility-quiz" });
  assert.ok(state.stage.kind === "quiz");
  const rounds = [...state.stage.rounds, { id: "from-the-future", subject: "both" as const }];
  assert.equal(quizGameOf({ ...state.stage, rounds }, QUIZ_QUESTIONS), null);
});

type Message = SyncMessage<PairState, PairAction>;

/** Two phones and a relay that can lose the signal or reload a page at any moment. */
class Pair {
  phones: [PairSync<PairState, PairAction>, PairSync<PairState, PairAction>];
  wires: [Message[], Message[]] = [[], []];
  up = true;
  loads = 0;

  constructor() {
    this.phones = [this.load(0), this.load(1)];
    this.greet();
  }
  load(seat: Seat) {
    return createPairSync<PairState, PairAction>({
      seat,
      initial: newPairState(seat === 0 ? "deep-talk" : "compatibility-quiz"),
      reducer: pairReducer,
      send: (m) => {
        if (this.up) this.wires[seat].push(structuredClone(m));
      },
      onChange: () => {},
      run: `load-${(this.loads += 1)}`,
    });
  }
  greet() {
    this.phones.forEach((p) => p.greet());
  }
  /** Delivers one waiting message from the given phone. */
  step(from: Seat) {
    const m = this.wires[from].shift();
    if (m) this.phones[1 - from].receive(m);
  }
  settle() {
    while (this.wires[0].length + this.wires[1].length > 0) {
      this.step(0);
      this.step(1);
    }
  }
  drop() {
    this.up = false;
    this.wires = [[], []];
  }
  reconnect() {
    this.up = true;
    this.greet();
  }
  same() {
    assert.deepEqual(this.phones[0].view(), this.phones[1].view());
    return this.phones[0].view();
  }
}

test("the second phone starts from the first phone's choice", () => {
  const pair = new Pair();
  pair.settle();
  assert.equal(pair.same().choice.gameId, "deep-talk");
});

test("the second phone sees its own tap before the first phone confirms it", () => {
  const pair = new Pair();
  pair.settle();
  pair.phones[1].dispatch({ type: "name", seat: 1, name: "Mai" });
  assert.equal(pair.phones[1].view().names[1], "Mai");
  assert.equal(pair.phones[0].view().names[1], "");
  pair.settle();
  assert.equal(pair.same().names[1], "Mai");
});

test("a reloaded first phone gets the game back, with taps it had not seen", () => {
  const pair = new Pair();
  pair.settle();
  const { choice } = pair.phones[0].view();
  pair.phones[0].dispatch({ type: "begin", stage: dealStage(choice, CONTENT) });
  pair.settle();
  pair.drop();
  pair.phones[1].dispatch({ type: "nextCard", from: 0 });
  pair.phones[0] = pair.load(0);
  pair.reconnect();
  pair.settle();
  const { stage } = pair.same();
  assert.ok(stage.kind === "talk");
  assert.equal(stage.index, 1);
});

test("random drops, reloads and delays never lose or repeat an answer", () => {
  let seed = 7;
  const rng = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let game = 0; game < 300; game += 1) {
    const pair = new Pair();
    pair.settle();
    pair.phones[0].dispatch({ type: "choose", patch: { gameId: "compatibility-quiz", count: 16 } });
    pair.phones[0].dispatch({
      type: "begin",
      stage: dealStage(pair.phones[0].view().choice, CONTENT, rng),
    });
    pair.settle();

    const given: [number[], number[]] = [[], []];
    while (given[0].length < 16 || given[1].length < 16) {
      const seat: Seat = rng() < 0.5 ? 0 : 1;
      const roll = rng();
      if (roll < 0.5 && given[seat].length < 16) {
        const pick = Math.floor(rng() * 4);
        pair.phones[seat].dispatch({ type: "pick", seat, round: given[seat].length, pick });
        given[seat].push(pick);
      } else if (roll < 0.9) pair.step(seat);
      else if (roll < 0.95) pair.drop();
      else pair.reconnect();
    }
    pair.reconnect();
    pair.settle();
    const { stage } = pair.same();
    assert.ok(stage.kind === "quiz");
    assert.deepEqual(stage.picks, given, `game ${game}`);
  }
});
