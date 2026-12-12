export type PieceColor = "w" | "b";
export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";

export interface ChessPiece {
  color: PieceColor;
  type: PieceType;
}

export interface SquareCoord {
  r: number;
  c: number;
}

export interface ChessMove {
  from: SquareCoord;
  to: SquareCoord;
  promotion?: Exclude<PieceType, "p" | "k">;
  isCastle?: "k" | "q";
  isEnPassant?: boolean;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessState {
  board: (ChessPiece | null)[][];
  turn: PieceColor;
  castling: CastlingRights;
  enPassant: SquareCoord | null;
  lastMove: { from: SquareCoord; to: SquareCoord } | null;
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
}

export type ChessStatus = "playing" | "check" | "checkmate" | "stalemate";

const BACK_RANK: PieceType[] = ["r", "n", "b", "q", "k", "b", "n", "r"];

export function createInitialChessState(): ChessState {
  const board: (ChessPiece | null)[][] = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null)
  );

  for (let c = 0; c < 8; c += 1) {
    board[0][c] = { color: "b", type: BACK_RANK[c] };
    board[1][c] = { color: "b", type: "p" };
    board[6][c] = { color: "w", type: "p" };
    board[7][c] = { color: "w", type: BACK_RANK[c] };
  }

  return {
    board,
    turn: "w",
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    lastMove: null,
    capturedByWhite: [],
    capturedByBlack: [],
  };
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function opposite(color: PieceColor): PieceColor {
  return color === "w" ? "b" : "w";
}

function cloneBoard(board: (ChessPiece | null)[][]): (ChessPiece | null)[][] {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function isSquareAttacked(
  board: (ChessPiece | null)[][],
  targetR: number,
  targetC: number,
  byColor: PieceColor
): boolean {
  // Pawn attacks
  const pawnSourceRow = byColor === "w" ? targetR + 1 : targetR - 1;
  for (const dc of [-1, 1]) {
    const pc = targetC + dc;
    if (inBounds(pawnSourceRow, pc)) {
      const p = board[pawnSourceRow][pc];
      if (p && p.color === byColor && p.type === "p") return true;
    }
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const r = targetR + dr;
    const c = targetC + dc;
    if (inBounds(r, c)) {
      const p = board[r][c];
      if (p && p.color === byColor && p.type === "n") return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = targetR + dr;
      const c = targetC + dc;
      if (inBounds(r, c)) {
        const p = board[r][c];
        if (p && p.color === byColor && p.type === "k") return true;
      }
    }
  }

  // Rook / Queen orthogonal rays
  for (const [dr, dc] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === "r" || p.type === "q")) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Bishop / Queen diagonal rays
  for (const [dr, dc] of [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ]) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === "b" || p.type === "q")) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function findKing(
  board: (ChessPiece | null)[][],
  color: PieceColor
): SquareCoord | null {
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (p && p.color === color && p.type === "k") {
        return { r, c };
      }
    }
  }
  return null;
}

export function isInCheck(
  board: (ChessPiece | null)[][],
  color: PieceColor
): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.r, king.c, opposite(color));
}

function generatePseudoMovesForSquare(
  state: ChessState,
  r: number,
  c: number
): ChessMove[] {
  const { board, castling, enPassant } = state;
  const piece = board[r][c];
  if (!piece) return [];

  const moves: ChessMove[] = [];
  const enemy = opposite(piece.color);

  if (piece.type === "p") {
    const dir = piece.color === "w" ? -1 : 1;
    const startRow = piece.color === "w" ? 6 : 1;
    const promoRow = piece.color === "w" ? 0 : 7;

    const pushPawnMove = (toR: number, toC: number, isEnPassant = false) => {
      if (toR === promoRow) {
        moves.push({
          from: { r, c },
          to: { r: toR, c: toC },
          promotion: "q",
        });
      } else {
        moves.push({
          from: { r, c },
          to: { r: toR, c: toC },
          isEnPassant,
        });
      }
    };

    const oneStep = r + dir;
    if (inBounds(oneStep, c) && !board[oneStep][c]) {
      pushPawnMove(oneStep, c);
      const twoStep = r + dir * 2;
      if (r === startRow && inBounds(twoStep, c) && !board[twoStep][c]) {
        moves.push({ from: { r, c }, to: { r: twoStep, c } });
      }
    }

    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (!inBounds(oneStep, nc)) continue;
      const target = board[oneStep][nc];
      if (target && target.color === enemy) {
        pushPawnMove(oneStep, nc);
      } else if (enPassant && enPassant.r === oneStep && enPassant.c === nc) {
        pushPawnMove(oneStep, nc, true);
      }
    }
    return moves;
  }

  if (piece.type === "n") {
    for (const [dr, dc] of [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ]) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = board[nr][nc];
      if (!target || target.color === enemy) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc } });
      }
    }
    return moves;
  }

  if (piece.type === "k") {
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === enemy) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc } });
        }
      }
    }

    // Castling
    const homeRow = piece.color === "w" ? 7 : 0;
    if (r === homeRow && c === 4 && !isSquareAttacked(board, homeRow, 4, enemy)) {
      const canK = piece.color === "w" ? castling.wK : castling.bK;
      const canQ = piece.color === "w" ? castling.wQ : castling.bQ;
      if (
        canK &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        board[homeRow][7]?.type === "r" &&
        board[homeRow][7]?.color === piece.color &&
        !isSquareAttacked(board, homeRow, 5, enemy) &&
        !isSquareAttacked(board, homeRow, 6, enemy)
      ) {
        moves.push({
          from: { r: homeRow, c: 4 },
          to: { r: homeRow, c: 6 },
          isCastle: "k",
        });
      }
      if (
        canQ &&
        !board[homeRow][3] &&
        !board[homeRow][2] &&
        !board[homeRow][1] &&
        board[homeRow][0]?.type === "r" &&
        board[homeRow][0]?.color === piece.color &&
        !isSquareAttacked(board, homeRow, 3, enemy) &&
        !isSquareAttacked(board, homeRow, 2, enemy)
      ) {
        moves.push({
          from: { r: homeRow, c: 4 },
          to: { r: homeRow, c: 2 },
          isCastle: "q",
        });
      }
    }
    return moves;
  }

  const dirs: [number, number][] = [];
  if (piece.type === "r" || piece.type === "q") {
    dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
  }
  if (piece.type === "b" || piece.type === "q") {
    dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  }

  for (const [dr, dc] of dirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const target = board[nr][nc];
      if (!target) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc } });
      } else {
        if (target.color === enemy) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc } });
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return moves;
}

