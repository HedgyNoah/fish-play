import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { QUIZ_PACKS, QUIZ_QUESTIONS } from "../../data/compatibilityQuiz.ts";
import { DEEP_TALK_CARDS, DEEP_TALK_DECKS } from "../../data/deepTalkDecks.ts";
import { GAMES } from "../../data/games.ts";
import {
  dealStage,
  NAME_MAX,
  type PairChoice,
  type PairGameId,
  type PairStage,
} from "../../lib/pairGame.ts";
import type { Seat } from "../../lib/quizEngine.ts";
import { GameArt } from "../GameArt.tsx";
import { BigButton, SeatAvatar } from "../ui.tsx";
import type { PairScreenProps } from "./PairView.tsx";

export const deal = (choice: PairChoice): PairStage =>
  dealStage(choice, { questions: QUIZ_QUESTIONS, cards: DEEP_TALK_CARDS });

const PAIR_GAMES = GAMES.filter((g) => g.section === "talk");

/** Both phones see the same choices move, whoever taps. */
export function PairMenu({
  state,
  seat,
  names,
  dispatch,
  onLeave,
}: PairScreenProps & { onLeave: () => void }) {
  const { choice } = state;
  const choose = (patch: Partial<PairChoice>) => dispatch({ type: "choose", patch });

  return (
    <div className="fp-screen mx-auto flex w-full max-w-md flex-col px-4 pb-safe pt-3">
      <div className="fp-slide-in flex-1">
        <div className="fp-card fp-blush grid grid-cols-2 gap-2 rounded-[26px] px-4 pb-4 pt-5 text-center">
          {([0, 1] as Seat[]).map((s) => (
            <label key={s} className="flex min-w-0 flex-col items-center">
              <SeatAvatar seat={s} size={68} />
              <span className="mt-2 text-xs font-bold text-accent-deep">
                {s === seat ? "Bạn" : "Người ấy"}
              </span>
              {s === seat ? (
                <input
                  type="text"
                  value={state.names[s]}
                  onChange={(e) => dispatch({ type: "name", seat: s, name: e.target.value })}
                  maxLength={NAME_MAX}
                  placeholder="Tên bạn"
                  autoComplete="off"
                  enterKeyHint="done"
                  className="min-h-11 w-full rounded-xl border border-accent-line bg-paper px-2 text-center font-serif text-[18px] font-bold text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
                />
              ) : (
                <span className="flex min-h-11 w-full items-center justify-center truncate font-serif text-[18px] font-bold text-ink">
                  {names[s]}
                </span>
              )}
            </label>
          ))}
        </div>

        <h2 className="mt-6 px-1 text-[24px] leading-tight text-ink">Chơi gì trước?</h2>
        <p className="mt-1 px-1 text-[13px] leading-snug text-muted">
          Ai chọn cũng được, hai màn hình đổi cùng nhau.
        </p>
        <div role="radiogroup" aria-label="Trò chơi" className="mt-3 grid grid-cols-3 gap-2.5">
          {PAIR_GAMES.map((game) => {
            const picked = choice.gameId === game.id;
            return (
              <button
                key={game.id}
                type="button"
                role="radio"
                aria-checked={picked}
                onClick={() => choose({ gameId: game.id as PairGameId })}
                style={{ backgroundColor: game.tint }}
                className={`fp-pressable relative flex min-h-[124px] cursor-pointer flex-col items-center justify-between rounded-[20px] border-2 px-2 pb-3 pt-3.5 text-center ${
                  picked ? "border-accent shadow-lift" : "border-transparent shadow-row"
                }`}
              >
                <GameArt art={game.art} className="h-[54px] w-auto max-w-full object-contain" eager />
                <span className="text-[13px] font-bold leading-tight text-ink">{game.title}</span>
                {picked ? (
                  <span className="fp-stamp absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white">
                    <Check className="h-3.5 w-3.5" strokeWidth={3.2} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div key={choice.gameId} className="fp-fade mt-5 space-y-4">
          {choice.gameId === "compatibility-quiz" ? (
            <>
              <Chips
                label="Kiểu chơi"
                value={choice.style}
                onChange={(style) => choose({ style })}
                options={[
                  { value: "match", label: "Hợp nhau cỡ nào" },
                  { value: "guess", label: "Ai hiểu ai hơn" },
                ]}
              />
              <Chips
                label="Chủ đề"
                value={choice.packId}
                onChange={(packId) => choose({ packId })}
                options={QUIZ_PACKS.map((p) => ({ value: p.id, label: p.title }))}
              />
              <Chips
                label="Số câu"
                value={choice.count}
                onChange={(count) => choose({ count })}
                options={[6, 10, 16].map((n) => ({ value: n, label: `${n} câu` }))}
              />
              <Chips
                label="Đếm giờ"
                value={choice.timed ? "on" : "off"}
                onChange={(v) => choose({ timed: v === "on" })}
                options={[
                  { value: "on", label: "20 giây mỗi câu" },
                  { value: "off", label: "Thong thả" },
                ]}
              />
            </>
          ) : null}
          {choice.gameId === "deep-talk" ? (
            <>
              <Chips
                label="Bộ câu hỏi"
                value={choice.deckId}
                onChange={(deckId) => choose({ deckId })}
                options={DEEP_TALK_DECKS.map((d) => ({
                  value: d.id,
                  label: d.isSpicy ? `${d.title} 18+` : d.title,
                }))}
              />
              <Chips
                label="Mức độ"
                value={choice.intensity}
                onChange={(intensity) => choose({ intensity })}
                options={[
                  { value: "all", label: "Tất cả" },
                  { value: "light", label: "Nhẹ" },
                  { value: "deep", label: "Sâu" },
                  { value: "bold", label: "Táo bạo" },
                ]}
              />
            </>
          ) : null}
          {choice.gameId === "truth-or-dare" ? (
            <Chips
              label="Chơi mức nào"
              value={choice.mode}
              onChange={(mode) => choose({ mode })}
              options={[
                { value: "spicy", label: "Táo bạo 18+" },
                { value: "party", label: "Tiệc đêm" },
                { value: "chill", label: "Chill" },
              ]}
            />
          ) : null}
        </div>
      </div>

      <div className="pt-6">
        <BigButton onClick={() => dispatch({ type: "begin", stage: deal(choice) })}>
          Bắt đầu trên cả hai máy
        </BigButton>
        <button
          type="button"
          onClick={onLeave}
          className="fp-pressable mx-auto mt-1 block min-h-11 cursor-pointer px-4 text-[13px] font-bold text-muted"
        >
          Rời phòng
        </button>
      </div>
    </div>
  );
}

function Chips<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label}>
      <div className="mb-2 px-1 text-sm font-bold text-ink">{label}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const picked = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={picked}
              onClick={() => onChange(o.value)}
              className={`fp-pressable min-h-11 cursor-pointer rounded-full border px-4 text-[13px] font-bold ${
                picked
                  ? "border-accent bg-accent text-white"
                  : "border-hairline bg-paper text-ink shadow-row"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
