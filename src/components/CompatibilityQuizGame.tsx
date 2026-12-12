import { useMemo, useState } from "react";
import { ChevronRight, RotateCcw } from "lucide-react";
import { QUIZ_PACKS, QUIZ_QUESTIONS } from "../data/compatibilityQuiz.ts";
import { getCompatibilityVerdict, shuffleItems } from "../lib/deckUtils.ts";
import { ART } from "../lib/playAssets.ts";
import { GameArt } from "./GameArt.tsx";
import { playMatchChime } from "../lib/sound.ts";
import type { QuizPackId, QuizQuestion } from "../types/play.ts";

type QuizPhase =
  | "setup"
  | "guard-answerer"
  | "answerer-pick"
  | "guard-guesser"
  | "guesser-pick"
  | "reveal"
  | "summary";

export function CompatibilityQuizGame() {
  const [playerA, setPlayerA] = useState("Người A");
  const [playerB, setPlayerB] = useState("Người B");
  const [packId, setPackId] = useState<QuizPackId>("romance");
  const [roundCount, setRoundCount] = useState<5 | 8 | 10>(8);

  const [phase, setPhase] = useState<QuizPhase>("setup");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);

  const [secretAnswerIdx, setSecretAnswerIdx] = useState<number | null>(null);
  const [guessIdx, setGuessIdx] = useState<number | null>(null);
  const [matchCount, setMatchCount] = useState(0);

  const isPlayerAAnswering = roundIndex % 2 === 0;
  const answererName = isPlayerAAnswering
    ? playerA.trim() || "Người A"
    : playerB.trim() || "Người B";
  const guesserName = isPlayerAAnswering
    ? playerB.trim() || "Người B"
    : playerA.trim() || "Người A";

  const currentQuestion = questions[roundIndex];

  const startGame = () => {
    const pool = QUIZ_QUESTIONS.filter((q) => q.packId === packId);
    const chosen = shuffleItems(pool).slice(0, roundCount);
    setQuestions(chosen);
    setRoundIndex(0);
    setMatchCount(0);
    setSecretAnswerIdx(null);
    setGuessIdx(null);
    setPhase("guard-answerer");
  };

  const handleAnswererPick = (optIdx: number) => {
    setSecretAnswerIdx(optIdx);
    setPhase("guard-guesser");
  };

  const handleGuesserPick = (optIdx: number) => {
    setGuessIdx(optIdx);
    if (optIdx === secretAnswerIdx) {
      setMatchCount((prev) => prev + 1);
      playMatchChime();
    }
    setPhase("reveal");
  };

  const handleNextRound = () => {
    if (roundIndex + 1 >= questions.length) {
      setPhase("summary");
      return;
    }
    setRoundIndex((prev) => prev + 1);
    setSecretAnswerIdx(null);
    setGuessIdx(null);
    setPhase("guard-answerer");
  };

  const verdict = useMemo(
    () => getCompatibilityVerdict(matchCount, questions.length || roundCount),
    [matchCount, questions.length, roundCount]
  );

  if (phase === "setup") {
    return (
      <div className="mx-auto w-full max-w-md px-4 pt-4 pb-safe space-y-4">
        <div className="fp-card rounded-3xl p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <GameArt art={ART.quiz.hero} className="w-16 h-16 object-contain shrink-0" eager />
            <div>
              <h2 className="text-base font-bold text-[#34283E]">
                Ai hiểu nhau hơn?
              </h2>
              <p className="text-xs text-[#8A7682]">
                Một người chọn bí mật, người kia đoán xem trùng khớp bao nhiêu câu.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-4">
            <div>
              <label className="block text-[11px] font-medium text-[#8A7682] mb-1">
                Tên người 1
              </label>
              <input
                type="text"
                value={playerA}
                onChange={(e) => setPlayerA(e.target.value)}
                maxLength={16}
                className="w-full rounded-xl border border-[#4A2A1E]/24 bg-[#FFFDF7] px-3 py-2 text-sm text-[#34283E] focus:outline-none focus:border-[#3E8F6E]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#8A7682] mb-1">
                Tên người 2
              </label>
              <input
                type="text"
                value={playerB}
                onChange={(e) => setPlayerB(e.target.value)}
                maxLength={16}
                className="w-full rounded-xl border border-[#4A2A1E]/24 bg-[#FFFDF7] px-3 py-2 text-sm text-[#34283E] focus:outline-none focus:border-[#3E8F6E]"
              />
            </div>
          </div>

          <div className="mt-4">
            <div className="text-[11px] font-medium text-[#8A7682] mb-2">
              Chọn bộ câu hỏi (20 câu mỗi bộ)
            </div>
            <div className="space-y-2">
              {QUIZ_PACKS.map((pack) => {
                const active = pack.id === packId;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setPackId(pack.id)}
                    className={`fp-pressable w-full rounded-2xl border p-3 text-left cursor-pointer ${
                      active
                        ? "border-[#E9772F]/60 bg-[#F98B3E]/12"
                        : "border-[#4A2A1E]/20 bg-[#FFF1DC]"
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#34283E]">
                      {pack.title}
                    </div>
                    <div className="text-xs text-[#8A7682] mt-0.5">
                      {pack.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs text-[#8A7682]">Số vòng chơi</span>
            <div className="inline-flex rounded-xl border border-[#4A2A1E]/24 bg-[#FFFDF7] p-1">
              {([5, 8, 10] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRoundCount(n)}
                  className={`fp-pressable rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                    roundCount === n
                      ? "bg-[#34283E] text-[#FFFAF0]"
                      : "text-[#8A7682]"
                  }`}
                >
                  {n} câu
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={startGame}
            className="fp-pressable mt-5 w-full rounded-2xl fp-btn-primary bg-[#F98B3E] py-3.5 text-sm font-semibold text-[#34283E] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Bắt đầu chơi</span>
            <ChevronRight className="w-4 h-4" strokeWidth={2.2} />
          </button>
        </div>
      </div>
    );
  }

  if (phase === "summary") {
    return (
      <div className="mx-auto w-full max-w-md px-4 pt-6 pb-safe">
        <div className="fp-card fp-card-glow fp-card-enter rounded-3xl p-6 text-center">
          {/* Pack "Độ ăn ý" frame with the score in its window */}
          <div
            role="img"
            aria-label={`Độ ăn ý ${verdict.percent}%`}
            className="relative mx-auto w-full max-w-[280px] aspect-[400/241]"
          >
            <GameArt art={ART.quiz.summary} className="absolute inset-0 w-full h-full" eager />
            <div className="absolute left-[5%] right-[6%] top-[41%] bottom-[13%] flex items-center justify-center text-5xl font-bold tabular-nums text-[#3B2A22]">
              {verdict.percent}%
            </div>
          </div>

          <div className="mt-3 text-xs uppercase tracking-wider text-[#8A7682]">
            {playerA.trim() || "Người A"} &amp; {playerB.trim() || "Người B"}
          </div>
          <div className="mt-1 text-xs text-[#2F7D5D]">
            Trùng khớp {matchCount} / {questions.length} câu
          </div>

          <h3 className="mt-4 text-lg font-bold text-[#C4581F]">
            {verdict.title}
          </h3>
          <p className="mt-2 text-sm text-[#5B4A55] leading-relaxed">
            {verdict.description}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={startGame}
              className="fp-pressable rounded-2xl fp-btn-primary bg-[#F98B3E] py-3 text-sm font-semibold text-[#34283E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Chơi lại
            </button>
            <button
              type="button"
              onClick={() => setPhase("setup")}
              className="fp-pressable rounded-2xl border border-[#4A2A1E]/28 bg-[#FFF1DC] py-3 text-sm font-semibold text-[#34283E] cursor-pointer"
            >
              Đổi bộ câu hỏi
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  return (
    <div className="mx-auto w-full max-w-md px-4 pt-4 pb-safe flex flex-col min-h-[calc(100dvh-60px)]">
      <div className="flex items-center justify-between text-xs text-[#8A7682] mb-3">
        <span>
          Câu {roundIndex + 1} / {questions.length}
        </span>
        <span className="tabular-nums text-[#2F7D5D] font-medium">
          Trùng khớp: {matchCount}
        </span>
      </div>

      <div className="flex-1 flex flex-col justify-center">
        {phase === "guard-answerer" || phase === "guard-guesser" ? (
          <div
            key={phase}
            className="fp-card fp-card-enter rounded-3xl p-7 text-center"
          >
            <GameArt art={ART.quiz.handoff} className="mx-auto h-36 w-auto mb-3" eager />
            <div className="text-xs uppercase tracking-wider text-[#8A7682]">
              Chuyền điện thoại cho
            </div>
            <h2 className="mt-1.5 text-2xl font-bold text-[#34283E]">
              {phase === "guard-answerer" ? answererName : guesserName}
            </h2>
            <p className="mt-2 text-sm text-[#8A7682] leading-relaxed">
              {phase === "guard-answerer"
                ? `${guesserName} quay mặt đi một chút nhé! ${answererName} sẽ chọn đáp án đúng với bản thân nhất.`
                : `${answererName} đã chọn xong! Giờ đến lượt ${guesserName} đoán xem ${answererName} đã chọn đáp án nào.`}
            </p>
            <button
              type="button"
              onClick={() =>
                setPhase(
                  phase === "guard-answerer" ? "answerer-pick" : "guesser-pick"
                )
              }
              className="fp-pressable mt-6 w-full rounded-2xl fp-btn-primary bg-[#F98B3E] py-3.5 text-sm font-semibold text-[#34283E] cursor-pointer"
            >
              Sẵn sàng, mở câu hỏi
            </button>
          </div>
        ) : null}

        {phase === "answerer-pick" || phase === "guesser-pick" ? (
          <div
            key={`${currentQuestion.id}-${phase}`}
            className="fp-card fp-card-enter rounded-3xl p-5"
          >
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1DC] px-3 py-1 text-[11px] font-semibold text-[#34283E] mb-3">
              {phase === "answerer-pick"
                ? `${answererName} trả lời về chính mình`
                : `${guesserName} đoán đáp án của ${answererName}`}
            </div>

            <h3 className="text-lg font-semibold text-[#34283E] leading-snug mb-5">
              {currentQuestion.question}
            </h3>

            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() =>
                    phase === "answerer-pick"
                      ? handleAnswererPick(idx)
                      : handleGuesserPick(idx)
                  }
                  style={{
                    // Pack A–D pill: letter cap on the left, stretchable field in the middle.
                    borderStyle: "solid",
                    borderWidth: "12px 14px 15px 46px",
                    borderImage: `url(${ART.quiz.answers[idx]?.src}) 29 33 37 110 fill stretch`,
                  }}
                  className="fp-pressable w-full min-h-[54px] px-1.5 text-left text-sm font-semibold leading-snug text-[#3B2A22] cursor-pointer hover:brightness-105"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {phase === "reveal" ? (
          <div className="fp-card fp-card-glow fp-card-enter rounded-3xl p-6 text-center">
            <GameArt
              art={guessIdx === secretAnswerIdx ? ART.quiz.match : ART.quiz.miss}
              alt={guessIdx === secretAnswerIdx ? "Trùng khớp!" : "Lệch pha rồi!"}
              className="mx-auto h-14 w-auto mb-3"
              eager
            />

            <h3 className="text-xl font-bold text-[#34283E]">
              {guessIdx === secretAnswerIdx
                ? "Chuẩn không cần chỉnh!"
                : "Lệch pha nhẹ rồi!"}
            </h3>

            <div className="mt-4 space-y-2 text-left">
              <div className="rounded-2xl border border-[#3E8F6E]/30 bg-[#4BAA84]/12 p-3">
                <div className="text-[11px] text-[#2F7D5D]">
                  {answererName} đã chọn:
                </div>
                <div className="text-sm font-semibold text-[#34283E] mt-0.5">
                  {secretAnswerIdx !== null
                    ? currentQuestion.options[secretAnswerIdx]
                    : "—"}
                </div>
              </div>

              {guessIdx !== secretAnswerIdx ? (
                <div className="rounded-2xl border border-[#E9772F]/30 bg-[#F98B3E]/10 p-3">
                  <div className="text-[11px] text-[#C4581F]">
                    {guesserName} đoán là:
                  </div>
                  <div className="text-sm font-semibold text-[#34283E] mt-0.5">
                    {guessIdx !== null ? currentQuestion.options[guessIdx] : "—"}
                  </div>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleNextRound}
              className="fp-pressable mt-6 w-full rounded-2xl fp-btn-primary bg-[#F98B3E] py-3.5 text-sm font-semibold text-[#34283E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>
                {roundIndex + 1 >= questions.length
                  ? "Xem kết quả độ ăn ý"
                  : "Sang câu tiếp theo"}
              </span>
              <ChevronRight className="w-4 h-4" strokeWidth={2.2} />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
