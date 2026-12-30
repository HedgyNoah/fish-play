import { RotateCcw, Undo2 } from "lucide-react";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  applyChessMove,
  createInitialChessState,
  findKing,
  getChessStatus,
  getLegalMovesForSquare,
  type ChessMove,
  type ChessPiece,
  type ChessState,
  type PieceColor,
  type PieceType,
  type SquareCoord,
} from "../lib/chessEngine.ts";
import { ART, chessPieceArt } from "../lib/playAssets.ts";
import { playMatchChime, playTone } from "../lib/sound.ts";
import { GameArt } from "./GameArt.tsx";
import { BigButton, SeatAvatar, Segmented } from "./ui.tsx";

const PIECE_NAMES: Record<PieceType, string> = {
  k: "Vua",
  q: "Hậu",
  r: "Xe",
  b: "Tượng",
  n: "Mã",
  p: "Tốt",
};

const PLAYERS = {
  w: { seat: 0, name: "Trắng", text: "text-accent" },
  b: { seat: 1, name: "Đen", text: "text-team-blue" },
} as const;

const FLIP_OPTIONS = [
  { value: "on", label: "Bật" },
  { value: "off", label: "Tắt" },
] as const;

const PROMOTION_OPTIONS: { type: Exclude<PieceType, "p" | "k">; label: string }[] = [
  { type: "q", label: "Hậu" },
  { type: "r", label: "Xe" },
  { type: "b", label: "Tượng" },
  { type: "n", label: "Mã" },
];

function PieceImg({ piece, className }: { piece: ChessPiece; className?: string }) {
  return (
    <GameArt
      art={chessPieceArt(piece.color, piece.type)}
      alt={`${PIECE_NAMES[piece.type]} ${piece.color === "w" ? "trắng" : "đen"}`}
      className={className}
      eager
    />
  );
}

function PlayerBadge({ color, active }: { color: PieceColor; active: boolean }) {
  return (
    <span
      className={`relative shrink-0 transition-opacity duration-300 ${active ? "" : "opacity-45"}`}
    >
      <SeatAvatar seat={PLAYERS[color].seat} size={50} />
      <GameArt
        art={chessPieceArt(color, "k")}
        className="absolute -bottom-1 -right-1.5 h-7 w-auto"
        eager
      />
    </span>
  );
}

function CapturedRow({ pieces, color }: { pieces: PieceType[]; color: PieceColor }) {
  return (
    <div className="flex h-6 items-center gap-0.5 overflow-hidden px-1">
      {pieces.map((type, i) => (
        <PieceImg key={`${type}-${i}`} piece={{ type, color }} className="h-5 w-auto" />
      ))}
    </div>
  );
}

