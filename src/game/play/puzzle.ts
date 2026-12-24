export type PuzzleDir = "h" | "v";

export type PuzzlePiece = {
  id: string;
  brandId: string;
  dir: PuzzleDir;
  x: number;
  y: number;
  len: number;
  service?: boolean;
};

export type PuzzleBoard = {
  name: string;
  size: number;
  exitRow: number;
  pieces: PuzzlePiece[];
};

export const PUZZLE_LIMIT_MS = 45000;
export const PUZZLE_MAX_DISPATCH = 16;

export const PUZZLE_BOARDS: PuzzleBoard[] = [
  {
    name: "옥천지점",
    size: 4,
    exitRow: 1,
    pieces: [
      { id: "excavator", brandId: "yanmar", dir: "h", x: 0, y: 0, len: 2 },
      { id: "van", brandId: "van", dir: "h", x: 0, y: 1, len: 2, service: true },
      { id: "tractor", brandId: "johndeere", dir: "v", x: 2, y: 1, len: 2 },
      { id: "roller", brandId: "hamm", dir: "h", x: 0, y: 3, len: 2 },
    ],
  },
  {
    name: "일산지점",
    size: 5,
    exitRow: 2,
    pieces: [
      { id: "van", brandId: "van", dir: "h", x: 0, y: 2, len: 2, service: true },
      { id: "excavator", brandId: "yanmar", dir: "v", x: 2, y: 1, len: 2 },
      { id: "loader", brandId: "gehl", dir: "h", x: 3, y: 0, len: 2 },
      { id: "roller", brandId: "hamm", dir: "v", x: 3, y: 3, len: 2 },
    ],
  },
  {
    name: "수원지점",
    size: 6,
    exitRow: 2,
    pieces: [
      { id: "van", brandId: "van", dir: "h", x: 1, y: 2, len: 2, service: true },
      { id: "tractor", brandId: "johndeere", dir: "v", x: 3, y: 1, len: 2 },
      { id: "handler", brandId: "manitou", dir: "h", x: 0, y: 0, len: 2 },
      { id: "mill", brandId: "wirtgen", dir: "v", x: 4, y: 3, len: 2 },
      { id: "paver", brandId: "voegle", dir: "h", x: 0, y: 4, len: 3 },
    ],
  },
];

export function boardForDispatch(count: number) {
  return PUZZLE_BOARDS[count % PUZZLE_BOARDS.length];
}

function cellsOf(piece: PuzzlePiece) {
  return Array.from({ length: piece.len }, (_, index) =>
    piece.dir === "h" ? { x: piece.x + index, y: piece.y } : { x: piece.x, y: piece.y + index },
  );
}

export function occupied(pieces: PuzzlePiece[], ignoreId?: string) {
  const set = new Set<string>();
  for (const piece of pieces) {
    if (piece.id === ignoreId) continue;
    for (const cell of cellsOf(piece)) set.add(`${cell.x},${cell.y}`);
  }
  return set;
}

export function canPlace(board: PuzzleBoard, pieces: PuzzlePiece[], piece: PuzzlePiece, x: number, y: number) {
  const next = { ...piece, x, y };
  const taken = occupied(pieces, piece.id);
  return cellsOf(next).every((cell) => cell.x >= 0 && cell.y >= 0 && cell.x < board.size && cell.y < board.size && !taken.has(`${cell.x},${cell.y}`));
}

export function slideLimit(board: PuzzleBoard, pieces: PuzzlePiece[], id: string, dir: 1 | -1) {
  const piece = pieces.find((item) => item.id === id);
  if (!piece || piece.service) return 0;
  let steps = 0;
  let x = piece.x;
  let y = piece.y;
  while (steps < board.size) {
    const nx = piece.dir === "h" ? x + dir : x;
    const ny = piece.dir === "v" ? y + dir : y;
    if (!canPlace(board, pieces, piece, nx, ny)) break;
    x = nx;
    y = ny;
    steps += 1;
  }
  return steps;
}

export function slidePiece(board: PuzzleBoard, pieces: PuzzlePiece[], id: string, delta: number) {
  const piece = pieces.find((item) => item.id === id);
  if (!piece || piece.service || delta === 0) return pieces;
  const step = delta > 0 ? 1 : -1;
  const limit = slideLimit(board, pieces, id, step);
  const moved = Math.min(Math.abs(delta), limit);
  if (moved <= 0) return pieces;
  const x = piece.dir === "h" ? piece.x + step * moved : piece.x;
  const y = piece.dir === "v" ? piece.y + step * moved : piece.y;
  return pieces.map((item) => (item.id === id ? { ...item, x, y } : item));
}

export function vanCanExit(board: PuzzleBoard, pieces: PuzzlePiece[]) {
  const van = pieces.find((piece) => piece.service);
  if (!van) return false;
  const taken = occupied(pieces, van.id);
  for (let x = van.x + van.len; x < board.size; x += 1) {
    if (taken.has(`${x},${van.y}`)) return false;
  }
  return van.y === board.exitRow;
}

export function hintMove(board: PuzzleBoard, pieces: PuzzlePiece[]) {
  const van = pieces.find((piece) => piece.service);
  if (!van) return null;
  const blocker = pieces.find((piece) => !piece.service && cellsBlock(piece, van, board));
  if (!blocker) return null;
  const dir = blocker.dir === "v" ? 1 : -1;
  const moved = slidePiece(board, pieces, blocker.id, dir);
  if (moved === pieces) {
    const back = slidePiece(board, pieces, blocker.id, -dir);
    if (back === pieces) return null;
    return { id: blocker.id, delta: -dir };
  }
  return { id: blocker.id, delta: dir };
}

function cellsBlock(piece: PuzzlePiece, van: PuzzlePiece, board: PuzzleBoard) {
  const cells = cellsOf(piece);
  for (let x = van.x + van.len; x < board.size; x += 1) {
    if (cells.some((cell) => cell.x === x && cell.y === van.y)) return true;
  }
  return false;
}
