import { useMemo, useState } from "react";
import {
  ArrowRight,
  Plus,
  RefreshCw,
  Shield,
  UserPlus,
  X,
} from "lucide-react";
import { TRUTH_OR_DARE_PROMPTS } from "../data/truthOrDare.ts";
import { drawWithoutRepeat } from "../lib/deckUtils.ts";
import { ART } from "../lib/playAssets.ts";
import { GameArt } from "./GameArt.tsx";
import type { TodMode, TodPrompt, TodType } from "../types/play.ts";

const MODE_LABELS: Record<TodMode, string> = {
  spicy: "Táo bạo 18+",
  party: "Tiệc đêm",
  chill: "Chill",
};

export function TruthOrDareGame() {
  const [players, setPlayers] = useState<string[]>(["Người 1", "Người 2"]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [mode, setMode] = useState<TodMode>("spicy");
  const [activePlayerIndex, setActivePlayerIndex] = useState(0);
  const [turnNumber, setTurnNumber] = useState(1);
  const [isSpinning, setIsSpinning] = useState(false);

  const [currentPrompt, setCurrentPrompt] = useState<TodPrompt | null>(null);
  const [showLite, setShowLite] = useState(false);

  // Track seen prompt IDs per `${mode}:${type}` so prompts never repeat until all cards in that deck are played
  const [seenByBucket, setSeenByBucket] = useState<Record<string, string[]>>({});
  const [reshuffleBanner, setReshuffleBanner] = useState(false);

  const [customPrompts, setCustomPrompts] = useState<TodPrompt[]>([]);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customType, setCustomType] = useState<TodType>("dare");
  const [customText, setCustomText] = useState("");

  const allPrompts = useMemo(
    () => [...TRUTH_OR_DARE_PROMPTS, ...customPrompts],
    [customPrompts]
  );

  const activePlayer = players[activePlayerIndex] ?? players[0] ?? "Người chơi";
  const nextPlayerIndex = (activePlayerIndex + 1) % players.length;
  const nextPlayer = players[nextPlayerIndex] ?? players[0] ?? "Người tiếp theo";

  const addPlayer = () => {
    const trimmed = newPlayerName.trim().slice(0, 18);
    if (!trimmed || players.length >= 8) return;
    setPlayers((prev) => [...prev, trimmed]);
    setNewPlayerName("");
  };

  const removePlayer = (idx: number) => {
    if (players.length <= 2) return;
    setPlayers((prev) => prev.filter((_, i) => i !== idx));
    setActivePlayerIndex(0);
  };

  const spinRandomPlayer = () => {
    if (players.length < 2 || isSpinning) return;
    setIsSpinning(true);
    setCurrentPrompt(null);
    setShowLite(false);
    setReshuffleBanner(false);

    let ticks = 0;
    const totalTicks = 8;
    const interval = setInterval(() => {
      ticks += 1;
      setActivePlayerIndex(Math.floor(Math.random() * players.length));
      if (ticks >= totalTicks) {
        clearInterval(interval);
        setIsSpinning(false);
        setTurnNumber((t) => t + 1);
      }
    }, 75);
  };

  const advanceToNextPlayer = () => {
    setActivePlayerIndex(nextPlayerIndex);
    setTurnNumber((t) => t + 1);
    setCurrentPrompt(null);
    setShowLite(false);
    setReshuffleBanner(false);
  };

  const drawPrompt = (choice: TodType | "random") => {
    const resolvedType: TodType =
      choice === "random"
        ? Math.random() < 0.5
          ? "truth"
          : "dare"
        : choice;

    const bucketKey = `${mode}:${resolvedType}`;
    const pool = allPrompts.filter(
      (p) => p.mode === mode && p.type === resolvedType
    );
    const seen = seenByBucket[bucketKey] ?? [];

    const { item, nextSeenIds, reshuffled } = drawWithoutRepeat(
      pool,
      seen,
      currentPrompt?.id ?? null
    );

    setSeenByBucket((prev) => ({ ...prev, [bucketKey]: nextSeenIds }));
    setCurrentPrompt(item);
    setShowLite(false);
    setReshuffleBanner(reshuffled);
  };

  const handleAddCustomPrompt = () => {
    const trimmed = customText.trim();
    if (!trimmed) return;
    const created: TodPrompt = {
      id: `custom-${Date.now()}`,
      mode,
      type: customType,
      text: trimmed,
      liteAlternative: "Uống 1 ngụm để bỏ qua thử thách này.",
    };
    const bucketKey = `${mode}:${customType}`;
    setCustomPrompts((prev) => [created, ...prev]);
    setSeenByBucket((prev) => ({
      ...prev,
      [bucketKey]: [...(prev[bucketKey] ?? []), created.id],
    }));
    setCurrentPrompt(created);
    setCustomText("");
    setShowCustomModal(false);
    setShowLite(false);
    setReshuffleBanner(false);
  };

  const currentBucketStats = useMemo(() => {
    if (!currentPrompt) return null;
    const bucketKey = `${mode}:${currentPrompt.type}`;
    const total = allPrompts.filter(
      (p) => p.mode === mode && p.type === currentPrompt.type
    ).length;
    const used = (seenByBucket[bucketKey] ?? []).length;
    return { used: Math.min(used, total), total };
  }, [allPrompts, currentPrompt, mode, seenByBucket]);

  return (
    <div className="mx-auto w-full max-w-md px-4 pt-3 pb-safe flex flex-col min-h-[calc(100dvh-60px)]">
      {/* Mode Switch (pack mode pills) */}
      <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Chế độ chơi">
        {(["spicy", "party", "chill"] as TodMode[]).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            aria-label={MODE_LABELS[m]}
            onClick={() => {
              setMode(m);
              setCurrentPrompt(null);
              setReshuffleBanner(false);
            }}
            className={`fp-pressable rounded-full cursor-pointer ${
              mode === m
                ? "drop-shadow-[0_0_10px_rgba(224,122,66,0.55)]"
                : "opacity-45 grayscale-[35%]"
            }`}
          >
            <GameArt art={ART.truthOrDare.modes[m]} className="w-full h-auto" eager />
          </button>
        ))}
      </div>

      {/* Players Strip (numbered pack pills) */}
      <div className="mt-3 rounded-2xl border border-[#4A2A1E]/20 bg-[#FFF1DC] p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-medium text-[#8A7682]">
            Người chơi ({players.length}/8)
          </span>
          <button
            type="button"
            onClick={() => setShowCustomModal(true)}
            className="fp-pressable inline-flex items-center gap-1 rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] px-2.5 py-1.5 text-[11px] font-medium text-[#34283E] cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#C4581F]" />
            <span>Thêm thẻ</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {players.map((player, idx) => {
            const isActive = idx === activePlayerIndex;
            const pill = ART.truthOrDare.players[idx] ?? ART.truthOrDare.players[0];
            return (
              <div
                key={`${player}-${idx}`}
                style={{
                  backgroundImage: `url(${pill.src})`,
                  backgroundSize: "100% 100%",
                }}
                className={`relative h-9 aspect-[480/133] flex items-center pl-[25%] pr-[8%] text-xs font-semibold text-[#3B2A22] transition rounded-full ${
                  isActive
                    ? "drop-shadow-[0_0_8px_rgba(224,122,66,0.8)] scale-105"
                    : "opacity-75"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActivePlayerIndex(idx);
                    setCurrentPrompt(null);
                  }}
                  className="min-w-0 flex-1 truncate text-left cursor-pointer"
                >
                  {player}
                </button>
                {players.length > 2 ? (
                  <button
                    type="button"
                    onClick={() => removePlayer(idx)}
                    className="opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                    aria-label={`Xóa ${player}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>

        {players.length < 8 ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addPlayer();
            }}
            className="mt-2.5 flex items-center gap-2"
          >
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              placeholder="Thêm tên người chơi (tối đa 8)..."
              maxLength={18}
              className="flex-1 rounded-xl border border-[#4A2A1E]/20 bg-[#FFFDF7] px-3 py-1.5 text-xs text-[#34283E] placeholder:text-[#8A7682] focus:outline-none focus:border-[#3E8F6E]"
            />
            <button
              type="submit"
              className="fp-pressable rounded-xl bg-[#FFF1DC] px-3 py-1.5 text-xs font-medium text-[#34283E] inline-flex items-center gap-1 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Thêm
            </button>
          </form>
        ) : null}
      </div>

      {/* Prominent Active Turn Banner */}
      <div
        key={`turn-${turnNumber}-${activePlayerIndex}`}
        className="fp-card-enter mt-3 rounded-2xl border border-[#E9772F]/35 bg-[#F98B3E]/12 px-4 py-3 flex items-center justify-between gap-3"
      >
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#C4581F]">
            Lượt #{turnNumber} · Đưa máy cho
          </div>
          <div className="text-lg font-bold text-[#34283E] truncate">
            {activePlayer}
          </div>
        </div>

        <button
          type="button"
          onClick={spinRandomPlayer}
          disabled={isSpinning}
          className="fp-pressable shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#E9772F]/40 bg-[#FFF1DC] pl-1.5 pr-3 py-1 text-xs font-semibold text-[#C4581F] cursor-pointer"
        >
          <GameArt
            art={ART.truthOrDare.spinner}
            className={`w-7 h-7 ${isSpinning ? "motion-safe:animate-spin" : ""}`}
            eager
          />
          {isSpinning ? "Đang quay..." : "Quay ngẫu nhiên"}
        </button>
      </div>

      {/* Main Stage */}
      <div className="flex-1 flex flex-col justify-center py-4">
        {currentPrompt ? (
          <div className="relative pt-2 pb-1 fp-perspective">
            {/* Layered deck peeking underneath */}
            <div className="pointer-events-none absolute inset-x-5 top-5 bottom-0 rounded-3xl bg-[#FFF1DC] border border-[#4A2A1E]/16 rotate-[3deg] scale-[0.94] opacity-55" />
            <div className="pointer-events-none absolute inset-x-2.5 top-3.5 bottom-0.5 rounded-3xl bg-[#FFF1DC] border border-[#4A2A1E]/24 -rotate-[2deg] scale-[0.97] opacity-80" />

            <div key={currentPrompt.id} className="relative z-10 fp-card-deal">
              <div
                className={`relative min-h-[270px] fp-preserve-3d ${
                  showLite ? "fp-rotate-y-180" : ""
                }`}
              >
                {/* FRONT FACE: Original Truth / Dare */}
                <div className="fp-card fp-card-glow fp-backface-hidden rounded-3xl p-6 flex flex-col justify-between min-h-[270px]">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span
                        className={`inline-flex items-center gap-2 text-sm font-bold tracking-wide ${
                          currentPrompt.type === "truth"
                            ? "text-[#2F7D5D]"
                            : "text-[#C4581F]"
                        }`}
                      >
                        <GameArt
                          art={
                            currentPrompt.type === "truth"
                              ? ART.truthOrDare.truth
                              : ART.truthOrDare.dare
                          }
                          className="h-12 w-auto -my-2"
                          eager
                        />
                        {currentPrompt.type === "truth" ? "THẬT" : "THÁCH"}
                      </span>

                      <span className="text-[11px] tabular-nums text-[#8A7682]">
                        {currentBucketStats
                          ? `${currentPrompt.type === "truth" ? "Thật" : "Thách"} ${currentBucketStats.used}/${currentBucketStats.total}`
                          : MODE_LABELS[mode]}
                      </span>
                    </div>

                    {reshuffleBanner ? (
                      <div className="mb-3 rounded-xl border border-[#3E8F6E]/30 bg-[#4BAA84]/12 px-3 py-1.5 text-[11px] text-[#2F7D5D]">
                        Đã chơi hết vòng thẻ — hệ thống vừa xào lại bộ mới!
                      </div>
                    ) : null}

                    <p className="text-lg font-semibold text-[#34283E] leading-relaxed">
                      {currentPrompt.text}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-2 pt-4 border-t border-[#4A2A1E]/20">
                    <button
                      type="button"
                      onClick={() => setShowLite(true)}
                      className="fp-pressable inline-flex items-center gap-1.5 rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] px-3 py-2 text-xs font-medium text-[#5B4A55] cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5 text-[#2F7D5D]" />
                      Lật xem phạt uống
                    </button>

                    <button
                      type="button"
                      onClick={() => drawPrompt(currentPrompt.type)}
                      className="fp-pressable inline-flex items-center gap-1.5 rounded-xl bg-[#FFF1DC] px-3 py-2 text-xs font-semibold text-[#34283E] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#8A7682]" />
                      Đổi thẻ khác
                    </button>
                  </div>
                </div>

                {/* BACK FACE: Lite / Drinking Alternative (3D Flip!) */}
                <div className="absolute inset-0 fp-backface-hidden fp-rotate-y-180 rounded-3xl border-[2.5px] border-[#4A2A1E] bg-gradient-to-b from-[#E9F8F0] to-[#D3F0E2] shadow-[0_4px_0_#4A2A1E] p-6 flex flex-col justify-between shadow-2xl">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4BAA84]/20 border border-[#3E8F6E]/35 px-3 py-1 text-xs font-semibold text-[#2F7D5D] mb-4">
                      <Shield className="w-3.5 h-3.5" />
                      PHẠT UỐNG / PHƯƠNG ÁN NHẸ
                    </span>
                    <p className="text-lg font-semibold text-[#34283E] leading-relaxed">
                      {currentPrompt.liteAlternative}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-2 pt-4 border-t border-[#4A2A1E]/20">
                    <button
                      type="button"
                      onClick={() => setShowLite(false)}
                      className="fp-pressable inline-flex items-center gap-1.5 rounded-xl border border-[#E9772F]/35 bg-[#F98B3E]/14 px-3 py-2 text-xs font-semibold text-[#C4581F] cursor-pointer"
                    >
                      Lật lại thẻ gốc
                    </button>

                    <button
                      type="button"
                      onClick={() => drawPrompt(currentPrompt.type)}
                      className="fp-pressable inline-flex items-center gap-1.5 rounded-xl bg-[#FFF1DC] px-3 py-2 text-xs font-semibold text-[#34283E] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#8A7682]" />
                      Đổi thẻ khác
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="fp-card fp-card-enter rounded-3xl p-6 text-center">
            <GameArt
              art={ART.truthOrDare.hero}
              className="mx-auto h-24 w-auto mb-3"
              eager
            />
            <p className="text-sm text-[#5B4A55] leading-relaxed">
              <strong className="text-[#C4581F]">{activePlayer}</strong> hãy chọn{" "}
              <strong className="text-[#34283E]">Thật</strong>,{" "}
              <strong className="text-[#34283E]">Thách</strong> hoặc{" "}
              <strong className="text-[#34283E]">Ngẫu nhiên</strong> bên dưới!
            </p>
          </div>
        )}
      </div>

      {/* Bottom Action Bar: switches cleanly to a BIG Turn Handoff button once a card is shown */}
      {currentPrompt ? (
        <div className="pt-1 space-y-2">
          <button
            type="button"
            onClick={advanceToNextPlayer}
            className="fp-pressable w-full rounded-2xl fp-btn-primary bg-[#F98B3E] py-4 px-5 text-sm font-bold text-[#34283E] inline-flex items-center justify-center gap-2 shadow-[0_12px_30px_-12px_rgba(224,122,66,0.55)] cursor-pointer"
          >
            <span>Xong · Chuyển lượt cho {nextPlayer}</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => drawPrompt("truth")}
            className="fp-pressable rounded-2xl border border-[#3E8F6E]/40 bg-[#4BAA84]/18 py-2.5 text-sm font-semibold text-[#2F7D5D] cursor-pointer flex flex-col items-center gap-1"
          >
            <GameArt art={ART.truthOrDare.truth} className="h-11 w-auto" eager />
            Thật
          </button>
          <button
            type="button"
            onClick={() => drawPrompt("dare")}
            className="fp-pressable rounded-2xl fp-btn-primary bg-[#F98B3E] py-2.5 text-sm font-semibold text-[#34283E] cursor-pointer flex flex-col items-center gap-1"
          >
            <GameArt art={ART.truthOrDare.dare} className="h-11 w-auto" eager />
            Thách
          </button>
          <button
            type="button"
            onClick={() => drawPrompt("random")}
            className="fp-pressable rounded-2xl border border-[#4A2A1E]/28 bg-[#FFF1DC] py-2.5 text-sm font-semibold text-[#34283E] cursor-pointer flex flex-col items-center justify-end gap-1"
          >
            <span className="relative h-11 w-12" aria-hidden="true">
              <GameArt art={ART.truthOrDare.truth} className="absolute left-0 top-0.5 h-10 w-auto -rotate-12" eager />
              <GameArt art={ART.truthOrDare.dare} className="absolute right-0 top-0 h-10 w-auto rotate-12" eager />
            </span>
            Ngẫu nhiên
          </button>
        </div>
      )}

      {/* Custom Prompt Modal */}
      {showCustomModal ? (
        <div className="fixed inset-0 z-50 bg-[#34283E]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="fp-card w-full max-w-md rounded-3xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#34283E]">
                Tự thêm thẻ cho buổi tối nay
              </h3>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="p-1.5 rounded-lg bg-[#FFF1DC] text-[#5B4A55] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => setCustomType("truth")}
                className={`flex-1 rounded-xl py-2 text-xs font-semibold cursor-pointer ${
                  customType === "truth"
                    ? "bg-[#4BAA84] text-[#34283E]"
                    : "bg-[#FFF1DC] text-[#8A7682]"
                }`}
              >
                Thẻ Thật
              </button>
              <button
                type="button"
                onClick={() => setCustomType("dare")}
                className={`flex-1 rounded-xl py-2 text-xs font-semibold cursor-pointer ${
                  customType === "dare"
                    ? "fp-btn-primary bg-[#F98B3E] text-[#34283E]"
                    : "bg-[#FFF1DC] text-[#8A7682]"
                }`}
              >
                Thẻ Thách
              </button>
            </div>

            <textarea
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              rows={3}
              maxLength={180}
              placeholder="Nhập câu hỏi hoặc thử thách táo bạo của riêng hai bạn..."
              className="w-full rounded-2xl border border-[#4A2A1E]/24 bg-[#FFFDF7] p-3 text-sm text-[#34283E] placeholder:text-[#8A7682] focus:outline-none focus:border-[#E9772F]"
            />

            <p className="mt-2 text-[11px] text-[#8A7682]">
              Chỉ tồn tại trên màn hình hiện tại và tự xóa khi thoát.
            </p>

            <button
              type="button"
              onClick={handleAddCustomPrompt}
              disabled={!customText.trim()}
              className="fp-pressable mt-4 w-full rounded-2xl fp-btn-primary bg-[#F98B3E] disabled:opacity-40 py-3 text-sm font-semibold text-[#34283E] cursor-pointer"
            >
              Thêm &amp; rút ngay
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
