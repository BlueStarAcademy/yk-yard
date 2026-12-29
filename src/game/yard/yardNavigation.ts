import {
  LOTS,
  REGION_IDS,
  REGION_META,
  type RegionId,
} from "@/src/lib/layout";
import { COMMISSION_BLOCKS } from "@/src/lib/commissionOffice";
import { OFFICE_BLOCK_RADIUS } from "@/src/game/models/officeModel";
import { FACILITY_YARD_SCALE } from "@/src/lib/layout";
import { SITE_BUILDING_IDS } from "@/src/lib/site-buildings";
import {
  WORKSTATION_DEPTH,
  WORKSTATION_WIDTH,
  WORKSTATION_YAW,
  workstationLocalToWorld,
  workstationPlacement,
  type WorkstationKind,
} from "@/src/lib/workstations";

const S = FACILITY_YARD_SCALE;
export const BLOCKS = [
  { x: LOTS.office.x, z: LOTS.office.z, r: OFFICE_BLOCK_RADIUS },
  { x: LOTS.warehouse.x, z: LOTS.warehouse.z, r: 1.86 * S },
  { x: LOTS.gravelWarehouse.x, z: LOTS.gravelWarehouse.z, r: 1.86 * S },
  { x: LOTS.steelWarehouse.x, z: LOTS.steelWarehouse.z, r: 1.86 * S },
  { x: LOTS.goldPlant.x, z: LOTS.goldPlant.z, r: 1.8 * S },
  { x: LOTS.diamondPlant.x, z: LOTS.diamondPlant.z, r: 1.8 * S },
  { x: LOTS.workshop.x, z: LOTS.workshop.z, r: 1.96 * S },
  { x: LOTS.hangar.x, z: LOTS.hangar.z, r: 2.06 * S },
  { x: LOTS.exchange.x, z: LOTS.exchange.z, r: 1.7 * S },
  { x: LOTS.cafe.x, z: LOTS.cafe.z, r: 2.45 * S },
  { x: LOTS.parking.x, z: LOTS.parking.z, r: 1.72 * S },
  ...SITE_BUILDING_IDS.map((id) => ({ x: LOTS[id].x, z: LOTS[id].z, r: 1.78 * S })),
  ...COMMISSION_BLOCKS,
];

export type Point = { x: number; z: number };
export type Placement = ReturnType<typeof workstationPlacement>;

export const placementCache = new Map<string, Record<WorkstationKind, Placement>>();

export function placementsFor(unlocked: string[]) {
  const key = unlocked.join("|");
  let hit = placementCache.get(key);
  if (!hit) {
    hit = {
      dirt: workstationPlacement("dirt", unlocked),
      gravel: workstationPlacement("gravel", unlocked),
      steel: workstationPlacement("steel", unlocked),
    };
    if (placementCache.size > 40) placementCache.clear();
    placementCache.set(key, hit);
  }
  return hit;
}

export function insideWorkstation(x: number, z: number, place: Point, margin = 0.35) {
  const dx = x - place.x;
  const dz = z - place.z;
  const c = Math.cos(WORKSTATION_YAW);
  const s = Math.sin(WORKSTATION_YAW);
  const lx = c * dx - s * dz;
  const lz = s * dx + c * dz;
  return Math.abs(lx) < WORKSTATION_WIDTH / 2 + margin && Math.abs(lz) < WORKSTATION_DEPTH / 2 + margin;
}

export function inRegion(x: number, z: number, region: RegionId, inset = 1.15) {
  const bounds = REGION_META[region].bounds;
  return x > bounds.minX + inset && x < bounds.maxX - inset && z > bounds.minZ + inset && z < bounds.maxZ - inset;
}

export function regionsTouch(a: RegionId, b: RegionId) {
  const A = REGION_META[a].bounds;
  const B = REGION_META[b].bounds;
  const gap = 0.5;
  const overlapX = Math.min(A.maxX, B.maxX) - Math.max(A.minX, B.minX);
  const overlapZ = Math.min(A.maxZ, B.maxZ) - Math.max(A.minZ, B.minZ);
  const adjacentX = Math.abs(A.maxX - B.minX) <= gap || Math.abs(B.maxX - A.minX) <= gap;
  const adjacentZ = Math.abs(A.maxZ - B.minZ) <= gap || Math.abs(B.maxZ - A.minZ) <= gap;
  return (adjacentX && overlapZ > 2) || (adjacentZ && overlapX > 2);
}

