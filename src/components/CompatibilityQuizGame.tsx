import {
  CalendarHeart,
  Check,
  Coffee,
  Heart,
  HeartHandshake,
  Minus,
  Plane,
  Puzzle,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useReducer, useState, type CSSProperties, type ReactNode } from "react";
import { QUIZ_PACKS, QUIZ_QUESTIONS } from "../data/compatibilityQuiz.ts";
import { PASTEL } from "../lib/pastels.ts";
import { getCompatibilityVerdict } from "../lib/deckUtils.ts";
import {
  outcomeOf,
  questionText,
  quizReducer,
  scoreQuiz,
  startQuiz,
  type QuizGame,
  type QuizOutcome,
  type QuizPick,
  type QuizState,
  type QuizStyle,
  type Seat,
} from "../lib/quizEngine.ts";
import { playMatchChime, playTickSound } from "../lib/sound.ts";
import type { QuizPackId } from "../types/play.ts";
import { PairButton } from "./PairButton.tsx";
import {
  AnswerRow,
  BigButton,
  Eyebrow,
  QuestionCard,
  SeatAvatar,
  Segmented,
  StepBar,
  VibeRow,
  type StepTone,
} from "./ui.tsx";

type Names = readonly [string, string];

interface QuizSetup {
  names: [string, string];
  style: QuizStyle;
  packId: QuizPackId;
  count: number;
  timed: boolean;
}

const SECONDS_PER_QUESTION = 20;
const PICK_HOLD_MS = 600;
const SLIDE_OUT_MS = 200;

const STYLES: { id: QuizStyle; title: string; subtitle: string; tint: string; deep: string; icon: ReactNode }[] = [
  {
    id: "match",
    title: "Hợp nhau cỡ nào?",
    subtitle: "Hai bạn trả lời cùng câu hỏi, xem trùng mấy câu",
    ...PASTEL.rose,
    icon: <HeartHandshake />,
  },
  {
    id: "guess",
    title: "Ai hiểu ai hơn?",
    subtitle: "Nửa số câu về mình, nửa còn lại đoán người kia",
    ...PASTEL.sand,
    icon: <Puzzle />,
  },
];

const PACK_LOOK: Record<QuizPackId, { tint: string; deep: string; icon: ReactNode }> = {
  romance: { ...PASTEL.rose, icon: <CalendarHeart /> },
  daily: { ...PASTEL.peach, icon: <Coffee /> },
  travel: { ...PASTEL.sky, icon: <Plane /> },
};

export function CompatibilityQuizGame({ onPair }: { onPair: () => void }) {
  const [setup, setSetup] = useState<QuizSetup>({
    names: ["", ""],
    style: "match",
    packId: "romance",
    count: 10,
    timed: true,
  });
  const [run, setRun] = useState<{ id: number; initial: QuizState } | null>(null);

  const start = () => {
    const pool = QUIZ_QUESTIONS.filter((q) => q.packId === setup.packId);
    setRun((prev) => ({
      id: (prev?.id ?? 0) + 1,
      initial: startQuiz(pool, setup.style, setup.count),
    }));
    window.scrollTo({ top: 0 });
  };

  if (!run) return <SetupSteps setup={setup} onChange={setSetup} onStart={start} onPair={onPair} />;

  const names: Names = [setup.names[0].trim() || "Người 1", setup.names[1].trim() || "Người 2"];
  return (
    <QuizRun
      key={run.id}
      initial={run.initial}
      names={names}
      timed={setup.timed}
      onReplay={start}
      onExit={() => setRun(null)}
    />
  );
}

