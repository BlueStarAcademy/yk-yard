import type { DefenseDifficulty } from "./defense";

export type DefensePoint = { x: number; y: number };
export type DefenseSlotPos = { id: number; x: number; y: number };

export type DefenseBackground = {
  id: string;
  difficulty: DefenseDifficulty;
  src: string;
};

export type DefenseRoadLayout = {
  id: string;
  difficulty: DefenseDifficulty;
  path: readonly DefensePoint[];
  slots: readonly DefenseSlotPos[];
};

function slots(points: Array<[number, number]>): DefenseSlotPos[] {
  return points.map(([x, y], id) => ({ id, x, y }));
}

export const DEFENSE_BACKGROUNDS: readonly DefenseBackground[] = [
  { id: "normal-01", difficulty: "normal", src: "/images/play/defense-bg-normal-01.webp" },
  { id: "normal-02", difficulty: "normal", src: "/images/play/defense-bg-normal-02.webp" },
  { id: "normal-03", difficulty: "normal", src: "/images/play/defense-bg-normal-03.webp" },
  { id: "normal-04", difficulty: "normal", src: "/images/play/defense-bg-normal-04.webp" },
  { id: "normal-05", difficulty: "normal", src: "/images/play/defense-bg-normal-05.webp" },
  { id: "hard-01", difficulty: "hard", src: "/images/play/defense-bg-hard-01.webp" },
  { id: "hard-02", difficulty: "hard", src: "/images/play/defense-bg-hard-02.webp" },
  { id: "hard-03", difficulty: "hard", src: "/images/play/defense-bg-hard-03.webp" },
  { id: "hard-04", difficulty: "hard", src: "/images/play/defense-bg-hard-04.webp" },
  { id: "hard-05", difficulty: "hard", src: "/images/play/defense-bg-hard-05.webp" },
  { id: "hell-01", difficulty: "hell", src: "/images/play/defense-bg-hell-01.webp" },
  { id: "hell-02", difficulty: "hell", src: "/images/play/defense-bg-hell-02.webp" },
  { id: "hell-03", difficulty: "hell", src: "/images/play/defense-bg-hell-03.webp" },
  { id: "hell-04", difficulty: "hell", src: "/images/play/defense-bg-hell-04.webp" },
  { id: "hell-05", difficulty: "hell", src: "/images/play/defense-bg-hell-05.webp" },
] as const;

