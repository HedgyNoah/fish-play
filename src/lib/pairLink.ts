import { RELAY_URL, type PairInvite } from "./pairing.ts";
import type { Seat } from "./quizEngine.ts";

/** Everything a phone needs to enter a room. `key` never leaves the two phones. */
export interface PairTicket {
  room: string;
  key: string;
  seat: Seat;
}

export type LinkStatus =
  /** No connection to the relay right now. Retries on its own. */
  | "connecting"
  /** In the room, and the other phone is not. */
  | "alone"
  | "together"
  /** Two other phones, or another tab of this one, already hold the room. Final. */
  | "full";

export interface PairLink {
  send: (message: unknown) => void;
  close: () => void;
}

const STORE_KEY = "fish-play-room";

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const raw = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const randomId = (bytes: number) => toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));

/** The invite keeps the room and branch from the QR in the page address. */
export function inviteUrl(ticket: PairTicket, pageUrl: string): string {
  const url = new URL(pageUrl);
  url.hash = `ghep=${ticket.room}.${ticket.key}`;
  return url.href;
}

/**
 * The ticket for this tab: an invite wins, then the room the tab was already in,
 * then a new room.
 */
export function claimTicket(invite: PairInvite | null): Claim {
  const stored = readStore();
  if (invite && stored?.ticket.room !== invite.room) {
    return keep({ ticket: { ...invite, seat: 1 }, phone: randomId(12) });
  }
  return stored ?? keep({ ticket: { room: randomId(12), key: randomId(16), seat: 0 }, phone: randomId(12) });
}

type Claim = { ticket: PairTicket; phone: string };

function keep(claim: Claim): Claim {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(claim));
  } catch {
    // Private mode without storage: the room just does not survive a reload.
  }
  return claim;
}

function readStore(): Claim | null {
  try {
    return JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "null") as Claim | null;
  } catch {
    return null;
  }
}

export function forgetTicket(): void {
  try {
    sessionStorage.removeItem(STORE_KEY);
  } catch {
    // Nothing was stored.
  }
}

interface Cipher {
  seal: (message: unknown) => Promise<ArrayBuffer>;
  open: (data: ArrayBuffer) => Promise<unknown>;
}

async function makeCipher({ key, seat }: PairTicket): Promise<Cipher> {
  const text = new TextEncoder();
  const parse = (data: ArrayBuffer) => JSON.parse(new TextDecoder().decode(data)) as unknown;

  if (!crypto.subtle) {
    // Browsers only encrypt on https and localhost. A dev server opened from a phone
    // over plain http has neither, so it talks in the clear. A real build refuses.
    if (!import.meta.env.DEV) throw new Error("Encryption needs https");
    return {
      seal: async (message) => text.encode(JSON.stringify(message)).buffer,
      open: async (data) => parse(data),
    };
  }

  const secret = await crypto.subtle.importKey("raw", fromBase64Url(key), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
  // The sender's seat is part of the seal, so a message cannot be played back to its sender.
  const from = (sender: number) => new Uint8Array([sender]);
  return {
    async seal(message) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const body = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: from(seat) },
        secret,
        text.encode(JSON.stringify(message))
      );
      const out = new Uint8Array(12 + body.byteLength);
      out.set(iv);
      out.set(new Uint8Array(body), 12);
      return out.buffer;
    },
    async open(data) {
      const params = { name: "AES-GCM", iv: data.slice(0, 12), additionalData: from(1 - seat) };
      return parse(await crypto.subtle.decrypt(params, secret, data.slice(12)));
    },
  };
}

const RETRY_MS = [300, 1000, 2000, 4000];
const PING_MS = 15000;
const PONG_MS = 5000;

// Close codes from relay/src/index.ts.
const REPLACED = 4001;
const ROOM_FULL = 4003;

/** Stays connected to the room until closed, through locked screens and lost signal. */
export function openPairLink(
  { ticket, phone }: Claim,
  on: { status: (status: LinkStatus) => void; message: (message: unknown) => void }
): PairLink {
  const cipher = makeCipher(ticket);
  // Sealing and opening are async, so both directions go through a queue to keep their order.
  let outbox: Promise<unknown> = Promise.resolve();
  let inbox: Promise<unknown> = Promise.resolve();
  let socket: WebSocket | null = null;
  let tries = 0;
  let retry: number | undefined;
  let pongDue: number | undefined;
  let closed = false;

  const connect = () => {
    window.clearTimeout(retry);
    if (closed) return;
    const ws = new WebSocket(`${RELAY_URL}/r/${ticket.room}?seat=${ticket.seat}&phone=${phone}`);
    ws.binaryType = "arraybuffer";
    socket = ws;

    ws.onmessage = ({ data }: MessageEvent<string | ArrayBuffer>) => {
      if (socket !== ws) return;
      window.clearTimeout(pongDue);
      if (data === "pong") return;
      if (typeof data === "string") {
        tries = 0;
        const { seats } = JSON.parse(data) as { seats: [boolean, boolean] };
        // Queued behind earlier messages, so a goodbye never overtakes the last answer.
        inbox = inbox.then(() => {
          if (socket === ws) on.status(seats[0] && seats[1] ? "together" : "alone");
        });
        return;
      }
      inbox = inbox
        .then(async () => on.message(await (await cipher).open(data)))
        .catch((error: unknown) => console.error("Dropped a message from the other phone", error));
    };

    ws.onclose = ({ code }) => {
      if (socket !== ws || closed) return;
      window.clearTimeout(pongDue);
      if (code === ROOM_FULL || code === REPLACED) {
        closed = true;
        return on.status("full");
      }
      on.status("connecting");
      retry = window.setTimeout(connect, RETRY_MS[Math.min(tries, RETRY_MS.length - 1)]);
      tries += 1;
    };
  };

  /** A phone that slept often holds a dead socket that still looks open. */
  const check = () => {
    if (document.hidden || closed || !socket) return;
    if (socket.readyState === WebSocket.OPEN) {
      const ws = socket;
      ws.send("ping");
      window.clearTimeout(pongDue);
      pongDue = window.setTimeout(() => {
        if (socket !== ws) return;
        socket = null;
        ws.close();
        on.status("connecting");
        connect();
      }, PONG_MS);
    } else if (socket.readyState === WebSocket.CLOSED) {
      tries = 0;
      connect();
    }
  };

  /**
   * Browsers can keep a page frozen after somebody leaves it, with its connection open,
   * and the other phone would think they are still here. Coming back runs onclose or
   * check, and both reconnect.
   */
  const hangUp = () => socket?.close();

  const pinging = window.setInterval(check, PING_MS);
  window.addEventListener("pagehide", hangUp);
  window.addEventListener("pageshow", check);
  document.addEventListener("visibilitychange", check);
  window.addEventListener("online", check);
  on.status("connecting");
  connect();

  return {
    send(message) {
      outbox = outbox
        .then(async () => {
          const data = await (await cipher).seal(message);
          // Lost messages are fine: the hello after a reconnect brings both phones level.
          if (socket?.readyState === WebSocket.OPEN) socket.send(data);
        })
        .catch((error: unknown) => console.error("Could not send to the other phone", error));
    },
    close() {
      closed = true;
      window.clearTimeout(retry);
      window.clearTimeout(pongDue);
      window.clearInterval(pinging);
      window.removeEventListener("pagehide", hangUp);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
      socket?.close();
    },
  };
}