function SetupSteps({
  setup,
  onChange,
  onStart,
  onPair,
}: {
  setup: QuizSetup;
  onChange: (next: QuizSetup) => void;
  onStart: () => void;
  onPair: () => void;
}) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const patch = (part: Partial<QuizSetup>) => onChange({ ...setup, ...part });
  const titles = ["Tối nay có ai?", "Chơi kiểu nào?", "Chọn chủ đề"];

  return (
    <div className="mx-auto flex fp-screen w-full max-w-md flex-col px-4 pb-safe pt-3">
      <StepBar
        label={`Bước ${step + 1} trên 3`}
        steps={titles.map((_, i) => (i <= step ? "done" : "todo"))}
      />

      <div key={step} className="fp-slide-in flex-1 pt-6">
        <h2 className="mb-5 px-1 text-[28px] leading-tight text-ink">{titles[step]}</h2>

        {step === 0 ? (
          <div className="space-y-3">
            {([0, 1] as Seat[]).map((seat) => (
              <label
                key={seat}
                className="fp-card flex items-center gap-4 rounded-[22px] p-4 focus-within:border-accent"
              >
                <SeatAvatar seat={seat} size={64} />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-accent-deep">
                    {seat === 0 ? "Trả lời trước" : "Trả lời sau"}
                  </span>
                  <input
                    type="text"
                    value={setup.names[seat]}
                    onChange={(e) =>
                      patch({
                        names:
                          seat === 0
                            ? [e.target.value, setup.names[1]]
                            : [setup.names[0], e.target.value],
                      })
                    }
                    maxLength={14}
                    placeholder={seat === 0 ? "Tên bạn" : "Tên người kia"}
                    autoComplete="off"
                    className="mt-0.5 w-full bg-transparent font-serif text-[22px] font-bold text-ink placeholder:text-muted/55 focus:outline-none"
                  />
                </span>
              </label>
            ))}
            <PairButton onClick={onPair} />
          </div>
        ) : null}

        {step === 1 ? (
          <div role="radiogroup" aria-label="Kiểu chơi" className="space-y-3">
            {STYLES.map(({ id, ...look }) => (
              <VibeRow
                key={id}
                {...look}
                picked={setup.style === id}
                onPick={() => patch({ style: id })}
              />
            ))}
          </div>
        ) : null}

        {step === 2 ? (
          <>
            <div role="radiogroup" aria-label="Chủ đề" className="space-y-3">
              {QUIZ_PACKS.map((pack) => (
                <VibeRow
                  key={pack.id}
                  {...PACK_LOOK[pack.id]}
                  title={pack.title}
                  subtitle={pack.subtitle}
                  picked={setup.packId === pack.id}
                  onPick={() => patch({ packId: pack.id })}
                />
              ))}
            </div>
            <div className="mt-6 space-y-3 px-1">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold text-ink">Số câu hỏi</span>
                <Segmented
                  label="Số câu hỏi"
                  value={setup.count}
                  onChange={(count) => patch({ count })}
                  options={[6, 10, 16].map((n) => ({ value: n, label: String(n) }))}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold text-ink">
                  Đếm giờ {SECONDS_PER_QUESTION} giây mỗi câu
                </span>
                <Segmented
                  label="Đếm giờ"
                  value={setup.timed ? "on" : "off"}
                  onChange={(v) => patch({ timed: v === "on" })}
                  options={[
                    { value: "on", label: "Bật" },
                    { value: "off", label: "Tắt" },
                  ]}
                />
              </div>
            </div>
          </>
        ) : null}
      </div>

      <div className={`grid gap-2.5 pt-6 ${step > 0 ? "grid-cols-[auto_1fr]" : ""}`}>
        {step > 0 ? (
          <BigButton tone="secondary" onClick={() => setStep(step === 2 ? 1 : 0)}>
            Quay lại
          </BigButton>
        ) : null}
        <BigButton onClick={() => (step === 2 ? onStart() : setStep(step === 0 ? 1 : 2))}>
          {step === 2 ? "Bắt đầu" : "Tiếp tục"}
        </BigButton>
      </div>
    </div>
  );
}

function QuizRun({
  initial,
  names,
  timed,
  onReplay,
  onExit,
}: {
  initial: QuizState;
  names: Names;
  timed: boolean;
  onReplay: () => void;
  onExit: () => void;
}) {
  const [{ game, stage }, dispatch] = useReducer(quizReducer, initial);
  const total = game.rounds.length;

  switch (stage.kind) {
    case "handoff":
      return (
        <Handoff
          key={stage.seat}
          seat={stage.seat}
          names={names}
          total={total}
          onReady={() => dispatch({ type: "ready" })}
        />
      );
    case "answer":
      return (
        <AnswerStage
          key={`${stage.seat}-${stage.round}`}
          game={game}
          seat={stage.seat}
          round={stage.round}
          names={names}
          timed={timed}
          onPick={(pick) => dispatch({ type: "pick", pick })}
        />
      );
    case "reveal":
      return (
        <RevealStage
          key={stage.round}
          game={game}
          round={stage.round}
          names={names}
          onNext={() => dispatch({ type: "next" })}
          onSkip={() => dispatch({ type: "report" })}
        />
      );
    case "report":
      return <QuizReport game={game} names={names} onReplay={onReplay} onExit={onExit} />;
  }
}

