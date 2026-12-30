import type { Seat } from "./quizEngine.ts";

/**
 * Keeps one reducer's state equal on two phones.
 *
 * Seat 0 decides the order. Seat 1 shows its own taps at once, sends them, and
 * settles on whatever seat 0 confirms. Whoever joins or comes back says hello, and
 * the phone that knows more sends the full state, so a locked screen, a dropped
 * signal or a reloaded page picks up where the pair left off.
 */
interface Ack {
  /** One page load of seat 1. Ids start over when that page reloads. */
  run: string;
  id: number;
}

export type SyncMessage<S, A> =
  | { t: "hello"; seq: number }
  | { t: "state"; seq: number; state: S; ack: Ack }
  | { t: "act"; run: string; id: number; action: A };

export interface PairSync<S, A> {
  view: () => S;
  dispatch: (action: A) => void;
  receive: (message: SyncMessage<S, A>) => void;
  /** Call whenever the other phone appears, including after a reconnect. */
  greet: () => void;
}

export function createPairSync<S, A>({
  seat,
  initial,
  reducer,
  send,
  onChange,
  run,
}: {
  seat: Seat;
  initial: S;
  reducer: (state: S, action: A) => S;
  send: (message: SyncMessage<S, A>) => void;
  onChange: (view: S) => void;
  run: string;
}): PairSync<S, A> {
  let agreed = initial;
  let seq = 0;
  let ack: Ack = { run: "", id: 0 };
  let pending: { id: number; action: A }[] = [];
  let lastId = 0;

  const view = () => pending.reduce((state, p) => reducer(state, p.action), agreed);
  const sendState = () => send({ t: "state", seq, state: agreed, ack });
  const sendAct = (p: { id: number; action: A }) => send({ t: "act", run, ...p });

  const decide = (action: A) => {
    agreed = reducer(agreed, action);
    seq += 1;
    sendState();
  };

  return {
    view,

    dispatch(action) {
      if (seat === 0) {
        decide(action);
      } else {
        const p = { id: (lastId += 1), action };
        pending = [...pending, p];
        sendAct(p);
      }
      onChange(view());
    },

    greet() {
      send({ t: "hello", seq });
    },

    receive(message) {
      switch (message.t) {
        case "hello":
          if (message.seq < seq || (seat === 0 && message.seq === seq)) sendState();
          // After the state, so a reloaded seat 0 counts these on top of it.
          pending.forEach(sendAct);
          return;

        case "state":
          // Seat 0 only listens to this after a reload, when seat 1 knows more.
          if (message.seq < seq || (seat === 0 && message.seq === seq)) return;
          ({ seq, state: agreed, ack } = message);
          if (ack.run === run) pending = pending.filter((p) => p.id > ack.id);
          break;

        case "act": {
          if (seat !== 0) return;
          // Strictly in order. After a dropout a new tap can get here before the lost
          // ones are sent again, and taking it first would lose them for good.
          const done = message.run === ack.run ? ack.id : 0;
          if (message.id !== done + 1) return;
          ack = { run: message.run, id: message.id };
          decide(message.action);
          break;
        }
      }
      onChange(view());
    },
  };
}
