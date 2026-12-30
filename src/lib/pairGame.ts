import type {
  CardIntensity,
  DeepTalkCard,
  DeepTalkDeckId,
  QuizPackId,
  QuizQuestion,
  TodMode,
  TodPrompt,
} from "../types/play.ts";
import { shuffleItems } from "./deckUtils.ts";
import type { QuizGame, QuizPick, QuizStyle, Seat } from "./quizEngine.ts";

/**
 * The card games on two phones. Both phones run this reducer over the same state,
 * and pairSync.ts keeps the two copies equal.
 *
 * Every action names the exact moment it answers (a round, a card, a turn). When
 * both people tap "next" together, the second tap finds that moment gone and does
 * nothing, so nothing is ever skipped twice.
 */
export type PairGameId = "compatibility-quiz" | "deep-talk" | "truth-or-dare";
export type DeckFilter = "all" | CardIntensity;

export interface PairChoice {
  gameId: PairGameId;
  style: QuizStyle;
  packId: QuizPackId;
  count: number;
  timed: boolean;
  deckId: DeepTalkDeckId;
  intensity: DeckFilter;
  mode: TodMode;
}

/** Cards and questions travel as ids, which keeps every message small. */
export type PairStage =
  | { kind: "choose" }
  | {
      kind: "quiz";
      style: QuizStyle;
      timed: boolean;
      rounds: { id: string; subject: Seat | "both" }[];
      picks: [QuizPick[], QuizPick[]];
      /** Answers opened so far. Past the last round, the report shows. */
      opened: number;
    }
  | { kind: "talk"; cardIds: string[]; index: number }
  | {
      kind: "dare";
      mode: TodMode;
      turn: number;
      active: Seat;
      /** Whole prompt, because players can write their own. */
      prompt: TodPrompt | null;
      flipped: boolean;
      seenIds: string[];
    };

export interface PairState {
  names: [string, string];
  choice: PairChoice;
  stage: PairStage;
}

export type PairAction =
  | { type: "name"; seat: Seat; name: string }
  | { type: "choose"; patch: Partial<PairChoice> }
  | { type: "begin"; stage: PairStage }
  | { type: "menu" }
  | { type: "pick"; seat: Seat; round: number; pick: QuizPick }
  | { type: "open"; from: number }
  | { type: "openAll" }
  | { type: "nextCard"; from: number }
  | { type: "draw"; turn: number; prompt: TodPrompt; seenIds: string[] }
  | { type: "flip"; turn: number; flipped: boolean }
  | { type: "passTurn"; turn: number };

export const NAME_MAX = 14;

export function newPairState(gameId: PairGameId): PairState {
  return {
    names: ["", ""],
    choice: {
      gameId,
      style: "match",
      packId: "romance",
      count: 10,
      timed: true,
      deckId: "flirty",
      intensity: "all",
      mode: "spicy",
    },
    stage: { kind: "choose" },
  };
}

export const otherSeat = (seat: Seat): Seat => (seat === 0 ? 1 : 0);

export const answered = (stage: PairStage & { kind: "quiz" }, seat: Seat): boolean =>
  stage.picks[seat].length >= stage.rounds.length;

/** True when a new game may replace the current one without cutting anybody off. */
function isOver(stage: PairStage): boolean {
  if (stage.kind === "choose") return true;
  if (stage.kind === "quiz") return stage.opened >= stage.rounds.length;
  return stage.kind === "talk" && stage.index >= stage.cardIds.length;
}

