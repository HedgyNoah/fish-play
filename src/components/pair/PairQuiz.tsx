import { QUIZ_QUESTIONS } from "../../data/compatibilityQuiz.ts";
import { answered, otherSeat, quizGameOf, type PairStage } from "../../lib/pairGame.ts";
import { AnswerStage, QuizReport, RevealStage } from "../CompatibilityQuizGame.tsx";
import { SeatAvatar, StepBar } from "../ui.tsx";
import { deal } from "./PairMenu.tsx";
import { OutdatedNotice } from "./PairNotice.tsx";
import type { PairScreenProps } from "./PairView.tsx";

/** Both answer at the same time, then the answers open together on both screens. */
export function PairQuiz({
  state,
  stage,
  seat,
  names,
  dispatch,
}: PairScreenProps & { stage: PairStage & { kind: "quiz" } }) {
  const game = quizGameOf(stage, QUIZ_QUESTIONS);
  if (!game) return <OutdatedNotice />;

  const other = otherSeat(seat);
  const total = stage.rounds.length;
  const theirs = stage.picks[other].length;

  if (!answered(stage, seat)) {
    const round = stage.picks[seat].length;
    return (
      <AnswerStage
        key={round}
        game={game}
        seat={seat}
        round={round}
        names={names}
        timed={stage.timed}
        partner={
          <div className="mt-3 flex items-center justify-center gap-2 text-[13px] font-bold text-muted">
            <SeatAvatar seat={other} size={26} />
            <span className="min-w-0 truncate tabular-nums">
              {theirs === total
                ? `${names[other]} trả lời xong rồi`
                : `${names[other]} đang ở câu ${theirs + 1} / ${total}`}
            </span>
          </div>
        }
        onPick={(pick) => dispatch({ type: "pick", seat, round, pick })}
      />
    );
  }

  if (theirs < total) {
    return (
      <div className="fp-fade fp-screen mx-auto flex w-full max-w-md flex-col items-center justify-center px-6 pb-safe text-center">
        <div className="fp-stamp relative">
          <span className="fp-halo absolute inset-0 rounded-full bg-accent-line" />
          <SeatAvatar seat={other} size={140} peekBadge />
        </div>
        <h2 className="mt-9 max-w-full break-words text-[30px] leading-tight text-ink">
          Đợi <span className="text-accent">{names[other]}</span> một chút
        </h2>
        <p className="mb-6 mt-3 text-[15px] leading-relaxed text-muted">
          {names[other]} còn {total - theirs} câu nữa. Đừng nhắc bài nhé.
        </p>
        <div className="w-full max-w-[280px]">
          <StepBar
            label={`${names[other]} đã trả lời ${theirs} trên ${total} câu`}
            steps={stage.rounds.map((_, i) => (i < theirs ? "done" : "todo"))}
          />
        </div>
      </div>
    );
  }

  if (stage.opened < total) {
    return (
      <RevealStage
        key={stage.opened}
        game={game}
        round={stage.opened}
        names={names}
        onNext={() => dispatch({ type: "open", from: stage.opened })}
        onSkip={() => dispatch({ type: "openAll" })}
      />
    );
  }

  return (
    <QuizReport
      game={game}
      names={names}
      onReplay={() => dispatch({ type: "begin", stage: deal(state.choice) })}
      onExit={() => dispatch({ type: "menu" })}
    />
  );
}