/** 입구에서 사무소까지 한 줄. 교차·분기는 없다. */
export const DEFENSE_ROADS: readonly DefenseRoadLayout[] = [
  {
    id: "normal-zigzag",
    difficulty: "normal",
    path: [
      { x: 14, y: 16 },
      { x: 86, y: 16 },
      { x: 86, y: 38 },
      { x: 14, y: 38 },
      { x: 14, y: 60 },
      { x: 86, y: 60 },
      { x: 86, y: 76 },
      { x: 50, y: 76 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [28, 27],
      [44, 27],
      [60, 27],
      [74, 27],
      [26, 49],
      [42, 49],
      [58, 49],
      [74, 49],
      [24, 70],
      [40, 70],
      [64, 68],
      [74, 68],
    ]),
  },
  {
    id: "normal-wide-c",
    difficulty: "normal",
    path: [
      { x: 18, y: 14 },
      { x: 82, y: 14 },
      { x: 82, y: 70 },
      { x: 22, y: 70 },
      { x: 22, y: 84 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [30, 26],
      [46, 26],
      [60, 26],
      [70, 36],
      [70, 50],
      [70, 62],
      [54, 58],
      [38, 58],
      [24, 58],
      [11, 78],
      [34, 42],
      [48, 42],
    ]),
  },
  {
    id: "normal-open-l",
    difficulty: "normal",
    path: [
      { x: 20, y: 14 },
      { x: 20, y: 72 },
      { x: 80, y: 72 },
      { x: 80, y: 84 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [32, 24],
      [32, 40],
      [32, 56],
      [8, 28],
      [8, 44],
      [8, 60],
      [46, 60],
      [60, 60],
      [74, 60],
      [90, 64],
      [91, 78],
      [36, 80],
    ]),
  },
  {
    id: "normal-gentle-s",
    difficulty: "normal",
    path: [
      { x: 16, y: 14 },
      { x: 72, y: 14 },
      { x: 72, y: 40 },
      { x: 28, y: 40 },
      { x: 28, y: 66 },
      { x: 78, y: 66 },
      { x: 78, y: 84 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [32, 26],
      [48, 26],
      [61, 26],
      [84, 28],
      [40, 52],
      [56, 52],
      [16, 52],
      [40, 76],
      [56, 76],
      [89, 74],
      [66, 52],
      [16, 78],
    ]),
  },
  {
    id: "normal-horseshoe",
    difficulty: "normal",
    path: [
      { x: 50, y: 14 },
      { x: 84, y: 14 },
      { x: 84, y: 52 },
      { x: 16, y: 52 },
      { x: 16, y: 78 },
      { x: 50, y: 78 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [50, 26],
      [64, 26],
      [38, 26],
      [72, 40],
      [58, 40],
      [46, 40],
      [20, 40],
      [28, 64],
      [46, 64],
      [64, 64],
      [76, 64],
      [34, 40],
    ]),
  },
  {
    id: "hard-tight-s",
    difficulty: "hard",
    path: [
      { x: 12, y: 12 },
      { x: 88, y: 12 },
      { x: 88, y: 31 },
      { x: 12, y: 31 },
      { x: 12, y: 50 },
      { x: 88, y: 50 },
      { x: 88, y: 69 },
      { x: 50, y: 69 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [28, 21],
      [46, 21],
      [64, 21],
      [77, 21.5],
      [28, 40],
      [46, 40],
      [64, 40],
      [78, 40],
      [28, 60],
      [46, 60],
      [64, 60],
      [77, 59.5],
    ]),
  },
  {
    id: "hard-switchback",
    difficulty: "hard",
    path: [
      { x: 12, y: 13 },
      { x: 88, y: 13 },
      { x: 88, y: 32 },
      { x: 24, y: 32 },
      { x: 24, y: 51 },
      { x: 78, y: 51 },
      { x: 78, y: 70 },
      { x: 28, y: 70 },
      { x: 28, y: 84 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [28, 22],
      [46, 22],
      [64, 22],
      [76, 22],
      [36, 41],
      [52, 41],
      [68, 41],
      [40, 60],
      [56, 60],
      [67, 60.5],
      [14, 60],
      [64, 78],
    ]),
  },
  {
    id: "hard-serpentine",
    difficulty: "hard",
    path: [
      { x: 14, y: 12 },
      { x: 52, y: 12 },
      { x: 52, y: 30 },
      { x: 86, y: 30 },
      { x: 86, y: 49 },
      { x: 18, y: 49 },
      { x: 18, y: 68 },
      { x: 80, y: 68 },
      { x: 80, y: 84 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [30, 21],
      [41, 22],
      [66, 21],
      [74, 40],
      [36, 40],
      [52, 40],
      [30, 58],
      [48, 58],
      [66, 58],
      [32, 76],
      [50, 76],
      [68, 76],
    ]),
  },
  {
    id: "hard-hook",
    difficulty: "hard",
    path: [
      { x: 84, y: 12 },
      { x: 16, y: 12 },
      { x: 16, y: 32 },
      { x: 70, y: 32 },
      { x: 70, y: 52 },
      { x: 16, y: 52 },
      { x: 16, y: 72 },
      { x: 84, y: 72 },
      { x: 84, y: 84 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [32, 22],
      [50, 22],
      [68, 22],
      [82, 22],
      [30, 42],
      [46, 42],
      [82, 42],
      [30, 62],
      [48, 62],
      [66, 62],
      [32, 80],
      [82, 62],
    ]),
  },
  {
    id: "hard-pinch",
    difficulty: "hard",
    path: [
      { x: 16, y: 12 },
      { x: 84, y: 12 },
      { x: 84, y: 32 },
      { x: 34, y: 32 },
      { x: 34, y: 52 },
      { x: 84, y: 52 },
      { x: 84, y: 72 },
      { x: 16, y: 72 },
      { x: 16, y: 84 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [32, 22],
      [50, 22],
      [68, 22],
      [46, 42],
      [62, 42],
      [22, 42],
      [46, 62],
      [62, 62],
      [22, 62],
      [32, 64],
      [70, 80],
      [73, 62],
    ]),
  },
  {
    id: "hell-dense-s",
    difficulty: "hell",
    path: [
      { x: 12, y: 11 },
      { x: 88, y: 11 },
      { x: 88, y: 29 },
      { x: 12, y: 29 },
      { x: 12, y: 47 },
      { x: 88, y: 47 },
      { x: 88, y: 65 },
      { x: 12, y: 65 },
      { x: 12, y: 80 },
      { x: 50, y: 80 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [28, 20],
      [46, 20],
      [64, 20],
      [76, 20],
      [28, 38],
      [46, 38],
      [64, 38],
      [76, 38],
      [28, 56],
      [46, 56],
      [64, 56],
      [76, 56],
    ]),
  },
  {
    id: "hell-coil",
    difficulty: "hell",
    path: [
      { x: 16, y: 14 },
      { x: 84, y: 14 },
      { x: 84, y: 76 },
      { x: 56, y: 76 },
      { x: 56, y: 32 },
      { x: 28, y: 32 },
      { x: 28, y: 60 },
      { x: 44, y: 60 },
      { x: 44, y: 84 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [32, 22],
      [48, 22],
      [66, 22],
      [73, 44],
      [73, 59],
      [42, 44],
      [16, 44],
      [16, 68],
      [32, 72],
      [68, 68],
      [16, 56],
      [70, 84],
    ]),
  },
  {
    id: "hell-gauntlet",
    difficulty: "hell",
    path: [
      { x: 12, y: 12 },
      { x: 42, y: 12 },
      { x: 42, y: 30 },
      { x: 88, y: 30 },
      { x: 88, y: 48 },
      { x: 14, y: 48 },
      { x: 14, y: 66 },
      { x: 86, y: 66 },
      { x: 86, y: 80 },
      { x: 50, y: 80 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [26, 22],
      [54, 22],
      [54, 40],
      [72, 40],
      [28, 40],
      [28, 57],
      [46, 57],
      [64, 57],
      [90, 58],
      [32, 74],
      [82, 22],
      [80, 56],
    ]),
  },
  {
    id: "hell-weave",
    difficulty: "hell",
    path: [
      { x: 88, y: 12 },
      { x: 12, y: 12 },
      { x: 12, y: 30 },
      { x: 76, y: 30 },
      { x: 76, y: 48 },
      { x: 18, y: 48 },
      { x: 18, y: 66 },
      { x: 84, y: 66 },
      { x: 84, y: 80 },
      { x: 50, y: 80 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [30, 21],
      [48, 21],
      [66, 21],
      [28, 39],
      [46, 39],
      [64, 39],
      [32, 57],
      [50, 57],
      [68, 57],
      [32, 74],
      [39, 81.5],
      [78, 58],
    ]),
  },
  {
    id: "hell-hairpin",
    difficulty: "hell",
    path: [
      { x: 14, y: 12 },
      { x: 86, y: 12 },
      { x: 86, y: 30 },
      { x: 26, y: 30 },
      { x: 26, y: 48 },
      { x: 86, y: 48 },
      { x: 86, y: 66 },
      { x: 26, y: 66 },
      { x: 26, y: 80 },
      { x: 50, y: 80 },
      { x: 50, y: 84 },
    ],
    slots: slots([
      [30, 21],
      [48, 21],
      [66, 21],
      [40, 39],
      [56, 39],
      [72, 39],
      [40, 57],
      [56, 57],
      [72, 57],
      [30, 58],
      [64, 74],
      [78, 74],
    ]),
  },
] as const;

