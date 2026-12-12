import {
  ChevronDown,
  Clock,
  ExternalLink,
  Heart,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Tv,
  Utensils,
  VolumeX,
} from "lucide-react";
import { useState } from "react";
import { GUEST_TIPS, PUBLIC_SUPPORT_LINKS } from "../data/guestHub.ts";
import type { QrGuestContext } from "../types/play.ts";

interface GuestHubViewProps {
  qrContext: QrGuestContext;
}

const TIP_ICONS: Record<string, typeof Clock> = {
  "checkin-checkout": Clock,
  "projector-netflix": Tv,
  "quiet-hours": VolumeX,
  "kitchen-care": Utensils,
};

export function GuestHubView({ qrContext }: GuestHubViewProps) {
  const [openTipId, setOpenTipId] = useState<string>("checkin-checkout");

  return (
    <div className="mx-auto w-full max-w-md px-4 pt-4 pb-safe space-y-4">
      <div className="fp-card fp-card-glow rounded-3xl p-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#4BAA84]/18 border border-[#3E8F6E]/30 px-2.5 py-1 text-[11px] font-medium text-[#2F7D5D] mb-3">
          <Sparkles className="w-3 h-3" />
          Chào mừng bạn đến với {qrContext.brandName}
        </div>
        <h2 className="text-lg font-bold text-[#34283E]">
          {qrContext.roomLabel
            ? `Chúc bạn có buổi tối thật chill tại phòng ${qrContext.roomLabel}`
            : "Chúc bạn có buổi tối thật chill tại phòng"}
        </h2>
        {qrContext.branchLabel ? (
          <p className="mt-1 text-xs text-[#2F7D5D]">
            Cơ sở: {qrContext.branchLabel}, Hà Nội
          </p>
        ) : null}
        <p className="mt-2 text-xs text-[#8A7682] leading-relaxed">
          Cần hỗ trợ máy chiếu, gia hạn thêm giờ hay góp ý về phòng? Nhắn trực tiếp Zalo để đội ngũ hỗ trợ bạn ngay nhé.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <a
            href={PUBLIC_SUPPORT_LINKS.zalo}
            target="_blank"
            rel="noopener noreferrer"
            className="fp-pressable rounded-2xl fp-btn-primary bg-[#F98B3E] py-3 px-3 text-xs font-semibold text-[#34283E] inline-flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" strokeWidth={2} />
            Nhắn Zalo hỗ trợ
          </a>
          <a
            href={PUBLIC_SUPPORT_LINKS.hotlineHref}
            className="fp-pressable rounded-2xl border border-[#4A2A1E]/28 bg-[#FFF1DC] py-3 px-3 text-xs font-semibold text-[#34283E] inline-flex items-center justify-center gap-1.5"
          >
            <Phone className="w-3.5 h-3.5 text-[#2F7D5D]" strokeWidth={2} />
            {PUBLIC_SUPPORT_LINKS.hotlineDisplay}
          </a>
        </div>
      </div>

      <section aria-label="Lưu ý & mẹo trong phòng" className="space-y-2">
        <div className="px-1 text-[11px] font-semibold uppercase tracking-wider text-[#8A7682]">
          Mẹo nhỏ trong phòng
        </div>

        {GUEST_TIPS.map((tip) => {
          const Icon = TIP_ICONS[tip.id] ?? Clock;
          const isOpen = openTipId === tip.id;

          return (
            <div key={tip.id} className="fp-card rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenTipId(isOpen ? "" : tip.id)}
                className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#FFF1DC] border border-[#4A2A1E]/20 flex items-center justify-center text-[#2F7D5D] shrink-0">
                    <Icon className="w-4 h-4" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#34283E]">
                      {tip.title}
                    </div>
                    <div className="text-[11px] text-[#8A7682] truncate">
                      {tip.summary}
                    </div>
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#8A7682] shrink-0 transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isOpen ? (
                <div className="px-4 pb-4 pt-1 border-t border-[#4A2A1E]/16">
                  <ul className="space-y-2 mt-2">
                    {tip.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="text-xs text-[#5B4A55] leading-relaxed flex items-start gap-2"
                      >
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#4BAA84] shrink-0" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          );
        })}
      </section>

      <section className="fp-card rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#34283E]">
          <Heart className="w-4 h-4 text-[#C4581F]" strokeWidth={1.8} />
          <span>Ưu đãi cho lần ghé tiếp theo</span>
        </div>
        <p className="text-xs text-[#8A7682] leading-relaxed">
          Tham gia nhóm săn Deal để nhận flash sale phòng đẹp hoặc xem nhanh các phòng khác cho chuyến staycation tới.
        </p>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <a
            href={PUBLIC_SUPPORT_LINKS.dealGroup}
            target="_blank"
            rel="noopener noreferrer"
            className="fp-pressable rounded-xl border border-[#E9772F]/35 bg-[#F98B3E]/12 py-2.5 px-3 text-xs font-semibold text-[#C4581F] inline-flex items-center justify-center gap-1.5"
          >
            <span>Nhóm săn Deal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={PUBLIC_SUPPORT_LINKS.catalogueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="fp-pressable rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] py-2.5 px-3 text-xs font-semibold text-[#34283E] inline-flex items-center justify-center gap-1.5"
          >
            <span>Xem các phòng</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      <div className="rounded-xl border border-[#4A2A1E]/16 bg-[#FFF1DC]/70 px-3.5 py-3 flex items-start gap-2.5">
        <ShieldCheck
          className="w-4 h-4 text-[#2F7D5D] shrink-0 mt-0.5"
          strokeWidth={1.8}
        />
        <p className="text-[11px] text-[#8A7682] leading-relaxed">
          Vì an toàn của khách lưu trú, trang QR công khai không hiển thị mã cửa hay thông tin đặt phòng cá nhân. Vui lòng xem tin nhắn xác nhận đặt phòng khi cần mã cửa.
        </p>
      </div>
    </div>
  );
}
