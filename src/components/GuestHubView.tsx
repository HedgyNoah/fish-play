import {
  ChevronDown,
  Clock,
  ExternalLink,
  MessageCircle,
  Phone,
  ShieldCheck,
  Tv,
  Utensils,
  VolumeX,
} from "lucide-react";
import { useState } from "react";
import { GUEST_TIPS, PUBLIC_SUPPORT_LINKS } from "../data/guestHub.ts";
import type { QrGuestContext } from "../types/play.ts";
import { Eyebrow } from "./ui.tsx";

interface GuestHubViewProps {
  qrContext: QrGuestContext;
}

const TIP_ICONS: Record<string, typeof Clock> = {
  "checkin-checkout": Clock,
  "projector-netflix": Tv,
  "quiet-hours": VolumeX,
  "kitchen-care": Utensils,
};

// Same shape as BigButton, for links.
const LINK_BUTTON =
  "fp-pressable flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-center text-[15px] font-bold";

export function GuestHubView({ qrContext }: GuestHubViewProps) {
  const [openTipId, setOpenTipId] = useState<string>("checkin-checkout");

  return (
    <div className="mx-auto w-full max-w-md space-y-6 px-4 pb-safe pt-2">
      <section className="fp-rise fp-card fp-blush rounded-[26px] px-5 pb-5 pt-7 text-center">
        <Eyebrow>Chào mừng bạn đến với {qrContext.brandName}</Eyebrow>
        <h2 className="mt-3 text-[26px] leading-[1.3] text-ink">
          {qrContext.roomLabel
            ? `Chúc bạn có buổi tối thật chill tại phòng ${qrContext.roomLabel}`
            : "Chúc bạn có buổi tối thật chill tại phòng"}
        </h2>
        {qrContext.branchLabel ? (
          <p className="mt-2 text-[13px] font-bold text-accent-deep">
            Cơ sở: {qrContext.branchLabel}, Hà Nội
          </p>
        ) : null}
        <p className="mt-3 text-[14px] leading-relaxed text-muted">
          Cần hỗ trợ máy chiếu, gia hạn thêm giờ hay góp ý về phòng? Nhắn trực tiếp Zalo để đội ngũ hỗ trợ bạn ngay nhé.
        </p>

        <div className="mt-5 grid gap-2.5">
          <a
            href={PUBLIC_SUPPORT_LINKS.zalo}
            target="_blank"
            rel="noopener noreferrer"
            className={`${LINK_BUTTON} fp-btn-primary`}
          >
            <MessageCircle className="h-4.5 w-4.5" strokeWidth={2.2} />
            Nhắn Zalo hỗ trợ
          </a>
          <a
            href={PUBLIC_SUPPORT_LINKS.hotlineHref}
            className={`${LINK_BUTTON} fp-btn-secondary tabular-nums`}
          >
            <Phone className="h-4.5 w-4.5" strokeWidth={2.2} />
            Gọi {PUBLIC_SUPPORT_LINKS.hotlineDisplay}
          </a>
        </div>
      </section>

      <section aria-labelledby="tips-title">
        <h2 id="tips-title" className="px-1 text-[22px] text-ink">
          Mẹo nhỏ trong phòng
        </h2>

        <div className="fp-card mt-3 divide-y divide-hairline rounded-[26px] px-5">
          {GUEST_TIPS.map((tip) => {
            const Icon = TIP_ICONS[tip.id] ?? Clock;
            const isOpen = openTipId === tip.id;

            return (
              <div key={tip.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenTipId(isOpen ? "" : tip.id)}
                  className="flex w-full cursor-pointer items-center gap-3.5 py-4 text-left"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <Icon className="h-4.5 w-4.5" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-serif text-[17px] font-bold leading-snug text-ink">
                      {tip.title}
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-muted">
                      {tip.summary}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-accent transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    strokeWidth={2.2}
                  />
                </button>

                {isOpen ? (
                  <ul className="fp-fade space-y-2.5 pb-5 pl-[54px]">
                    {tip.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-ink">
                        <span
                          aria-hidden="true"
                          className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent-line"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="fp-card rounded-[26px] p-5">
        <h2 className="text-[22px] leading-tight text-ink">Ưu đãi cho lần ghé tiếp theo</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          Tham gia nhóm săn Deal để nhận flash sale phòng đẹp hoặc xem nhanh các phòng khác cho chuyến staycation tới.
        </p>
        <div className="mt-4 grid gap-2.5">
          <a
            href={PUBLIC_SUPPORT_LINKS.dealGroup}
            target="_blank"
            rel="noopener noreferrer"
            className={`${LINK_BUTTON} fp-btn-secondary`}
          >
            Nhóm săn Deal
            <ExternalLink className="h-4 w-4" strokeWidth={2.2} />
          </a>
          <a
            href={PUBLIC_SUPPORT_LINKS.catalogueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${LINK_BUTTON} fp-btn-secondary`}
          >
            Xem các phòng
            <ExternalLink className="h-4 w-4" strokeWidth={2.2} />
          </a>
        </div>
      </section>

      <div className="flex items-start gap-3 px-2">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-match" strokeWidth={2} />
        <p className="text-[13px] leading-relaxed text-muted">
          Vì an toàn của khách lưu trú, trang QR công khai không hiển thị mã cửa hay thông tin đặt phòng cá nhân. Vui lòng xem tin nhắn xác nhận đặt phòng khi cần mã cửa.
        </p>
      </div>
    </div>
  );
}