export function pairReducer(state: PairState, action: PairAction): PairState {
  const { stage } = state;
  const at = (next: PairStage): PairState => ({ ...state, stage: next });

  switch (action.type) {
    case "name": {
      const name = action.name.slice(0, NAME_MAX);
      return {
        ...state,
        names: action.seat === 0 ? [name, state.names[1]] : [state.names[0], name],
      };
    }

    case "choose":
      return stage.kind === "choose"
        ? { ...state, choice: { ...state.choice, ...action.patch } }
        : state;

    case "begin":
      return isOver(stage) ? at(action.stage) : state;

    case "menu":
      return stage.kind === "choose" ? state : at({ kind: "choose" });

    case "pick": {
      if (stage.kind !== "quiz") return state;
      const { seat, round, pick } = action;
      if (round !== stage.picks[seat].length || answered(stage, seat)) return state;
      const mine = [...stage.picks[seat], pick];
      return at({ ...stage, picks: seat === 0 ? [mine, stage.picks[1]] : [stage.picks[0], mine] });
    }

    case "open":
      if (stage.kind !== "quiz" || stage.opened !== action.from) return state;
      if (!answered(stage, 0) || !answered(stage, 1)) return state;
      return at({ ...stage, opened: Math.min(stage.opened + 1, stage.rounds.length) });

    case "openAll":
      if (stage.kind !== "quiz" || !answered(stage, 0) || !answered(stage, 1)) return state;
      return at({ ...stage, opened: stage.rounds.length });

    case "nextCard":
      return stage.kind === "talk" && stage.index === action.from
        ? at({ ...stage, index: stage.index + 1 })
        : state;

    case "draw":
      return stage.kind === "dare" && stage.turn === action.turn
        ? at({ ...stage, prompt: action.prompt, seenIds: action.seenIds, flipped: false })
        : state;

    case "flip":
      return stage.kind === "dare" && stage.turn === action.turn && stage.prompt
        ? at({ ...stage, flipped: action.flipped })
        : state;

    case "passTurn":
      return stage.kind === "dare" && stage.turn === action.turn && stage.prompt
        ? at({
            ...stage,
            turn: stage.turn + 1,
            active: otherSeat(stage.active),
            prompt: null,
            flipped: false,
          })
        : state;
  }
}

/** The phone that taps start shuffles once and sends the order, so both play the same deck. */
export function dealStage(
  choice: PairChoice,
  content: { questions: readonly QuizQuestion[]; cards: readonly DeepTalkCard[] },
  rng: () => number = Math.random
): PairStage {
  switch (choice.gameId) {
    case "compatibility-quiz": {
      const pool = content.questions.filter((q) => q.packId === choice.packId);
      const picked = shuffleItems(pool, rng).slice(0, choice.count);
      const half = Math.ceil(picked.length / 2);
      return {
        kind: "quiz",
        style: choice.style,
        timed: choice.timed,
        rounds: picked.map(({ id }, i) => ({
          id,
          subject: choice.style === "match" ? "both" : i < half ? 0 : 1,
        })),
        picks: [[], []],
        opened: 0,
      };
    }
    case "deep-talk":
      return {
        kind: "talk",
        cardIds: shuffleItems(
          content.cards.filter(
            (c) =>
              c.deckId === choice.deckId &&
              (choice.intensity === "all" || c.intensity === choice.intensity)
          ),
          rng
        ).map((c) => c.id),
        index: 0,
      };
    case "truth-or-dare":
      return {
        kind: "dare",
        mode: choice.mode,
        turn: 1,
        active: rng() < 0.5 ? 0 : 1,
        prompt: null,
        flipped: false,
        seenIds: [],
      };
  }
}

/**
 * Looks the ids up in this phone's own copy of the content. Null means the other
 * phone runs a version with cards this one does not have.
 */
export function lookUp<T extends { id: string }>(items: readonly T[], ids: string[]): T[] | null {
  const byId = new Map(items.map((item) => [item.id, item]));
  const found = ids.flatMap((id) => byId.get(id) ?? []);
  return found.length === ids.length ? found : null;
}

export function quizGameOf(
  stage: PairStage & { kind: "quiz" },
  questions: readonly QuizQuestion[]
): QuizGame | null {
  const found = lookUp(questions, stage.rounds.map((r) => r.id));
  return (
    found && {
      style: stage.style,
      rounds: found.map((question, i) => ({ question, subject: stage.rounds[i].subject })),
      picks: stage.picks,
    }
  );
}
