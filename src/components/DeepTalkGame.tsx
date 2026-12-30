import { Bookmark, ChevronLeft, Flame, Heart, Laugh, MoonStar, Shuffle, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { DEEP_TALK_CARDS, DEEP_TALK_DECKS } from "../data/deepTalkDecks.ts";
import { PASTEL } from "../lib/pastels.ts";
import { shuffleItems } from "../lib/deckUtils.ts";
import { ART } from "../lib/playAssets.ts";
import type { CardIntensity, DeepTalkCard, DeepTalkDeckId } from "../types/play.ts";
import { GameArt } from "./GameArt.tsx";
import { PairButton } from "./PairButton.tsx";
import {
  BigButton,
  BottomSheet,
  CardStack,
  QuestionCard,
  Segmented,
  StepBar,
  VibeRow,
} from "./ui.tsx";

type IntensityFilter = "all" | CardIntensity;

interface DeckSetup {
  deckId: DeepTalkDeckId;
  intensity: IntensityFilter;
}

type Stage =
  | { kind: "choose" }
  /** `deal` counts shuffles, so a fresh deck always deals in a new card. */
  | { kind: "play"; cards: DeepTalkCard[]; index: number; deal: number }
  | { kind: "done" };

const FLING_MS = 185;
const MAX_STEPS = 16;

const DECK_LOOK: Record<DeepTalkDeckId, { tint: string; deep: string; icon: ReactNode }> = {
  flirty: { ...PASTEL.rose, icon: <Flame /> },
  couple: { ...PASTEL.peach, icon: <Heart /> },
  besties: { ...PASTEL.sand, icon: <Laugh /> },
  "late-night": { ...PASTEL.sky, icon: <MoonStar /> },
};

const INTENSITY_LABEL: Record<CardIntensity, string> = {
  light: "Nhẹ nhàng",
  deep: "Sâu sắc",
  bold: "Táo bạo",
};

const INTENSITY_OPTIONS: { value: IntensityFilter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "light", label: "Nhẹ" },
  { value: "deep", label: "Sâu" },
  { value: "bold", label: "Táo bạo" },
];

function cardsFor({ deckId, intensity }: DeckSetup): DeepTalkCard[] {
  return DEEP_TALK_CARDS.filter(
    (c) => c.deckId === deckId && (intensity === "all" || c.intensity === intensity)
  );
}

interface SavedCards {
  has: (id: string) => boolean;
  toggle: (id: string) => void;
  /** Null until something is saved. */
  button: ReactNode;
  sheet: ReactNode;
}

/** Cards somebody wants to come back to. Kept in memory on this phone only. */
export function useSavedCards(): SavedCards {
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedOpen, setSavedOpen] = useState(false);

  const toggle = (id: string) =>
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));

  const button =
    savedIds.length > 0 ? (
      <button
        type="button"
        onClick={() => setSavedOpen(true)}
        className="fp-pressable inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-hairline bg-paper px-4 text-[13px] font-bold text-ink shadow-row"
      >
        <Bookmark className="h-4 w-4 text-accent" strokeWidth={2.2} />
        Câu đã lưu
        <span className="tabular-nums text-accent-deep">{savedIds.length}</span>
      </button>
    ) : null;

  const sheet = savedOpen ? (
    <BottomSheet
      title="Câu đã lưu"
      note="Chỉ giữ trong lúc chơi, đóng trang là tự xóa."
      onClose={() => setSavedOpen(false)}
    >
      <SavedList ids={savedIds} onRemove={toggle} />
    </BottomSheet>
  ) : null;

  return { has: (id) => savedIds.includes(id), toggle, button, sheet };
}

