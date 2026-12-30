import { Dices, PenLine } from "lucide-react";
import { useState } from "react";
import { TRUTH_OR_DARE_PROMPTS } from "../../data/truthOrDare.ts";
import { drawWithoutRepeat } from "../../lib/deckUtils.ts";
import { otherSeat, type PairStage } from "../../lib/pairGame.ts";
import type { TodType } from "../../types/play.ts";
import { CardScreen, ChoiceButton, CustomCardForm, customPrompt, QuietButton } from "../TruthOrDareGame.tsx";
import { BigButton, BottomSheet, Eyebrow, SeatAvatar } from "../ui.tsx";
import type { PairScreenProps } from "./PairView.tsx";

/**
 * The person on turn picks on their own phone. The other one can use the wait to
 * write a card for them, and decides when the turn counts as done.
 */
export function PairDare({
  stage,
  seat,
  names,
  dispatch,
}: PairScreenProps & { stage: PairStage & { kind: "dare" } }) {
  const [writing, setWriting] = useState(false);
  const { turn, active, prompt, mode, seenIds } = stage;
  const mine = active === seat;
  const other = names[otherSeat(active)];

  const poolOf = (type: TodType) =>
    TRUTH_OR_DARE_PROMPTS.filter((p) => p.mode === mode && p.type === type);
  const seenOf = (type: TodType) => {
    const ids = new Set(poolOf(type).map((p) => p.id));
    return seenIds.filter((id) => ids.has(id));
  };

  const draw = (type: TodType) => {
    const seen = seenOf(type);
    const { item, nextSeenIds } = drawWithoutRepeat(poolOf(type), seen, prompt?.id ?? null);
    if (!item) return;
    const kept = seenIds.filter((id) => !seen.includes(id));
    dispatch({ type: "draw", turn, prompt: item, seenIds: [...kept, ...nextSeenIds] });
  };

  return (
    <div className="fp-screen mx-auto flex w-full max-w-md flex-col px-4 pb-safe pt-1">
      {prompt ? (
        <CardScreen
          key={prompt.id}
          avatar={<SeatAvatar seat={active} size={64} />}
          prompt={prompt}
          position={
            prompt.id.startsWith("custom-")
              ? "tự viết"
              : `${seenOf(prompt.type).length} / ${poolOf(prompt.type).length}`
          }
          reshuffled={false}
          flipped={stage.flipped}
          onFlip={
            mine ? () => dispatch({ type: "flip", turn, flipped: !stage.flipped }) : undefined
          }
          onRedraw={mine ? () => draw(prompt.type) : undefined}
          doneLabel={mine ? `Xong, đến lượt ${other}` : "Duyệt, đến lượt mình"}
          onDone={() => dispatch({ type: "passTurn", turn })}
        />
      ) : (
        <div className="fp-fade flex flex-1 flex-col">
          <div className="flex flex-1 flex-col items-center justify-center py-5 text-center">
            <div key={turn} className="fp-stamp relative">
              <span className="fp-halo absolute inset-0 rounded-full bg-accent-line" />
              <SeatAvatar seat={active} size={140} />
            </div>
            <Eyebrow lines className="mt-8">
              Lượt {turn}
            </Eyebrow>
            <h2 className="mt-2.5 max-w-full break-words text-[32px] leading-tight text-ink">
              Đến lượt <span className="text-accent">{mine ? "bạn" : names[active]}</span>
            </h2>
            {mine ? null : (
              <p className="mt-3 max-w-[290px] text-[15px] leading-relaxed text-muted">
                Đang chọn Thật hay Thách. Hoặc bạn viết luôn một thẻ cho {names[active]}.
              </p>
            )}
          </div>
          {mine ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <ChoiceButton
                  type="truth"
                  disabled={false}
                  onClick={() => draw("truth")}
                  className="border-black/20 bg-match text-white"
                />
                <ChoiceButton
                  type="dare"
                  disabled={false}
                  onClick={() => draw("dare")}
                  className="border-accent-line bg-paper text-accent"
                />
              </div>
              <div className="mt-1.5 flex justify-center">
                <QuietButton
                  icon={<Dices />}
                  onClick={() => draw(Math.random() < 0.5 ? "truth" : "dare")}
                >
                  Rút ngẫu nhiên
                </QuietButton>
              </div>
            </>
          ) : (
            <BigButton tone="secondary" onClick={() => setWriting(true)}>
              <PenLine className="h-4.5 w-4.5" strokeWidth={2.2} />
              <span className="min-w-0 break-words">Viết thẻ cho {names[active]}</span>
            </BigButton>
          )}
        </div>
      )}

      {writing && !mine && !prompt ? (
        <BottomSheet
          title={`Viết thẻ cho ${names[active]}`}
          note="Gửi là hiện ngay trên cả hai máy. Thoát ra là tự xóa."
          onClose={() => setWriting(false)}
        >
          <CustomCardForm
            onSubmit={(type, text) => {
              dispatch({ type: "draw", turn, prompt: customPrompt(mode, type, text), seenIds });
              setWriting(false);
            }}
          />
        </BottomSheet>
      ) : null}
    </div>
  );
}
