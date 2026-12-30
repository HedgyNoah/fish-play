/** Kept apart from pairLink.ts so the lobby can ask without loading two-phone play. */
export const RELAY_URL: string =
  import.meta.env.VITE_RELAY_URL ??
  (import.meta.env.DEV && typeof window !== "undefined" ? `ws://${window.location.hostname}:8787` : "");

/** Two-phone play stays hidden in a build that was not told where its relay is. */
export const PAIRING_AVAILABLE = RELAY_URL !== "";

export interface PairInvite {
  room: string;
  key: string;
}

/** #ghep=<room>.<key>. Browsers never send the part after # to a server. */
const INVITE_HASH = /^#ghep=([\w-]{16})\.([\w-]{22})$/;

export function readInvite(hash: string): PairInvite | null {
  const parts = INVITE_HASH.exec(hash);
  return parts && { room: parts[1], key: parts[2] };
}
