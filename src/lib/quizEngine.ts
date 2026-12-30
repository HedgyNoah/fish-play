import type { QuizQuestion } from "../types/play.ts";
import { shuffleItems } from "./deckUtils.ts";

/** The two people sharing the phone. Seat 0 always answers first. */
export type Seat = 0 | 1;

/**
 * match: both answer every question about themselves, and equal answers score.
 * guess: half the questions are about each person, and the other one guesses.
 */
export type QuizStyle = "match" | "guess";

export interface QuizRound {
  question: QuizQuestion;
  subject: Seat | "both";
}

/** Chosen option index, or null when the player skipped or ran out of time. */
export type QuizPick = number | null;

export interface QuizGame {
  style: QuizStyle;
  rounds: QuizRound[];
  picks: [QuizPick[], QuizPick[]];
}

export type QuizStage =
  | { kind: "handoff"; seat: Seat }
  | { kind: "answer"; seat: Seat; round: number }
  | { kind: "reveal"; round: number }
  | { kind: "report" };

export interface QuizState {
  game: QuizGame;
  stage: QuizStage;
}

export type QuizAction =
  | { type: "ready" }
  | { type: "pick"; pick: QuizPick }
  | { type: "next" }
  | { type: "report" };

export function startQuiz(
  pool: readonly QuizQuestion[],
  style: QuizStyle,
  count: number,
  rng: () => number = Math.random
): QuizState {
  const questions = shuffleItems(pool, rng).slice(0, count);
  const half = Math.ceil(questions.length / 2);
  const rounds = questions.map((question, i): QuizRound => ({
    question,
    subject: style === "match" ? "both" : i < half ? 0 : 1,
  }));
  return {
    game: { style, rounds, picks: [[], []] },
    stage: { kind: "handoff", seat: 0 },
  };
}

/** Actions that do not belong to the current stage leave the state unchanged. */
export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  const { game, stage } = state;
  const last = game.rounds.length - 1;

  switch (action.type) {
    case "ready":
      if (stage.kind !== "handoff") return state;
      return { game, stage: { kind: "answer", seat: stage.seat, round: 0 } };

    case "pick": {
      if (stage.kind !== "answer") return state;
      const { seat, round } = stage;
      const mine = [...game.picks[seat], action.pick];
      const picks: QuizGame["picks"] =
        seat === 0 ? [mine, game.picks[1]] : [game.picks[0], mine];
      return {
        game: { ...game, picks },
        stage:
          round < last
            ? { kind: "answer", seat, round: round + 1 }
            : seat === 0
              ? { kind: "handoff", seat: 1 }
              : { kind: "reveal", round: 0 },
      };
    }

    case "next":
      if (stage.kind !== "reveal") return state;
      return {
        game,
        stage:
          stage.round < last
            ? { kind: "reveal", round: stage.round + 1 }
            : { kind: "report" },
      };

    case "report":
      return stage.kind === "reveal" ? { game, stage: { kind: "report" } } : state;
  }
}

/** skipped: at least one person passed or ran out of time, so nobody is scored on it. */
export type QuizOutcome = "match" | "miss" | "skipped";

export function outcomeOf(game: QuizGame, round: number): QuizOutcome {
  const a = game.picks[0][round] ?? null;
  const b = game.picks[1][round] ?? null;
  if (a === null || b === null) return "skipped";
  return a === b ? "match" : "miss";
}

export interface QuizScore {
  matches: number;
  /** Rounds both people answered. */
  total: number;
  /** guess style only: how many of the other person's answers each seat got right. */
  guessed: [{ right: number; of: number }, { right: number; of: number }];
}

export function scoreQuiz(game: QuizGame): QuizScore {
  const score: QuizScore = {
    matches: 0,
    total: 0,
    guessed: [
      { right: 0, of: 0 },
      { right: 0, of: 0 },
    ],
  };
  game.rounds.forEach(({ subject }, round) => {
    const outcome = outcomeOf(game, round);
    if (outcome === "skipped") return;
    score.total += 1;
    if (outcome === "match") score.matches += 1;
    if (subject === "both") return;
    const guesser = score.guessed[subject === 0 ? 1 : 0];
    guesser.of += 1;
    if (outcome === "match") guesser.right += 1;
  });
  return score;
}

/**
 * Fills the {who} slot in a question. `viewer` is the seat holding the phone, or
 * null on the reveal, where both people are looking.
 */
export function questionText(
  round: QuizRound,
  names: readonly [string, string],
  viewer: Seat | null
): string {
  const { subject, question } = round;
  const who = subject === "both" || subject === viewer ? "bạn" : names[subject];
  const text = question.question.replaceAll("{who}", who);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
