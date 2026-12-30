import { Check, ChevronRight, Heart, Send, Smartphone, Swords, WifiOff } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { GAMES, type GameMeta } from "../data/games.ts";
import { PAIRING_AVAILABLE } from "../lib/pairing.ts";
import { prefetchView } from "../lib/views.ts";
import type { AppView, QrGuestContext } from "../types/play.ts";
import { GameArt } from "./GameArt.tsx";
import { Eyebrow } from "./ui.tsx";

interface LobbyViewProps {
  qrContext: QrGuestContext;
  isOffline: boolean;
  shareFeedback: string | null;
  onQuickShare: () => void;
  onSelectView: (view: AppView) => void;
  onPair: () => void;
}

const SECTIONS: { id: GameMeta["section"]; label: string; icon: ReactNode }[] = [
  { id: "talk", label: "Hiểu nhau hơn", icon: <Heart className="h-3.5 w-3.5" fill="currentColor" /> },
  { id: "versus", label: "Phân thắng bại", icon: <Swords className="h-3.5 w-3.5" strokeWidth={2.4} /> },
];

/** Cards a phone shows before scrolling. The pictures below them can wait. */
const IN_FIRST_VIEW = 4;
const TALK_COUNT = GAMES.filter((g) => g.section === "talk").length;

function GameCard({
  game,
  overlap,
  position,
  onSelect,
}: {
  game: GameMeta;
  overlap: boolean;
  /** Place in the whole list, from 0. */
  position: number;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      data-open={game.id}
      onPointerDown={() => prefetchView(game.id)}
      onClick={onSelect}
      style={{ backgroundColor: game.tint, "--delay": `${position * 25}ms` } as CSSProperties}
      className={`fp-pressable fp-settle relative flex w-full cursor-pointer items-center justify-between gap-3 rounded-[28px] border-t border-white/80 pl-5 pr-4 pt-4 text-left shadow-[0_-8px_20px_-12px_rgba(74,24,38,0.22)] ${
        overlap ? "pb-10" : "pb-4"
      }`}
    >
      <span className="min-w-0">
        <span className="block text-balance font-serif text-[23px] font-bold leading-[1.2] text-ink">
          {game.title}
        </span>
        <span
          style={{ color: game.deep }}
          className="mt-1.5 block text-[13px] font-bold leading-snug"
        >
          {game.tagline}
        </span>
      </span>
      <span className="flex h-[84px] w-[104px] shrink-0 items-center justify-center">
        <GameArt
          art={game.art}
          className="max-h-full max-w-full object-contain"
          eager={position < IN_FIRST_VIEW}
          fetchPriority="low"
        />
      </span>
    </button>
  );
}

export function LobbyView({
  qrContext,
  isOffline,
  shareFeedback,
  onQuickShare,
  onSelectView,
  onPair,
}: LobbyViewProps) {
  const place = [
    qrContext.roomLabel ? `Phòng ${qrContext.roomLabel}` : null,
    qrContext.branchLabel,
  ].filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-safe pt-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-serif text-[17px] font-bold text-ink">Fish Play</span>
        <div className="flex items-center gap-2">
          {isOffline ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-match">
              <WifiOff className="h-3.5 w-3.5" strokeWidth={2.2} />
              Offline
            </span>
          ) : null}
          <button
            type="button"
            onClick={onQuickShare}
            className="fp-pressable inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-hairline bg-paper px-4 text-[13px] font-bold text-ink shadow-row"
          >
            {shareFeedback ? (
              <>
                <Check className="h-4 w-4 text-match" strokeWidth={2.6} />
                {shareFeedback}
              </>
            ) : (
              <>
                <Send className="h-4 w-4 text-accent" strokeWidth={2.2} />
                Gửi link
              </>
            )}
          </button>
        </div>
      </div>

      <header className="pb-5 pt-8 text-center">
        <Eyebrow lines>{place[0] ?? "Trò chơi tại phòng"}</Eyebrow>
        <h1 className="mx-auto mt-3 max-w-[300px] text-[34px] leading-[1.2] text-ink">
          Tối nay mình <span className="text-accent">chơi gì</span> nhé?
        </h1>
        <p className="mx-auto mt-3 max-w-[290px] text-[15px] leading-relaxed text-muted">
          Một chiếc điện thoại là đủ. Chọn một trò rồi chuyền tay nhau.
        </p>
      </header>

      {SECTIONS.map((section, s) => {
        const games = GAMES.filter((g) => g.section === section.id);
        return (
          <section key={section.id} aria-label={section.label} className="mb-6">
            <div className="mb-1.5 flex min-h-11 items-center justify-between gap-2 pl-1">
              <h2 className="flex items-center gap-2 font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                <span className="text-accent">{section.icon}</span>
                {section.label}
              </h2>
              {section.id === "talk" && PAIRING_AVAILABLE ? (
                <button
                  type="button"
                  data-open="pair"
                  onPointerDown={() => prefetchView("pair")}
                  onClick={onPair}
                  className="fp-pressable inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-accent-line bg-accent-soft px-4 text-[13px] font-bold text-accent-deep"
                >
                  <span aria-hidden="true" className="flex text-accent">
                    <Smartphone className="h-4 w-4" strokeWidth={2.4} />
                    <Smartphone className="-ml-1 h-4 w-4" strokeWidth={2.4} />
                  </span>
                  Chơi hai máy
                </button>
              ) : null}
            </div>
            <div>
              {games.map((game, i) => (
                <div key={game.id} className={i > 0 ? "-mt-6" : ""}>
                  <GameCard
                    game={game}
                    overlap={i < games.length - 1}
                    position={s * TALK_COUNT + i}
                    onSelect={() => onSelectView(game.id)}
                  />
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <button
        type="button"
        data-open="guest-hub"
        onClick={() => onSelectView("guest-hub")}
        className="fp-pressable fp-card flex w-full cursor-pointer items-center justify-between gap-3 rounded-[22px] px-5 py-4 text-left"
      >
        <span className="min-w-0">
          <span className="block font-serif text-lg font-bold text-ink">Góc khách lưu trú</span>
          <span className="mt-0.5 block text-[13px] font-semibold text-muted">
            Máy chiếu, giờ trả phòng, nhắn Zalo
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-accent" strokeWidth={2.2} />
      </button>

      <p className="mx-auto mt-6 max-w-[300px] text-center text-xs leading-relaxed text-muted">
        {place[1] ? `${place[1]}. ` : ""}Không cần đăng nhập. Câu trả lời của hai bạn không được lưu lại.
      </p>
    </div>
  );
}
