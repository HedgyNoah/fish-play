import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { ART } from "../lib/playAssets.ts";
import { playMatchChime, playTickSound, playTone } from "../lib/sound.ts";
import { AnimatedArt, GameArt } from "./GameArt.tsx";

type TugPhase = "ready" | "countdown" | "playing" | "finished";

interface SweatParticle {
  id: number;
  who: "top" | "bottom";
  dx: number;
  dy: number;
}

const PULL_STEP = 9.5;
const WIN_THRESHOLD = 95;

export function TugOfWarGame() {
  const [phase, setPhase] = useState<TugPhase>("ready");
  const [countdown, setCountdown] = useState(3);
  // -100 = top (P1) pulls all the way, +100 = bottom (P2) pulls all the way
  const [ropePos, setRopePos] = useState(0);
  const [winner, setWinner] = useState<"top" | "bottom" | null>(null);
  const [scores, setScores] = useState({ top: 0, bottom: 0 });
  const [topRecoil, setTopRecoil] = useState(false);
  const [bottomRecoil, setBottomRecoil] = useState(false);
  const [sweats, setSweats] = useState<SweatParticle[]>([]);

  useEffect(() => {
    if (phase !== "countdown") return;
    if (countdown <= 0) {
      setPhase("playing");
      playMatchChime();
      return;
    }
    playTickSound(countdown === 1);
    const timer = setTimeout(() => setCountdown((c) => c - 1), 650);
    return () => clearTimeout(timer);
  }, [phase, countdown]);

  const startRound = () => {
    setRopePos(0);
    setWinner(null);
    setCountdown(3);
    setPhase("countdown");
  };

  const handlePull = (side: "top" | "bottom") => {
    if (phase !== "playing") return;

    playTone(side === "top" ? 390 : 320, 40, "triangle", 0.05);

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

    setRopePos((prev) => {
      const next =
        side === "top"
          ? Math.max(-100, prev - PULL_STEP)
          : Math.min(100, prev + PULL_STEP);

      if (next <= -WIN_THRESHOLD) {
        setWinner("top");
        setPhase("finished");
        setScores((s) => ({ ...s, top: s.top + 1 }));
        playMatchChime();
        return -100;
      }
      if (next >= WIN_THRESHOLD) {
        setWinner("bottom");
        setPhase("finished");
        setScores((s) => ({ ...s, bottom: s.bottom + 1 }));
        playMatchChime();
        return 100;
      }
      return next;
    });
  };

  const rigOffsetPx = ropePos * 0.92;

  return (
    <div className="mx-auto w-full max-w-md px-3 pt-2 pb-safe">
      <div className="relative h-[calc(100dvh-84px)] min-h-[500px] rounded-3xl overflow-hidden border-[2.5px] border-[#4A2A1E] shadow-[0_4px_0_#4A2A1E] select-none touch-none flex flex-col bg-[#FFF1DC]">
        {/* TOP ARENA (Player 1 — Sage) */}
        <button
          type="button"
          onPointerDown={() => handlePull("top")}
          disabled={phase !== "playing"}
          className="flex-1 w-full relative bg-gradient-to-b from-[#BFE0FB] to-[#E3F1FF] flex items-start justify-center pt-5 cursor-pointer active:brightness-110"
        >
          <div className="rotate-180 text-center z-20 pointer-events-none">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#3F78A0]">
              Người 1 · {scores.top} điểm
            </div>
            <div className="text-xs text-[#34283E] mt-0.5">
              {phase === "playing" ? "CHẠM LIÊN TỤC ĐỂ KÉO!" : "Khu vực người 1"}
            </div>
          </div>
        </button>

        {/* CENTER DANGER PIT / WATER ZONE */}
        <div className="h-44 w-full bg-gradient-to-b from-[#FFF4DF] via-[#FFE8C4] to-[#FFF4DF] relative shrink-0 pointer-events-none">
          <div className="absolute inset-x-10 top-6 h-0.5 rounded-full bg-[#4A2A1E]/10" />
          <div className="absolute inset-x-16 bottom-6 h-0.5 rounded-full bg-[#4A2A1E]/10" />
          {/* Pack "VẠCH THUA" loss lines: blue on Người 1's side, pink on Người 2's */}
          <div className="absolute inset-x-0 top-0 h-[3px] -translate-y-1/2 bg-[#7FB5E8]" />
          <GameArt
            art={ART.tug.limitRight}
            className="absolute left-1/2 top-0 h-7 w-auto -translate-x-1/2 -translate-y-1/2 rotate-180"
            eager
          />
          <div className="absolute inset-x-0 bottom-0 h-[3px] translate-y-1/2 bg-[#F08AA0]" />
          <GameArt
            art={ART.tug.limitLeft}
            className="absolute left-1/2 bottom-0 h-7 w-auto -translate-x-1/2 translate-y-1/2"
            eager
          />
        </div>

        {/* BOTTOM ARENA (Player 2 — Terracotta) */}
        <button
          type="button"
          onPointerDown={() => handlePull("bottom")}
          disabled={phase !== "playing"}
          className="flex-1 w-full relative bg-gradient-to-t from-[#FFCDB6] to-[#FFE7DB] flex items-end justify-center pb-5 cursor-pointer active:brightness-110"
        >
          <div className="text-center z-20 pointer-events-none">
            <div className="text-xs text-[#34283E] mb-0.5">
              {phase === "playing" ? "CHẠM LIÊN TỤC ĐỂ KÉO!" : "Khu vực người 2"}
            </div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#C4581F]">
              Người 2 · {scores.bottom} điểm
            </div>
          </div>
        </button>

        {/* ANIMATED RIG: pack teams + rope + flag, laid sideways so Người 1 (blue
            headband, right-hand art) pulls up and Người 2 (red headband) pulls down. */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
          <div
            style={{
              transform: `translateY(${rigOffsetPx}px)`,
              transition: "transform 95ms cubic-bezier(0.2, 0.9, 0.3, 1)",
            }}
          >
            <div className="flex items-center -rotate-90">
              {/* Người 2 (bottom after rotation) */}
              <div
                style={{
                  transform: `translateX(${bottomRecoil ? -8 : 0}px)`,
                  transition: "transform 90ms ease-out",
                }}
                className="relative z-10 -mr-6"
              >
                <GameArt art={ART.tug.left} className="w-[130px] h-auto" eager />
                {sweats
                  .filter((s) => s.who === "bottom")
                  .map((s) => (
                    <div
                      key={s.id}
                      style={
                        {
                          "--dx": `${s.dy}px`,
                          "--dy": `${s.dx}px`,
                        } as React.CSSProperties
                      }
                      className="fp-sweat-drop absolute top-1/3 left-1/3 w-2.5 h-3.5 rounded-full bg-[#F09A67]"
                    />
                  ))}
              </div>

              <div className="relative">
                <GameArt art={ART.tug.rope} className="w-[170px] h-auto" eager />
                <GameArt
                  art={ART.tug.flag}
                  className="absolute left-1/2 top-1/2 h-[64px] w-auto -translate-x-1/2 -translate-y-[25%]"
                  eager
                />
              </div>

              {/* Người 1 (top after rotation) */}
              <div
                style={{
                  transform: `translateX(${topRecoil ? 8 : 0}px)`,
                  transition: "transform 90ms ease-out",
                }}
                className="relative z-10 -ml-6"
              >
                <GameArt art={ART.tug.right} className="w-[130px] h-auto" eager />
                {sweats
                  .filter((s) => s.who === "top")
                  .map((s) => (
                    <div
                      key={s.id}
                      style={
                        {
                          "--dx": `${-s.dy}px`,
                          "--dy": `${s.dx}px`,
                        } as React.CSSProperties
                      }
                      className="fp-sweat-drop absolute top-1/3 right-1/3 w-2.5 h-3.5 rounded-full bg-[#9DC09A]"
                    />
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* OVERLAY: READY / COUNTDOWN / FINISHED */}
        {phase !== "playing" ? (
          <div className="absolute inset-0 z-30 bg-[#34283E]/25 backdrop-blur-[2px] flex items-center justify-center p-6">
            <div className="fp-card fp-card-glow fp-card-deal rounded-3xl p-6 text-center w-full max-w-xs">
              {phase === "ready" ? (
                <>
                  <AnimatedArt
                    art={ART.tug.anim}
                    still={ART.tug.hero}
                    className="mx-auto w-full h-auto mb-3"
                  />
                  <h3 className="text-lg font-bold text-[#34283E]">
                    Kéo Co 2 Người
                  </h3>
                  <p className="mt-1.5 text-xs text-[#8A7682] leading-relaxed">
                    Đặt điện thoại giữa hai bạn. Chạm liên tục vào phần sân của mình để kéo lá cờ đỏ vượt qua vạch thua!
                  </p>
                  <button
                    type="button"
                    onClick={startRound}
                    className="fp-pressable mt-5 w-full rounded-2xl fp-btn-primary bg-[#F98B3E] py-3 text-sm font-bold text-[#34283E] cursor-pointer"
                  >
                    Bắt đầu kéo co
                  </button>
                </>
              ) : null}

              {phase === "countdown" ? (
                <div className="py-4">
                  <div className="text-xs uppercase tracking-wider text-[#8A7682]">
                    Giữ chặt dây thừng...
                  </div>
                  {ART.tug.counts[countdown] ? (
                    <GameArt
                      key={countdown}
                      art={ART.tug.counts[countdown]}
                      alt={String(countdown)}
                      className="fp-piece-pop mx-auto mt-3 h-28 w-28"
                      eager
                    />
                  ) : null}
                </div>
              ) : null}

              {phase === "finished" ? (
                <>
                  <GameArt
                    art={ART.tug.winner}
                    alt="Thắng!"
                    className="mx-auto h-24 w-auto mb-2"
                    eager
                  />
                  <h3 className="text-xl font-bold text-[#34283E]">
                    {winner === "top"
                      ? "Người 1 kéo thắng!"
                      : "Người 2 kéo thắng!"}
                  </h3>
                  <p className="mt-1 text-xs text-[#8A7682]">
                    Tỉ số hiện tại: {scores.top} – {scores.bottom}
                  </p>
                  <button
                    type="button"
                    onClick={startRound}
                    className="fp-pressable mt-5 w-full rounded-2xl fp-btn-primary bg-[#F98B3E] py-3 text-sm font-bold text-[#34283E] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Kéo ván tiếp
                  </button>
                </>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
