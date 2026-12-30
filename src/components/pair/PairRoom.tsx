import { Check, Send } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { encode } from "uqr";
import { shareLink } from "../../lib/share.ts";
import { otherSeat } from "../../lib/pairGame.ts";
import type { Seat } from "../../lib/quizEngine.ts";
import { BigButton, SeatAvatar } from "../ui.tsx";

const SLOW_MS = 7000;

function QrImage({ text }: { text: string }) {
  const { path, size } = useMemo(() => {
    const { data, size: modules } = encode(text, { ecc: "M", border: 0 });
    const squares = data.flatMap((row, y) =>
      row.flatMap((dark, x) => (dark ? [`M${x} ${y}h1v1h-1z`] : []))
    );
    return { path: squares.join(""), size: modules };
  }, [text]);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Mã QR để máy kia vào phòng"
      className="block w-full"
    >
      <path d={path} fill="var(--color-ink)" />
    </svg>
  );
}

/** The QR for the other phone, and a link for when it is not within reach. */
export function InviteCard({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  const send = async () => {
    const outcome = await shareLink(url, "Fish Play", "Vào chơi cùng mình nhé");
    if (outcome === "copied") setCopied(true);
  };

  return (
    <div className="space-y-4">
      <div className="fp-card mx-auto w-[min(72vw,38dvh,270px)] rounded-[26px] p-5">
        <QrImage text={url} />
      </div>
      <BigButton tone="secondary" onClick={() => void send()}>
        {copied ? (
          <Check className="h-4.5 w-4.5 text-match" strokeWidth={2.6} />
        ) : (
          <Send className="h-4.5 w-4.5" strokeWidth={2.2} />
        )}
        {copied ? "Đã chép link" : "Gửi link thay vì quét"}
      </BigButton>
    </div>
  );
}

/** Before both phones are in: the first one shows the QR, the second one waits. */
export function PairWaiting({
  seat,
  url,
  connected,
  partner,
  onLeave,
}: {
  seat: Seat;
  url: string;
  connected: boolean;
  /** Blank until the other person has typed a name. */
  partner: string;
  onLeave: () => void;
}) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (connected) return setSlow(false);
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, [connected]);

  const hosting = seat === 0;
  const progress = connected
    ? hosting
      ? "Đang đợi máy kia vào"
      : `Đang đợi ${partner || "máy kia"}`
    : slow
      ? "Chưa nối được, bạn xem lại Wi-Fi nhé"
      : "Đang nối";

  return (
    <div className="fp-screen mx-auto flex w-full max-w-md flex-col px-4 pb-safe pt-3">
      <div className="fp-slide-in flex flex-1 flex-col justify-center py-2">
        {hosting ? (
          <>
            <h2 className="text-center text-[28px] leading-tight text-ink">
              Quét mã bằng <span className="text-accent">máy kia</span>
            </h2>
            <p className="mx-auto mb-5 mt-2 max-w-[300px] text-center text-[15px] leading-relaxed text-muted">
              Mở camera, đưa vào mã. Hai máy vào chung một phòng.
            </p>
            <InviteCard url={url} />
          </>
        ) : (
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <span className="fp-halo absolute inset-0 rounded-full bg-accent-line" />
              <SeatAvatar seat={otherSeat(seat)} size={132} />
            </div>
            <h2 className="mt-8 text-[28px] leading-tight text-ink">Sắp vào phòng rồi</h2>
          </div>
        )}
        <p
          role="status"
          className="mt-5 flex items-center justify-center gap-2.5 text-sm font-bold text-accent-deep"
        >
          <span aria-hidden="true" className="fp-pulse h-2 w-2 rounded-full bg-accent" />
          {progress}
        </p>
      </div>
      <p className="mx-auto max-w-[310px] text-center text-xs leading-relaxed text-muted">
        Câu trả lời được khóa bằng mã riêng của hai máy, không ai khác đọc được và không lưu lại.
      </p>
      <button
        type="button"
        onClick={onLeave}
        className="fp-pressable mx-auto mt-1 block min-h-11 cursor-pointer px-4 text-[13px] font-bold text-muted"
      >
        Thôi, chơi một máy
      </button>
    </div>
  );
}
