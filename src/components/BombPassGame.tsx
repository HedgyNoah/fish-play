import { useEffect, useRef, useState } from "react";
import { RefreshCw, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { BOMB_CATEGORIES, BOMB_MINI_PENALTIES } from "../data/bombCategories.ts";
import { generateBombDurationMs, pickNextDistinct } from "../lib/deckUtils.ts";
import { ART } from "../lib/playAssets.ts";
import { playBoomSound, playTickSound } from "../lib/sound.ts";
import type { BombCategory } from "../types/play.ts";
import { GameArt } from "./GameArt.tsx";

type BombPhase = "idle" | "running" | "exploded";

export function BombPassGame() {
  const [phase, setPhase] = useState<BombPhase>("idle");
  const [category, setCategory] = useState<BombCategory>(BOMB_CATEGORIES[0]);
  const [passCount, setPassCount] = useState(0);
  const [muted, setMuted] = useState(false);
  const [isUrgent, setIsUrgent] = useState(false);
  const [penalty, setPenalty] = useState(BOMB_MINI_PENALTIES[0]);

  const fuseEndRef = useRef<number>(0);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    if (phase !== "running") return;

    const tickInterval = setInterval(() => {
      const remaining = fuseEndRef.current - Date.now();
      if (remaining <= 0) {
        clearInterval(tickInterval);
        setPhase("exploded");
        setIsUrgent(false);
        const randomPenalty =
          BOMB_MINI_PENALTIES[
            Math.floor(Math.random() * BOMB_MINI_PENALTIES.length)
          ] ?? BOMB_MINI_PENALTIES[0];
        setPenalty(randomPenalty);
        if (!mutedRef.current) {
          playBoomSound();
        }
        return;
      }

      const urgentNow = remaining < 4500;
      setIsUrgent(urgentNow);
      if (!mutedRef.current) {
        playTickSound(urgentNow);
      }
    }, 650);

    return () => clearInterval(tickInterval);
  }, [phase]);

  const pickNewCategory = () => {
    const next = pickNextDistinct(BOMB_CATEGORIES, category.id);
    if (next) setCategory(next);
  };

  const startBomb = () => {
    const duration = generateBombDurationMs(12000, 26000);
    fuseEndRef.current = Date.now() + duration;
    setPassCount(0);
    setIsUrgent(false);
    setPhase("running");
    if (!muted) playTickSound(false);
  };

  const handlePass = () => {
    if (phase !== "running") return;
    setPassCount((c) => c + 1);
    if (!muted) playTickSound(isUrgent);
  };

  return (
    <div
      className={`mx-auto w-full max-w-md px-4 pt-3 pb-safe flex flex-col min-h-[calc(100dvh-60px)] transition-shadow duration-300 ${
        isUrgent && phase === "running"
          ? "shadow-[inset_0_0_80px_rgba(239,68,68,0.35)]"
          : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <button
          type="button"
          onClick={pickNewCategory}
          disabled={phase === "running"}
          className="fp-pressable inline-flex items-center gap-1.5 rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] disabled:opacity-40 px-3 py-2 text-xs font-medium text-[#34283E] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#2F7D5D]" />
          Đổi chủ đề
        </button>

        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="fp-pressable inline-flex items-center gap-1.5 rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] px-3 py-2 text-xs font-medium text-[#8A7682] cursor-pointer"
        >
          {muted ? (
            <>
              <VolumeX className="w-3.5 h-3.5" />
              Đang tắt tiếng
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5 text-[#C4581F]" />
              Âm thanh bật
            </>
          )}
        </button>
      </div>

      {/* Pack "Chủ đề" card with this round's topic written in its window */}
      <div
        className={`relative mx-auto w-[168px] aspect-[303/400] ${
          phase === "exploded" ? "hidden" : ""
        }`}
      >
        <GameArt art={ART.bomb.topic} className="absolute inset-0 w-full h-full" eager />
        <div className="absolute left-[10%] right-[10%] top-[26%] bottom-[9%] flex flex-col items-center justify-center text-center">
          <h2 className="text-base font-bold leading-snug text-[#3B2A22]">
            {category.topic}
          </h2>
          <p className="mt-1.5 text-[10px] leading-snug text-[#7A5E4E]">
            {category.example}
          </p>
        </div>
      </div>

      {/* Illustrated Bomb Stage */}
      <div className="flex-1 flex flex-col items-center justify-center py-6 relative">
        {phase === "exploded" ? (
          <>
            <div className="fp-boom-ring pointer-events-none absolute w-40 h-40 rounded-full border-4 border-[#E9772F]" />
            <div className="fp-card fp-card-glow fp-card-deal rounded-3xl p-5 text-center w-full relative z-10">
              <GameArt
                art={ART.bomb.explosion}
                className="mx-auto h-24 w-auto -mt-1 mb-2"
                eager
              />
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EF4444]/20 border border-[#EF4444]/40 px-3 py-1 text-xs font-bold text-[#C4581F] mb-3">
                BÙM! HẾT GIỜ!
              </div>
              <h3 className="text-xl font-bold text-[#34283E]">
                Người đang cầm máy dính bom!
              </h3>
              <p className="mt-1 text-xs text-[#8A7682]">
                Cả phòng đã chuyền qua {passCount} lượt.
              </p>

              {/* Pack "Phạt vui" card with the penalty written in its window */}
              <div className="relative mx-auto mt-4 w-[150px] aspect-[303/400]">
                <GameArt art={ART.bomb.penalty} className="absolute inset-0 w-full h-full" eager />
                <p className="absolute left-[10%] right-[10%] top-[26%] bottom-[9%] flex items-center justify-center text-center text-xs font-semibold leading-snug text-[#3B2A22]">
                  {penalty}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    pickNewCategory();
                    startBomb();
                  }}
                  className="fp-pressable rounded-2xl fp-btn-primary bg-[#F98B3E] py-3 text-sm font-bold text-[#34283E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Vòng mới
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pickNewCategory();
                    setPhase("idle");
                  }}
                  className="fp-pressable rounded-2xl border border-[#4A2A1E]/24 bg-[#FFF1DC] py-3 text-sm font-semibold text-[#34283E] cursor-pointer"
                >
                  Đổi chủ đề trước
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center flex flex-col items-center">
            <button
              type="button"
              onClick={phase === "running" ? handlePass : startBomb}
              style={
                {
                  "--beat-ms": isUrgent ? "340ms" : "760ms",
                } as React.CSSProperties
              }
              className={`fp-pressable cursor-pointer ${
                phase === "running" ? "fp-bomb-beat" : ""
              }`}
            >
              {phase === "running" ? (
                // Still art on purpose: the pack fuse.gif loops through its own
                // explosion every ~2s, which would fake a blast and hint the timer.
                <GameArt
                  art={ART.bomb.lit}
                  alt="Bom đang cháy ngòi"
                  eager
                  className={`h-[190px] w-auto ${
                    isUrgent ? "drop-shadow-[0_0_22px_rgba(239,68,68,0.85)]" : ""
                  }`}
                />
              ) : (
                <GameArt
                  art={ART.bomb.hero}
                  alt="Fish cầm quả bom"
                  className="h-[160px] w-auto"
                  eager
                />
              )}
              <span className="mt-2 block text-sm font-extrabold text-[#34283E]">
                {phase === "running" ? "ĐÃ NÓI · CHUYỀN!" : "CHÂM NGÒI BOM"}
              </span>
              <span className="block text-[11px] text-[#8A7682]">
                {phase === "running"
                  ? `Đã chuyền ${passCount} lượt`
                  : "Chạm để bắt đầu (12–26s)"}
              </span>
            </button>

            <p className="mt-3 text-xs text-[#8A7682] max-w-xs leading-relaxed">
              {phase === "running"
                ? "Nói nhanh 1 đáp án không trùng rồi chạm quả bom & chuyền máy ngay!"
                : "Nói nhanh 1 từ thuộc chủ đề rồi chuyền máy cho người kế tiếp trước khi bom nổ."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
