import { DurableObject } from "cloudflare:workers";

/**
 * Passes messages between the two phones in a room and keeps nothing.
 *
 * Game messages are binary frames the phones encrypt with a key that lives only in
 * the invite link, after the #, which browsers never send to a server. So this
 * code cannot read names or answers. Text frames are the relay's own: "ping" and
 * "pong", and `{"seats":[true,false]}` whenever somebody joins or leaves.
 */
interface Env {
  ROOMS: DurableObjectNamespace<Room>;
  /** Comma-separated site origins allowed to connect. */
  ALLOWED_ORIGINS: string;
}

interface Phone {
  id: string;
  seat: string;
}

const ROOM_PATH = /^\/r\/[\w-]{16}$/;
const PHONE_ID = /^[\w-]{16}$/;
/** `wrangler dev` and phones on the same wifi as a dev laptop. */
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1|10\.[\d.]+|192\.168\.[\d.]+)(:\d+)?$/;

const MAX_MESSAGE_BYTES = 16 * 1024;
const MAX_MESSAGES_PER_SECOND = 30;

// Close codes the app reads (src/lib/pairLink.ts).
const REPLACED = 4001;
const ROOM_FULL = 4003;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const seat = url.searchParams.get("seat") ?? "";
    const phone = url.searchParams.get("phone") ?? "";
    if (!ROOM_PATH.test(url.pathname) || !/^[01]$/.test(seat) || !PHONE_ID.test(phone)) {
      return new Response("Not found", { status: 404 });
    }
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected a WebSocket", { status: 426 });
    }
    const origin = request.headers.get("Origin") ?? "";
    const local = LOCAL_ORIGIN.test(origin) && LOCAL_ORIGIN.test(url.origin);
    if (!local && !env.ALLOWED_ORIGINS.split(",").includes(origin)) {
      return new Response("Origin not allowed", { status: 403 });
    }
    return env.ROOMS.getByName(url.pathname).fetch(request);
  },
} satisfies ExportedHandler<Env>;

export class Room extends DurableObject<Env> {
  private traffic = new WeakMap<WebSocket, { second: number; count: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch(request: Request): Promise<Response> {
    const params = new URL(request.url).searchParams;
    const phone: Phone = { id: params.get("phone") ?? "", seat: params.get("seat") ?? "" };
    const { 0: client, 1: server } = new WebSocketPair();

    const holders = this.ctx.getWebSockets(phone.seat).filter(isOpen);
    if (holders.some((ws) => phoneOf(ws).id !== phone.id)) {
      // Accepted first, because a browser cannot read the reason for a refused upgrade.
      server.accept();
      server.close(ROOM_FULL, "seat taken");
      return new Response(null, { status: 101, webSocket: client });
    }
    // The same phone coming back before its old connection timed out.
    holders.forEach((ws) => ws.close(REPLACED, "replaced"));

    this.ctx.acceptWebSocket(server, [phone.seat]);
    server.serializeAttachment(phone);
    this.announce();
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): void {
    if (typeof message === "string") return;
    if (message.byteLength > MAX_MESSAGE_BYTES || this.tooFast(ws)) {
      ws.close(1008, "too much data");
      return;
    }
    for (const other of this.ctx.getWebSockets()) {
      if (other !== ws && isOpen(other)) other.send(message);
    }
  }

  webSocketClose(ws: WebSocket): void {
    ws.close();
    this.announce(ws);
  }

  webSocketError(ws: WebSocket): void {
    this.announce(ws);
  }

  private announce(gone?: WebSocket): void {
    const here = this.ctx.getWebSockets().filter((ws) => ws !== gone && isOpen(ws));
    const taken = new Set(here.map((ws) => phoneOf(ws).seat));
    const note = JSON.stringify({ seats: [taken.has("0"), taken.has("1")] });
    here.forEach((ws) => ws.send(note));
  }

  private tooFast(ws: WebSocket): boolean {
    const second = Math.floor(Date.now() / 1000);
    const last = this.traffic.get(ws);
    const count = last?.second === second ? last.count + 1 : 1;
    this.traffic.set(ws, { second, count });
    return count > MAX_MESSAGES_PER_SECOND;
  }
}

const isOpen = (ws: WebSocket): boolean => ws.readyState === WebSocket.OPEN;
const phoneOf = (ws: WebSocket): Phone => ws.deserializeAttachment() as Phone;