export function inCorridor(x: number, z: number, unlocked: string[]) {
  for (let i = 0; i < REGION_IDS.length; i += 1) {
    const a = REGION_IDS[i];
    if (!unlocked.includes(a)) continue;
    for (let j = i + 1; j < REGION_IDS.length; j += 1) {
      const b = REGION_IDS[j];
      if (!unlocked.includes(b) || !regionsTouch(a, b)) continue;
      const A = REGION_META[a].bounds;
      const B = REGION_META[b].bounds;
      const overlapX = Math.min(A.maxX, B.maxX) - Math.max(A.minX, B.minX);
      const overlapZ = Math.min(A.maxZ, B.maxZ) - Math.max(A.minZ, B.minZ);
      if (overlapX > 2) {
        const z0 = Math.min(A.maxZ, B.maxZ) - 1.5;
        const z1 = Math.max(A.minZ, B.minZ) + 1.5;
        const x0 = Math.max(A.minX, B.minX) + 1.1;
        const x1 = Math.min(A.maxX, B.maxX) - 1.1;
        if (x > x0 && x < x1 && z > z0 && z < z1) return true;
      }
      if (overlapZ > 2) {
        const x0 = Math.min(A.maxX, B.maxX) - 1.5;
        const x1 = Math.max(A.minX, B.minX) + 1.5;
        const z0 = Math.max(A.minZ, B.minZ) + 1.1;
        const z1 = Math.min(A.maxZ, B.maxZ) - 1.1;
        if (x > x0 && x < x1 && z > z0 && z < z1) return true;
      }
    }
  }
  return false;
}

export function walkable(x: number, z: number, unlocked: string[]) {
  const open = REGION_IDS.some((region) => unlocked.includes(region) && inRegion(x, z, region));
  if (!open && !inCorridor(x, z, unlocked)) return false;
  if (!BLOCKS.every((block) => Math.hypot(x - block.x, z - block.z) > block.r)) return false;
  const places = placementsFor(unlocked);
  return (Object.keys(places) as WorkstationKind[]).every(
    (kind) => !places[kind].visible || !insideWorkstation(x, z, places[kind]),
  );
}

export function pathClear(ax: number, az: number, bx: number, bz: number, unlocked: string[]) {
  for (let i = 0; i <= 10; i += 1) {
    const t = i / 10;
    if (!walkable(ax + (bx - ax) * t, az + (bz - az) * t, unlocked)) return false;
  }
  return true;
}

export function pickTarget(unlocked: string[], from: { x: number; z: number }, lane: number) {
  const regions = REGION_IDS.filter((region) => unlocked.includes(region));
  let fallback: { x: number; z: number } | null = null;
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const region = regions[(lane + attempt) % Math.max(1, regions.length)] ?? "starter";
    const bounds = REGION_META[region].bounds;
    const x = bounds.minX + 1.4 + Math.random() * Math.max(0.4, bounds.maxX - bounds.minX - 2.8);
    const z = bounds.minZ + 1.4 + Math.random() * Math.max(0.4, bounds.maxZ - bounds.minZ - 2.8);
    if (!walkable(x, z, unlocked)) continue;
    if (Math.hypot(x - from.x, z - from.z) < 1.6) continue;
    if (pathClear(from.x, from.z, x, z, unlocked)) return { x, z };
    fallback ??= { x, z };
  }
  return fallback ?? { x: from.x, z: from.z };
}

export function steerStep(x: number, z: number, dx: number, dz: number, step: number, unlocked: string[]) {
  const len = Math.hypot(dx, dz) || 1;
  const fx = dx / len;
  const fz = dz / len;
  const dirs = [
    [fx, fz],
    [fx * 0.72 - fz * 0.7, fz * 0.72 + fx * 0.7],
    [fx * 0.72 + fz * 0.7, fz * 0.72 - fx * 0.7],
    [-fz, fx],
    [fz, -fx],
  ] as const;
  for (const [sx, sz] of dirs) {
    const nx = x + sx * step;
    const nz = z + sz * step;
    if (walkable(nx, nz, unlocked)) return { x: nx, z: nz, hx: sx, hz: sz };
  }
  return null;
}

export function angleDiff(to: number, from: number) {
  let diff = to - from;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function stationEntrance(place: Placement, unlocked: string[]) {
  const candidates = [
    [0, 2.45],
    [0, 2.15],
    [0.45, 2.45],
    [-0.45, 2.45],
    [0, 2.85],
    [2.45, 0.3],
    [2.45, 1.0],
  ];
  for (const [x, z] of candidates) {
    const point = workstationLocalToWorld(place, x, z);
    if (walkable(point.x, point.z, unlocked)) return { point, x, z };
  }
  return { point: workstationLocalToWorld(place, 0, 2.45), x: 0, z: 2.45 };
}

type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };

// Trees and fixed props standing in the open starter yard.
const SCENERY = [
  { x: -6.6, z: -5.6, r: 0.75 },
  { x: 6.7, z: -5.4, r: 0.75 },
  { x: -6.4, z: 5.7, r: 0.75 },
  { x: 6.5, z: 5.8, r: 0.75 },
  { x: -7.1, z: -6.2, r: 0.7 },
  { x: 7.2, z: -6.0, r: 0.7 },
  { x: 0, z: 5.55, r: 1.35 },
  { x: -5.4, z: 4.0, r: 0.65 },
  { x: -6.2, z: 4.6, r: 0.45 },
  { x: 1.6, z: 5.1, r: 0.65 },
];

type NavGrid = {
  minI: number;
  minJ: number;
  cols: number;
  rows: number;
  cells: Uint8Array;
  areas: Rect[];
  places: Placement[];
};

const NAV_STEP = 0.7;
const navCache = new Map<string, NavGrid>();

function navGrid(unlocked: string[]): NavGrid {
  const key = unlocked.join("|");
  const hit = navCache.get(key);
  if (hit) return hit;

  const regions = REGION_IDS.filter((id) => unlocked.includes(id));
  const areas: Rect[] = regions.map((id) => {
    const b = REGION_META[id].bounds;
    return { minX: b.minX + 1.15, maxX: b.maxX - 1.15, minZ: b.minZ + 1.15, maxZ: b.maxZ - 1.15 };
  });
  for (let i = 0; i < regions.length; i++) {
    for (let j = i + 1; j < regions.length; j++) {
      const a = regions[i];
      const b = regions[j];
      if (!regionsTouch(a, b)) continue;
      const A = REGION_META[a].bounds;
      const B = REGION_META[b].bounds;
      const overlapX = Math.min(A.maxX, B.maxX) - Math.max(A.minX, B.minX);
      const overlapZ = Math.min(A.maxZ, B.maxZ) - Math.max(A.minZ, B.minZ);
      if (overlapX > 2) {
        areas.push({
          minX: Math.max(A.minX, B.minX) + 1.1,
          maxX: Math.min(A.maxX, B.maxX) - 1.1,
          minZ: Math.min(A.maxZ, B.maxZ) - 1.5,
          maxZ: Math.max(A.minZ, B.minZ) + 1.5,
        });
      }
      if (overlapZ > 2) {
        areas.push({
          minX: Math.min(A.maxX, B.maxX) - 1.5,
          maxX: Math.max(A.minX, B.minX) + 1.5,
          minZ: Math.max(A.minZ, B.minZ) + 1.1,
          maxZ: Math.min(A.maxZ, B.maxZ) - 1.1,
        });
      }
    }
  }

  const bounds = regions.length ? regions.map((id) => REGION_META[id].bounds) : [REGION_META.starter.bounds];
  const minI = Math.floor(Math.min(...bounds.map((b) => b.minX)) / NAV_STEP) - 1;
  const maxI = Math.ceil(Math.max(...bounds.map((b) => b.maxX)) / NAV_STEP) + 1;
  const minJ = Math.floor(Math.min(...bounds.map((b) => b.minZ)) / NAV_STEP) - 1;
  const maxJ = Math.ceil(Math.max(...bounds.map((b) => b.maxZ)) / NAV_STEP) + 1;
  const cols = maxI - minI + 1;
  const rows = maxJ - minJ + 1;
  const grid: NavGrid = {
    minI, minJ, cols, rows,
    cells: new Uint8Array(cols * rows),
    areas,
    places: Object.values(placementsFor(unlocked)).filter((place) => place.visible),
  };
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      grid.cells[j * cols + i] = gridWalkable(grid, (i + minI) * NAV_STEP, (j + minJ) * NAV_STEP) ? 1 : 0;
    }
  }
  if (navCache.size >= 4) navCache.clear();
  navCache.set(key, grid);
  return grid;
}

function gridWalkable(grid: NavGrid, x: number, z: number) {
  let open = false;
  for (const a of grid.areas) {
    if (x > a.minX && x < a.maxX && z > a.minZ && z < a.maxZ) {
      open = true;
      break;
    }
  }
  if (!open) return false;
  for (const b of BLOCKS) {
    const dx = x - b.x;
    const dz = z - b.z;
    if (dx * dx + dz * dz <= b.r * b.r) return false;
  }
  for (const b of SCENERY) {
    const dx = x - b.x;
    const dz = z - b.z;
    if (dx * dx + dz * dz <= b.r * b.r) return false;
  }
  for (const place of grid.places) {
    if (insideWorkstation(x, z, place)) return false;
  }
  return true;
}

