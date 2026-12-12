import { useMemo, useState } from "react";
import { RefreshCw, RotateCcw, Undo2 } from "lucide-react";
import {
  applyChessMove,
  createInitialChessState,
  findKing,
  getChessStatus,
  getLegalMovesForSquare,
  type ChessMove,
  type ChessPiece,
  type ChessState,
  type PieceType,
  type SquareCoord,
} from "../lib/chessEngine.ts";
import { ART, chessPieceArt } from "../lib/playAssets.ts";
import { playMatchChime, playTone } from "../lib/sound.ts";
import { GameArt } from "./GameArt.tsx";

const PIECE_NAMES: Record<PieceType, string> = {
  k: "Vua",
  q: "Hậu",
  r: "Xe",
  b: "Tượng",
  n: "Mã",
  p: "Tốt",
};

// Playable 8×8 area inside the pack board image (1017×1024 px, frame excluded).
const BOARD_INSET = {
  left: `${(44 / 1017) * 100}%`,
  top: `${(44 / 1024) * 100}%`,
  width: `${(929 / 1017) * 100}%`,
  height: `${(929 / 1024) * 100}%`,
};

// Order matches the four slots of the pack "Phong cấp" strip: Hậu, Xe, Tượng, Mã.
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

  return (
    <div className="mx-auto w-full max-w-md px-3 pt-3 pb-safe flex flex-col min-h-[calc(100dvh-60px)]">
      {/* Turn & Auto-flip Bar */}
      <div className="flex items-center justify-between gap-2 px-1 mb-2.5">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block w-3 h-3 rounded-full border ${
              state.turn === "w"
                ? "bg-[#34283E] border-[#4A2A1E]"
                : "bg-[#FFF1DC] border-[#E9772F]"
            }`}
          />
          {status === "check" || status === "checkmate" || status === "stalemate" ? (
            <GameArt
              art={
                status === "check"
                  ? ART.chess.check
                  : status === "checkmate"
                    ? ART.chess.mate
                    : ART.chess.draw
              }
              className="h-7 w-auto"
              eager
            />
          ) : null}
          <span className="text-xs font-semibold text-[#34283E]">
            {status === "checkmate"
              ? `Bên ${state.turn === "w" ? "Đen" : "Trắng"} thắng`
              : status === "stalemate"
                ? "Hết nước đi"
                : status === "check"
                  ? `Lượt bên ${state.turn === "w" ? "Trắng" : "Đen"}`
                  : `Lượt bên ${state.turn === "w" ? "Trắng" : "Đen"}`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setAutoFlip((v) => !v)}
          className={`fp-pressable shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer ${
            autoFlip
              ? "border-[#E9772F]/60 bg-[#F98B3E]/16 text-[#C4581F]"
              : "border-[#4A2A1E]/24 bg-[#FFF1DC] text-[#8A7682]"
          }`}
        >
          <RefreshCw className="w-3 h-3" />
          Xoay bàn
        </button>
      </div>

      {/* Captured by Black */}
      <div className="px-1 h-6 flex items-center gap-0.5 overflow-hidden">
        {state.capturedByBlack.map((t, i) => (
          <PieceImg key={`cb-${t}-${i}`} piece={{ type: t, color: "w" }} className="h-5 w-auto" />
        ))}
      </div>

      {/* Chessboard */}
      <div className="flex-1 flex items-center justify-center my-1">
        <div className="relative w-full aspect-[1017/1024] max-w-[400px] select-none">
          <GameArt art={ART.chess.board} className="absolute inset-0 w-full h-full" eager />
          <div className="absolute grid grid-cols-8 grid-rows-8" style={BOARD_INSET}>
          {rows.map((r) =>
            cols.map((c) => {
              const piece = state.board[r][c];
              const isSelected = selected?.r === r && selected?.c === c;
              const isLegalTarget = legalTargets.has(`${r},${c}`);
              const isLastSquare =
                (state.lastMove?.from.r === r && state.lastMove?.from.c === c) ||
                (state.lastMove?.to.r === r && state.lastMove?.to.c === c);
              const isKingInCheck =
                checkedKing?.r === r && checkedKing?.c === c;

              // Squares are drawn by the board art; only state tints go on top.
              let bgClass = "";
              if (isLastSquare) {
                bgClass = "bg-[#F0C35A]/45";
              }
              if (isSelected) {
                bgClass = "bg-[#F98B3E]/60";
              }
              if (isKingInCheck) {
                bgClass = "bg-[#DC2626]/60";
              }

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleSquareTap(r, c)}
                  aria-label={`${"abcdefgh"[c]}${8 - r}${piece ? ` ${PIECE_NAMES[piece.type]} ${piece.color === "w" ? "trắng" : "đen"}` : ""}`}
                  className={`relative flex items-center justify-center cursor-pointer transition-colors ${bgClass}`}
                >
                  {piece ? (
                    <PieceImg
                      key={`${r}-${c}-${piece.color}-${piece.type}-${isLastSquare ? "moved" : "idle"}`}
                      piece={piece}
                      className={`h-[86%] w-auto ${isLastSquare ? "fp-piece-pop" : ""}`}
                    />
                  ) : null}

                  {isLegalTarget ? (
                    piece ? (
                      <span className="absolute inset-1 rounded-full border-[3px] border-[#E9772F]/90 pointer-events-none" />
                    ) : (
                      <span className="w-3 h-3 rounded-full bg-[#FFFDF7]/40 pointer-events-none" />
                    )
                  ) : null}
                </button>
              );
            })
          )}
          </div>
        </div>
      </div>

      {/* Captured by White */}
      <div className="px-1 h-6 flex items-center gap-0.5 overflow-hidden">
        {state.capturedByWhite.map((t, i) => (
          <PieceImg key={`cw-${t}-${i}`} piece={{ type: t, color: "b" }} className="h-5 w-auto" />
        ))}
      </div>

      {/* Checkmate / Stalemate banner */}
      {status === "checkmate" || status === "stalemate" ? (
        <div className="mt-2 fp-card fp-card-glow fp-card-enter rounded-2xl p-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#34283E]">
            <GameArt
              art={status === "checkmate" ? ART.chess.hero : ART.chess.draw}
              className={status === "checkmate" ? "h-10 w-auto -my-1" : "h-7 w-auto"}
              eager
            />
            <span>
              {status === "checkmate"
                ? `Bên ${state.turn === "w" ? "Đen" : "Trắng"} chiến thắng!`
                : "Ván cờ hòa!"}
            </span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="fp-pressable rounded-xl fp-btn-primary bg-[#F98B3E] px-3 py-1.5 text-xs font-bold text-[#34283E] cursor-pointer"
          >
            Chơi ván mới
          </button>
        </div>
      ) : null}

      {/* Bottom Controls */}
      <div className="mt-2.5 grid grid-cols-2 gap-2.5 px-1">
        <button
          type="button"
          onClick={handleUndo}
          disabled={history.length === 0}
          className="fp-pressable rounded-2xl border border-[#4A2A1E]/24 bg-[#FFF1DC] disabled:opacity-40 py-3 text-xs font-semibold text-[#34283E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Undo2 className="w-3.5 h-3.5" />
          Đi lại
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="fp-pressable rounded-2xl border border-[#4A2A1E]/24 bg-[#FFF1DC] py-3 text-xs font-semibold text-[#34283E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#C4581F]" />
          Ván mới
        </button>
      </div>

      {/* Pawn Promotion Picker Modal */}
      {pendingPromotion ? (
        <div className="fixed inset-0 z-50 bg-[#34283E]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="fp-card fp-card-glow rounded-3xl p-5 w-full max-w-xs text-center">
            <h3 className="sr-only">Chọn quân phong cấp</h3>
            {/* Pack "Phong cấp" strip; each of its four slots is a tap target */}
            <div className="relative w-full aspect-[400/148]">
              <GameArt art={ART.chess.promote[state.turn]} className="absolute inset-0 w-full h-full" eager />
              {PROMOTION_OPTIONS.map((opt, i) => (
                <button
                  key={opt.type}
                  type="button"
                  aria-label={opt.label}
                  onClick={() =>
                    commitMove({ ...pendingPromotion, promotion: opt.type })
                  }
                  style={{ left: `${3.5 + i * 23.45}%` }}
                  className="fp-pressable absolute top-[30%] h-[58.5%] w-[21.9%] rounded-xl hover:ring-2 hover:ring-[#E9772F] cursor-pointer"
                />
              ))}
            </div>
            <div className="mt-2 grid grid-cols-4 text-[11px] text-[#5B4A55]">
              {PROMOTION_OPTIONS.map((opt) => (
                <span key={opt.type}>{opt.label}</span>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
