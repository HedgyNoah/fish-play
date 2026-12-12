import { useMemo, useState } from "react";
import {
  Bookmark,
  ChevronRight,
  RotateCcw,
  Shuffle,
  SkipForward,
  X,
} from "lucide-react";
import { DEEP_TALK_CARDS, DEEP_TALK_DECKS } from "../data/deepTalkDecks.ts";
import { shuffleItems } from "../lib/deckUtils.ts";
import { ART } from "../lib/playAssets.ts";
import { AnimatedArt, GameArt } from "./GameArt.tsx";
import type {
  CardIntensity,
  DeepTalkCard,
  DeepTalkDeckId,
} from "../types/play.ts";

type IntensityFilter = "all" | CardIntensity;

const INTENSITY_LABELS: Record<IntensityFilter, string> = {
  all: "Tất cả",
  light: "Nhẹ nhàng",
  deep: "Sâu sắc",
  bold: "Táo bạo",
};

const CARD_BADGE: Record<CardIntensity, string> = {
  light: "Nhẹ nhàng",
  deep: "Sâu sắc",
  bold: "Táo bạo",
};

export function DeepTalkGame() {
  const [deckId, setDeckId] = useState<DeepTalkDeckId>("flirty");
  const [intensity, setIntensity] = useState<IntensityFilter>("all");
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [isFlinging, setIsFlinging] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  const activeDeck = useMemo(
    () => DEEP_TALK_DECKS.find((d) => d.id === deckId) ?? DEEP_TALK_DECKS[0],
    [deckId]
  );

  const cards = useMemo(() => {
    const filtered = DEEP_TALK_CARDS.filter(
      (c) =>
        c.deckId === deckId &&
        (intensity === "all" || c.intensity === intensity)
    );
    void shuffleSeed;
    return shuffleItems(filtered);
  }, [deckId, intensity, shuffleSeed]);

  const currentCard: DeepTalkCard | undefined = cards[index];
  const isFinished = cards.length > 0 && index >= cards.length;

  const savedCards = useMemo(
    () => DEEP_TALK_CARDS.filter((c) => savedIds.includes(c.id)),
    [savedIds]
  );

  const handleSelectDeck = (nextDeck: DeepTalkDeckId) => {
    setDeckId(nextDeck);
    setIndex(0);
    setShuffleSeed((s) => s + 1);
  };

  const handleSelectIntensity = (nextIntensity: IntensityFilter) => {
    setIntensity(nextIntensity);
    setIndex(0);
  };

  const handleNext = () => {
    if (isFlinging) return;
    setIsFlinging(true);
    setTimeout(() => {
      setIsFlinging(false);
      setIndex((prev) => prev + 1);
    }, 185);
  };

  const handleReshuffle = () => {
    setIndex(0);
    setShuffleSeed((s) => s + 1);
  };

  const toggleSave = (cardId: string) => {
    setSavedIds((prev) =>
      prev.includes(cardId)
        ? prev.filter((id) => id !== cardId)
        : [...prev, cardId]
    );
  };

  const isCurrentSaved = currentCard ? savedIds.includes(currentCard.id) : false;
  const progressPercent =
    cards.length > 0 ? Math.min(100, Math.round(((index + 1) / cards.length) * 100)) : 0;

  return (
    <div className="mx-auto w-full max-w-md px-4 pt-3 pb-safe flex flex-col min-h-[calc(100dvh-60px)]">
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
        {DEEP_TALK_DECKS.map((deck) => {
          const active = deck.id === deckId;
          return (
            <button
              key={deck.id}
              type="button"
              onClick={() => handleSelectDeck(deck.id)}
              className={`fp-pressable shrink-0 rounded-xl border pl-1.5 pr-3 py-1.5 text-left cursor-pointer flex items-center gap-2 ${
                active
                  ? "border-[#E9772F]/60 bg-[#F98B3E]/16 text-[#34283E]"
                  : "border-[#4A2A1E]/20 bg-[#FFF1DC] text-[#8A7682] hover:border-[#4A2A1E]/40"
              }`}
            >
              <GameArt
                art={ART.deepTalk.decks[deck.id]}
                className={`h-12 w-auto ${active ? "" : "opacity-70"}`}
                eager
              />
              <div>
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <span>{deck.title}</span>
                {deck.isSpicy ? (
                  <span className="rounded px-1.5 py-0.2 bg-[#F98B3E]/25 text-[#C4581F] text-[9px] uppercase tracking-wide">
                    18+
                  </span>
                ) : null}
              </div>
              <div className="text-[10px] text-[#8A7682] mt-0.5">
                {deck.audience}
              </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(["all", "light", "deep", "bold"] as IntensityFilter[]).map((lvl) => {
            const active = intensity === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => handleSelectIntensity(lvl)}
                className={`fp-pressable rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                  active
                    ? "bg-[#34283E] text-[#FFFAF0]"
                    : "bg-[#FFF1DC] text-[#8A7682] border border-[#4A2A1E]/20"
                }`}
              >
                {INTENSITY_LABELS[lvl]}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowSavedDrawer(true)}
          className="fp-pressable shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#4A2A1E]/24 bg-[#FFF1DC] px-2.5 py-1 text-[11px] font-medium text-[#34283E] cursor-pointer"
        >
          <Bookmark className="w-3 h-3 text-[#C4581F]" strokeWidth={1.8} />
          <span>{savedIds.length}</span>
        </button>
      </div>

      <div className="flex-1 flex flex-col justify-center py-5">
        {isFinished || !currentCard ? (
          <div className="fp-card fp-card-enter rounded-3xl p-6 text-center">
            <AnimatedArt
              art={ART.deepTalk.shuffle}
              still={ART.deepTalk.cardBack}
              className="mx-auto h-28 w-auto object-contain mb-3"
            />
            <h2 className="text-lg font-bold text-[#34283E]">
              Hết bộ "{activeDeck.title}" rồi!
            </h2>
            <p className="mt-1.5 text-sm text-[#8A7682] leading-relaxed">
              Hai bạn đã đi qua toàn bộ câu hỏi trong bộ này. Trộn lại để chơi tiếp hoặc đổi sang một chủ đề khác nhé.
            </p>
            <button
              type="button"
              onClick={handleReshuffle}
              className="fp-pressable mt-5 w-full rounded-2xl fp-btn-primary bg-[#F98B3E] px-4 py-3 text-sm font-semibold text-[#34283E] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={2} />
              Trộn lại bộ thẻ
            </button>
          </div>
        ) : (
          <div className="relative pt-2 pb-1 mx-auto w-full max-w-[300px]">
            {/* Physical deck stack (pack card backs) peeking underneath */}
            <GameArt
              art={ART.deepTalk.cardBack}
              className="absolute inset-0 w-full h-full rotate-[5deg] scale-[0.95] opacity-60"
              eager
            />
            <GameArt
              art={ART.deepTalk.cardBack}
              className="absolute inset-0 w-full h-full -rotate-[3deg] scale-[0.98] opacity-85"
              eager
            />

            <div
              key={`${currentCard.id}-${shuffleSeed}`}
              style={{
                backgroundImage: `url(${ART.deepTalk.cardFront.src})`,
                backgroundSize: "100% 100%",
              }}
              className={`relative z-10 aspect-[3/4] px-[13%] pt-[22%] pb-[10%] flex flex-col justify-between text-[#3B2A22] drop-shadow-[0_14px_22px_rgba(74,42,30,0.3)] ${
                isFlinging ? "fp-card-fling" : "fp-card-deal"
              }`}
            >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GameArt
                  art={ART.deepTalk.intensity[currentCard.intensity]}
                  alt={CARD_BADGE[currentCard.intensity]}
                  className="h-8 w-auto -ml-1"
                  eager
                />
              </div>
              <span className="text-[11px] tabular-nums text-[#8A7682]">
                {index + 1} / {cards.length}
              </span>
            </div>

            <div className="my-3">
              <p className="text-lg font-semibold text-[#3B2A22] leading-relaxed">
                {currentCard.prompt}
              </p>
              {currentCard.followUp ? (
                <p className="mt-3 rounded-xl bg-[#4A2A1E]/12 px-3 py-2 text-xs text-[#6B4E40] leading-relaxed">
                  Gợi ý hỏi thêm: {currentCard.followUp}
                </p>
              ) : null}
            </div>

            <div>
              <div className="h-1 w-full rounded-full bg-[#34283E] overflow-hidden mb-2">
                <div
                  className="h-full rounded-full fp-btn-primary bg-[#F98B3E] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-end text-[11px] text-[#8A7682]">
                <button
                  type="button"
                  onClick={() => toggleSave(currentCard.id)}
                  className={`fp-pressable inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold cursor-pointer ${
                    isCurrentSaved
                      ? "text-[#8A7682] bg-[#34283E]"
                      : "text-[#8A7682] hover:text-[#3B2A22]"
                  }`}
                >
                  {isCurrentSaved ? (
                    <GameArt art={ART.deepTalk.saved} className="h-3.5 w-auto" eager />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5" strokeWidth={1.8} />
                  )}
                  {isCurrentSaved ? "Đã lưu" : "Lưu câu hay"}
                </button>
              </div>
            </div>
          </div>
          </div>
        )}
      </div>

      {!isFinished && currentCard ? (
        <div className="grid grid-cols-[auto_1fr_auto] gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleReshuffle}
            title="Trộn lại bộ thẻ"
            className="fp-pressable rounded-2xl border border-[#4A2A1E]/24 bg-[#FFF1DC] px-3.5 py-3.5 text-[#5B4A55] flex items-center justify-center cursor-pointer"
          >
            <Shuffle className="w-4 h-4" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="fp-pressable rounded-2xl fp-btn-primary bg-[#F98B3E] px-5 py-3.5 text-sm font-semibold text-[#34283E] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Thẻ tiếp theo</span>
            <ChevronRight className="w-4 h-4" strokeWidth={2.2} />
          </button>

          <button
            type="button"
            onClick={handleNext}
            title="Bỏ qua không phán xét"
            className="fp-pressable rounded-2xl border border-[#4A2A1E]/24 bg-[#FFF1DC] px-3.5 py-3.5 text-xs font-medium text-[#8A7682] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" strokeWidth={1.8} />
            <span>Bỏ qua</span>
          </button>
        </div>
      ) : null}

      {showSavedDrawer ? (
        <div className="fixed inset-0 z-50 bg-[#34283E]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="fp-card w-full max-w-md max-h-[75dvh] rounded-3xl p-5 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#4A2A1E]/20">
              <div>
                <h3 className="text-sm font-semibold text-[#34283E]">
                  Câu hỏi đã đánh dấu ({savedCards.length})
                </h3>
                <p className="text-[11px] text-[#8A7682]">
                  Chỉ giữ trong phiên chơi hiện tại, tự xóa khi đóng trang.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSavedDrawer(false)}
                className="fp-pressable p-2 rounded-xl bg-[#FFF1DC] text-[#5B4A55] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2.5 overflow-y-auto pr-1">
              {savedCards.length === 0 ? (
                <div className="py-6 text-center">
                <GameArt art={ART.deepTalk.saved} className="mx-auto h-12 w-auto opacity-80 mb-3" />
                <p className="text-xs text-[#8A7682]">
                  Bạn chưa đánh dấu câu nào. Nhấn "Lưu câu hay" trên thẻ để giữ lại thảo luận sau nhé.
                </p>
                </div>
              ) : (
                savedCards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-2xl border border-[#4A2A1E]/20 bg-[#FFF1DC] p-3.5 flex items-start justify-between gap-3"
                  >
                    <p className="text-xs text-[#34283E] leading-relaxed">
                      {card.prompt}
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleSave(card.id)}
                      className="text-[#8A7682] hover:text-[#C4581F] p-1 shrink-0 cursor-pointer"
                      title="Bỏ lưu"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
