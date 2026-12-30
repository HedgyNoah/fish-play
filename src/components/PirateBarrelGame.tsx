import { Minus, Plus, Volume2, VolumeX } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { BOMB_MINI_PENALTIES } from "../data/bombCategories.ts";
import {
  createPirateBarrel,
  stabPirateSlot,
  type PirateBarrelState,
} from "../lib/pirateEngine.ts";
import { ART } from "../lib/playAssets.ts";
import { playBoomSound, playTone } from "../lib/sound.ts";
import { AnimatedArt, GameArt } from "./GameArt.tsx";
import { BigButton, Eyebrow, IconButton, Segmented } from "./ui.tsx";

// Hilt colours of the four pack swords (sword-1..4): pink, blue, teal, gold.
const SLOT_COLORS = ["#F08AA0", "#7FB5E8", "#79CDB5", "#F0C35A"];

const SLOT_OPTIONS: { value: 12 | 16; label: string }[] = [
  { value: 12, label: "12 khe" },
  { value: 16, label: "16 khe" },
];

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 6;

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

  const changePlayers = (step: 1 | -1) => {
    setPlayerCount((c) => Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, c + step)));
    setCurrentPlayer(1);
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
          className={`flex h-11 items-center ${isLeft ? "justify-end" : "justify-start"}`}
        >
          <div
            style={{ "--from-x": isLeft ? "-28px" : "28px" } as CSSProperties}
            className="fp-sword-stab relative h-11 w-[78px]"
          >
            {/* Pack sword turned sideways, blade pointing into the barrel */}
            <GameArt
              art={sword}
              eager
              className={`absolute left-1/2 top-1/2 h-[78px] w-auto -translate-x-1/2 -translate-y-1/2 ${
                isLeft ? "rotate-90" : "-rotate-90"
              } ${isBoom ? "drop-shadow-[0_0_8px_var(--color-accent)]" : ""}`}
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
        className="fp-pressable flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-hairline bg-paper text-[13px] font-bold tabular-nums text-ink shadow-row disabled:cursor-default disabled:opacity-40"
      >
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
        />
        Khe {idx + 1}
      </button>
    );
  };

  return (
    <div className="mx-auto flex fp-screen w-full max-w-md flex-col px-4 pb-safe pt-1">
      <div className="flex items-center justify-between gap-2">
        <Segmented label="Số khe" value={slotCount} onChange={resetGame} options={SLOT_OPTIONS} />
        <div
          role="group"
          aria-label="Số người chơi"
          className="inline-flex items-center rounded-full border border-hairline bg-paper shadow-row"
        >
          <button
            type="button"
            aria-label="Bớt một người"
            disabled={playerCount === MIN_PLAYERS}
            onClick={() => changePlayers(-1)}
            className="fp-pressable flex h-11 w-10 cursor-pointer items-center justify-center rounded-full text-accent disabled:cursor-default disabled:opacity-30"
          >
            <Minus className="h-4 w-4" strokeWidth={2.6} />
          </button>
          <span className="whitespace-nowrap text-xs font-bold tabular-nums text-ink">
            {playerCount} người
          </span>
          <button
            type="button"
            aria-label="Thêm một người"
            disabled={playerCount === MAX_PLAYERS}
            onClick={() => changePlayers(1)}
            className="fp-pressable flex h-11 w-10 cursor-pointer items-center justify-center rounded-full text-accent disabled:cursor-default disabled:opacity-30"
          >
            <Plus className="h-4 w-4" strokeWidth={2.6} />
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 aria-live="polite" className="text-[26px] leading-tight lining-nums text-ink">
            {barrel.popped ? (
              "Fish bật nắp rồi!"
            ) : (
              <>
                Lượt của <span className="text-accent">Người {currentPlayer}</span>
              </>
            )}
          </h2>
          <p className="mt-1 text-[13px] tabular-nums text-muted">
            {barrel.poppedSlot !== null
              ? `Khe ${barrel.poppedSlot + 1} là khe bí mật.`
              : `Đã cắm ${barrel.stabbedSlots.length} / ${barrel.slotCount} khe, tỉ lệ dính bẫy ${riskPercent}%`}
          </p>
        </div>
        <IconButton
          aria-label="Tắt tiếng"
          aria-pressed={muted}
          onClick={() => setMuted((m) => !m)}
        >
          {muted ? (
            <VolumeX className="h-4.5 w-4.5 text-muted" strokeWidth={2.2} />
          ) : (
            <Volume2 className="h-4.5 w-4.5 text-accent" strokeWidth={2.2} />
          )}
        </IconButton>
      </div>

      <div className="flex-1 pb-4 pt-5">
        <div className="grid w-full grid-cols-[84px_minmax(0,1fr)_84px] items-center gap-1.5">
          <div className="z-10 space-y-[clamp(6px,1.6dvh,14px)]">
            {leftSlots.map((idx) => renderSlot(idx, "left"))}
          </div>

          <div
            key={`barrel-${shakeTick}`}
            className={`flex min-h-[294px] items-center justify-center ${
              shakeTick > 0 ? "fp-barrel-shake" : ""
            }`}
          >
            {/* Pack barrel; Fish springs out of it when the secret slot is hit */}
            {barrel.popped ? (
              <AnimatedArt
                art={ART.pirate.popAnim}
                still={ART.pirate.pop}
                alt="Fish bật khỏi thùng"
                className="h-[280px] w-auto max-w-none object-contain"
              />
            ) : (
              <GameArt
                art={ART.pirate.barrel}
                className="h-auto w-full max-w-[158px] drop-shadow-[0_14px_18px_rgba(74,24,38,0.22)]"
                eager
              />
            )}
          </div>

          <div className="z-10 space-y-[clamp(6px,1.6dvh,14px)]">
            {rightSlots.map((idx) => renderSlot(idx, "right"))}
          </div>
        </div>
        {barrel.popped ? null : (
          <p className="mt-4 text-center text-[13px] text-muted">
            Chạm khe để cắm kiếm, né khe bí mật.
          </p>
        )}
      </div>

      {barrel.popped ? (
        // Sticky so the penalty is on screen right away even when the slots run past the fold.
        <section className="fp-rise fp-card fp-blush sticky bottom-3 z-20 rounded-[26px] p-5 text-center [--delay:800ms]">
          <div className="flex items-center justify-center gap-3">
            <GameArt art={ART.lobby["pirate-barrel"]} className="h-14 w-auto" eager />
            <div className="text-left">
              <div className="flex">
                <Eyebrow>Phạt vui</Eyebrow>
              </div>
              <h3 className="mt-0.5 text-[17px] lining-nums text-ink">Người {currentPlayer} dính bẫy</h3>
            </div>
          </div>
          <p className="mt-3 text-balance font-serif text-[22px] font-bold leading-[1.35] lining-nums text-accent-deep">
            {penalty}
          </p>
          <BigButton className="mt-4" onClick={() => resetGame(slotCount)}>
            Chơi ván mới
          </BigButton>
        </section>
      ) : null}
    </div>
  );
}
