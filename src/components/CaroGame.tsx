import { RotateCcw, Undo2 } from "lucide-react";
import { useMemo, useState } from "react";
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
import { BigButton, SeatAvatar, Segmented } from "./ui.tsx";

const SIZE_OPTIONS: { value: 11 | 13; label: string }[] = [
  { value: 11, label: "11 × 11" },
  { value: 13, label: "13 × 13" },
];

// X is drawn red and O blue, the same as the two Fish headbands.
const PLAYERS = {
  X: { seat: 0, art: ART.caro.x, text: "text-accent" },
  O: { seat: 1, art: ART.caro.o, text: "text-team-blue" },
} as const;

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

function PlayerBadge({ mark, wins, active }: { mark: CaroMark; wins: number; active: boolean }) {
  const { seat, art } = PLAYERS[mark];
  return (
    <div
      className={`flex shrink-0 items-center gap-2 transition-opacity duration-300 ${
        mark === "O" ? "flex-row-reverse" : ""
      } ${active ? "" : "opacity-45"}`}
    >
      <span className="relative">
        <SeatAvatar seat={seat} size={50} />
        <GameArt art={art} className="absolute -bottom-1 -right-1 h-5 w-5" eager />
      </span>
      <span className="min-w-3 text-center text-[15px] font-bold tabular-nums text-muted">
        <span className="sr-only">Số ván {mark} thắng: </span>
        {wins}
      </span>
    </div>
  );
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

  const finished = Boolean(winResult) || isDraw;
  const shown = winResult?.winner ?? turn;

  return (
    <div className="mx-auto flex fp-screen w-full max-w-md flex-col px-3 pb-safe pt-1">
      <div className="flex items-center justify-between gap-2 px-1">
        <PlayerBadge mark="X" wins={scores.X} active={!isDraw && shown === "X"} />
        <h2 aria-live="polite" className="whitespace-nowrap text-center text-[clamp(20px,6.4vw,25px)] leading-tight text-ink">
          {isDraw ? (
            "Hòa cờ rồi!"
          ) : winResult ? (
            <>
              <span className={PLAYERS[shown].text}>{shown}</span> thắng rồi!
            </>
          ) : (
            <>
              Lượt của <span className={PLAYERS[shown].text}>{shown}</span>
            </>
          )}
        </h2>
        <PlayerBadge mark="O" wins={scores.O} active={!isDraw && shown === "O"} />
      </div>

      <div className="flex flex-1 items-start justify-center pb-4 pt-4">
        <div className="w-full max-w-[400px] select-none rounded-[22px] border border-hairline bg-paper p-1.5 shadow-card">
          <div
            className="relative grid gap-px overflow-hidden rounded-[16px] bg-accent-line/60"
            style={{ gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))` }}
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
                    className={`relative flex aspect-square cursor-pointer items-center justify-center transition-colors ${
                      isWinCell ? "bg-[#FADCE1]" : isLast ? "bg-[#F6E8D5]" : "bg-paper hover:bg-accent-soft"
                    }`}
                  >
                    {cell ? (
                      <GameArt
                        art={PLAYERS[cell].art}
                        className="fp-piece-pop relative z-10 h-[78%] w-[78%]"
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

      {finished ? (
        <section className="fp-rise fp-card fp-blush mb-3 rounded-[26px] p-5 [--delay:350ms]">
          <div className="flex items-center gap-4">
            {winResult ? (
              <span className="relative shrink-0">
                <SeatAvatar seat={PLAYERS[winResult.winner].seat} size={72} />
                <GameArt art={ART.caro.trophy} className="absolute -bottom-1 -right-3 h-9 w-auto" eager />
              </span>
            ) : (
              <GameArt art={ART.lobby.caro} className="h-16 w-auto shrink-0" eager />
            )}
            <div className="min-w-0">
              <h3 className="text-[22px] leading-tight text-ink">
                {winResult ? `Chúc mừng ${winResult.winner}!` : "Bất phân thắng bại"}
              </h3>
              <p className="mt-1 text-[14px] leading-snug text-muted">
                {winResult ? "Năm ô liền nhau, quá gọn." : "Bàn kín rồi mà chưa ai nối được năm ô."}
              </p>
            </div>
          </div>
          <BigButton className="mt-4" onClick={() => resetBoard(boardSize)}>
            Chơi ván mới
          </BigButton>
        </section>
      ) : null}

      <div className="flex justify-center">
        <Segmented label="Cỡ bàn cờ" value={boardSize} onChange={resetBoard} options={SIZE_OPTIONS} />
      </div>

      {finished ? null : (
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <BigButton tone="secondary" onClick={handleUndo} disabled={history.length === 0}>
            <Undo2 className="h-4 w-4" strokeWidth={2.4} />
            Đi lại
          </BigButton>
          <BigButton tone="secondary" onClick={() => resetBoard(boardSize)}>
            <RotateCcw className="h-4 w-4" strokeWidth={2.4} />
            Ván mới
          </BigButton>
        </div>
      )}
    </div>
  );
}
