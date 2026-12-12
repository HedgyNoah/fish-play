import { useEffect, useState } from "react";
import { RotateCcw, Trophy } from "lucide-react";
import { playMatchChime, playTickSound } from "../lib/sound.ts";

type DuelPhase = "ready" | "countdown" | "playing" | "finished";

const STEP = 4.5;

export function TapDuelGame() {
  const [phase, setPhase] = useState<DuelPhase>("ready");
  const [countdown, setCountdown] = useState(3);
  const [dividerPercent, setDividerPercent] = useState(50);
  const [winner, setWinner] = useState<"top" | "bottom" | null>(null);
  const [scores, setScores] = useState({ top: 0, bottom: 0 });

  useEffect(() => {
    if (phase !== "countdown") return;
    if (countdown <= 0) {
      setPhase("playing");
      playMatchChime();
      return;
    }
    playTickSound(countdown === 1);
    const timer = setTimeout(() => setCountdown((c) => c - 1), 700);
    return () => clearTimeout(timer);
  }, [phase, countdown]);

  const startRound = () => {
    setDividerPercent(50);
    setWinner(null);
    setCountdown(3);
    setPhase("countdown");
  };

  const handleTap = (side: "top" | "bottom") => {
    if (phase !== "playing") return;
    setDividerPercent((prev) => {
      const next = side === "top" ? prev + STEP : prev - STEP;
      if (next >= 92) {
        setWinner("top");
        setPhase("finished");
        setScores((s) => ({ ...s, top: s.top + 1 }));
        playMatchChime();
        return 100;
      }
      if (next <= 8) {
        setWinner("bottom");
        setPhase("finished");
        setScores((s) => ({ ...s, bottom: s.bottom + 1 }));
        playMatchChime();
        return 0;
      }
      return next;
    });
  };

  return (
    <div className="mx-auto w-full max-w-md px-3 pt-2 pb-safe">
      <div className="relative h-[calc(100dvh-84px)] min-h-[480px] rounded-3xl overflow-hidden border border-[#4A2A1E]/30 select-none touch-none flex flex-col">
        <button
          type="button"
          onPointerDown={() => handleTap("top")}
          disabled={phase !== "playing"}
          style={{ height: `${dividerPercent}%` }}
          className="w-full bg-gradient-to-b from-[#FFF1DC] to-[#FFF1DC] flex flex-col items-center justify-center transition-[height] duration-75 ease-out active:brightness-110 cursor-pointer"
        >
          <div className="rotate-180 text-center px-4">
            <div className="text-xs uppercase tracking-widest text-[#2F7D5D] font-semibold">
              Người chơi 1 · {scores.top} điểm
            </div>
            <div className="mt-1 text-2xl font-bold text-[#34283E]">
              {phase === "playing" ? "CHẠM LIÊN TỤC!" : "Khu vực người 1"}
            </div>
          </div>
        </button>

        <div className="h-1.5 w-full bg-[#34283E] shadow-[0_0_20px_rgba(229,232,206,0.75)] shrink-0 z-10" />

        <button
          type="button"
          onPointerDown={() => handleTap("bottom")}
          disabled={phase !== "playing"}
          style={{ height: `${100 - dividerPercent}%` }}
          className="w-full bg-gradient-to-t from-[#FFF1DC] to-[#FFF1DC] flex flex-col items-center justify-center transition-[height] duration-75 ease-out active:brightness-110 cursor-pointer"
        >
          <div className="text-center px-4">
            <div className="text-xs uppercase tracking-widest text-[#C4581F] font-semibold">
              Người chơi 2 · {scores.bottom} điểm
            </div>
            <div className="mt-1 text-2xl font-bold text-[#34283E]">
              {phase === "playing" ? "CHẠM LIÊN TỤC!" : "Khu vực người 2"}
            </div>
          </div>
        </button>

        {phase !== "playing" ? (
          <div className="absolute inset-0 z-20 bg-[#FFFDF7]/78 backdrop-blur-xs flex items-center justify-center p-6">
            <div className="fp-card fp-card-enter rounded-3xl p-6 text-center w-full max-w-xs">
              {phase === "ready" ? (
                <>
                  <h3 className="text-lg font-bold text-[#34283E]">
                    Đấu Chạm 2 Người
                  </h3>
                  <p className="mt-1.5 text-xs text-[#8A7682] leading-relaxed">
                    Đặt điện thoại giữa hai bạn. Ai chạm nhanh hơn để đẩy vạch sáng sang hết phần đối thủ sẽ thắng!
                  </p>
                  <button
                    type="button"
                    onClick={startRound}
                    className="fp-pressable mt-5 w-full rounded-2xl fp-btn-primary bg-[#F98B3E] py-3 text-sm font-semibold text-[#34283E] cursor-pointer"
                  >
                    Bắt đầu đếm ngược
                  </button>
                </>
              ) : null}

              {phase === "countdown" ? (
                <div className="py-4">
                  <div className="text-xs uppercase tracking-wider text-[#8A7682]">
                    Chuẩn bị tay...
                  </div>
                  <div className="mt-2 text-6xl font-bold tabular-nums text-[#C4581F]">
                    {countdown}
                  </div>
                </div>
              ) : null}

              {phase === "finished" ? (
                <>
                  <Trophy
                    className="w-10 h-10 text-[#C4581F] mx-auto mb-2.5"
                    strokeWidth={1.75}
                  />
                  <h3 className="text-xl font-bold text-[#34283E]">
                    {winner === "top"
                      ? "Người chơi 1 thắng!"
                      : "Người chơi 2 thắng!"}
                  </h3>
                  <p className="mt-1 text-xs text-[#8A7682]">
                    Tỉ số hiện tại: {scores.top} – {scores.bottom}
                  </p>
                  <button
                    type="button"
                    onClick={startRound}
                    className="fp-pressable mt-5 w-full rounded-2xl fp-btn-primary bg-[#F98B3E] py-3 text-sm font-semibold text-[#34283E] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Đấu ván tiếp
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
