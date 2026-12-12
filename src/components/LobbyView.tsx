import {
  Check,
  ChevronRight,
  Compass,
  Moon,
  Share2,
  ShieldCheck,
  Swords,
  WifiOff,
} from "lucide-react";
import { ART, type PlayAsset } from "../lib/playAssets.ts";
import type { AppView, QrGuestContext } from "../types/play.ts";
import { GameArt } from "./GameArt.tsx";

interface LobbyViewProps {
  qrContext: QrGuestContext;
  isOffline: boolean;
  shareFeedback: string | null;
  onQuickShare: () => void;
  onSelectView: (view: AppView) => void;
}

interface GameTile {
  id: Exclude<AppView, "lobby" | "guest-hub">;
  title: string;
  badge: string;
  description: string;
  meta: string;
  art: PlayAsset;
  /** Pastel section colour for this game, from the pack overview sheet. */
  tint: string;
  featured?: boolean;
}

const CARD_GAMES: GameTile[] = [
  {
    id: "deep-talk",
    tint: "#FFDDE2",
    title: "Deep Talk",
    badge: "84 thẻ · 4 bộ chủ đề",
    description:
      "Nhiệt hơn chút 18+, Đôi mình, Hội bạn thân & Đêm muộn — mỗi bộ 20+ câu hỏi chọn lọc.",
    meta: "2+ người · Bỏ qua thoải mái",
    art: ART.lobby["deep-talk"],
    featured: true,
  },
  {
    id: "truth-or-dare",
    tint: "#D8EFFF",
    title: "Thật hay Thách",
    badge: "120 thẻ · 40 thẻ / chế độ",
    description:
      "3 cấp độ (Táo bạo 18+, Tiệc đêm, Chill), mỗi chế độ gồm 20 Thật + 20 Thách không lặp.",
    meta: "2–8 người · Tự thêm thẻ riêng",
    art: ART.lobby["truth-or-dare"],
  },
  {
    id: "compatibility-quiz",
    tint: "#FFE3C2",
    title: "Ai hiểu nhau hơn?",
    badge: "60 câu · Quiz 2 người",
    description:
      "Chuyền máy trả lời bí mật rồi đoán gu của đối phương qua 3 bộ chủ đề đời thường & hẹn hò.",
    meta: "2 người · Tính điểm ăn ý",
    art: ART.lobby["compatibility-quiz"],
  },
];

const COMPETITIVE_GAMES: GameTile[] = [
  {
    id: "pirate-barrel",
    tint: "#E5F3DC",
    title: "Thùng Hải Tặc",
    badge: "Đâm kiếm hồi hộp",
    description:
      "Thay phiên cắm kiếm vào 12 hoặc 16 khe — duy nhất 1 khe bí mật sẽ làm Hải Tặc bật nắp!",
    meta: "2–6 người · Kèm phạt vui",
    art: ART.lobby["pirate-barrel"],
  },
  {
    id: "caro",
    tint: "#FFEDCC",
    title: "Cờ Caro",
    badge: "5 ô liên tiếp",
    description:
      "Bàn cờ 11×11 hoặc 13×13 chuẩn Việt Nam, tự bắt đường thắng 5 ô & lưu tỉ số X – O.",
    meta: "2 người · Có đi lại (Undo)",
    art: ART.lobby.caro,
  },
  {
    id: "chess",
    tint: "#E0E5FF",
    title: "Cờ Vua",
    badge: "Đủ luật · 2 người",
    description:
      "Bàn cờ 8×8 đầy đủ nhập thành, bắt tốt qua đường, phong cấp, chiếu hết & xoay bàn theo lượt.",
    meta: "2 người · Chơi trực tiếp",
    art: ART.lobby.chess,
  },
  {
    id: "tug-of-war",
    tint: "#FFE2D1",
    title: "Kéo Co 2 Người",
    badge: "Đối kháng kéo dây",
    description:
      "Đặt điện thoại giữa hai bạn, chạm liên tục để kéo dây thừng & lá cờ vượt qua vạch thua!",
    meta: "2 người · Hiệu ứng kéo dây",
    art: ART.lobby["tug-of-war"],
  },
  {
    id: "bomb-pass",
    tint: "#D9F0EB",
    title: "Truyền Bom Ngôn Từ",
    badge: "30 chủ đề · Đếm ngược ẩn",
    description:
      "Nói nhanh 1 từ thuộc chủ đề rồi chuyền máy trước khi quả bom bất ngờ phát nổ.",
    meta: "2–6 người · Kèm gợi ý phạt vui",
    art: ART.lobby["bomb-pass"],
  },
];

function GameTileButton({
  tile,
  onSelect,
}: {
  tile: GameTile;
  onSelect: (id: GameTile["id"]) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(tile.id)}
      className={`fp-pressable fp-card w-full rounded-2xl p-4 text-left flex items-start gap-3.5 cursor-pointer hover:border-[#4A2A1E]/44 ${
        tile.featured ? "fp-card-glow" : ""
      }`}
    >
      <div
        className="w-[72px] h-[72px] rounded-2xl border-2 border-[#4A2A1E] flex items-center justify-center shrink-0 p-1.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.7)]"
        style={{ backgroundColor: tile.tint }}
      >
        <GameArt art={tile.art} className="max-w-full max-h-full object-contain" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-extrabold tracking-tight text-[#34283E] leading-snug">
              {tile.title}
            </h3>
            <span className="mt-1 inline-block rounded-full bg-[#FFF1DC] px-2 py-0.5 text-[10px] font-medium text-[#5B4A55]">
              {tile.badge}
            </span>
          </div>
          <ChevronRight
            className="w-4 h-4 text-[#8A7682] shrink-0 mt-1"
            strokeWidth={1.8}
          />
        </div>
        <p className="mt-2 text-xs text-[#8A7682] leading-relaxed">
          {tile.description}
        </p>
        <div className="mt-2.5 text-[11px] font-semibold text-[#5B4A55]">
          {tile.meta}
        </div>
      </div>
    </button>
  );
}

