import { ChevronRight, Smartphone } from "lucide-react";
import { PAIRING_AVAILABLE } from "../lib/pairing.ts";

/** The way into two-phone play from a card game's first screen. */
export function PairButton({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  if (!PAIRING_AVAILABLE) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`fp-pressable flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[20px] border border-accent-line bg-accent-soft px-4 py-2.5 text-left ${className}`}
    >
      <span aria-hidden="true" className="flex shrink-0 text-accent">
        <Smartphone className="h-5 w-5" strokeWidth={2.2} />
        <Smartphone className="-ml-1.5 h-5 w-5" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-ink">Chơi bằng hai máy</span>
        <span className="block text-xs font-semibold text-accent-deep">
          Mỗi người một màn hình, khỏi chuyền tay
        </span>
      </span>
      <ChevronRight className="h-4.5 w-4.5 shrink-0 text-accent" strokeWidth={2.4} />
    </button>
  );
}