export function ChessGame() {
  const [state, setState] = useState<ChessState>(() => createInitialChessState());
  const [history, setHistory] = useState<ChessState[]>([]);
  const [selected, setSelected] = useState<SquareCoord | null>(null);
  const [autoFlip, setAutoFlip] = useState(false);
  const [pendingPromotion, setPendingPromotion] = useState<ChessMove | null>(null);

  const status = useMemo(() => getChessStatus(state), [state]);
  const checkedKing = useMemo(
    () =>
      status === "check" || status === "checkmate"
        ? findKing(state.board, state.turn)
        : null,
    [state.board, state.turn, status]
  );

  const legalMoves = useMemo(() => {
    if (!selected || status === "checkmate" || status === "stalemate") return [];
    return getLegalMovesForSquare(state, selected.r, selected.c);
  }, [selected, state, status]);

  const legalTargets = useMemo(() => {
    const map = new Map<string, ChessMove>();
    for (const m of legalMoves) {
      map.set(`${m.to.r},${m.to.c}`, m);
    }
    return map;
  }, [legalMoves]);

  const commitMove = (move: ChessMove) => {
    const next = applyChessMove(state, move);
    setHistory((prev) => [...prev, state]);
    setState(next);
    setSelected(null);
    setPendingPromotion(null);

    const nextStatus = getChessStatus(next);
    if (nextStatus === "checkmate") {
      playMatchChime();
    } else if (nextStatus === "check") {
      playTone(680, 90, "triangle", 0.09);
    } else {
      playTone(440, 45, "sine", 0.05);
    }
  };

  const handleSquareTap = (r: number, c: number) => {
    if (status === "checkmate" || status === "stalemate") return;

    const move = legalTargets.get(`${r},${c}`);
    if (move) {
      if (move.promotion) {
        setPendingPromotion(move);
      } else {
        commitMove(move);
      }
      return;
    }

    const piece = state.board[r][c];
    if (piece && piece.color === state.turn) {
      if (selected && selected.r === r && selected.c === c) {
        setSelected(null);
      } else {
        setSelected({ r, c });
      }
      return;
    }

    setSelected(null);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setState(prev);
    setHistory((h) => h.slice(0, -1));
    setSelected(null);
    setPendingPromotion(null);
  };

  const handleReset = () => {
    setState(createInitialChessState());
    setHistory([]);
    setSelected(null);
    setPendingPromotion(null);
  };

  const isFlipped = autoFlip && state.turn === "b";
  const rows = isFlipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = isFlipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  const mover = PLAYERS[state.turn];
  const other = PLAYERS[state.turn === "w" ? "b" : "w"];
  const finished = status === "checkmate" || status === "stalemate";
  const activeColor =
    status === "checkmate" ? (state.turn === "w" ? "b" : "w") : status === "stalemate" ? null : state.turn;

  return (
    <div className="mx-auto flex fp-screen w-full max-w-md flex-col px-3 pb-safe pt-1">
      <div className="flex items-center justify-between gap-2 px-1">
        <PlayerBadge color="w" active={activeColor === "w"} />
        <div aria-live="polite" className="min-w-0 text-center">
          <h2 className="whitespace-nowrap text-[clamp(20px,6.4vw,25px)] leading-tight text-ink">
            {status === "checkmate" ? (
              <>
                <span className={other.text}>{other.name}</span> thắng!
              </>
            ) : status === "stalemate" ? (
              "Hòa cờ rồi!"
            ) : status === "check" ? (
              <>
                <span className={mover.text}>{mover.name}</span> bị chiếu!
              </>
            ) : (
              <>
                Lượt bên <span className={mover.text}>{mover.name}</span>
              </>
            )}
          </h2>
          {status === "check" ? (
            <p className="fp-fade text-[13px] text-muted">Đến lượt {mover.name}, cứu Vua nhé.</p>
          ) : null}
        </div>
        <PlayerBadge color="b" active={activeColor === "b"} />
      </div>

      <div className="flex-1 pb-3 pt-3">
        <div className="mx-auto w-full max-w-[400px]">
          <CapturedRow pieces={state.capturedByBlack} color="w" />
          <div className="my-1 select-none rounded-[22px] border border-hairline bg-paper p-1.5 shadow-card">
            <div className="grid grid-cols-8 overflow-hidden rounded-[16px]">
              {rows.map((r) =>
                cols.map((c) => {
                  const piece = state.board[r][c];
                  const isSelected = selected?.r === r && selected?.c === c;
                  const isLegalTarget = legalTargets.has(`${r},${c}`);
                  const isLastSquare =
                    (state.lastMove?.from.r === r && state.lastMove?.from.c === c) ||
                    (state.lastMove?.to.r === r && state.lastMove?.to.c === c);
                  const isKingInCheck = checkedKing?.r === r && checkedKing?.c === c;

                  const tint = isKingInCheck
                    ? "bg-accent/70"
                    : isSelected
                      ? "bg-paper/60 ring-[3px] ring-inset ring-accent"
                      : isLastSquare
                        ? "bg-[#F0C35A]/50"
                        : null;

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => handleSquareTap(r, c)}
                      aria-label={`${"abcdefgh"[c]}${8 - r}${piece ? ` ${PIECE_NAMES[piece.type]} ${piece.color === "w" ? "trắng" : "đen"}` : ""}`}
                      className={`relative flex aspect-square cursor-pointer items-center justify-center ${
                        (r + c) % 2 === 0 ? "bg-sand" : "bg-accent-line"
                      }`}
                    >
                      {tint ? (
                        <span aria-hidden="true" className={`pointer-events-none absolute inset-0 ${tint}`} />
                      ) : null}
                      {piece ? (
                        <PieceImg
                          key={`${r}-${c}-${piece.color}-${piece.type}-${isLastSquare ? "moved" : "idle"}`}
                          piece={piece}
                          className={`relative h-[86%] w-auto ${isLastSquare ? "fp-piece-pop" : ""}`}
                        />
                      ) : null}

                      {isLegalTarget ? (
                        piece ? (
                          <span className="pointer-events-none absolute inset-0.5 rounded-full border-[3px] border-accent" />
                        ) : (
                          <span className="pointer-events-none absolute h-3 w-3 rounded-full bg-accent" />
                        )
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          </div>
          <CapturedRow pieces={state.capturedByWhite} color="b" />
        </div>
      </div>

      {finished ? (
        <section className="fp-rise fp-card fp-blush mb-3 rounded-[26px] p-5 [--delay:350ms]">
          <div className="flex items-center gap-4">
            <GameArt art={ART.chess.hero} className="h-[72px] w-auto shrink-0" eager />
            <div className="min-w-0">
              <h3 className="text-[22px] leading-tight text-ink">
                {status === "checkmate" ? "Chiếu hết!" : "Bất phân thắng bại"}
              </h3>
              <p className="mt-1 text-[14px] leading-snug text-muted">
                {status === "checkmate"
                  ? `Vua bên ${mover.name} hết đường chạy.`
                  : `Bên ${mover.name} không còn nước nào để đi.`}
              </p>
            </div>
          </div>
          <BigButton className="mt-4" onClick={handleReset}>
            Chơi ván mới
          </BigButton>
          <button
            type="button"
            onClick={handleUndo}
            className="fp-pressable mx-auto mt-1 -mb-2 block min-h-11 cursor-pointer px-4 text-[13px] font-bold text-muted"
          >
            Đi lại nước vừa rồi
          </button>
        </section>
      ) : null}

      <div className="flex items-center justify-between gap-3 px-1">
        <span className="text-[13px] font-bold text-ink">Tự xoay bàn theo lượt</span>
        <Segmented
          label="Tự xoay bàn theo lượt"
          value={autoFlip ? "on" : "off"}
          onChange={(v) => setAutoFlip(v === "on")}
          options={FLIP_OPTIONS}
        />
      </div>

      {finished ? null : (
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <BigButton tone="secondary" onClick={handleUndo} disabled={history.length === 0}>
            <Undo2 className="h-4 w-4" strokeWidth={2.4} />
            Đi lại
          </BigButton>
          <BigButton tone="secondary" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" strokeWidth={2.4} />
            Ván mới
          </BigButton>
        </div>
      )}

      {/* In body so it also covers the top bar, which sits above <main>. */}
      {pendingPromotion
        ? createPortal(
            <div className="fp-fade fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="promotion-title"
                className="fp-card fp-blush fp-card-deal w-full max-w-xs rounded-[26px] p-5 pt-6 text-center"
              >
                <h3 id="promotion-title" className="text-[24px] leading-tight text-ink">
                  Phong cấp cho Tốt
                </h3>
                <p className="mt-1.5 text-[14px] text-muted">Bạn muốn đổi thành quân nào?</p>
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  {PROMOTION_OPTIONS.map((opt) => (
                    <button
                      key={opt.type}
                      type="button"
                      onClick={() => commitMove({ ...pendingPromotion, promotion: opt.type })}
                      className="fp-pressable flex min-h-16 cursor-pointer items-center justify-center gap-3 rounded-[18px] border border-hairline bg-paper px-3 py-2 text-[15px] font-bold text-ink shadow-row hover:border-accent"
                    >
                      <GameArt art={chessPieceArt(state.turn, opt.type)} className="h-12 w-auto" eager />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