export function yardRoamWalkable(x: number, z: number, unlocked: string[]) {
  return gridWalkable(navGrid(unlocked), x, z);
}

function clearLine(grid: NavGrid, a: Point, b: Point) {
  const distance = Math.hypot(b.x - a.x, b.z - a.z);
  const count = Math.max(1, Math.ceil(distance / 0.08));
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    if (!gridWalkable(grid, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false;
  }
  return true;
}

function smoothLine(grid: NavGrid, a: Point, b: Point) {
  const distance = Math.hypot(b.x - a.x, b.z - a.z);
  if (distance < 0.001) return gridWalkable(grid, b.x, b.z);
  const px = -(b.z - a.z) / distance;
  const pz = (b.x - a.x) / distance;
  const count = Math.max(1, Math.ceil(distance / 0.08));
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = a.x + (b.x - a.x) * t;
    const z = a.z + (b.z - a.z) * t;
    if (!gridWalkable(grid, x, z)) return false;
    // Leave a little room around corners, tapering near the endpoints.
    const margin = Math.min(0.12, distance * t * 0.25, distance * (1 - t) * 0.25);
    if (margin > 0.01 &&
        (!gridWalkable(grid, x + px * margin, z + pz * margin) ||
         !gridWalkable(grid, x - px * margin, z - pz * margin))) return false;
  }
  return true;
}

function cellPoint(grid: NavGrid, index: number): Point {
  const i = index % grid.cols;
  const j = Math.floor(index / grid.cols);
  return { x: (i + grid.minI) * NAV_STEP, z: (j + grid.minJ) * NAV_STEP };
}

function connections(grid: NavGrid, point: Point) {
  const ci = Math.round(point.x / NAV_STEP) - grid.minI;
  const cj = Math.round(point.z / NAV_STEP) - grid.minJ;
  const result: { index: number; distance: number }[] = [];
  for (let radius = 1; radius <= 4; radius++) {
    for (let dj = -radius; dj <= radius; dj++) {
      for (let di = -radius; di <= radius; di++) {
        if (radius > 1 && Math.max(Math.abs(di), Math.abs(dj)) !== radius) continue;
        const i = ci + di;
        const j = cj + dj;
        if (i < 0 || j < 0 || i >= grid.cols || j >= grid.rows) continue;
        const index = j * grid.cols + i;
        if (!grid.cells[index]) continue;
        const p = cellPoint(grid, index);
        if (clearLine(grid, point, p)) result.push({ index, distance: Math.hypot(p.x - point.x, p.z - point.z) });
      }
    }
    if (result.length) break;
  }
  return result;
}

