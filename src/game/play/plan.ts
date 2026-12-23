import type { JobId, JobMode } from "@/src/lib/balance";
import type { PuzzlePiece } from "./puzzle";

export const PLAN_SCOOP = { w: 543, h: 966 } as const;
export const PLAN_PUZZLE = { w: 544, h: 966 } as const;
export const PLAN_FARM = { w: 544, h: 966 } as const;

export const PLAN_ART = {
  select: "/images/play/plan/jpg-0.jpg",
  scoopPlay: "/images/play/plan/scoop-field.jpg",
  scoopScreen: "/images/play/plan/jpg-1.jpg",
  puzzlePlay: "/images/play/plan/puzzle-field.jpg",
  farmPlay: "/images/play/plan/farm-field.jpg",
  scoopMain: "/images/play/plan/scoop-field.jpg",
  puzzleMain: "/images/play/plan/puzzle-field.jpg",
  farmMain: "/images/play/plan/farm-field.jpg",
  brandField: "/images/play/plan/compact-field.jpg",
  compactField: "/images/play/plan/compact-field.jpg",
  millField: "/images/play/plan/mill-field.jpg",
  paveField: "/images/play/plan/pave-field.jpg",
  haulField: "/images/play/plan/haul-field.jpg",
  crushField: "/images/play/plan/crush-field.jpg",
  scoopExcavator: "/images/play/plan/scoop-excavator.png",
  scoopTruck: "/images/play/plan/scoop-truck.png",
  puzzleExcavator: "/images/play/plan/puzzle-excavator.png",
  puzzleVan: "/images/play/plan/puzzle-van.png",
  puzzleTractor: "/images/play/plan/puzzle-tractor.png",
  puzzleRoller: "/images/play/plan/puzzle-roller.png",
  farmRig: "/images/play/plan/farm-rig.png",
  farmHay: "/images/play/plan/farm-hay.png",
  farmHayB: "/images/play/plan/farm-hay-b.png",
  farmHayC: "/images/play/plan/farm-hay-c.png",
  farmRock: "/images/play/plan/farm-rock.png",
  farmGate: "/images/play/plan/farm-gate.png",
} as const;

export const SCOOP_LAYOUT = {
  excavator: { x: 9, y: 338, w: 278, h: 208 },
  truck: { x: 342, y: 426, w: 194, h: 118 },
} as const;

export const FARM_LAYOUT = {
  rig: { x: 169, y: 391, w: 204, h: 370 },
  hay: { x: 206, y: 318, w: 132, h: 69 },
  hayB: { x: 195, y: 241, w: 99, h: 88 },
  hayC: { x: 326, y: 241, w: 99, h: 88 },
  hayD: { x: 315, y: 186, w: 72, h: 46 },
  rock: { x: 257, y: 183, w: 36, h: 23 },
  gate: { x: 63, y: 234, w: 141, h: 103 },
} as const;

export const PUZZLE_BOARD_PX = {
  left: 34,
  top: 294,
  right: 446,
  bottom: 719,
} as const;

export const PUZZLE_GRID4 = {
  xs: [34, 142, 244, 348, 446],
  ys: [294, 398, 513, 609, 719],
} as const;

export const JOB_MAIN_ART: Record<JobId, string> = {
  "load-dirt": PLAN_ART.scoopMain,
  "roll-grade": PLAN_ART.compactField,
  "crush-gravel": PLAN_ART.farmMain,
  "stack-steel": PLAN_ART.puzzleMain,
  "mill-road": PLAN_ART.millField,
  "pave-asphalt": PLAN_ART.paveField,
  "haul-rubble": PLAN_ART.haulField,
  "crush-rock": PLAN_ART.crushField,
};

export const MODE_PLAY_ART: Record<JobMode, string> = {
  scoop: PLAN_ART.scoopPlay,
  runner: PLAN_ART.farmPlay,
  puzzle: PLAN_ART.puzzlePlay,
  compact: PLAN_ART.compactField,
  mill: PLAN_ART.millField,
  pave: PLAN_ART.paveField,
  haul: PLAN_ART.haulField,
  crush: PLAN_ART.crushField,
};

export function pct(value: number, total: number) {
  return `${(value / total) * 100}%`;
}

export function boxStyle(
  box: { x: number; y: number; w: number; h: number },
  stage: { w: number; h: number },
) {
  return {
    left: pct(box.x, stage.w),
    top: pct(box.y, stage.h),
    width: pct(box.w, stage.w),
    height: pct(box.h, stage.h),
  };
}

export function puzzleEdges(size: number) {
  if (size === 4) return { xs: [...PUZZLE_GRID4.xs], ys: [...PUZZLE_GRID4.ys] };
  const { left, top, right, bottom } = PUZZLE_BOARD_PX;
  return {
    xs: Array.from({ length: size + 1 }, (_, index) => left + ((right - left) * index) / size),
    ys: Array.from({ length: size + 1 }, (_, index) => top + ((bottom - top) * index) / size),
  };
}

export function puzzlePieceBox(piece: PuzzlePiece, size: number) {
  const { xs, ys } = puzzleEdges(size);
  const x = xs[piece.x] ?? PUZZLE_BOARD_PX.left;
  const y = ys[piece.y] ?? PUZZLE_BOARD_PX.top;
  const x2 = piece.dir === "h" ? (xs[piece.x + piece.len] ?? PUZZLE_BOARD_PX.right) : (xs[piece.x + 1] ?? PUZZLE_BOARD_PX.right);
  const y2 = piece.dir === "v" ? (ys[piece.y + piece.len] ?? PUZZLE_BOARD_PX.bottom) : (ys[piece.y + 1] ?? PUZZLE_BOARD_PX.bottom);
  return { x, y, w: x2 - x, h: y2 - y };
}

const PUZZLE_NATIVE_DIR: Record<string, "h" | "v"> = {
  van: "h",
  tractor: "v",
  excavator: "h",
  roller: "h",
};

export function puzzleSprite(piece: PuzzlePiece) {
  if (piece.service || piece.id === "van") return { src: PLAN_ART.puzzleVan, native: "h" as const };
  if (piece.id === "tractor" || piece.brandId === "johndeere") return { src: PLAN_ART.puzzleTractor, native: "v" as const };
  if (piece.id === "excavator" || piece.brandId === "yanmar") return { src: PLAN_ART.puzzleExcavator, native: "h" as const };
  if (piece.id === "roller" || piece.brandId === "hamm") return { src: PLAN_ART.puzzleRoller, native: "h" as const };
  if (piece.dir === "v") return { src: PLAN_ART.puzzleTractor, native: "v" as const };
  const fallback = piece.id.length % 2 === 0 ? PLAN_ART.puzzleExcavator : PLAN_ART.puzzleRoller;
  return { src: fallback, native: PUZZLE_NATIVE_DIR[piece.id] ?? "h" };
}

export function scoopOrdinal(index: number) {
  if (index <= 0) return "첫 번째 삽";
  if (index === 1) return "두 번째 삽";
  return "세 번째 삽";
}