const DEFAULT_BACKGROUND_ID = "normal-01";
const DEFAULT_ROAD_ID = "normal-zigzag";

export function backgroundsFor(difficulty: DefenseDifficulty) {
  return DEFENSE_BACKGROUNDS.filter((item) => item.difficulty === difficulty);
}

export function roadsFor(difficulty: DefenseDifficulty) {
  return DEFENSE_ROADS.filter((item) => item.difficulty === difficulty);
}

export function defenseBackgroundOf(id?: string | null) {
  return DEFENSE_BACKGROUNDS.find((item) => item.id === id) ?? DEFENSE_BACKGROUNDS[0];
}

export function defenseRoadOf(id?: string | null) {
  return DEFENSE_ROADS.find((item) => item.id === id) ?? DEFENSE_ROADS[0];
}

export function isDefenseBackgroundId(value: string) {
  return DEFENSE_BACKGROUNDS.some((item) => item.id === value);
}

export function isDefenseRoadId(value: string) {
  return DEFENSE_ROADS.some((item) => item.id === value);
}

function nextUnit(seed: number) {
  const next = (Math.imul(seed >>> 0, 1664525) + 1013904223) >>> 0;
  return { seed: next, value: next / 0x100000000 };
}

export function pickDefenseMap(difficulty: DefenseDifficulty, seed: number) {
  const backgrounds = backgroundsFor(difficulty);
  const roads = roadsFor(difficulty);
  let state = (seed || 1) >>> 0;
  const bgRoll = nextUnit(state);
  state = bgRoll.seed;
  const roadRoll = nextUnit(state);
  const background = backgrounds[Math.floor(bgRoll.value * backgrounds.length)] ?? backgrounds[0];
  const road = roads[Math.floor(roadRoll.value * roads.length)] ?? roads[0];
  return {
    backgroundId: background?.id ?? DEFAULT_BACKGROUND_ID,
    roadId: road?.id ?? DEFAULT_ROAD_ID,
  };
}

