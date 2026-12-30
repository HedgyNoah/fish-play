import { useEffect, useRef, useState } from "react";
import { playMatchChime, playTickSound, playTone } from "./sound.ts";

export type Side = "top" | "bottom";
export type TapPhase = "ready" | "countdown" | "playing" | "finished";

export interface TapRules {
  /** How far one tap moves the marker. */
  step: number;
  /** Distance from the middle that wins the round. */
  winAt: number;
}

const COUNTDOWN_MS = 650;
// Both players are still tapping when a round ends, so "play again" waits a moment.
const REPLAY_LOCK_MS = 1000;

/** Marker after one tap. -100 means the top player has won, 100 the bottom player. */
export function nextTapPos(pos: number, side: Side, { step, winAt }: TapRules): number {
  if (Math.abs(pos) >= winAt) return pos;
  const next = pos + (side === "top" ? -step : step);
  if (Math.abs(next) < winAt) return next;
  return side === "top" ? -100 : 100;
}

/** Rounds of two people tapping against each other on one phone. */
export function useTapMatch(rules: TapRules) {
  const [phase, setPhase] = useState<TapPhase>("ready");
  const [countdown, setCountdown] = useState(3);
  // The ref is the live value, so two taps between renders both count.
  const [pos, setPos] = useState(0);
  const posRef = useRef(0);
  const [winner, setWinner] = useState<Side | null>(null);
  const [scores, setScores] = useState({ top: 0, bottom: 0 });
  const [replayReady, setReplayReady] = useState(false);

  useEffect(() => {
    if (phase !== "countdown") return;
    if (countdown <= 0) {
      setPhase("playing");
      playMatchChime();
      return;
    }
    playTickSound(countdown === 1);
    const timer = setTimeout(() => setCountdown((c) => c - 1), COUNTDOWN_MS);
    return () => clearTimeout(timer);
  }, [phase, countdown]);

  useEffect(() => {
    if (phase !== "finished") return;
    const timer = setTimeout(() => setReplayReady(true), REPLAY_LOCK_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  const move = (next: number) => {
    posRef.current = next;
    setPos(next);
  };

  const start = () => {
    move(0);
    setReplayReady(false);
    setWinner(null);
    setCountdown(3);
    setPhase("countdown");
  };

  /** Returns false when the tap does not count, so callers can skip its effects. */
  const tap = (side: Side): boolean => {
    if (phase !== "playing") return false;
    const next = nextTapPos(posRef.current, side, rules);
    if (next === posRef.current) return false;
    playTone(side === "top" ? 390 : 320, 40, "triangle", 0.05);
    move(next);
    if (Math.abs(next) === 100) {
      setWinner(side);
      setPhase("finished");
      setScores((s) => ({ ...s, [side]: s[side] + 1 }));
      playMatchChime();
    }
    return true;
  };

  return { phase, countdown, pos, winner, scores, replayReady, start, tap };
}

export type TapMatch = ReturnType<typeof useTapMatch>;
