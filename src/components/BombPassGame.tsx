import { RefreshCw, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { BOMB_CATEGORIES, BOMB_MINI_PENALTIES } from "../data/bombCategories.ts";
import { HANDOVER_MS, isUrgent, lightFuse, passBomb, type BombFuse } from "../lib/bombEngine.ts";
import { pickNextDistinct } from "../lib/deckUtils.ts";
import { ART } from "../lib/playAssets.ts";
import { buzz, playBoomSound, playTickSound } from "../lib/sound.ts";
import type { BombCategory } from "../types/play.ts";
import { GameArt } from "./GameArt.tsx";
import { BigButton, Eyebrow, IconButton, QuestionCard } from "./ui.tsx";

type BombPhase = "idle" | "running" | "exploded";

export function BombPassGame() {
  const [phase, setPhase] = useState<BombPhase>("idle");
  const [category, setCategory] = useState<BombCategory>(BOMB_CATEGORIES[0]);
  const [passes, setPasses] = useState(0);
  const [handingOver, setHandingOver] = useState(false);
  const [muted, setMuted] = useState(false);
  const [urgent, setUrgent] = useState(false);
  const [penalty, setPenalty] = useState(BOMB_MINI_PENALTIES[0]);

  const fuseRef = useRef<BombFuse>(lightFuse(0));
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    if (phase !== "running") return;
    let timer: ReturnType<typeof setTimeout>;

    const beat = () => {
      const now = Date.now();
      const left = fuseRef.current.endsAt - now;
      if (left <= 0) {
        setPhase("exploded");
        setUrgent(false);
        setPenalty(BOMB_MINI_PENALTIES[Math.floor(Math.random() * BOMB_MINI_PENALTIES.length)]);
        buzz([90, 40, 260]);
        if (!mutedRef.current) playBoomSound();
        return;
      }
      const hot = isUrgent(fuseRef.current, now);
      setUrgent(hot);
      if (!mutedRef.current) playTickSound(hot);
      timer = setTimeout(beat, Math.min(hot ? 340 : 650, left));
    };

    beat();
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (!handingOver) return;
    const timer = setTimeout(() => setHandingOver(false), HANDOVER_MS);
    return () => clearTimeout(timer);
  }, [handingOver, passes]);

  const pickNewCategory = () => {
    const next = pickNextDistinct(BOMB_CATEGORIES, category.id);
    if (next) setCategory(next);
  };

  const startBomb = () => {
    fuseRef.current = lightFuse(Date.now());
    setPasses(0);
    setHandingOver(false);
    setPhase("running");
  };

  const handlePass = () => {
    const next = passBomb(fuseRef.current, Date.now());
    if (next === fuseRef.current) return;
    fuseRef.current = next;
    setPasses(next.passes);
    setHandingOver(true);
    buzz(25);
  };

  const running = phase === "running";

  return (
    <div className="mx-auto flex fp-screen w-full max-w-md flex-col px-4 pb-safe pt-1">
      {/* In body so it also covers the top bar, which sits above <main>. */}
      {createPortal(
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-40 bg-radial from-transparent from-45% to-accent/30 transition-opacity duration-700 ${
            running && urgent ? "opacity-100" : "opacity-0"
          }`}
        />,
        document.body
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={pickNewCategory}
          disabled={running}
          className="fp-pressable inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-hairline bg-paper px-4 text-[13px] font-bold text-ink shadow-row disabled:cursor-default disabled:opacity-40"
        >
          <RefreshCw className="h-4 w-4 text-accent" strokeWidth={2.2} />
          Đổi chủ đề
        </button>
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

      {phase === "exploded" ? (
        <div className="relative -mx-4 flex flex-1 items-center justify-center overflow-x-clip px-4 py-4">
          <div className="fp-boom-ring pointer-events-none absolute h-40 w-40 rounded-full border-4 border-accent-line" />
          <section className="fp-card fp-blush fp-card-deal relative w-full rounded-[26px] px-5 pb-5 pt-6 text-center">
            <GameArt
              art={ART.bomb.explosion}
              className="mx-auto h-[clamp(68px,12dvh,100px)] w-auto"
              eager
            />
            <h2 className="mt-3 text-[20px] leading-tight text-ink">Bom nổ trên tay bạn!</h2>
            <p className="mt-1 text-[13px] text-muted">Bom đã được chuyền {passes} lượt.</p>
            <Eyebrow lines className="mt-5">
              Phạt vui
            </Eyebrow>
            <p className="mt-2.5 text-balance font-serif text-[25px] font-bold leading-[1.35] lining-nums text-accent-deep">
              {penalty}
            </p>
            <div className="mt-5 grid gap-2.5">
              <BigButton
                onClick={() => {
                  pickNewCategory();
                  startBomb();
                }}
              >
                Chơi vòng mới
              </BigButton>
              <BigButton
                tone="secondary"
                onClick={() => {
                  pickNewCategory();
                  setPhase("idle");
                }}
              >
                Đổi chủ đề trước
              </BigButton>
            </div>
          </section>
        </div>
      ) : (
        <>
          <QuestionCard key={category.id} className="fp-card-deal mt-4" eyebrow="Chủ đề">
            <h2 className="text-[24px] leading-[1.3]">{category.topic}</h2>
            <p className="mt-2 font-sans text-[13px] font-normal leading-relaxed text-muted">
              {category.example}
            </p>
          </QuestionCard>

          <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
            <button
              type="button"
              onClick={running ? handlePass : startBomb}
              className="fp-pressable flex w-full cursor-pointer flex-col items-center rounded-[26px] py-2"
            >
              <span key={passes} className={handingOver ? "fp-bomb-toss" : ""}>
              <span
                style={{ "--beat-ms": urgent ? "340ms" : "760ms" } as CSSProperties}
                className={`block ${running ? "fp-bomb-beat" : ""}`}
              >
                {running ? (
                  // Still art on purpose: the pack fuse.gif loops through its own
                  // explosion every ~2s, which would fake a blast and hint the timer.
                  <GameArt
                    art={ART.bomb.lit}
                    alt="Bom đang cháy ngòi"
                    eager
                    className="h-[clamp(112px,44dvh-140px,220px)] w-auto"
                  />
                ) : (
                  <GameArt
                    art={ART.bomb.hero}
                    alt="Fish cầm quả bom"
                    eager
                    className="h-[clamp(112px,44dvh-140px,190px)] w-auto"
                  />
                )}
              </span>
              </span>
              <span className="mt-3 block font-serif text-[26px] font-bold leading-tight text-ink">
                {!running ? "Chạm để châm ngòi" : handingOver ? "Bom sang tay" : "Nói xong thì chạm!"}
              </span>
              <span className="mt-1 block text-[13px] tabular-nums text-muted">
                {running ? `Đã chuyền ${passes} lượt` : "Mỗi lần chuyền, ngòi cháy nhanh thêm"}
              </span>
            </button>
            <p className="mt-2 max-w-[290px] text-[13px] leading-relaxed text-muted">
              {running
                ? "Nói một đáp án chưa ai nói nhé."
                : "Nói nhanh một từ thuộc chủ đề rồi chuyền máy trước khi bom nổ."}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
