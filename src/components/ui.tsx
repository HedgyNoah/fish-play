import { Check, EyeOff, X } from "lucide-react";
import {
  useLayoutEffect,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ART } from "../lib/playAssets.ts";
import type { Seat } from "../lib/quizEngine.ts";
import { GameArt } from "./GameArt.tsx";

/** Small uppercase rose label. `lines` adds the hairlines used above headlines. */
export function Eyebrow({
  children,
  lines,
  className = "",
}: {
  children: ReactNode;
  lines?: boolean;
  className?: string;
}) {
  const line = <span aria-hidden="true" className="h-px w-7 shrink-0 bg-accent-line" />;
  return (
    <div
      className={`flex items-center justify-center gap-3 text-center text-[11px] font-bold uppercase tracking-[0.14em] text-accent-deep ${className}`}
    >
      {lines ? line : null}
      <span>{children}</span>
      {lines ? line : null}
    </div>
  );
}

export type StepTone = "todo" | "done" | "match" | "miss" | "skipped";

const STEP_FILL: Record<StepTone, string> = {
  todo: "w-0 bg-accent",
  done: "w-full bg-accent",
  match: "w-full bg-match",
  miss: "w-full bg-accent-line",
  skipped: "w-full bg-muted/35",
};

/** Segmented progress: one bar per step, each filling from the left. */
export function StepBar({ steps, label }: { steps: StepTone[]; label: string }) {
  return (
    <div role="img" aria-label={label} className="flex gap-1.5 px-1">
      {steps.map((tone, i) => (
        <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-track">
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-[450ms] ease-soft ${STEP_FILL[tone]}`}
          />
        </div>
      ))}
    </div>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "secondary";
};

/** Full-size call to action. */
export function BigButton({ tone = "primary", className = "", ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={`fp-pressable flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3 text-[15px] font-bold disabled:cursor-default disabled:opacity-40 ${
        tone === "primary" ? "fp-btn-primary" : "fp-btn-secondary"
      } ${className}`}
      {...rest}
    />
  );
}

/** Round white icon button used in top bars. Always pass aria-label. */
export function IconButton({ className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`fp-pressable flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-hairline bg-paper text-ink shadow-row ${className}`}
      {...rest}
    />
  );
}

/** White card with a blush top, a serif question and a faint "?" behind it. */
export function QuestionCard({
  eyebrow,
  top,
  children,
  className = "",
}: {
  eyebrow: ReactNode;
  /** Sits half above the card edge, e.g. a timer ring or an avatar. */
  top?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative ${top ? "pt-8" : ""} ${className}`}>
      <div
        className={`fp-card fp-blush relative overflow-hidden rounded-[26px] px-6 pb-8 text-center ${
          top ? "pt-12" : "pt-7"
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 right-0 font-serif text-[150px] font-bold leading-none text-accent/6"
        >
          ?
        </span>
        <Eyebrow className="relative">{eyebrow}</Eyebrow>
        <div className="relative mt-3 text-balance font-serif text-[22px] font-bold leading-[1.4] text-ink">
          {children}
        </div>
      </div>
      {top ? <div className="absolute left-1/2 top-0 -translate-x-1/2">{top}</div> : null}
    </div>
  );
}

/** A to D answer row. The picked row lifts, turns blush and shows a check. */
export function AnswerRow({
  index,
  label,
  picked,
  onPick,
}: {
  index: number;
  label: string;
  picked: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={onPick}
      className={`fp-pressable flex min-h-14 w-full cursor-pointer items-center gap-3.5 rounded-[18px] border px-4 py-2.5 text-left ${
        picked
          ? "scale-[1.02] border-accent bg-accent-soft shadow-lift"
          : "border-hairline bg-paper shadow-row"
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors duration-200 ${
          picked
            ? "border-accent bg-accent text-white"
            : "border-[#F3E3E7] bg-[#FFF7F8] text-muted"
        }`}
      >
        {picked ? (
          <Check className="fp-stamp h-4 w-4" strokeWidth={3} />
        ) : (
          String.fromCharCode(65 + index)
        )}
      </span>
      <span className="text-[15px] font-bold leading-snug text-ink">{label}</span>
    </button>
  );
}

/** Pastel choice row with a large faded icon bleeding off the right edge. */
export function VibeRow({
  title,
  subtitle,
  tint,
  deep,
  icon,
  tag,
  picked,
  onPick,
}: {
  title: string;
  subtitle: string;
  tint: string;
  deep: string;
  icon: ReactNode;
  tag?: string;
  picked: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={picked}
      onClick={onPick}
      style={{ backgroundColor: tint }}
      className={`fp-pressable relative flex min-h-[76px] w-full cursor-pointer items-center rounded-[20px] border-2 py-3 pl-5 pr-24 text-left ${
        picked ? "border-accent shadow-lift" : "border-transparent shadow-row"
      }`}
    >
      <span
        aria-hidden="true"
        style={{ color: deep }}
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[18px]"
      >
        <span className="absolute -right-2 top-1/2 -translate-y-1/2 opacity-25 [&>svg]:h-[72px] [&>svg]:w-[72px]">
          {icon}
        </span>
      </span>
      <span className="relative min-w-0">
        <span className="flex items-center gap-2 text-[15px] font-bold text-ink">
          {title}
          {tag ? (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-white">
              {tag}
            </span>
          ) : null}
        </span>
        <span style={{ color: deep }} className="mt-0.5 block text-xs font-semibold leading-snug">
          {subtitle}
        </span>
      </span>
      {picked ? (
        <span className="fp-stamp absolute right-4 top-1/2 -mt-3.5 flex h-7 w-7 items-center justify-center rounded-full bg-accent text-white">
          <Check className="h-4 w-4" strokeWidth={3} />
        </span>
      ) : null}
    </button>
  );
}

/** White pill switch for short option sets. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-full border border-hairline bg-paper p-1 shadow-row"
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={opt.value === value}
          onClick={() => onChange(opt.value)}
          className={`fp-pressable relative min-h-9 cursor-pointer rounded-full px-3.5 text-xs font-bold before:absolute before:inset-x-0 before:-inset-y-1 ${
            opt.value === value ? "bg-accent text-white" : "text-muted"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/** Two tilted white cards peeking out behind the card on top. */
export function CardStack({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      <div className="absolute inset-x-1 inset-y-0 rotate-[4deg] rounded-[26px] border border-hairline bg-paper shadow-row" />
      <div className="absolute inset-x-0.5 inset-y-0 -rotate-[2.5deg] rounded-[26px] border border-hairline bg-paper shadow-row" />
      <div className="relative">{children}</div>
    </div>
  );
}

/** Modal sheet that rises from the bottom edge. Escape, the backdrop and X all close it. */
export function BottomSheet({
  title,
  note,
  onClose,
  children,
}: {
  title: string;
  note: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className="fp-fade fixed inset-0 m-0 flex h-dvh max-h-none w-full max-w-none items-end justify-center bg-ink/45 p-0 text-ink backdrop:bg-transparent"
    >
      <div className="fp-sheet flex max-h-[82dvh] w-full max-w-md flex-col rounded-t-[28px] bg-page px-5 pb-safe pt-3">
        <span aria-hidden="true" className="mx-auto h-1 w-11 shrink-0 rounded-full bg-track" />
        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0 pt-1.5">
            <h2 className="text-[22px] leading-tight text-ink">{title}</h2>
            <p className="mt-1 text-[13px] leading-snug text-muted">{note}</p>
          </div>
          <IconButton aria-label="Đóng" onClick={() => ref.current?.close()}>
            <X className="h-4.5 w-4.5" strokeWidth={2.2} />
          </IconButton>
        </div>
        <div className="-mx-5 mt-3 min-h-0 overflow-y-auto overscroll-contain px-5 pb-1">{children}</div>
      </div>
    </dialog>
  );
}

// Head position inside the two headband Fish drawings from the tug-of-war art.
const SEAT_ART: Record<Seat, { art: typeof ART.team.red; style: CSSProperties; fill: string }> = {
  0: { art: ART.team.red, style: { width: "178%", left: "-20%", top: "2%" }, fill: "#FADCE1" },
  1: { art: ART.team.blue, style: { width: "178%", left: "-58%", top: "2%" }, fill: "#DCE8FA" },
};

/** Round Fish portrait: red headband for seat 0, blue for seat 1. */
export function SeatAvatar({
  seat,
  size,
  peekBadge,
}: {
  seat: Seat;
  size: number;
  /** Adds a crossed-out eye, for "no peeking" screens. */
  peekBadge?: boolean;
}) {
  const { art, style, fill } = SEAT_ART[seat];
  return (
    <span
      className="relative inline-block shrink-0"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span
        className="absolute inset-0 overflow-hidden rounded-full border-white shadow-[0_8px_20px_-6px_rgba(74,24,38,0.3)]"
        style={{ backgroundColor: fill, borderWidth: Math.max(2, size * 0.035) }}
      >
        <GameArt art={art} className="absolute h-auto max-w-none" style={style} eager />
      </span>
      {peekBadge ? (
        <span className="absolute -bottom-1 -right-1 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-ink text-white">
          <EyeOff className="h-4.5 w-4.5" strokeWidth={2.2} />
        </span>
      ) : null}
    </span>
  );
}