export function resolveDefenseMap(
  difficulty: DefenseDifficulty,
  seed: number,
  backgroundId?: string | null,
  roadId?: string | null,
) {
  const picked = pickDefenseMap(difficulty, seed);
  const background =
    backgroundId && isDefenseBackgroundId(backgroundId) && defenseBackgroundOf(backgroundId).difficulty === difficulty
      ? defenseBackgroundOf(backgroundId)
      : defenseBackgroundOf(picked.backgroundId);
  const road =
    roadId && isDefenseRoadId(roadId) && defenseRoadOf(roadId).difficulty === difficulty
      ? defenseRoadOf(roadId)
      : defenseRoadOf(picked.roadId);
  return { backgroundId: background.id, roadId: road.id, background, road };
}

export function pathLengthTable(path: readonly DefensePoint[]) {
  const lengths = [0];
  for (let i = 1; i < path.length; i += 1) {
    const prev = path[i - 1];
    const next = path[i];
    lengths.push(lengths[i - 1] + Math.hypot(next.x - prev.x, next.y - prev.y));
  }
  return { lengths, total: lengths[lengths.length - 1] || 1 };
}

export function pointOnDefensePath(
  path: readonly DefensePoint[],
  progress: number,
  lane: number,
  roadHalf: number,
) {
  const { lengths, total } = pathLengthTable(path);
  const distance = (Math.max(0, Math.min(100, progress)) / 100) * total;
  let index = 1;
  while (index < lengths.length - 1 && lengths[index] < distance) index += 1;
  const start = path[index - 1];
  const end = path[index];
  const span = lengths[index] - lengths[index - 1] || 1;
  const t = (distance - lengths[index - 1]) / span;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy) || 1;
  const offset = Math.max(-roadHalf + 0.8, Math.min(roadHalf - 0.8, lane));
  return {
    x: start.x + dx * t + (-dy / len) * offset,
    y: start.y + dy * t + (dx / len) * offset,
  };
}

function distPointToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const span = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / span));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

export function distanceToPath(path: readonly DefensePoint[], x: number, y: number) {
  let best = Infinity;
  for (let i = 1; i < path.length; i += 1) {
    const prev = path[i - 1];
    const next = path[i];
    best = Math.min(best, distPointToSegment(x, y, prev.x, prev.y, next.x, next.y));
  }
  return best;
}

function clampSlot(value: number) {
  return Math.max(8, Math.min(92, value));
}

/** 길 옆에 12칸을 둔다. 길 위나 다른 칸과 겹치지 않게 고른다. */
export function slotsBesidePath(path: readonly DefensePoint[], roadHalf: number, count = 12): DefenseSlotPos[] {
  const { total } = pathLengthTable(path);
  const samples = 48;
  const candidates: Array<{ x: number; y: number; along: number; clear: number }> = [];
  const minClear = roadHalf + 3.4;
  for (let i = 0; i < samples; i += 1) {
    const along = 0.08 + (i / (samples - 1)) * 0.82;
    const point = pointOnDefensePath(path, along * 100, 0, roadHalf);
    const ahead = pointOnDefensePath(path, Math.min(100, along * 100 + 1.4), 0, roadHalf);
    const dx = ahead.x - point.x;
    const dy = ahead.y - point.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (const side of [1, -1] as const) {
      for (const reach of [roadHalf + 7.4, roadHalf + 9.2, roadHalf + 6.2]) {
        const x = clampSlot(point.x + nx * side * reach);
        const y = clampSlot(point.y + ny * side * reach);
        if (y > 90) continue;
        const clear = distanceToPath(path, x, y);
        if (clear < minClear) continue;
        candidates.push({ x, y, along, clear });
      }
    }
  }

  const picked: DefenseSlotPos[] = [];
  const used = new Set<number>();
  for (let slot = 0; slot < count; slot += 1) {
    const target = 0.1 + (slot / Math.max(1, count - 1)) * 0.78;
    let bestIndex = -1;
    let bestScore = -Infinity;
    for (let i = 0; i < candidates.length; i += 1) {
      if (used.has(i)) continue;
      const cand = candidates[i];
      if (picked.some((other) => Math.hypot(other.x - cand.x, other.y - cand.y) < 11.2)) continue;
      const score = -Math.abs(cand.along - target) * 40 + cand.clear;
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
    if (bestIndex < 0) {
      for (let i = 0; i < candidates.length; i += 1) {
        if (used.has(i)) continue;
        const cand = candidates[i];
        if (picked.some((other) => Math.hypot(other.x - cand.x, other.y - cand.y) < 9.4)) continue;
        bestIndex = i;
        break;
      }
    }
    if (bestIndex < 0) break;
    used.add(bestIndex);
    const cand = candidates[bestIndex];
    picked.push({
      id: slot,
      x: Math.round(cand.x * 10) / 10,
      y: Math.round(cand.y * 10) / 10,
    });
  }

  while (picked.length < count) {
    const id = picked.length;
    picked.push({ id, x: 12 + (id % 4) * 22, y: 22 + Math.floor(id / 4) * 20 });
  }
  return picked;
}

const SLOT_CACHE = new Map<string, DefenseSlotPos[]>();

export function slotsForRoad(roadId: string | null | undefined, roadHalf: number) {
  const road = defenseRoadOf(roadId);
  const cached = SLOT_CACHE.get(road.id);
  if (cached) return cached;
  const next = road.slots?.length === 12 ? [...road.slots] : slotsBesidePath(road.path, roadHalf);
  SLOT_CACHE.set(road.id, next);
  return next;
}

export function roadPathPoints(roadId: string | null | undefined) {
  return defenseRoadOf(roadId)
    .path.map((point) => `${point.x},${point.y}`)
    .join(" ");
}
