import type { PointerEvent, ReactNode } from "react";
import { PASTEL } from "../lib/pastels.ts";
import type { Side, TapMatch } from "../lib/useTapMatch.ts";
import { BigButton, Eyebrow, SeatAvatar } from "./ui.tsx";

/** Headband, name and colours of each side. */
export const TEAMS = {
  top: { seat: 1, name: "Đội xanh", ...PASTEL.sky, line: "#7FB5E8" },
  bottom: { seat: 0, name: "Đội đỏ", ...PASTEL.rose, line: "#F08AA0" },
} as const;

/** One player's half: the whole area is the button. The top one faces the other way. */
export function TapHalf({
  side,
  match,
  action,
  hint,
  clear,
  onTap,
}: {
  side: Side;
  match: TapMatch;
  /** Verb for screen readers, e.g. "kéo". */
  action: string;
  hint: string;
  /** No fill, for games that paint their own background. */
  clear?: boolean;
  onTap: (e: PointerEvent<HTMLButtonElement>) => void;
}) {
  const team = TEAMS[side];
  return (
    <button
      type="button"
      aria-label={`${team.name} ${action}`}
      onPointerDown={onTap}
      disabled={match.phase !== "playing"}
      style={{ backgroundColor: clear ? undefined : team.tint, color: team.deep }}
      className={`relative min-h-0 w-full flex-1 cursor-pointer active:brightness-[1.04] disabled:cursor-default ${
        side === "top" ? "rotate-180" : ""
      }`}
    >
      <span className="absolute bottom-4 left-4 flex w-16 flex-col items-center">
        <SeatAvatar seat={team.seat} size={48} />
        <span className="mt-1.5 whitespace-nowrap text-[13px] font-bold">{team.name}</span>
        <span className="font-serif text-[26px] font-bold leading-none tabular-nums lining-nums">
          {match.scores[side]}
        </span>
      </span>
      <span className="absolute bottom-5 right-3 w-[92px] text-center font-serif text-[19px] font-bold leading-snug">
        {hint}
      </span>
    </button>
  );
}

/** The start card, the countdown and the result, laid over the playing field. */
export function TapMatchOverlay({
  match,
  art,
  title,
  rules,
  countdownLabel,
  replayLabel,
}: {
  match: TapMatch;
  art: ReactNode;
  title: string;
  rules: string;
  countdownLabel: string;
  replayLabel: string;
}) {
  const { phase, countdown, winner, scores, replayReady, start } = match;
  if (phase === "playing") return null;
  return (
    <div className="fp-fade absolute inset-0 z-30 flex items-center justify-center bg-sand/60 p-5 backdrop-blur-[3px]">
      {phase === "ready" ? (
        <div className="fp-card fp-blush fp-card-deal w-full max-w-xs rounded-[26px] p-5 pt-6 text-center">
          {art}
          <h2 className="mt-4 text-[26px] leading-tight text-ink">{title}</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">{rules}</p>
          <BigButton className="mt-5" onClick={start}>
            Bắt đầu
          </BigButton>
        </div>
      ) : null}

      {phase === "countdown" && countdown > 0 ? (
        <div className="fp-card fp-blush flex h-56 w-56 flex-col items-center justify-center rounded-full text-center">
          <Eyebrow>{countdownLabel}</Eyebrow>
          <span
            key={countdown}
            className="fp-stamp mt-1 font-serif text-[112px] font-bold leading-none lining-nums text-accent"
          >
            {countdown}
          </span>
        </div>
      ) : null}

      {phase === "finished" && winner ? (
        <div className="fp-card fp-blush fp-card-deal w-full max-w-xs rounded-[26px] p-5 pt-7 text-center">
          <span className="fp-stamp relative inline-block">
            <span className="fp-halo absolute inset-0 rounded-full bg-accent-line" />
            <SeatAvatar seat={TEAMS[winner].seat} size={104} />
          </span>
          <h2 style={{ color: TEAMS[winner].deep }} className="mt-4 text-[28px] leading-tight">
            {TEAMS[winner].name} thắng!
          </h2>
          <p className="mt-1.5 text-[14px] tabular-nums text-muted">
            {TEAMS.bottom.name} {scores.bottom} : {scores.top} {TEAMS.top.name.toLowerCase()}
          </p>
          <BigButton className="mt-5" disabled={!replayReady} onClick={start}>
            {replayLabel}
          </BigButton>
        </div>
      ) : null}
    </div>
  );
}
