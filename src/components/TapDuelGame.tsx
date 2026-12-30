import { useState, type PointerEvent } from "react";
import { ART } from "../lib/playAssets.ts";
import { useTapMatch, type Side } from "../lib/useTapMatch.ts";
import { GameArt } from "./GameArt.tsx";
import { TapHalf, TapMatchOverlay, TEAMS } from "./TapMatch.tsx";
import { SeatAvatar } from "./ui.tsx";

interface Ripple {
  id: number;
  side: Side;
  x: number;
  y: number;
}

const SLIDE = "120ms cubic-bezier(0.2, 0.9, 0.3, 1)";

export function TapDuelGame() {
  const match = useTapMatch({ step: 9, winAt: 84 });
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const handleTap = (side: Side, e: PointerEvent<HTMLButtonElement>) => {
    if (!match.tap(side)) return;
    const field = e.currentTarget.parentElement!.getBoundingClientRect();
    const ripple = {
      id: Date.now() + Math.random(),
      side,
      x: e.clientX - field.left,
      y: e.clientY - field.top,
    };
    setRipples((prev) => [...prev.slice(-9), ripple]);
  };

  // Only the colours move. Each half stays the same size, so a finger never ends up
  // tapping for the other side.
  const edge = `${50 - match.pos / 2}%`;

  return (
    <div className="mx-auto flex h-[calc(100dvh-64px)] w-full max-w-md flex-col px-3 pb-safe pt-1">
      <div
        style={{ backgroundColor: TEAMS.bottom.tint }}
        className="relative flex min-h-0 flex-1 touch-none select-none flex-col overflow-hidden rounded-[26px] border border-hairline shadow-card"
      >
        <div
          style={{
            height: edge,
            backgroundColor: TEAMS.top.tint,
            transition: `height ${SLIDE}`,
          }}
          className="pointer-events-none absolute inset-x-0 top-0"
        />

        <TapHalf
          side="top"
          match={match}
          action="chạm"
          hint="Chạm liên tục để lấn"
          clear
          onTap={(e) => handleTap("top", e)}
        />
        <TapHalf
          side="bottom"
          match={match}
          action="chạm"
          hint="Chạm liên tục để lấn"
          clear
          onTap={(e) => handleTap("bottom", e)}
        />

        <div className="pointer-events-none absolute inset-0">
          {ripples.map((r) => (
            <span
              key={r.id}
              onAnimationEnd={() => setRipples((prev) => prev.filter((p) => p.id !== r.id))}
              style={{ left: r.x - 28, top: r.y - 28, borderColor: TEAMS[r.side].line }}
              className="fp-boom-ring absolute h-14 w-14 rounded-full border-4"
            />
          ))}
        </div>

        <div
          style={{ top: edge, transition: `top ${SLIDE}` }}
          className="pointer-events-none absolute inset-x-0 flex -translate-y-1/2 flex-col items-center"
        >
          <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 bg-paper shadow-row" />
          <span className="relative rotate-180">
            <SeatAvatar seat={TEAMS.top.seat} size={76} />
          </span>
          <span className="relative -mt-2">
            <SeatAvatar seat={TEAMS.bottom.seat} size={76} />
          </span>
        </div>

        <TapMatchOverlay
          match={match}
          art={<GameArt art={ART.tapDuel.hero} className="mx-auto h-auto w-[232px]" eager />}
          title="Ai lấn sân nhanh hơn?"
          rules="Đặt máy nằm giữa hai bạn. Chạm liên tục vào sân mình, phủ màu hết sân bên kia là thắng."
          countdownLabel="Chuẩn bị tay"
          replayLabel="Đấu ván nữa"
        />
      </div>
    </div>
  );
}