function Handoff({
  seat,
  names,
  total,
  onReady,
}: {
  seat: Seat;
  names: Names;
  total: number;
  onReady: () => void;
}) {
  const other = names[seat === 0 ? 1 : 0];
  return (
    <div className="fp-fade mx-auto flex fp-screen w-full max-w-md flex-col px-4 pb-safe">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="fp-stamp relative">
          <span className="fp-halo absolute inset-0 rounded-full bg-accent-line" />
          <SeatAvatar seat={seat} size={148} peekBadge />
        </div>
        <Eyebrow lines className="fp-rise mt-9">
          {total} câu, làm một lượt
        </Eyebrow>
        <h2 className="fp-rise mt-3 break-words text-[32px] leading-tight text-ink">
          Đến lượt <span className="text-accent">{names[seat]}</span>
        </h2>
        <p className="fp-rise mt-3 max-w-[290px] text-[15px] leading-relaxed text-muted">
          {seat === 0
            ? `${other} quay mặt đi nhé. Đáp án được giấu kín đến khi cả hai trả lời xong.`
            : `${other} trả lời xong rồi. Đưa máy cho ${names[seat]}, đừng nhìn trộm.`}
        </p>
      </div>
      <BigButton onClick={onReady}>{names[seat]} sẵn sàng</BigButton>
    </div>
  );
}

function TimerRing({ left }: { left: number }) {
  const radius = 23;
  const length = 2 * Math.PI * radius;
  return (
    <span
      role="timer"
      aria-label={`Còn ${left} giây`}
      className="relative flex h-16 w-16 items-center justify-center rounded-full bg-paper shadow-[0_8px_20px_-6px_rgba(74,24,38,0.25)]"
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} fill="none" strokeWidth="4" className="stroke-track" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - left / SECONDS_PER_QUESTION)}
          className="stroke-accent transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span className="text-[17px] font-bold tabular-nums text-ink">{left}</span>
    </span>
  );
}

