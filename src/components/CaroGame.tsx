import { useMemo, useState } from "react";
import { RotateCcw, Undo2 } from "lucide-react";
import {
  checkCaroWinner,
  createCaroBoard,
  isCaroBoardFull,
  type CaroCell,
  type CaroMark,
  type CaroWinResult,
} from "../lib/caroEngine.ts";
import { ART } from "../lib/playAssets.ts";
import { playMatchChime, playTone } from "../lib/sound.ts";
import { GameArt } from "./GameArt.tsx";

// Playable 11×11 area inside the pack board image (1014×1024 px, frame excluded).
const BOARD_INSET = {
  left: `${(47 / 1014) * 100}%`,
  top: `${(47 / 1024) * 100}%`,
  width: `${(920 / 1014) * 100}%`,
  height: `${(920 / 1024) * 100}%`,
};

/** Position of the pack "line" stroke across the five winning cells, in grid %. */
function winLineStyle(line: [number, number][], size: number) {
  const sorted = [...line].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const [r0, c0] = sorted[0];
  const [r1, c1] = sorted[sorted.length - 1];
  const x0 = ((c0 + 0.5) / size) * 100;
  const y0 = ((r0 + 0.5) / size) * 100;
  const x1 = ((c1 + 0.5) / size) * 100;
  const y1 = ((r1 + 0.5) / size) * 100;
  const length = Math.hypot(x1 - x0, y1 - y0) + 90 / size;
  const angle = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  return {
    left: `${(x0 + x1) / 2}%`,
    top: `${(y0 + y1) / 2}%`,
    width: `${length}%`,
    height: `${40 / size}%`,
    transform: `translate(-50%, -50%) rotate(${angle}deg)`,
  };
}

interface CaroMoveRecord {
  r: number;
  c: number;
  mark: CaroMark;
}

