/**
 * Pure Fisher-Yates shuffle returning a new array without mutating input.
 */
export function shuffleItems<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Draws a random item from a pool without repeating any ID in `seenIds`
 * until the entire pool has been exhausted, at which point it resets the cycle.
 */
export function drawWithoutRepeat<T extends { id: string }>(
  pool: readonly T[],
  seenIds: readonly string[],
  lastId: string | null = null,
  rng: () => number = Math.random
): { item: T | null; nextSeenIds: string[]; reshuffled: boolean } {
  if (pool.length === 0) {
    return { item: null, nextSeenIds: [], reshuffled: false };
  }

  const seenSet = new Set(seenIds);
  const unseen = pool.filter((item) => !seenSet.has(item.id));

  if (unseen.length > 0) {
    const picked = unseen[Math.floor(rng() * unseen.length)] ?? unseen[0];
    return {
      item: picked,
      nextSeenIds: [...seenIds, picked.id],
      reshuffled: false,
    };
  }

  // All items in pool have been seen -> reshuffle fresh cycle, avoiding immediate back-to-back repeat
  const freshPool =
    pool.length > 1 && lastId
      ? pool.filter((item) => item.id !== lastId)
      : pool;
  const picked = freshPool[Math.floor(rng() * freshPool.length)] ?? pool[0];
  return {
    item: picked,
    nextSeenIds: [picked.id],
    reshuffled: true,
  };
}

/**
 * Pick a random item avoiding the immediately previous id when possible.
 */
export function pickNextDistinct<T extends { id: string }>(
  items: readonly T[],
  previousId: string | null,
  rng: () => number = Math.random
): T | null {
  if (items.length === 0) return null;
  if (items.length === 1) return items[0];

  const candidates = previousId
    ? items.filter((item) => item.id !== previousId)
    : items;
  const pool = candidates.length > 0 ? candidates : items;
  const index = Math.floor(rng() * pool.length);
  return pool[index] ?? pool[0];
}

export interface CompatibilityVerdict {
  percent: number;
  title: string;
  description: string;
}

export function getCompatibilityVerdict(
  matches: number,
  total: number
): CompatibilityVerdict {
  const safeTotal = Math.max(1, total);
  const clampedMatches = Math.max(0, Math.min(matches, safeTotal));
  const percent = Math.round((clampedMatches / safeTotal) * 100);

  if (percent >= 85) {
    return {
      percent,
      title: "Tâm đầu ý hợp",
      description:
        "Hai bạn đọc vị nhau quá chuẩn! Đúng kiểu chỉ cần nhìn ánh mắt là hiểu đối phương sắp chọn gì.",
    };
  }
  if (percent >= 60) {
    return {
      percent,
      title: "Cực kỳ ăn ý",
      description:
        "Hiểu nhau khá sâu rồi đấy, chỉ còn vài góc nhỏ thú vị để tiếp tục khám phá trong đêm nay thôi.",
    };
  }
  if (percent >= 35) {
    return {
      percent,
      title: "Vừa quen vừa bất ngờ",
      description:
        "Có điểm chung nhưng vẫn còn nhiều bất ngờ dễ thương. Chơi thêm vài lá Deep Talk là lên trình ngay!",
    };
  }
  return {
    percent,
    title: "Hai thế giới thú vị",
    description:
      "Khác gu mới vui! Đây chính là dịp hoàn hảo để hai bạn kể nhau nghe nhiều hơn về sở thích thật của mình.",
    };
}

/**
 * Generates a hidden bomb fuse duration in milliseconds (default 12s–26s).
 */
export function generateBombDurationMs(
  minMs = 12000,
  maxMs = 26000,
  rng: () => number = Math.random
): number {
  const low = Math.min(minMs, maxMs);
  const high = Math.max(minMs, maxMs);
  return Math.round(low + rng() * (high - low));
}
