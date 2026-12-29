import type { JobId, JobMode } from "@/src/lib/balance";
import type { PuzzlePiece } from "./puzzle";

export const PLAN_SCOOP = { w: 543, h: 966 } as const;
export const PLAN_PUZZLE = { w: 544, h: 966 } as const;
export const PLAN_FARM = { w: 544, h: 966 } as const;

export const PLAN_ART = {
  select: "/images/play/plan/jpg-0.webp",
  scoopPlay: "/images/play/expo/play-bg.webp?v=clay2",
  scoopScreen: "/images/play/plan/jpg-1.webp",
  puzzlePlay: "/images/play/job-bg-stack-steel.webp?v=casual1",
  farmPlay: "/images/play/job-bg-crush-gravel.webp?v=casual1",
  scoopMain: "/images/play/expo/play-bg.webp?v=clay2",
  puzzleMain: "/images/play/job-bg-stack-steel.webp?v=casual1",
  farmMain: "/images/play/job-bg-crush-gravel.webp?v=casual1",
  brandField: "/images/play/job-bg-roll-grade.webp?v=casual1",
  compactField: "/images/play/job-bg-roll-grade.webp?v=casual1",
  millField: "/images/play/job-bg-mill-road.webp?v=casual1",
  paveField: "/images/play/job-bg-pave-asphalt.webp?v=casual1",
  haulField: "/images/play/job-bg-haul-rubble.webp?v=casual1",
  crushField: "/images/play/job-bg-crush-rock.webp?v=casual1",
  scoopExcavator: "/images/play/plan/scoop-excavator.webp",
  scoopTruck: "/images/play/scoop-truck.webp?v=dump1",
  puzzleExcavator: "/images/play/plan/puzzle-excavator.webp",
  puzzleManitou: "/images/play/plan/puzzle-manitou.webp",
  puzzleVan: "/images/play/plan/puzzle-van.webp",
  puzzleTractor: "/images/play/plan/puzzle-tractor.webp",
  puzzleRoller: "/images/play/plan/puzzle-roller.webp",
  farmRig: "/images/play/plan/farm-rig.webp",
  farmHay: "/images/play/plan/farm-hay.webp",
  farmHayB: "/images/play/plan/farm-hay-b.webp",
  farmHayC: "/images/play/plan/farm-hay-c.webp",
  farmRock: "/images/play/plan/farm-rock.webp",
  farmGate: "/images/play/plan/farm-gate.webp",
} as const;

export const SCOOP_LAYOUT = {
  excavator: { x: -22, y: 402, w: 318, h: 308 },
  truck: { x: 258, y: 502, w: 226, h: 194 },
} as const;

export const FARM_LAYOUT = {
  rig: { x: 176, y: 492, w: 192, h: 208 },
  hay: { x: 206, y: 318, w: 132, h: 69 },
  hayB: { x: 195, y: 241, w: 99, h: 88 },
  hayC: { x: 326, y: 241, w: 99, h: 88 },
  hayD: { x: 315, y: 186, w: 72, h: 46 },
  rock: { x: 257, y: 183, w: 36, h: 23 },
  gate: { x: 63, y: 234, w: 141, h: 103 },
} as const;

export const PUZZLE_BOARD_PX = {
  left: 22,
  top: 322,
  right: 442,
  bottom: 742,
} as const;

export const PUZZLE_GRID4 = {
  xs: [22, 127, 232, 337, 442],
  ys: [322, 427, 532, 637, 742],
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
  "gold-vein": PLAN_ART.millField,
  "diamond-cut": PLAN_ART.paveField,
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

function puzzleAxis(edges: number[], index: number) {
  if (index >= 0 && index < edges.length) return edges[index];
  if (index < 0) {
    const step = (edges[1] ?? edges[0]) - edges[0];
    return edges[0] + step * index;
  }
  const last = edges.length - 1;
  const step = edges[last] - (edges[last - 1] ?? edges[last]);
  return edges[last] + step * (index - last);
}

export function puzzlePieceBox(piece: PuzzlePiece, size: number) {
  const { xs, ys } = puzzleEdges(size);
  const x = puzzleAxis(xs, piece.x);
  const y = puzzleAxis(ys, piece.y);
  const x2 = piece.dir === "h" ? puzzleAxis(xs, piece.x + piece.len) : puzzleAxis(xs, piece.x + 1);
  const y2 = piece.dir === "v" ? puzzleAxis(ys, piece.y + piece.len) : puzzleAxis(ys, piece.y + 1);
  return { x, y, w: x2 - x, h: y2 - y };
}

export function puzzleSprite(piece: PuzzlePiece) {
  return {
    src: `/images/play/${piece.brandId}.webp`,
    native: "h" as const,
    label: puzzleLabel(piece),
  };
}

export function puzzleLabel(piece: PuzzlePiece) {
  if (piece.service || piece.brandId === "manitou") return "텔레핸들러";
  if (piece.brandId === "yanmar") return "굴착기";
  if (piece.brandId === "johndeere") return "트랙터";
  if (piece.brandId === "hamm") return "롤러";
  if (piece.brandId === "gehl") return "로더";
  if (piece.brandId === "wirtgen") return "밀링";
  if (piece.brandId === "voegle") return "페이버";
  if (piece.brandId === "kleemann") return "크러셔";
  return "장비";
}

export function scoopOrdinal(index: number) {
  if (index <= 0) return "첫 번째 삽";
  if (index === 1) return "두 번째 삽";
  return "세 번째 삽";
}
