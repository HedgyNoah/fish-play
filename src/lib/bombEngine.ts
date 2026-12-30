/**
 * The hidden fuse. Time burns it down and so does every pass, so quick hands
 * bring the blast closer instead of stretching the round.
 */
export interface BombFuse {
  endsAt: number;
  passes: number;
  /** Taps before this moment are ignored while the phone changes hands. */
  handoverUntil: number;
}

const SHORTEST_MS = 12000;
const LONGEST_MS = 26000;
export const PASS_BURN_MS = 1200;
export const HANDOVER_MS = 800;
/** Shorter than a handover, so a bomb on its last breath blows up on whoever just took it. */
const LAST_BREATH_MS = 700;
const URGENT_MS = 4500;

export function lightFuse(now: number, rng: () => number = Math.random): BombFuse {
  return {
    endsAt: now + Math.round(SHORTEST_MS + rng() * (LONGEST_MS - SHORTEST_MS)),
    passes: 0,
    handoverUntil: now + HANDOVER_MS,
  };
}

/** Returns the same fuse when the tap does not count. */
export function passBomb(fuse: BombFuse, now: number): BombFuse {
  if (now < fuse.handoverUntil || now >= fuse.endsAt) return fuse;
  return {
    endsAt: Math.max(fuse.endsAt - PASS_BURN_MS, now + LAST_BREATH_MS),
    passes: fuse.passes + 1,
    handoverUntil: now + HANDOVER_MS,
  };
}

export const isUrgent = (fuse: BombFuse, now: number): boolean => fuse.endsAt - now < URGENT_MS;
