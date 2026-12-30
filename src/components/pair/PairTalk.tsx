import { DEEP_TALK_CARDS, DEEP_TALK_DECKS } from "../../data/deepTalkDecks.ts";
import { lookUp, type PairStage } from "../../lib/pairGame.ts";
import type { Seat } from "../../lib/quizEngine.ts";
import { DeckDone, PlayDeck, useSavedCards } from "../DeepTalkGame.tsx";
import { SeatAvatar } from "../ui.tsx";
import { deal } from "./PairMenu.tsx";
import { OutdatedNotice } from "./PairNotice.tsx";
import type { PairScreenProps } from "./PairView.tsx";

/** The same card on both screens. The two take turns telling first. */
export function PairTalk({
  state,
  stage,
  seat,
  names,
  dispatch,
}: PairScreenProps & { stage: PairStage & { kind: "talk" } }) {
  const saved = useSavedCards();
  const cards = lookUp(DEEP_TALK_CARDS, stage.cardIds);
  if (!cards) return <OutdatedNotice />;

  const { index } = stage;
  const first = (index % 2) as Seat;
  const menu = () => dispatch({ type: "menu" });

  return (
    <>
      {index < cards.length ? (
        <PlayDeck
          cards={cards}
          index={index}
          saved={saved}
          teller={
            <div className="mb-4 flex items-center justify-center gap-2.5 text-[15px] font-bold text-ink">
              <SeatAvatar seat={first} size={36} />
              <span className="min-w-0 truncate">
                {first === seat ? "Bạn kể trước" : `${names[first]} kể trước`}
              </span>
            </div>
          }
          onNext={() => dispatch({ type: "nextCard", from: index })}
          onBack={menu}
        />
      ) : (
        <DeckDone
          title={DEEP_TALK_DECKS.find((d) => d.id === state.choice.deckId)?.title ?? "này"}
          savedButton={saved.button}
          onReplay={() => dispatch({ type: "begin", stage: deal(state.choice) })}
          onBack={menu}
        />
      )}
      {saved.sheet}
    </>
  );
}
