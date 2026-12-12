export type CaroMark = "X" | "O";
export type CaroCell = CaroMark | null;

export interface CaroWinResult {
  winner: CaroMark;
  line: [number, number][];
}

export function createCaroBoard(size: number): CaroCell[][] {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => null)
  );
}

const AXES: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function checkCaroWinner(
  board: CaroCell[][],
  lastRow: number,
  lastCol: number,
  winLength = 5
): CaroWinResult | null {
  const size = board.length;
  const mark = board[lastRow]?.[lastCol];
  if (!mark) return null;

  for (const [dr, dc] of AXES) {
    const line: [number, number][] = [[lastRow, lastCol]];

    // Forward direction
    let r = lastRow + dr;
    let c = lastCol + dc;
    while (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === mark) {
      line.push([r, c]);
      r += dr;
      c += dc;
    }

    // Backward direction
    r = lastRow - dr;
    c = lastCol - dc;
    while (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === mark) {
      line.unshift([r, c]);
      r -= dr;
      c -= dc;
    }

    if (line.length >= winLength) {
      return { winner: mark, line };
    }
  }

  return null;
}

export function isCaroBoardFull(board: CaroCell[][]): boolean {
  return board.every((row) => row.every((cell) => cell !== null));
}