export function CaroGame() {
  const [boardSize, setBoardSize] = useState<11 | 13>(11);
  const [board, setBoard] = useState<CaroCell[][]>(() => createCaroBoard(11));
  const [turn, setTurn] = useState<CaroMark>("X");
  const [history, setHistory] = useState<CaroMoveRecord[]>([]);
  const [winResult, setWinResult] = useState<CaroWinResult | null>(null);
  const [isDraw, setIsDraw] = useState(false);
  const [scores, setScores] = useState({ X: 0, O: 0 });

  const winCellSet = useMemo(() => {
    const set = new Set<string>();
    if (winResult) {
      for (const [r, c] of winResult.line) {
        set.add(`${r},${c}`);
      }
    }
    return set;
  }, [winResult]);

  const lastMove = history[history.length - 1] ?? null;

  const resetBoard = (nextSize: 11 | 13 = boardSize) => {
    setBoardSize(nextSize);
    setBoard(createCaroBoard(nextSize));
    setTurn("X");
    setHistory([]);
    setWinResult(null);
    setIsDraw(false);
  };

  const handleCellTap = (r: number, c: number) => {
    if (winResult || isDraw || board[r][c] !== null) return;

    const nextBoard = board.map((row) => [...row]);
    nextBoard[r][c] = turn;
    setBoard(nextBoard);
    setHistory((prev) => [...prev, { r, c, mark: turn }]);

    const win = checkCaroWinner(nextBoard, r, c, 5);
    if (win) {
      setWinResult(win);
      setScores((s) => ({ ...s, [win.winner]: s[win.winner] + 1 }));
      playMatchChime();
      return;
    }

    if (isCaroBoardFull(nextBoard)) {
      setIsDraw(true);
      return;
    }

    playTone(turn === "X" ? 520 : 410, 45, "sine", 0.05);
    setTurn(turn === "X" ? "O" : "X");
  };

  const handleUndo = () => {
    if (history.length === 0 || winResult || isDraw) return;
    const prev = history[history.length - 1];
    const nextBoard = board.map((row) => [...row]);
    nextBoard[prev.r][prev.c] = null;
    setBoard(nextBoard);
    setHistory((h) => h.slice(0, -1));
    setTurn(prev.mark);
  };

  return (
    <div className="mx-auto w-full max-w-md px-3 pt-3 pb-safe flex flex-col min-h-[calc(100dvh-60px)]">
      {/* Score & Board Size Bar */}
      <div className="flex items-center justify-between gap-2 px-1 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          {/* Pack score bar: X field, colon, O field */}
          <div
            role="img"
            aria-label={`Tỉ số X ${scores.X} – O ${scores.O}`}
            className="relative w-[150px] shrink-0 aspect-[480/101]"
          >
            <GameArt art={ART.caro.scoreBar} className="absolute inset-0 w-full h-full" eager />
            <span className="absolute left-[15%] w-[31%] top-0 bottom-0 flex items-center justify-center text-sm font-bold tabular-nums text-[#3B2A22]">
              {scores.X}
            </span>
            <span className="absolute left-[56%] w-[27%] top-0 bottom-0 flex items-center justify-center text-sm font-bold tabular-nums text-[#3B2A22]">
              {scores.O}
            </span>
          </div>
          {!winResult && !isDraw ? (
            <span className="inline-flex items-center gap-1 rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] px-2 py-1 text-[11px] font-semibold text-[#34283E] whitespace-nowrap">
              <GameArt
                art={turn === "X" ? ART.caro.x : ART.caro.o}
                alt={turn}
                className="w-4 h-4"
                eager
              />
              đi
            </span>
          ) : null}
        </div>

        <div className="inline-flex rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] p-1">
          {([11, 13] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => resetBoard(sz)}
              className={`fp-pressable rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                boardSize === sz
                  ? "bg-[#34283E] text-[#FFFAF0]"
                  : "text-[#8A7682]"
              }`}
            >
              {sz}×{sz}
            </button>
          ))}
        </div>
      </div>

      {/* Status Banner */}
      {winResult ? (
        <div className="fp-card fp-card-glow fp-card-enter rounded-2xl px-4 py-3 mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#34283E]">
            <GameArt art={ART.caro.trophy} className="h-9 w-auto -my-1" eager />
            <span>Người chơi {winResult.winner} thắng 5 ô!</span>
          </div>
          <button
            type="button"
            onClick={() => resetBoard(boardSize)}
            className="fp-pressable rounded-xl fp-btn-primary bg-[#F98B3E] px-3 py-1.5 text-xs font-bold text-[#34283E] cursor-pointer"
          >
            Ván mới
          </button>
        </div>
      ) : isDraw ? (
        <div className="fp-card rounded-2xl px-4 py-3 mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#34283E]">
            Hòa cờ rồi!
          </span>
          <button
            type="button"
            onClick={() => resetBoard(boardSize)}
            className="fp-pressable rounded-xl fp-btn-primary bg-[#F98B3E] px-3 py-1.5 text-xs font-bold text-[#34283E] cursor-pointer"
          >
            Chơi lại
          </button>
        </div>
      ) : null}

      {/* Caro Grid — pack 11×11 board art; 13×13 has no board art so keeps the drawn grid */}
      <div className="flex-1 flex items-center justify-center">
        <div
          className={`relative w-full max-w-[400px] select-none ${
            boardSize === 11
              ? "aspect-[1014/1024]"
              : "aspect-square rounded-2xl border-[2.5px] border-[#4A2A1E] bg-[#C48961] p-1.5 shadow-[0_4px_0_#4A2A1E]"
          }`}
        >
          {boardSize === 11 ? (
            <GameArt art={ART.caro.board} className="absolute inset-0 w-full h-full" eager />
          ) : null}
          <div
            className={`grid ${boardSize === 11 ? "absolute" : "relative w-full h-full gap-[1.5px]"}`}
            style={{
              ...(boardSize === 11 ? BOARD_INSET : {}),
              gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${boardSize}, minmax(0, 1fr))`,
            }}
          >
            {board.map((row, r) =>
              row.map((cell, c) => {
                const isWinCell = winCellSet.has(`${r},${c}`);
                const isLast = lastMove?.r === r && lastMove?.c === c;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleCellTap(r, c)}
                    aria-label={`Ô ${r + 1}-${c + 1}${cell ? `: ${cell}` : ""}`}
                    className={`relative flex items-center justify-center transition-colors cursor-pointer ${
                      boardSize === 11 ? "" : "aspect-square rounded-[4px]"
                    } ${
                      isWinCell
                        ? "bg-[#F98B3E]/25"
                        : isLast
                          ? boardSize === 11
                            ? "bg-[#F98B3E]/12"
                            : "bg-[#FFE3BF] ring-1 ring-[#4A2A1E]/60"
                          : boardSize === 11
                            ? "hover:bg-[#F98B3E]/8"
                            : "bg-[#FFF6E6] hover:bg-[#FFEBD0]"
                    }`}
                  >
                    {cell ? (
                      <GameArt
                        art={cell === "X" ? ART.caro.x : ART.caro.o}
                        className="fp-piece-pop relative z-10 w-[78%] h-[78%]"
                        eager
                      />
                    ) : null}
                  </button>
                );
              })
            )}
            {winResult ? (
              <GameArt
                art={ART.caro.line}
                className="absolute z-0 max-w-none opacity-90"
                style={winLineStyle(winResult.line, boardSize)}
                eager
              />
            ) : null}
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="mt-3 grid grid-cols-2 gap-2.5 px-1">
        <button
          type="button"
          onClick={handleUndo}
          disabled={history.length === 0 || Boolean(winResult) || isDraw}
          className="fp-pressable rounded-2xl border border-[#4A2A1E]/24 bg-[#FFF1DC] disabled:opacity-40 py-3 text-xs font-semibold text-[#34283E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Undo2 className="w-3.5 h-3.5" />
          Đi lại
        </button>
        <button
          type="button"
          onClick={() => resetBoard(boardSize)}
          className="fp-pressable rounded-2xl border border-[#4A2A1E]/24 bg-[#FFF1DC] py-3 text-xs font-semibold text-[#34283E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#C4581F]" />
          Ván mới
        </button>
      </div>
    </div>
  );
}
