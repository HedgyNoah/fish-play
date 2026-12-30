import { QrCode, Shuffle } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  newPairState,
  otherSeat,
  pairReducer,
  type PairAction,
  type PairGameId,
  type PairState,
} from "../../lib/pairGame.ts";
import {
  claimTicket,
  forgetTicket,
  inviteUrl,
  openPairLink,
  type LinkStatus,
} from "../../lib/pairLink.ts";
import type { PairInvite } from "../../lib/pairing.ts";
import { lazyPart } from "../../lib/lazyPart.ts";
import { createPairSync, type PairSync, type SyncMessage } from "../../lib/pairSync.ts";
import type { Seat } from "../../lib/quizEngine.ts";
import { BottomSheet, SeatAvatar } from "../ui.tsx";
import { LazyScreen } from "../LazyScreen.tsx";
import { PairNotice } from "./PairNotice.tsx";
import { InviteCard, PairWaiting } from "./PairRoom.tsx";

export interface PairScreenProps {
  state: PairState;
  seat: Seat;
  /** Never blank: falls back to "Người 1" and "Người 2". */
  names: [string, string];
  dispatch: (action: PairAction) => void;
}

/** Fetched while the other phone is still scanning, so the QR does not wait for the games. */
const menuPart = lazyPart(() => import("./PairMenu.tsx").then((m) => m.PairMenu));
const quizPart = lazyPart(() => import("./PairQuiz.tsx").then((m) => m.PairQuiz));
const talkPart = lazyPart(() => import("./PairTalk.tsx").then((m) => m.PairTalk));
const darePart = lazyPart(() => import("./PairDare.tsx").then((m) => m.PairDare));

interface PairViewProps {
  invite: PairInvite | null;
  /** The game the first phone came from. */
  gameId: PairGameId;
  /** Element in the top bar where the pair and the "change game" button go. */
  headerSlot: HTMLElement | null;
  onLeave: () => void;
}

/** The three card games on two phones: one room, both screens in step. */
export function PairView({ invite, gameId, headerSlot, onLeave }: PairViewProps) {
  const [claim] = useState(() => claimTicket(invite));
  const { seat } = claim.ticket;
  const [state, setState] = useState(() => newPairState(gameId));
  const [status, setStatus] = useState<LinkStatus>("connecting");
  const [showInvite, setShowInvite] = useState(false);
  const syncRef = useRef<PairSync<PairState, PairAction> | null>(null);

  useEffect(() => {
    const sync = createPairSync<PairState, PairAction>({
      seat,
      initial: newPairState(gameId),
      reducer: pairReducer,
      send: (message) => link.send(message),
      onChange: setState,
      run: crypto.getRandomValues(new Uint32Array(2)).join("-"),
    });
    const link = openPairLink(claim, {
      status: (next) => {
        setStatus(next);
        if (next === "together") sync.greet();
      },
      message: (message) => sync.receive(message as SyncMessage<PairState, PairAction>),
    });
    syncRef.current = sync;
    return () => link.close();
  }, []);

  useEffect(() => {
    for (const part of [menuPart, quizPart, talkPart, darePart]) part.load().catch(() => undefined);
  }, []);

  const together = status === "together";
  useEffect(() => {
    if (together) setShowInvite(false);
  }, [together]);

  // A new screen on either phone starts at the top.
  const { stage } = state;
  useEffect(() => window.scrollTo({ top: 0 }), [stage.kind]);

  const names: [string, string] = [
    state.names[0].trim() || "Người 1",
    state.names[1].trim() || "Người 2",
  ];
  const partner = names[otherSeat(seat)];
  const url = inviteUrl(claim.ticket, window.location.href);
  const leaveRoom = () => {
    forgetTicket();
    onLeave();
  };

  if (status === "full") {
    return (
      <PairNotice
        title="Phòng này đủ hai máy rồi"
        note="Nếu bạn đang mở trò chơi ở một tab khác thì quay lại tab đó nhé. Không thì tạo phòng mới."
        action="Về sảnh"
        onAction={leaveRoom}
      />
    );
  }

  if (stage.kind === "choose" && !together) {
    return (
      <PairWaiting
        seat={seat}
        url={url}
        connected={status === "alone"}
        partner={state.names[otherSeat(seat)].trim()}
        onLeave={leaveRoom}
      />
    );
  }

  const screen: PairScreenProps = {
    state,
    seat,
    names,
    dispatch: (action) => syncRef.current?.dispatch(action),
  };

  return (
    <>
      {headerSlot
        ? createPortal(
            <PairHeader
              seat={otherSeat(seat)}
              name={partner}
              together={together}
              onMenu={stage.kind === "choose" ? null : () => screen.dispatch({ type: "menu" })}
            />,
            headerSlot
          )
        : null}

      {stage.kind === "choose" ? (
        <LazyScreen part={menuPart} props={{ ...screen, onLeave: leaveRoom }} />
      ) : null}
      {stage.kind === "quiz" ? <LazyScreen part={quizPart} props={{ ...screen, stage }} /> : null}
      {stage.kind === "talk" ? <LazyScreen part={talkPart} props={{ ...screen, stage }} /> : null}
      {stage.kind === "dare" ? <LazyScreen part={darePart} props={{ ...screen, stage }} /> : null}

      {!together && !showInvite ? (
        <LostPill onInvite={seat === 0 && status === "alone" ? () => setShowInvite(true) : null}>
          {status === "alone" ? `Đang đợi ${partner} vào lại` : "Mất mạng, đang nối lại"}
        </LostPill>
      ) : null}
      {showInvite ? (
        <BottomSheet
          title="Mời vào lại"
          note={`Ván đang chơi vẫn còn nguyên, ${partner} quét mã là chơi tiếp.`}
          onClose={() => setShowInvite(false)}
        >
          <div className="pb-3">
            <InviteCard url={url} />
          </div>
        </BottomSheet>
      ) : null}
    </>
  );
}