export function AnswerStage({
  game,
  seat,
  round,
  names,
  timed,
  partner,
  onPick,
}: {
  game: QuizGame;
  seat: Seat;
  round: number;
  names: Names;
  timed: boolean;
  /** On two phones: how far the other person is. */
  partner?: ReactNode;
  onPick: (pick: QuizPick) => void;
}) {
  // undefined while the player is still choosing
  const [chosen, setChosen] = useState<QuizPick | undefined>(undefined);
  const [leaving, setLeaving] = useState(false);
  const [left, setLeft] = useState(SECONDS_PER_QUESTION);
  const current = game.rounds[round];
  const locked = chosen !== undefined;

  useEffect(() => {
    if (!timed || locked) return;
    if (left <= 0) {
      setChosen(null);
      return;
    }
    if (left <= 3) playTickSound(true);
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [timed, locked, left]);

  useEffect(() => {
    if (chosen === undefined) return;
    const hold = chosen === null ? 0 : PICK_HOLD_MS;
    const slide = setTimeout(() => setLeaving(true), hold);
    const done = setTimeout(() => onPick(chosen), hold + SLIDE_OUT_MS);
    return () => {
      clearTimeout(slide);
      clearTimeout(done);
    };
  }, [chosen]);

  const steps = game.rounds.map((_, i): StepTone =>
    i < round || (i === round && locked) ? "done" : "todo"
  );
  const aim =
    current.subject === "both"
      ? ""
      : current.subject === seat
        ? ", về bạn"
        : `, đoán ${names[current.subject]}`;

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-safe pt-3">
      <StepBar steps={steps} label={`Câu ${round + 1} trên ${steps.length}`} />
      {partner}
      <div className={leaving ? "fp-slide-out" : "fp-slide-in"}>
        <QuestionCard
          className="mt-4"
          top={timed ? <TimerRing left={left} /> : <SeatAvatar seat={seat} size={64} />}
          eyebrow={`Câu ${round + 1} / ${steps.length}${aim}`}
        >
          {questionText(current, names, seat)}
        </QuestionCard>

        <div className="mt-4 space-y-2.5">
          {current.question.options.map((option, i) => (
            <AnswerRow
              key={option}
              index={i}
              label={option}
              picked={chosen === i}
              onPick={() => {
                if (!locked) setChosen(i);
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (!locked) setChosen(null);
          }}
          className="fp-pressable mx-auto mt-2 block min-h-11 cursor-pointer px-4 text-[13px] font-bold text-muted"
        >
          Bỏ qua câu này
        </button>
      </div>
    </div>
  );
}

function revealSteps(game: QuizGame, upTo: number): StepTone[] {
  return game.rounds.map((_, i) => (i > upTo ? "todo" : outcomeOf(game, i)));
}

function AnswerBubble({
  game,
  round,
  seat,
  names,
}: {
  game: QuizGame;
  round: number;
  seat: Seat;
  names: Names;
}) {
  const { question, subject } = game.rounds[round];
  const pick = game.picks[seat][round] ?? null;
  const guessing = subject !== "both" && subject !== seat;
  const mine = seat === 1;
  return (
    <div
      style={{ "--from-x": mine ? "28px" : "-28px", "--delay": mine ? "520ms" : "180ms" } as CSSProperties}
      className={`fp-bubble flex items-end gap-2.5 ${mine ? "flex-row-reverse" : ""}`}
    >
      <SeatAvatar seat={seat} size={52} />
      <div className={`min-w-0 max-w-[76%] ${mine ? "text-right" : ""}`}>
        <div className="mb-1 px-1 text-xs font-bold text-muted">
          {names[seat]}
          {guessing ? " đoán" : ""}
        </div>
        <div
          className={`rounded-[20px] px-4 py-3 text-left font-serif text-[17px] font-bold leading-snug ${
            mine
              ? "rounded-br-md bg-accent text-white shadow-lift"
              : "rounded-bl-md border border-hairline bg-paper text-ink shadow-row"
          }`}
        >
          {pick === null ? "Bỏ qua" : question.options[pick]}
        </div>
      </div>
    </div>
  );
}

const STAMPS: Record<
  QuizOutcome,
  { Icon: LucideIcon; box: string; dot: string; label: Record<QuizStyle, string> }
> = {
  match: {
    Icon: Check,
    box: "border-match-line bg-match-soft text-match",
    dot: "bg-match",
    label: { match: "Trùng ý", guess: "Đoán trúng" },
  },
  miss: {
    Icon: X,
    box: "border-accent-line bg-accent-soft text-accent-deep",
    dot: "bg-accent",
    label: { match: "Mỗi người một ý", guess: "Đoán lệch" },
  },
  skipped: {
    Icon: Minus,
    box: "border-hairline bg-paper text-muted",
    dot: "bg-muted",
    label: { match: "Câu này không tính", guess: "Câu này không tính" },
  },
};

export function RevealStage({
  game,
  round,
  names,
  onNext,
  onSkip,
}: {
  game: QuizGame;
  round: number;
  names: Names;
  onNext: () => void;
  onSkip: () => void;
}) {
  const outcome = outcomeOf(game, round);
  const hit = outcome === "match";
  const stamp = STAMPS[outcome];
  const last = round === game.rounds.length - 1;

  useEffect(() => {
    if (!hit) return;
    const timer = setTimeout(playMatchChime, 900);
    return () => clearTimeout(timer);
  }, [hit]);

  return (
    <div className="mx-auto flex fp-screen w-full max-w-md flex-col px-4 pb-safe pt-3">
      <StepBar
        steps={revealSteps(game, round)}
        label={`Mở đáp án câu ${round + 1} trên ${game.rounds.length}`}
      />
      <div className="fp-slide-in flex-1">
        <QuestionCard className="mt-5" eyebrow={`Mở đáp án ${round + 1} / ${game.rounds.length}`}>
          {questionText(game.rounds[round], names, null)}
        </QuestionCard>
        <div className="mt-6 space-y-4">
          <AnswerBubble game={game} round={round} seat={0} names={names} />
          <AnswerBubble game={game} round={round} seat={1} names={names} />
        </div>
        <div className="mt-6 flex justify-center">
          <span
            style={{ "--delay": "900ms" } as CSSProperties}
            className={`fp-stamp inline-flex items-center gap-2 rounded-full border py-2 pl-2 pr-4 text-sm font-bold ${
              stamp.box
            }`}
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-white ${stamp.dot}`}
            >
              <stamp.Icon className="h-3.5 w-3.5" strokeWidth={3.2} />
            </span>
            {stamp.label[game.style]}
          </span>
        </div>
      </div>
      <div className="pt-6">
        <BigButton onClick={onNext}>{last ? "Xem kết quả" : "Câu tiếp theo"}</BigButton>
        {!last ? (
          <button
            type="button"
            onClick={onSkip}
            className="fp-pressable mx-auto mt-1 block min-h-11 cursor-pointer px-4 text-[13px] font-bold text-muted"
          >
            Đến thẳng kết quả
          </button>
        ) : null}
      </div>
    </div>
  );
}

function useCountUp(target: number): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    const began = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, (now - began) / 1100);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

export function QuizReport({
  game,
  names,
  onReplay,
  onExit,
}: {
  game: QuizGame;
  names: Names;
  onReplay: () => void;
  onExit: () => void;
}) {
  const score = scoreQuiz(game);
  const verdict = getCompatibilityVerdict(score.matches, score.total);
  const percent = useCountUp(verdict.percent);
  const [a, b] = score.guessed;
  // Compared as rates, because a skipped question shortens only one person's list.
  const lead = a.right * b.of - b.right * a.of;
  const winner =
    lead === 0
      ? "Hai bạn hiểu nhau ngang ngửa."
      : lead > 0
        ? `${names[0]} đang hiểu ${names[1]} hơn.`
        : `${names[1]} đang hiểu ${names[0]} hơn.`;
  const differences = game.rounds.flatMap((_, i) => (outcomeOf(game, i) === "miss" ? [i] : []));

  return (
    <div className="mx-auto w-full max-w-md space-y-4 px-4 pb-safe pt-3">
      <div className="fp-rise relative overflow-hidden rounded-[28px] bg-linear-to-br from-[#8E2C46] via-[#C24463] to-[#DE7089] px-6 pb-7 pt-7 text-center text-white shadow-[0_30px_60px_-28px_rgba(158,52,80,0.8)]">
        <span aria-hidden="true" className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10" />
        <span aria-hidden="true" className="absolute -bottom-24 -left-14 h-52 w-52 rounded-full bg-white/8" />
        <div className="relative">
          <div className="flex items-center justify-center">
            <SeatAvatar seat={0} size={72} />
            <span className="fp-stamp z-10 -mx-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-accent [--delay:350ms]">
              <Heart className="h-4.5 w-4.5" fill="currentColor" />
            </span>
            <SeatAvatar seat={1} size={72} />
          </div>
          <div className="mt-4 text-sm font-semibold">
            {names[0]} &amp; {names[1]}
          </div>
          {score.total > 0 ? (
            <>
              <div className="mt-1 font-serif text-[64px] font-bold leading-none tabular-nums">
                <span aria-hidden="true">{percent}%</span>
                <span className="sr-only">Độ ăn ý {verdict.percent}%</span>
              </div>
              <h2 className="mt-3 text-[26px] leading-tight">{verdict.title}</h2>
              <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-accent-deep">
                {STAMPS.match.label[game.style]} {score.matches} / {score.total} câu
              </span>
            </>
          ) : (
            <h2 className="mt-3 text-[26px] leading-tight">Ván này chưa có điểm</h2>
          )}
        </div>
      </div>

      <p className="fp-rise fp-card rounded-[22px] px-5 py-5 font-serif text-[17px] font-bold leading-relaxed text-ink [--delay:120ms]">
        {score.total === 0
          ? "Câu nào cũng có người bỏ qua, không sao cả. Thử một chủ đề khác nhẹ nhàng hơn nhé."
          : game.style === "guess"
            ? winner
            : verdict.description}
      </p>

      {game.style === "guess" && score.total > 0 ? (
        <div className="fp-rise fp-card divide-y divide-hairline rounded-[22px] px-5 [--delay:180ms]">
          {([0, 1] as Seat[]).map((seat) => (
            <div key={seat} className="flex items-center gap-3.5 py-4">
              <SeatAvatar seat={seat} size={48} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-accent-deep">{names[seat]}</div>
                <div className="text-sm text-ink">
                  Đoán trúng {score.guessed[seat].right} / {score.guessed[seat].of} câu về{" "}
                  {names[seat === 0 ? 1 : 0]}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {differences.length > 0 ? (
        <section className="fp-rise fp-card rounded-[22px] px-5 py-5 [--delay:240ms]">
          <h3 className="text-xl text-ink">Những câu nên kể nhau nghe</h3>
          <ul className="mt-2 divide-y divide-hairline">
            {differences.map((round) => {
              const { question } = game.rounds[round];
              return (
                <li key={question.id} className="py-4 last:pb-0">
                  <p className="text-sm font-bold leading-snug text-ink">
                    {questionText(game.rounds[round], names, null)}
                  </p>
                  {([0, 1] as Seat[]).map((seat) => {
                    const pick = game.picks[seat][round] ?? null;
                    return (
                      <p key={seat} className="mt-1.5 text-[13px] leading-snug text-muted">
                        <span className="font-bold text-accent-deep">{names[seat]}:</span>{" "}
                        {pick === null ? "Bỏ qua" : question.options[pick]}
                      </p>
                    );
                  })}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <div className="fp-rise space-y-2.5 pt-2 [--delay:300ms]">
        <BigButton onClick={onReplay}>Chơi ván nữa</BigButton>
        <BigButton tone="secondary" onClick={onExit}>
          Đổi kiểu chơi hoặc chủ đề
        </BigButton>
      </div>
    </div>
  );
}
