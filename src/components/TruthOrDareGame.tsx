import {
  ArrowRight,
  Coffee,
  Dices,
  Flame,
  MessageCircle,
  PartyPopper,
  Plus,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Undo2,
  UserPlus,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { TRUTH_OR_DARE_PROMPTS } from "../data/truthOrDare.ts";
import { PASTEL } from "../lib/pastels.ts";
import { drawWithoutRepeat } from "../lib/deckUtils.ts";
import { ART } from "../lib/playAssets.ts";
import type { TodMode, TodPrompt, TodType } from "../types/play.ts";
import { GameArt } from "./GameArt.tsx";
import { PairButton } from "./PairButton.tsx";
import { BigButton, BottomSheet, CardStack, Eyebrow, Segmented, VibeRow } from "./ui.tsx";

type Stage =
  | { kind: "setup" }
  | { kind: "turn" }
  | { kind: "card"; prompt: TodPrompt; reshuffled: boolean; flipped: boolean };

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;
const SPIN_TICKS = 12;

const MODES: {
  id: TodMode;
  title: string;
  subtitle: string;
  tag?: string;
  tint: string;
  deep: string;
  icon: ReactNode;
}[] = [
  {
    id: "spicy",
    title: "Táo bạo",
    subtitle: "Cho hai người muốn gần nhau hơn",
    tag: "18+",
    ...PASTEL.rose,
    icon: <Flame />,
  },
  {
    id: "party",
    title: "Tiệc đêm",
    subtitle: "Cả hội cùng quậy, càng đông càng vui",
    ...PASTEL.lilac,
    icon: <PartyPopper />,
  },
  {
    id: "chill",
    title: "Chill",
    subtitle: "Nhẹ nhàng, ai chơi cũng được",
    ...PASTEL.mint,
    icon: <Coffee />,
  },
];

const PLAYER_LOOK = [
  PASTEL.rose,
  PASTEL.sky,
  PASTEL.mint,
  PASTEL.sand,
  PASTEL.lilac,
  PASTEL.peach,
];

const TYPE_LOOK: Record<TodType, { label: string; icon: ReactNode }> = {
  truth: { label: "Thật", icon: <MessageCircle /> },
  dare: { label: "Thách", icon: <Zap /> },
};

const bucketOf = (mode: TodMode, type: TodType) => `${mode}:${type}`;

export const customPrompt = (mode: TodMode, type: TodType, text: string): TodPrompt => ({
  id: `custom-${Date.now()}`,
  mode,
  type,
  text,
  liteAlternative: "Uống 1 ngụm để bỏ qua thử thách này.",
});

const nameOf = (players: string[], i: number) => players[i].trim() || `Người ${i + 1}`;

function PlayerCircle({
  players,
  index,
  className,
}: {
  players: string[];
  index: number;
  className: string;
}) {
  const { tint, deep } = PLAYER_LOOK[index % PLAYER_LOOK.length];
  const [first] = players[index].trim().normalize("NFC");
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: tint, color: deep }}
      className={`flex shrink-0 items-center justify-center rounded-full font-serif font-bold leading-none ${className}`}
    >
      {first?.toLocaleUpperCase("vi") ?? index + 1}
    </span>
  );
}