/** 해금된 기지 전체를 대상으로 건물을 피해 가는 경로. */
export function findYardPath(from: Point, to: Point, unlocked: string[]): Point[] | null {
  const grid = navGrid(unlocked);
  if (smoothLine(grid, from, to)) return [to];

  const starts = connections(grid, from);
  const goals = connections(grid, to);
  if (!starts.length || !goals.length) return null;

  const size = grid.cells.length;
  const costs = new Float32Array(size).fill(Infinity);
  const parents = new Int32Array(size).fill(-1);
  const closed = new Uint8Array(size);
  const goalCosts = new Map(goals.map((goal) => [goal.index, goal.distance]));
  const heap: { index: number; f: number }[] = [];

  const push = (index: number, f: number) => {
    let n = heap.length;
    heap.push({ index, f });
    while (n > 0) {
      const parent = (n - 1) >> 1;
      if (heap[parent].f <= f) break;
      heap[n] = heap[parent];
      n = parent;
    }
    heap[n] = { index, f };
  };
  const pop = () => {
    const root = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      let n = 0;
      while (true) {
        const left = n * 2 + 1;
        if (left >= heap.length) break;
        const right = left + 1;
        const child = right < heap.length && heap[right].f < heap[left].f ? right : left;
        if (heap[child].f >= last.f) break;
        heap[n] = heap[child];
        n = child;
      }
      heap[n] = last;
    }
    return root.index;
  };
  const heuristic = (index: number) => {
    const x = ((index % grid.cols) + grid.minI) * NAV_STEP;
    const z = (Math.floor(index / grid.cols) + grid.minJ) * NAV_STEP;
    return Math.hypot(to.x - x, to.z - z);
  };

  for (const start of starts) {
    costs[start.index] = start.distance;
    push(start.index, start.distance + heuristic(start.index));
  }

  let found = -1;
  let bestTotal = Infinity;
  while (heap.length) {
    if (heap[0].f >= bestTotal) break;
    const current = pop();
    if (closed[current]) continue;
    closed[current] = 1;
    const end = goalCosts.get(current);
    if (end !== undefined && costs[current] + end < bestTotal) {
      found = current;
      bestTotal = costs[current] + end;
    }

    const i = current % grid.cols;
    const j = Math.floor(current / grid.cols);
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= grid.cols || nj >= grid.rows) continue;
        const next = nj * grid.cols + ni;
        if (!grid.cells[next] || closed[next]) continue;
        if (di && dj && (!grid.cells[j * grid.cols + ni] || !grid.cells[nj * grid.cols + i])) continue;
        const midX = (i + di * 0.5 + grid.minI) * NAV_STEP;
        const midZ = (j + dj * 0.5 + grid.minJ) * NAV_STEP;
        if (!gridWalkable(grid, midX, midZ)) continue;
        const cost = costs[current] + (di && dj ? Math.SQRT2 : 1) * NAV_STEP;
        if (cost >= costs[next]) continue;
        costs[next] = cost;
        parents[next] = current;
        push(next, cost + heuristic(next));
      }
    }
  }
  if (found < 0) return null;

  const path: Point[] = [to];
  for (let index = found; index >= 0; index = parents[index]) path.push(cellPoint(grid, index));
  path.reverse();

  const smooth: Point[] = [];
  let origin = from;
  let cursor = 0;
  while (cursor < path.length) {
    // Extend the straight segment while the next waypoint remains visible.
    let next = cursor;
    while (next + 1 < path.length && smoothLine(grid, origin, path[next + 1])) next++;
    smooth.push(path[next]);
    origin = path[next];
    cursor = next + 1;
  }
  return smooth;
}

export type RoamPlan = {
  path: Point[];
  region: RegionId;
};

/** 열린 구역 전체에서 최근 방문한 곳과 다른 장비를 피해 목적지를 고른다. */
export function chooseYardRoam(
  from: Point,
  station: Placement,
  unlocked: string[],
  recent: Point[],
  others: Point[],
): RoamPlan | null {
  const grid = navGrid(unlocked);
  const regions = REGION_IDS.filter((id) => unlocked.includes(id));
  if (!regions.length) return null;

  const candidates: { point: Point; region: RegionId; score: number }[] = [];
  const count = 18 + regions.length * 8;
  for (let attempt = 0; attempt < count; attempt++) {
    const region = regions[attempt % regions.length];
    const b = REGION_META[region].bounds;
    const point = {
      x: b.minX + 1.5 + Math.random() * Math.max(0.4, b.maxX - b.minX - 3),
      z: b.minZ + 1.5 + Math.random() * Math.max(0.4, b.maxZ - b.minZ - 3),
    };
    if (!gridWalkable(grid, point.x, point.z)) continue;
    // Prefer open ground with room to turn.
    if (
      !gridWalkable(grid, point.x + 0.45, point.z) ||
      !gridWalkable(grid, point.x - 0.45, point.z) ||
      !gridWalkable(grid, point.x, point.z + 0.45) ||
      !gridWalkable(grid, point.x, point.z - 0.45)
    ) continue;

    const distance = Math.hypot(point.x - from.x, point.z - from.z);
    if (distance < 3.5) continue;
    const fromStation = Math.hypot(point.x - station.x, point.z - station.z);
    if (fromStation < 4) continue;

    let score = Math.random() * 5;
    score += Math.min(distance, 10) * 0.12;
    // Keep individual trips reasonable on a fully expanded base.
    if (distance > 13) score -= (distance - 13) * 0.5;
    if (fromStation > 24) score -= (fromStation - 24) * 0.16;

    for (const previous of recent) {
      const d = Math.hypot(point.x - previous.x, point.z - previous.z);
      if (d < 7) score -= (7 - d) * 0.85;
      if (inRegion(previous.x, previous.z, region, 0)) score -= 0.65;
    }
    for (const other of others) {
      const d = Math.hypot(point.x - other.x, point.z - other.z);
      if (d < 4) score -= (4 - d) * 1.5;
    }
    candidates.push({ point, region, score });
  }

  candidates.sort((a, b) => b.score - a.score);
  for (const candidate of candidates.slice(0, 4)) {
    const path = findYardPath(from, candidate.point, unlocked);
    if (path) return { path, region: candidate.region };
  }
  return null;
}