export function LobbyView({
  qrContext,
  isOffline,
  shareFeedback,
  onQuickShare,
  onSelectView,
}: LobbyViewProps) {
  return (
    <div className="mx-auto w-full max-w-md px-4 pt-6 pb-safe">
      {/* Top ambient header */}
      <header className="mb-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#4A2A1E]/24 bg-[#FFF1DC]/90 px-3 py-1.5 whitespace-nowrap">
            <Moon className="w-3.5 h-3.5 text-[#C4581F] shrink-0" strokeWidth={1.8} />
            <span className="text-[11px] font-medium text-[#34283E]">
              {qrContext.brandName} · Play
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {isOffline ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#3E8F6E]/30 bg-[#4BAA84]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#2F7D5D] whitespace-nowrap">
                <WifiOff className="w-3 h-3 shrink-0" strokeWidth={1.8} />
                Offline
              </span>
            ) : null}

            <button
              type="button"
              onClick={onQuickShare}
              className="fp-pressable inline-flex items-center gap-1.5 rounded-full border border-[#E9772F]/35 bg-[#F98B3E]/14 px-3 py-1.5 text-[11px] font-semibold text-[#C4581F] cursor-pointer whitespace-nowrap"
            >
              {shareFeedback ? (
                <>
                  <Check className="w-3 h-3 text-[#2F7D5D] shrink-0" strokeWidth={2.2} />
                  <span className="text-[#2F7D5D]">{shareFeedback}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3 h-3 shrink-0" strokeWidth={2} />
                  <span>Gửi người ấy</span>
                </>
              )}
            </button>
          </div>
        </div>

        <h1 className="text-[26px] font-extrabold tracking-tight text-[#34283E] leading-snug">
          Tối nay mình chơi gì nhé?
        </h1>
        <p className="mt-1.5 text-sm text-[#8A7682] leading-relaxed">
          Không gian trò chuyện &amp; đối kháng gọn nhẹ dành riêng cho buổi tối chill tại phòng.
        </p>

        {qrContext.hasQrContext && (qrContext.roomLabel || qrContext.branchLabel) ? (
          <div className="mt-3.5 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-[#3E8F6E]/25 bg-[#4BAA84]/10 px-3 py-2 text-xs text-[#34283E]">
            <span className="font-semibold text-[#34283E]">
              {qrContext.roomLabel ? `Phòng ${qrContext.roomLabel}` : "Khách đang lưu trú"}
            </span>
            {qrContext.branchLabel ? (
              <>
                <span className="text-[#2F7D5D]">·</span>
                <span>{qrContext.branchLabel}</span>
              </>
            ) : null}
          </div>
        ) : null}
      </header>

      {/* Category 1: Card & Question Games */}
      <section aria-label="Thẻ bài và trò chuyện" className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#8A7682]">
            Thẻ bài &amp; Trò chuyện
          </h2>
          <span className="text-[11px] text-[#8A7682]">3 trò chơi</span>
        </div>

        {CARD_GAMES.map((tile) => (
          <GameTileButton key={tile.id} tile={tile} onSelect={onSelectView} />
        ))}
      </section>

      {/* Category 2: Competitive & Reflex Games */}
      <section aria-label="Đối kháng và phản xạ" className="mt-6 space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#C4581F] inline-flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5" strokeWidth={1.8} />
            Đối kháng &amp; Phản xạ
          </h2>
          <span className="text-[11px] text-[#8A7682]">5 trò chơi</span>
        </div>

        {COMPETITIVE_GAMES.map((tile) => (
          <GameTileButton key={tile.id} tile={tile} onSelect={onSelectView} />
        ))}
      </section>

      {/* Light Guest Hub entry */}
      <section className="mt-6">
        <div className="px-1 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#8A7682]">
          Tiện ích tại phòng
        </div>
        <button
          type="button"
          onClick={() => onSelectView("guest-hub")}
          className="fp-pressable w-full rounded-2xl border border-[#4A2A1E]/24 bg-[#FFF1DC]/80 px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FFF1DC]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FFF1DC] border border-[#4A2A1E]/20 flex items-center justify-center shrink-0 text-[#5B4A55]">
              <Compass className="w-4 h-4" strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#34283E]">
                Góc khách lưu trú
              </div>
              <div className="text-xs text-[#8A7682] truncate">
                Mẹo máy chiếu, lưu ý phòng &amp; hỗ trợ Zalo nhanh
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#8A7682] shrink-0" strokeWidth={1.8} />
        </button>
      </section>

      {/* Privacy & zero-retention pledge */}
      <footer className="mt-6 rounded-xl border border-[#4A2A1E]/16 bg-[#FFF1DC]/70 px-3.5 py-3 flex items-start gap-2.5">
        <ShieldCheck
          className="w-4 h-4 text-[#2F7D5D] shrink-0 mt-0.5"
          strokeWidth={1.8}
        />
        <p className="text-[11px] text-[#8A7682] leading-relaxed">
          Riêng tư tuyệt đối: Fish Play chạy trực tiếp trên máy của bạn, không yêu cầu đăng nhập và không lưu giữ câu trả lời cá nhân.
        </p>
      </footer>
    </div>
  );
}