export function TruthOrDareGame({ onPair }: { onPair: () => void }) {
  const [stage, setStage] = useState<Stage>({ kind: "setup" });
  // Blank names show as "Người 1", "Người 2".
  const [players, setPlayers] = useState<string[]>(["", ""]);
  const [mode, setMode] = useState<TodMode>("spicy");
  const [active, setActive] = useState(0);
  const [turn, setTurn] = useState(1);
  const [seenByBucket, setSeenByBucket] = useState<Record<string, string[]>>({});
  const [customPrompts, setCustomPrompts] = useState<TodPrompt[]>([]);
  const [addingCard, setAddingCard] = useState(false);

  const poolOf = (type: TodType) =>
    [...TRUTH_OR_DARE_PROMPTS, ...customPrompts].filter((p) => p.mode === mode && p.type === type);

  const go = (next: Stage) => {
    setStage(next);
    window.scrollTo({ top: 0 });
  };

  const removePlayer = (idx: number) => {
    setPlayers(players.filter((_, i) => i !== idx));
    setActive(idx < active ? active - 1 : active % (players.length - 1));
  };

  const startTurn = (player: number) => {
    setActive(player);
    setTurn((t) => t + 1);
    go({ kind: "turn" });
  };

  const draw = (type: TodType) => {
    const bucket = bucketOf(mode, type);
    const { item, nextSeenIds, reshuffled } = drawWithoutRepeat(
      poolOf(type),
      seenByBucket[bucket] ?? [],
      stage.kind === "card" ? stage.prompt.id : null
    );
    if (!item) return;
    setSeenByBucket((prev) => ({ ...prev, [bucket]: nextSeenIds }));
    go({ kind: "card", prompt: item, reshuffled, flipped: false });
  };

  const addCustomCard = (type: TodType, text: string) => {
    const prompt = customPrompt(mode, type, text);
    const bucket = bucketOf(mode, type);
    setCustomPrompts((prev) => [prompt, ...prev]);
    setSeenByBucket((prev) => ({ ...prev, [bucket]: [...(prev[bucket] ?? []), prompt.id] }));
    setAddingCard(false);
    go({ kind: "card", prompt, reshuffled: false, flipped: false });
  };

  if (stage.kind === "setup") {
    return (
      <Setup
        players={players}
        mode={mode}
        onRename={(idx, name) => setPlayers(players.map((p, i) => (i === idx ? name : p)))}
        onAdd={() => setPlayers([...players, ""])}
        onRemove={removePlayer}
        onMode={setMode}
        onStart={() => go({ kind: "turn" })}
        onPair={onPair}
      />
    );
  }

  const next = (active + 1) % players.length;
  return (
    <div className="mx-auto flex fp-screen w-full max-w-md flex-col px-4 pb-safe pt-1">
      <div className="flex justify-center gap-2">
        <TopPill
          icon={<SlidersHorizontal />}
          aria-label="Tùy chỉnh người chơi và mức chơi"
          onClick={() => go({ kind: "setup" })}
        >
          Tùy chỉnh
        </TopPill>
        <TopPill icon={<Plus />} onClick={() => setAddingCard(true)}>
          Thêm thẻ
        </TopPill>
      </div>

      {stage.kind === "turn" ? (
        <TurnScreen
          players={players}
          active={active}
          turn={turn}
          onFace={setActive}
          onSpun={startTurn}
          onDraw={draw}
        />
      ) : (
        <CardScreen
          key={stage.prompt.id}
          avatar={
            <PlayerCircle
              players={players}
              index={active}
              className="h-16 w-16 border-[3px] border-white text-[28px] shadow-[0_8px_20px_-6px_rgba(74,24,38,0.25)]"
            />
          }
          prompt={stage.prompt}
          position={`${seenByBucket[bucketOf(mode, stage.prompt.type)]?.length ?? 1} / ${
            poolOf(stage.prompt.type).length
          }`}
          reshuffled={stage.reshuffled}
          flipped={stage.flipped}
          onFlip={() => setStage({ ...stage, flipped: !stage.flipped })}
          onRedraw={() => draw(stage.prompt.type)}
          doneLabel={`Xong, đưa máy cho ${nameOf(players, next)}`}
          onDone={() => startTurn(next)}
        />
      )}

      {addingCard ? (
        <BottomSheet
          title="Tự thêm thẻ"
          note="Chỉ giữ trên máy này trong lúc chơi, thoát ra là tự xóa."
          onClose={() => setAddingCard(false)}
        >
          <CustomCardForm onSubmit={addCustomCard} />
        </BottomSheet>
      ) : null}
    </div>
  );
}

