import { useState, type CSSProperties } from "react";
import { ART } from "../lib/playAssets.ts";
import { useTapMatch, type Side } from "../lib/useTapMatch.ts";
import { GameArt } from "./GameArt.tsx";
import { TapHalf, TapMatchOverlay, TEAMS } from "./TapMatch.tsx";

interface SweatParticle {
  id: number;
  who: Side;
  dx: number;
  dy: number;
}

function GoalLine({ side }: { side: Side }) {
  const team = TEAMS[side];
  return (
    <div
      style={{ borderColor: team.line, color: team.deep }}
      className={`absolute inset-x-0 border-b-2 px-3 pb-1 text-right text-[11px] font-bold ${
        side === "top" ? "top-0 rotate-180" : "bottom-0"
      }`}
    >
      Vạch {team.name.toLowerCase()}
    </div>
  );
}

export function TugOfWarGame() {
  const match = useTapMatch({ step: 9.5, winAt: 95 });
  const [topRecoil, setTopRecoil] = useState(false);
  const [bottomRecoil, setBottomRecoil] = useState(false);
  const [sweats, setSweats] = useState<SweatParticle[]>([]);

  const handlePull = (side: Side) => {
    if (!match.tap(side)) return;

    if (side === "top") {
      setTopRecoil(true);
      setTimeout(() => setTopRecoil(false), 100);
    } else {
      setBottomRecoil(true);
      setTimeout(() => setBottomRecoil(false), 100);
    }

    const id = Date.now() + Math.random();
    const dir = Math.random() > 0.5 ? 1 : -1;
    setSweats((prev) => [
      ...prev.slice(-6),
      { id, who: side, dx: dir * (22 + Math.random() * 14), dy: -14 },
    ]);
    setTimeout(() => {
      setSweats((prev) => prev.filter((s) => s.id !== id));
    }, 430);
  };

  const rigOffsetPx = match.pos * 0.92;

  return (
    <div className="mx-auto flex h-[calc(100dvh-64px)] w-full max-w-md flex-col px-3 pb-safe pt-1">
      <div className="relative flex min-h-0 flex-1 touch-none select-none flex-col overflow-hidden rounded-[26px] border border-hairline bg-paper shadow-card">
        <TapHalf
          side="top"
          match={match}
          action="kéo"
          hint="Chạm liên tục để kéo"
          onTap={() => handlePull("top")}
        />
        <div className="pointer-events-none relative h-44 w-full shrink-0 bg-page">
          <GoalLine side="top" />
          <GoalLine side="bottom" />
        </div>
        <TapHalf
          side="bottom"
          match={match}
          action="kéo"
          hint="Chạm liên tục để kéo"
          onTap={() => handlePull("bottom")}
        />

        {/* ANIMATED RIG: pack teams + rope + flag, laid sideways so the blue headband
            (right-hand art) pulls up and the red one pulls down. */}
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div
            style={{
              transform: `translateY(${rigOffsetPx}px)`,
              transition: "transform 95ms cubic-bezier(0.2, 0.9, 0.3, 1)",
            }}
          >
            <div className="flex -rotate-90 items-center">
              <div
                style={{
                  transform: `translateX(${bottomRecoil ? -8 : 0}px)`,
                  transition: "transform 90ms ease-out",
                }}
                className="relative z-10 -mr-6"
              >
                <GameArt art={ART.team.red} className="h-auto w-[130px]" eager />
                {sweats
                  .filter((s) => s.who === "bottom")
                  .map((s) => (
                    <div
                      key={s.id}
                      style={
                        {
                          "--dx": `${s.dy}px`,
                          "--dy": `${s.dx}px`,
                          backgroundColor: TEAMS.bottom.line,
                        } as CSSProperties
                      }
                      className="fp-sweat-drop absolute left-1/3 top-1/3 h-3.5 w-2.5 rounded-full"
                    />
                  ))}
              </div>

              <div className="relative">
                <GameArt art={ART.tug.rope} className="h-auto w-[170px]" eager />
                <GameArt
                  art={ART.tug.flag}
                  className="absolute left-1/2 top-1/2 h-[64px] w-auto -translate-x-1/2 -translate-y-[25%]"
                  eager
                />
              </div>

              <div
                style={{
                  transform: `translateX(${topRecoil ? 8 : 0}px)`,
                  transition: "transform 90ms ease-out",
                }}
                className="relative z-10 -ml-6"
              >
                <GameArt art={ART.team.blue} className="h-auto w-[130px]" eager />
                {sweats
                  .filter((s) => s.who === "top")
                  .map((s) => (
                    <div
                      key={s.id}
                      style={
                        {
                          "--dx": `${-s.dy}px`,
                          "--dy": `${s.dx}px`,
                          backgroundColor: TEAMS.top.line,
                        } as CSSProperties
                      }
                      className="fp-sweat-drop absolute right-1/3 top-1/3 h-3.5 w-2.5 rounded-full"
                    />
                  ))}
              </div>
            </div>
          </div>
        </div>

        <TapMatchOverlay
          match={match}
          art={
            <div className="relative mx-auto flex max-w-[232px] items-center">
              <GameArt art={ART.team.red} className="h-auto w-1/2" eager />
              <GameArt art={ART.team.blue} className="h-auto w-1/2" eager />
              <GameArt
                art={ART.tug.flag}
                className="absolute left-1/2 top-1/2 h-9 w-auto -translate-x-1/2"
                eager
              />
            </div>
          }
          title="Ai kéo khỏe hơn?"
          rules="Đặt máy nằm giữa hai bạn. Chạm liên tục vào sân mình, kéo lá cờ qua vạch bên mình là thắng."
          countdownLabel="Giữ chặt dây"
          replayLabel="Kéo ván nữa"
        />
      </div>
    </div>
  );
}