export function DeepTalkGame({ onPair }: { onPair: () => void }) {
  const [setup, setSetup] = useState<DeckSetup>({ deckId: "flirty", intensity: "all" });
  const [stage, setStage] = useState<Stage>({ kind: "choose" });
  const saved = useSavedCards();
  const deck = DEEP_TALK_DECKS.find((d) => d.id === setup.deckId) ?? DEEP_TALK_DECKS[0];

  const deal = () => {
    setStage((prev) => ({
      kind: "play",
      cards: shuffleItems(cardsFor(setup)),
      index: 0,
      deal: prev.kind === "play" ? prev.deal + 1 : 0,
    }));
    window.scrollTo({ top: 0 });
  };

  const next = () =>
    setStage((prev) => {
      if (prev.kind !== "play") return prev;
      return prev.index + 1 < prev.cards.length
        ? { ...prev, index: prev.index + 1 }
        : { kind: "done" };
    });

  return (
    <>
      {stage.kind === "choose" ? (
        <ChooseDeck setup={setup} onChange={setSetup} onStart={deal} onPair={onPair} savedButton={saved.button} />
      ) : null}

      {stage.kind === "play" ? (
        <PlayDeck
          cards={stage.cards}
          index={stage.index}
          deal={stage.deal}
          saved={saved}
          onNext={next}
          onReshuffle={deal}
          onBack={() => setStage({ kind: "choose" })}
        />
      ) : null}

      {stage.kind === "done" ? (
        <DeckDone
          title={deck.title}
          savedButton={saved.button}
          onReplay={deal}
          onBack={() => setStage({ kind: "choose" })}
        />
      ) : null}

      {saved.sheet}
    </>
  );
}