export function applyChessMove(state: ChessState, move: ChessMove): ChessState {
  const nextBoard = cloneBoard(state.board);
  const moving = nextBoard[move.from.r][move.from.c];
  if (!moving) return state;

  let capturedType: PieceType | null =
    nextBoard[move.to.r][move.to.c]?.type ?? null;

  nextBoard[move.from.r][move.from.c] = null;

  // Handle En Passant capture
  if (move.isEnPassant) {
    const capturedPawnRow = moving.color === "w" ? move.to.r + 1 : move.to.r - 1;
    capturedType = nextBoard[capturedPawnRow][move.to.c]?.type ?? "p";
    nextBoard[capturedPawnRow][move.to.c] = null;
  }

  // Handle Castling rook shift
  if (move.isCastle === "k") {
    const row = move.from.r;
    nextBoard[row][5] = nextBoard[row][7];
    nextBoard[row][7] = null;
  } else if (move.isCastle === "q") {
    const row = move.from.r;
    nextBoard[row][3] = nextBoard[row][0];
    nextBoard[row][0] = null;
  }

  // Place piece (with promotion if applicable)
  nextBoard[move.to.r][move.to.c] = {
    color: moving.color,
    type: move.promotion ?? moving.type,
  };

  // Update castling rights
  const nextCastling = { ...state.castling };
  if (moving.type === "k") {
    if (moving.color === "w") {
      nextCastling.wK = false;
      nextCastling.wQ = false;
    } else {
      nextCastling.bK = false;
      nextCastling.bQ = false;
    }
  }
  if (move.from.r === 7 && move.from.c === 0) nextCastling.wQ = false;
  if (move.from.r === 7 && move.from.c === 7) nextCastling.wK = false;
  if (move.from.r === 0 && move.from.c === 0) nextCastling.bQ = false;
  if (move.from.r === 0 && move.from.c === 7) nextCastling.bK = false;
  if (move.to.r === 7 && move.to.c === 0) nextCastling.wQ = false;
  if (move.to.r === 7 && move.to.c === 7) nextCastling.wK = false;
  if (move.to.r === 0 && move.to.c === 0) nextCastling.bQ = false;
  if (move.to.r === 0 && move.to.c === 7) nextCastling.bK = false;

  // Update En Passant target square
  let nextEnPassant: SquareCoord | null = null;
  if (moving.type === "p" && Math.abs(move.to.r - move.from.r) === 2) {
    nextEnPassant = {
      r: (move.from.r + move.to.r) / 2,
      c: move.from.c,
    };
  }

  const capturedByWhite =
    moving.color === "w" && capturedType
      ? [...state.capturedByWhite, capturedType]
      : state.capturedByWhite;
  const capturedByBlack =
    moving.color === "b" && capturedType
      ? [...state.capturedByBlack, capturedType]
      : state.capturedByBlack;

  return {
    board: nextBoard,
    turn: opposite(state.turn),
    castling: nextCastling,
    enPassant: nextEnPassant,
    lastMove: { from: move.from, to: move.to },
    capturedByWhite,
    capturedByBlack,
  };
}

export function getLegalMovesForSquare(
  state: ChessState,
  r: number,
  c: number
): ChessMove[] {
  const piece = state.board[r][c];
  if (!piece || piece.color !== state.turn) return [];

  const pseudo = generatePseudoMovesForSquare(state, r, c);
  return pseudo.filter((move) => {
    const after = applyChessMove(state, move);
    return !isInCheck(after.board, piece.color);
  });
}

export function getAllLegalMoves(state: ChessState): ChessMove[] {
  const moves: ChessMove[] = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const piece = state.board[r][c];
      if (piece && piece.color === state.turn) {
        moves.push(...getLegalMovesForSquare(state, r, c));
      }
    }
  }
  return moves;
}

export function getChessStatus(state: ChessState): ChessStatus {
  const inCheck = isInCheck(state.board, state.turn);
  const legalMoves = getAllLegalMoves(state);
  if (legalMoves.length === 0) {
    return inCheck ? "checkmate" : "stalemate";
  }
  return inCheck ? "check" : "playing";
}