function TopPill({
  icon,
  children,
  ...rest
}: {
  icon: ReactNode;
  children: ReactNode;
  onClick: () => void;
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      className="fp-pressable inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-hairline bg-paper px-4 text-[13px] font-bold text-ink shadow-row [&>svg]:h-4 [&>svg]:w-4 [&>svg]:text-accent"
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

export function QuietButton({
  icon,
  children,
  ...rest
}: {
  icon: ReactNode;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="fp-pressable inline-flex min-h-11 cursor-pointer items-center gap-1.5 px-2 text-[13px] font-bold text-muted disabled:cursor-default disabled:opacity-40 [&>svg]:h-4 [&>svg]:w-4"
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

function Setup({
  players,
  mode,
  onRename,
  onAdd,
  onRemove,
  onMode,
  onStart,
  onPair,
}: {
  players: string[];
  mode: TodMode;
  onRename: (idx: number, name: string) => void;
  onAdd: () => void;
  onRemove: (idx: number) => void;
  onMode: (mode: TodMode) => void;
  onStart: () => void;
  onPair: () => void;
}) {
  const [justAdded, setJustAdded] = useState<number | null>(null);

  return (
    <div className="mx-auto flex fp-screen w-full max-w-md flex-col px-4 pb-safe pt-3">
      <div className="fp-slide-in flex-1">
        <div className="flex items-end justify-between gap-3 px-1">
          <h2 className="pb-3 text-[28px] leading-tight text-ink">Tối nay có ai?</h2>
          <GameArt art={ART.truthOrDare.hero} className="h-20 w-auto shrink-0" eager />
        </div>

        <ul className="fp-card divide-y divide-hairline rounded-[22px] px-4">
          {players.map((name, i) => (
            <li key={i} className="flex min-h-16 items-center gap-3.5">
              <PlayerCircle players={players} index={i} className="h-10 w-10 text-lg" />
              <input
                type="text"
                value={name}
                autoFocus={i === justAdded}
                onChange={(e) => onRename(i, e.target.value)}
                maxLength={18}
                placeholder={`Người ${i + 1}`}
                aria-label={`Tên người chơi ${i + 1}`}
                autoComplete="off"
                enterKeyHint="done"
                className="min-h-11 min-w-0 flex-1 bg-transparent font-serif text-[19px] font-bold text-ink placeholder:text-muted/70 focus:outline-none"
              />
              {players.length > MIN_PLAYERS ? (
                <button
                  type="button"
                  aria-label={`Xóa ${nameOf(players, i)}`}
                  onClick={() => onRemove(i)}
                  className="fp-pressable -mr-2.5 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted"
                >
                  <X className="h-4.5 w-4.5" strokeWidth={2.2} />
                </button>
              ) : null}
            </li>
          ))}
          {players.length < MAX_PLAYERS ? (
            <li>
              <button
                type="button"
                onClick={() => {
                  setJustAdded(players.length);
                  onAdd();
                }}
                className="fp-pressable flex min-h-14 w-full cursor-pointer items-center gap-3.5 text-left text-sm font-bold text-accent"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft">
                  <UserPlus className="h-4.5 w-4.5" strokeWidth={2.2} />
                </span>
                Thêm người chơi
              </button>
            </li>
          ) : null}
        </ul>
        {players.length === 2 ? <PairButton onClick={onPair} className="mt-3" /> : null}

        <h2 className="mb-3 mt-7 px-1 text-[22px] leading-tight text-ink">Chơi mức nào?</h2>
        <div role="radiogroup" aria-label="Mức chơi" className="space-y-2.5">
          {MODES.map(({ id, ...look }) => (
            <VibeRow key={id} {...look} picked={mode === id} onPick={() => onMode(id)} />
          ))}
        </div>
      </div>

      <div className="pt-6">
        <BigButton onClick={onStart}>Vào chơi</BigButton>
      </div>
    </div>
  );
}

function TurnScreen({
  players,
  active,
  turn,
  onFace,
  onSpun,
  onDraw,
}: {
  players: string[];
  active: number;
  turn: number;
  /** Puts a player on the big circle without starting a new turn. */
  onFace: (player: number) => void;
  onSpun: (player: number) => void;
  onDraw: (type: TodType) => void;
}) {
  const [tick, setTick] = useState<number | null>(null);
  const spinning = tick !== null;

  useEffect(() => {
    if (tick === null) return;
    const timer = setTimeout(() => {
      if (tick < SPIN_TICKS) {
        onFace((active + 1) % players.length);
        setTick(tick + 1);
      } else {
        setTick(null);
        onSpun(Math.floor(Math.random() * players.length));
      }
    }, 60 + tick * 9);
    return () => clearTimeout(timer);
  }, [tick]);

  const spin = () => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTick(still ? SPIN_TICKS : 0);
  };

  return (
    <div className="fp-fade flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center py-5 text-center">
        <div key={turn} className="fp-stamp relative">
          <span className="fp-halo absolute inset-0 rounded-full bg-accent-line" />
          <PlayerCircle
            players={players}
            index={active}
            className="relative h-[148px] w-[148px] border-[5px] border-white text-[68px] shadow-[0_8px_20px_-6px_rgba(74,24,38,0.3)] [@media(max-height:640px)]:h-[104px] [@media(max-height:640px)]:w-[104px] [@media(max-height:640px)]:text-[48px]"
          />
        </div>
        <Eyebrow lines className="mt-7 [@media(max-height:640px)]:mt-5">
          {spinning ? "Đang quay" : `Lượt ${turn}`}
        </Eyebrow>
        <h2 className="mt-2.5 max-w-full break-words text-[32px] leading-tight text-ink">
          Đến lượt <span className="text-accent">{nameOf(players, active)}</span>
        </h2>

        <div role="group" aria-label="Chọn người chơi" className="mt-3 flex flex-wrap justify-center">
          {players.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Chuyển lượt cho ${nameOf(players, i)}`}
              aria-pressed={i === active}
              disabled={spinning}
              onClick={() => onFace(i)}
              className="fp-pressable flex h-11 w-11 cursor-pointer items-center justify-center rounded-full disabled:cursor-default"
            >
              <PlayerCircle
                players={players}
                index={i}
                className={`h-8 w-8 text-sm transition-shadow ${
                  i === active ? "ring-2 ring-accent ring-offset-2 ring-offset-page" : ""
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <ChoiceButton
          type="truth"
          disabled={spinning}
          onClick={() => onDraw("truth")}
          className="border-black/20 bg-match text-white"
        />
        <ChoiceButton
          type="dare"
          disabled={spinning}
          onClick={() => onDraw("dare")}
          className="border-accent-line bg-paper text-accent"
        />
      </div>
      <div className="mt-1.5 flex justify-center gap-4">
        <QuietButton
          icon={<Dices />}
          disabled={spinning}
          onClick={() => onDraw(Math.random() < 0.5 ? "truth" : "dare")}
        >
          Rút ngẫu nhiên
        </QuietButton>
        <QuietButton icon={<Users />} disabled={spinning} onClick={spin}>
          Quay tên
        </QuietButton>
      </div>
    </div>
  );
}

export function ChoiceButton({
  type,
  className,
  ...rest
}: {
  type: TodType;
  className: string;
  disabled: boolean;
  onClick: () => void;
}) {
  const { label, icon } = TYPE_LOOK[type];
  return (
    <button
      type="button"
      className={`fp-pressable flex min-h-[116px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[22px] border-b-[6px] text-[17px] font-bold shadow-card disabled:cursor-default disabled:opacity-60 [&>svg]:h-9 [&>svg]:w-9 [@media(max-height:640px)]:min-h-[96px] ${className}`}
      {...rest}
    >
      {icon}
      {label}
    </button>
  );
}

export function CardScreen({
  avatar,
  prompt,
  position,
  reshuffled,
  flipped,
  onFlip,
  onRedraw,
  doneLabel,
  onDone,
}: {
  /** Whose turn it is, on top of the card. */
  avatar: ReactNode;
  prompt: TodPrompt;
  position: string;
  reshuffled: boolean;
  flipped: boolean;
  /** Left out on the other person's phone: only the person playing may soften or swap a card. */
  onFlip?: () => void;
  onRedraw?: () => void;
  doneLabel: string;
  onDone: () => void;
}) {
  const { label, icon } = TYPE_LOOK[prompt.type];
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-center pb-5 pt-4">
        <div className="relative pt-8">
          <CardStack>
            <div className="fp-perspective fp-card-deal">
              <div className={`fp-preserve-3d grid ${flipped ? "fp-rotate-y-180" : ""}`}>
                <CardFace
                  hidden={flipped}
                  icon={icon}
                  eyebrow={`${label}, lá ${position}`}
                  className="fp-card fp-blush"
                >
                  {reshuffled ? (
                    <p className="mb-4 rounded-full border border-match-line bg-match-soft px-4 py-2 font-sans text-[13px] font-bold leading-snug text-match">
                      Hết vòng thẻ rồi, vừa xào lại bộ mới
                    </p>
                  ) : null}
                  {prompt.text}
                </CardFace>
                <CardFace
                  hidden={!flipped}
                  icon={<Shield />}
                  eyebrow="Bản nhẹ hoặc phạt uống"
                  className="fp-rotate-y-180 border border-match-line bg-match-soft shadow-card"
                >
                  {prompt.liteAlternative}
                </CardFace>
              </div>
            </div>
          </CardStack>
          <div className="absolute left-1/2 top-0 -translate-x-1/2">{avatar}</div>
        </div>

        <div className="mt-6 flex justify-center gap-4">
          {onFlip ? (
            <QuietButton icon={flipped ? <Undo2 /> : <Shield />} onClick={onFlip}>
              {flipped ? "Lật lại thẻ gốc" : "Lật bản nhẹ"}
            </QuietButton>
          ) : null}
          {onRedraw ? (
            <QuietButton icon={<RefreshCw />} onClick={onRedraw}>
              Đổi thẻ khác
            </QuietButton>
          ) : null}
        </div>
      </div>

      <BigButton onClick={onDone}>
        <span className="min-w-0 break-words">{doneLabel}</span>
        <ArrowRight className="h-4.5 w-4.5 shrink-0" strokeWidth={2.4} />
      </BigButton>
    </div>
  );
}

function CardFace({
  hidden,
  icon,
  eyebrow,
  children,
  className,
}: {
  hidden: boolean;
  icon: ReactNode;
  eyebrow: string;
  children: ReactNode;
  className: string;
}) {
  return (
    <div
      aria-hidden={hidden}
      className={`fp-backface-hidden relative col-start-1 row-start-1 flex min-h-[290px] flex-col overflow-hidden rounded-[26px] px-6 pb-8 pt-12 text-center [@media(max-height:640px)]:min-h-[230px] ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-6 -right-5 text-accent/6 [&>svg]:h-36 [&>svg]:w-36"
      >
        {icon}
      </span>
      <Eyebrow className="relative">{eyebrow}</Eyebrow>
      <div className="relative flex flex-1 flex-col items-center justify-center text-balance pt-3 font-serif text-[22px] font-bold leading-[1.4] text-ink">
        {children}
      </div>
    </div>
  );
}

export function CustomCardForm({ onSubmit }: { onSubmit: (type: TodType, text: string) => void }) {
  const [type, setType] = useState<TodType>("dare");
  const [text, setText] = useState("");
  const trimmed = text.trim();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (trimmed) onSubmit(type, trimmed);
      }}
    >
      <Segmented
        label="Loại thẻ"
        value={type}
        onChange={setType}
        options={[
          { value: "truth", label: "Thẻ Thật" },
          { value: "dare", label: "Thẻ Thách" },
        ]}
      />
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        maxLength={180}
        aria-label="Nội dung thẻ"
        placeholder={
          type === "truth" ? "Câu bạn luôn muốn hỏi" : "Thử thách của riêng tối nay"
        }
        className="mt-3 block w-full resize-none rounded-[20px] border border-hairline bg-paper p-4 text-base leading-relaxed text-ink shadow-row placeholder:text-muted/70 focus:border-accent focus:outline-none"
      />
      <BigButton type="submit" disabled={!trimmed} className="mb-2 mt-4">
        Thêm và rút ngay
      </BigButton>
    </form>
  );
}