function ChooseDeck({
  setup,
  onChange,
  onStart,
  onPair,
  savedButton,
}: {
  setup: DeckSetup;
  onChange: (next: DeckSetup) => void;
  onStart: () => void;
  onPair: () => void;
  savedButton: ReactNode;
}) {
  return (
    <div className="mx-auto flex fp-screen w-full max-w-md flex-col px-4 pb-safe pt-5">
      <div className="fp-slide-in flex-1">
        <h2 className="mb-5 px-1 text-[28px] leading-tight text-ink">Tối nay kể gì?</h2>

        <div role="radiogroup" aria-label="Bộ câu hỏi" className="space-y-2.5">
          {DEEP_TALK_DECKS.map((deck) => (
            <VibeRow
              key={deck.id}
              {...DECK_LOOK[deck.id]}
              title={deck.title}
              subtitle={deck.subtitle}
              tag={deck.isSpicy ? "18+" : undefined}
              picked={setup.deckId === deck.id}
              onPick={() => onChange({ ...setup, deckId: deck.id })}
            />
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-1">
          <span className="text-sm font-bold text-ink">Mức độ</span>
          <Segmented
            label="Mức độ"
            value={setup.intensity}
            onChange={(intensity) => onChange({ ...setup, intensity })}
            options={INTENSITY_OPTIONS}
          />
        </div>

        <PairButton onClick={onPair} className="mt-5" />
        {savedButton ? <div className="mt-3 flex justify-center">{savedButton}</div> : null}
      </div>

      <div className="pt-6">
        <BigButton onClick={onStart}>Rút lá đầu tiên</BigButton>
      </div>
    </div>
  );
}

function DeckProgress({ index, total }: { index: number; total: number }) {
  const label = `Lá ${index + 1} trên ${total}`;
  if (total <= MAX_STEPS) {
    return (
      <StepBar
        label={label}
        steps={Array.from({ length: total }, (_, i) => (i <= index ? "done" : "todo"))}
      />
    );
  }
  return (
    <div role="img" aria-label={label} className="mx-1 h-1 overflow-hidden rounded-full bg-track">
      <div
        className="h-full rounded-full bg-accent transition-[width] duration-[450ms] ease-soft"
        style={{ width: `${((index + 1) / total) * 100}%` }}
      />
    </div>
  );
}

export function PlayDeck({
  cards,
  index,
  deal = 0,
  saved,
  teller,
  onNext,
  onReshuffle,
  onBack,
}: {
  cards: DeepTalkCard[];
  index: number;
  deal?: number;
  saved: SavedCards;
  /** On two phones: who answers this card first. */
  teller?: ReactNode;
  onNext: () => void;
  onReshuffle?: () => void;
  onBack: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const card = cards[index];
  const isSaved = saved.has(card.id);
  const quiet =
    "fp-pressable inline-flex min-h-11 cursor-pointer items-center gap-1.5 px-2 text-[13px] font-bold text-muted";

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => {
      setLeaving(false);
      onNext();
    }, FLING_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  return (
    <div className="mx-auto flex fp-screen w-full max-w-md flex-col px-4 pb-safe pt-3">
      <DeckProgress index={index} total={cards.length} />

      <div className="flex flex-1 flex-col justify-center py-5">
        {teller}
        <CardStack>
          <div key={`${deal}-${card.id}`} className={leaving ? "fp-card-fling" : "fp-card-deal"}>
            <QuestionCard
              eyebrow={`${INTENSITY_LABEL[card.intensity]}, lá ${index + 1} / ${cards.length}`}
            >
              <div className="flex min-h-[clamp(120px,40dvh-110px,215px)] flex-col items-center justify-center">
                {card.prompt}
                {card.followUp ? (
                  <p className="mt-5 font-sans text-sm font-normal leading-relaxed text-muted">
                    {card.followUp}
                  </p>
                ) : null}
              </div>
            </QuestionCard>
          </div>
        </CardStack>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            aria-pressed={isSaved}
            onClick={() => saved.toggle(card.id)}
            className={`fp-pressable inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[13px] font-bold ${
              isSaved
                ? "border-accent-line bg-accent-soft text-accent-deep"
                : "border-hairline bg-paper text-ink shadow-row"
            }`}
          >
            <Bookmark
              key={String(isSaved)}
              className={`h-4 w-4 text-accent ${isSaved ? "fp-stamp" : ""}`}
              fill={isSaved ? "currentColor" : "none"}
              strokeWidth={2.2}
            />
            {isSaved ? "Đã lưu" : "Lưu câu này"}
          </button>
          {saved.button}
        </div>
      </div>

      <BigButton onClick={() => setLeaving(true)}>Lá tiếp theo</BigButton>
      <div className="mt-1 flex items-center justify-between">
        <button type="button" onClick={onBack} className={quiet}>
          <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
          Đổi bộ
        </button>
        <button type="button" onClick={() => setLeaving(true)} className={quiet}>
          Bỏ qua câu này
        </button>
        {onReshuffle ? (
          <button type="button" onClick={onReshuffle} className={quiet}>
            <Shuffle className="h-4 w-4" strokeWidth={2.2} />
            Xào lại
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function DeckDone({
  title,
  savedButton,
  onReplay,
  onBack,
}: {
  title: string;
  savedButton: ReactNode;
  onReplay: () => void;
  onBack: () => void;
}) {
  return (
    <div className="mx-auto flex fp-screen w-full max-w-md flex-col px-4 pb-safe">
      <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
        <GameArt art={ART.lobby["deep-talk"]} className="fp-stamp h-[clamp(100px,19dvh,148px)] w-auto" eager />
        <h2 className="fp-rise mt-7 text-[28px] leading-tight text-ink">
          Hết bộ <span className="text-accent">{title}</span> rồi
        </h2>
        <p className="fp-rise mt-3 max-w-[290px] text-[15px] leading-relaxed text-muted">
          Còn chuyện nào đang kể dở thì cứ kể tiếp nhé.
        </p>
        {savedButton ? <div className="fp-rise mt-6">{savedButton}</div> : null}
      </div>
      <div className="space-y-2.5">
        <BigButton onClick={onReplay}>Xào lại chơi tiếp</BigButton>
        <BigButton tone="secondary" onClick={onBack}>
          Đổi bộ khác
        </BigButton>
      </div>
    </div>
  );
}

function SavedList({ ids, onRemove }: { ids: string[]; onRemove: (id: string) => void }) {
  const cards = DEEP_TALK_CARDS.filter((c) => ids.includes(c.id));
  if (cards.length === 0) {
    return (
      <p className="py-8 text-center text-[15px] leading-relaxed text-muted">
        Chưa có câu nào ở đây. Chạm “Lưu câu này” dưới lá bài để giữ lại nhé.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-hairline">
      {cards.map((card) => (
        <li key={card.id} className="flex items-start gap-2 py-3">
          <p className="min-w-0 flex-1 py-2 font-serif text-[17px] font-bold leading-snug text-ink">
            {card.prompt}
          </p>
          <button
            type="button"
            aria-label={`Bỏ lưu: ${card.prompt}`}
            onClick={() => onRemove(card.id)}
            className="fp-pressable -mr-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted"
          >
            <X className="h-4.5 w-4.5" strokeWidth={2.2} />
          </button>
        </li>
      ))}
    </ul>
  );
}