/** Who is on the other phone, and whether it is still there. */
function PairHeader({
  seat,
  name,
  together,
  onMenu,
}: {
  seat: Seat;
  name: string;
  together: boolean;
  onMenu: (() => void) | null;
}) {
  return (
    <>
      <div className="flex h-11 min-w-0 items-center gap-2 rounded-full border border-hairline bg-paper pl-1 pr-3.5 shadow-row">
        <SeatAvatar seat={seat} size={34} />
        <h1 className="truncate font-sans text-[13px] font-bold">{name}</h1>
        <span
          role="img"
          aria-label={together ? "Hai máy đang nối" : "Đang nối lại"}
          className={`h-2 w-2 shrink-0 rounded-full ${together ? "bg-match" : "bg-muted/45"}`}
        />
      </div>
      {onMenu ? (
        <button
          type="button"
          onClick={onMenu}
          className="fp-pressable inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-hairline bg-paper px-3.5 text-[13px] font-bold text-ink shadow-row"
        >
          <Shuffle className="h-4 w-4 text-accent" strokeWidth={2.2} />
          Đổi trò
        </button>
      ) : null}
    </>
  );
}

function LostPill({ children, onInvite }: { children: ReactNode; onInvite: (() => void) | null }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[68px] z-40 flex justify-center px-4">
      <div
        role="status"
        className="fp-stamp pointer-events-auto flex min-h-11 items-center gap-2.5 rounded-full bg-ink py-1 pl-4 pr-4 text-[13px] font-bold text-white shadow-card"
      >
        <span aria-hidden="true" className="fp-pulse h-2 w-2 rounded-full bg-accent-line" />
        {children}
        {onInvite ? (
          <button
            type="button"
            onClick={onInvite}
            className="fp-pressable -mr-2.5 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white/15 px-3"
          >
            <QrCode className="h-4 w-4" strokeWidth={2.2} />
            Mở mã
          </button>
        ) : null}
      </div>
    </div>
  );
}
