import { useState } from "react";
import { RotateCcw, Skull, Volume2, VolumeX } from "lucide-react";
import { BOMB_MINI_PENALTIES } from "../data/bombCategories.ts";
import {
  createPirateBarrel,
  stabPirateSlot,
  type PirateBarrelState,
} from "../lib/pirateEngine.ts";
import { ART } from "../lib/playAssets.ts";
import { playBoomSound, playTone } from "../lib/sound.ts";
import { AnimatedArt, GameArt } from "./GameArt.tsx";

// Hilt colours of the four pack swords (sword-1..4): pink, blue, teal, gold.
const SLOT_COLORS = ["#F08AA0", "#7FB5E8", "#79CDB5", "#F0C35A"];

export function PirateBarrelGame() {
  const [slotCount, setSlotCount] = useState<12 | 16>(12);
  const [barrel, setBarrel] = useState<PirateBarrelState>(() =>
    createPirateBarrel(12)
  );
  const [playerCount, setPlayerCount] = useState(2);
  const [currentPlayer, setCurrentPlayer] = useState(1);
  const [muted, setMuted] = useState(false);
  const [penalty, setPenalty] = useState(BOMB_MINI_PENALTIES[0]);
  const [shakeTick, setShakeTick] = useState(0);

  const resetGame = (nextSlots: 12 | 16 = slotCount) => {
    setSlotCount(nextSlots);
    setBarrel(createPirateBarrel(nextSlots));
    setCurrentPlayer(1);
    setShakeTick(0);
  };

  const handleStab = (slotIdx: number) => {
    if (barrel.popped || barrel.stabbedSlots.includes(slotIdx)) return;

    const next = stabPirateSlot(barrel, slotIdx);
    setBarrel(next);
    setShakeTick((t) => t + 1);

    if (next.popped) {
      const pickedPenalty =
        BOMB_MINI_PENALTIES[
          Math.floor(Math.random() * BOMB_MINI_PENALTIES.length)
        ] ?? BOMB_MINI_PENALTIES[0];
      setPenalty(pickedPenalty);
      if (!muted) playBoomSound();
    } else {
      if (!muted) {
        playTone(420 + next.stabbedSlots.length * 28, 70, "triangle", 0.08);
      }
      setCurrentPlayer((p) => (p % playerCount) + 1);
    }
  };

  const remainingSlots = barrel.slotCount - barrel.stabbedSlots.length;
  const riskPercent =
    remainingSlots > 0 ? Math.round((1 / remainingSlots) * 100) : 100;

  const half = barrel.slotCount / 2;
  const leftSlots = Array.from({ length: half }, (_, i) => i);
  const rightSlots = Array.from({ length: half }, (_, i) => i + half);

  const renderSlot = (idx: number, side: "left" | "right") => {
    const isStabbed = barrel.stabbedSlots.includes(idx);
    const isBoom = barrel.poppedSlot === idx;
    const color = SLOT_COLORS[idx % SLOT_COLORS.length];
    const sword = ART.pirate.swords[idx % ART.pirate.swords.length];
    const isLeft = side === "left";

    if (isStabbed) {
      return (
        <div
          key={idx}
          className={`h-10 flex items-center ${isLeft ? "justify-end" : "justify-start"}`}
        >
          <div
            style={
              {
                "--from-x": isLeft ? "-28px" : "28px",
              } as React.CSSProperties
            }
            className="fp-sword-stab relative h-10 w-[78px]"
          >
            {/* Pack sword turned sideways, blade pointing into the barrel */}
            <GameArt
              art={sword}
              eager
              className={`absolute left-1/2 top-1/2 h-[78px] w-auto -translate-x-1/2 -translate-y-1/2 ${
                isLeft ? "rotate-90" : "-rotate-90"
              } ${isBoom ? "drop-shadow-[0_0_8px_rgba(239,68,68,0.95)]" : ""}`}
            />
          </div>
        </div>
      );
    }

    return (
      <button
        key={idx}
        type="button"
        disabled={barrel.popped}
        onClick={() => handleStab(idx)}
        className="fp-pressable h-10 w-full rounded-xl border border-[#4A2A1E]/28 bg-[#FFF1DC]/90 hover:border-[#E9772F] disabled:opacity-35 flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <span
          className="w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
        <span className="text-[11px] font-bold text-[#34283E] tabular-nums">
          Khe #{idx + 1}
        </span>
      </button>
    );
  };

  return (
    <div className="mx-auto w-full max-w-md px-3.5 pt-3 pb-safe flex flex-col min-h-[calc(100dvh-60px)]">
      {/* Top Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] p-1">
          {([12, 16] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => resetGame(n)}
              className={`fp-pressable rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                slotCount === n
                  ? "fp-btn-primary bg-[#F98B3E] text-[#34283E]"
                  : "text-[#8A7682]"
              }`}
            >
              {n} khe
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] px-2 py-1 text-[11px] text-[#5B4A55] gap-1.5">
            <span className="text-[#8A7682]">Người:</span>
            <button
              type="button"
              onClick={() => {
                setPlayerCount((c) => Math.max(2, c - 1));
                setCurrentPlayer(1);
              }}
              className="w-5 h-5 rounded bg-[#FFF1DC] text-[#34283E] font-bold cursor-pointer"
            >
              -
            </button>
            <span className="font-semibold tabular-nums w-3 text-center">
              {playerCount}
            </span>
            <button
              type="button"
              onClick={() => {
                setPlayerCount((c) => Math.min(6, c + 1));
                setCurrentPlayer(1);
              }}
              className="w-5 h-5 rounded bg-[#FFF1DC] text-[#34283E] font-bold cursor-pointer"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label="Bật tắt âm thanh"
            className="fp-pressable p-2 rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] text-[#8A7682] cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#C4581F]" />
            )}
          </button>
        </div>
      </div>

      {/* Turn & Risk Pill */}
      <div className="mt-3 flex items-center justify-between px-1 text-xs">
        <span className="rounded-full bg-[#FFF1DC] border border-[#4A2A1E]/24 px-3 py-1 font-semibold text-[#34283E]">
          {barrel.popped
            ? `Người chơi ${currentPlayer} trúng bẫy!`
            : `Lượt: Người chơi ${currentPlayer}`}
        </span>
        <span className="tabular-nums font-bold text-[#C4581F]">
          {barrel.popped ? "Tỉ lệ nổ: 100%" : `Tỉ lệ nổ: ${riskPercent}%`}
        </span>
      </div>

      {/* Spatial Radial Barrel + Left/Right Sword Slots */}
      <div className="flex-1 flex items-center justify-center py-3">
        <div className="w-full grid grid-cols-[82px_1fr_82px] items-center gap-1">
          {/* Left Slots */}
          <div className="space-y-2 z-20">
            {leftSlots.map((idx) => renderSlot(idx, "left"))}
          </div>

          {/* Center Shaded Wooden Barrel + Popping Pirate */}
          <div
            key={`barrel-${shakeTick}`}
            className={`relative flex flex-col items-center justify-center min-h-[310px] ${
              shakeTick > 0 ? "fp-barrel-shake" : ""
            }`}
          >
            {/* Pack barrel; Fish springs out of it when the secret slot is hit */}
            {barrel.popped ? (
              <AnimatedArt
                art={ART.pirate.popAnim}
                still={ART.pirate.pop}
                alt="Fish bật khỏi thùng"
                className="h-[280px] w-auto object-contain"
              />
            ) : (
              <GameArt
                art={ART.pirate.barrel}
                className="mt-10 w-[150px] h-auto drop-shadow-[0_14px_18px_rgba(74,42,30,0.3)]"
                eager
              />
            )}
            <span className="mt-2 rounded-full bg-[#FFFDF7]/80 border border-[#4A2A1E]/28 px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#34283E]">
              {barrel.stabbedSlots.length}/{barrel.slotCount}
            </span>
          </div>

          {/* Right Slots */}
          <div className="space-y-2 z-20">
            {rightSlots.map((idx) => renderSlot(idx, "right"))}
          </div>
        </div>
      </div>

      {/* Bottom Status / Popped Card */}
      {barrel.popped ? (
        <div className="fp-card fp-card-glow fp-card-deal rounded-3xl p-3.5 flex items-stretch gap-3">
          {/* Pack "Phạt vui" card with the penalty written in its window */}
          <div className="relative w-[132px] shrink-0 aspect-[303/400]">
            <GameArt art={ART.pirate.penalty} className="absolute inset-0 w-full h-full" eager />
            <p className="absolute left-[10%] right-[10%] top-[26%] bottom-[9%] flex items-center justify-center text-center text-[11px] font-semibold leading-snug text-[#3B2A22]">
              {penalty}
            </p>
          </div>
          <div className="flex-1 flex flex-col justify-between gap-2 text-left">
          <div className="inline-flex items-start gap-1.5 rounded-2xl bg-[#EF4444]/20 border border-[#EF4444]/40 px-3 py-1.5 text-xs font-bold text-[#C4581F]">
            <Skull className="w-3.5 h-3.5 shrink-0 mt-px" />
            Hải Tặc bật nắp! Người chơi {currentPlayer} dính bẫy, làm phạt vui nhé.
          </div>
          <button
            type="button"
            onClick={() => resetGame(slotCount)}
            className="fp-pressable w-full rounded-2xl fp-btn-primary bg-[#F98B3E] py-3 text-sm font-bold text-[#34283E] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Đâm ván mới
          </button>
          </div>
        </div>
      ) : (
        <p className="text-center text-xs text-[#8A7682] pb-1">
          Chạm vào khe hai bên thùng để cắm kiếm — cẩn thận khe bí mật!
        </p>
      )}
    </div>
  );
}
