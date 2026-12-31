import {
  DIAMOND_PLANT_UNLOCK_OFFICE_LEVEL,
  EXCHANGE_UNLOCK_OFFICE_LEVEL,
  GOLD_PLANT_UNLOCK_OFFICE_LEVEL,
  type BuildingId,
} from "./balance";
import { cost, type Cost } from "./materials";

/** 기지 토지 구역. 사무소 진행에 맞춰 한 단계씩 열린다. */
export const REGION_IDS = [
  "starter",
  "workshop",
  "hangar",
  "gravelYard",
  "steelYard",
  "outer",
  "goldYard",
  "diamondYard",
  "north",
  "northWest",
  "northEast",
  "west",
  "east",
  "south",
  "southWest",
  "southEast",
  "farNorth",
  "farNorthWest",
  "farNorthEast",
  "farWest",
  "farEast",
  "farSouth",
  "farSouthWest",
  "farSouthEast",
  "northFarWest",
  "northFarEast",
  "farNorthWestOuter",
  "farNorthEastOuter",
  "farNorthWestTip",
  "farNorthEastTip",
  "westNorth",
  "eastNorth",
  "westSouth",
  "eastSouth",
  "midWestSouth",
  "midEastSouth",
  "southWestOuter",
  "southEastOuter",
  "farSouthWestTip",
  "farSouthEastTip",
  "farSouthWestOuter",
  "farSouthEastOuter",
  "southFarWest",
  "southFarEast",
  "farSouthWestEdge",
  "farSouthEastEdge",
] as const;
export type RegionId = (typeof REGION_IDS)[number];

export type RegionStatus = "open" | "unlockable" | "locked";

export const REGION_META: Record<
  RegionId,
  {
    name: string;
    unlockHint: string;
    lockedHint: string;
    center: [number, number];
    bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
    /** 부지 개방 재료. starter는 무료. FOMO 없이 한 방만. */
    unlockCost: Cost;
    /** 해금 시 UI에 보여줄 개방 내용 */
    opens: string[];
    /** 다음으로 지을 건물 (없으면 null — 외곽 등) */
    foundation: BuildingId | null;
  }
> = {
  starter: {
    name: "시작 마당",
    unlockHint: "YK 사무소가 있는 작은 마당입니다.",
    lockedHint: "",
    center: [0, 0.8],
    bounds: { minX: -10.6, maxX: 9.8, minZ: -10.8, maxZ: 12.8 },
    unlockCost: cost(),
    opens: ["YK 사무소", "흙 창고", "얀마 굴착기", "흙 더미와 주문 트럭"],
    foundation: null,
  },
  workshop: {
    name: "정비 마당",
    unlockHint: "사무소 2레벨이 되면 정비동이 들어설 땅을 열 수 있습니다.",
    lockedHint: "사무소 2레벨에 정비 마당을 열 수 있습니다.",
    center: [0, 20.0],
    bounds: { minX: -10.6, maxX: 9.8, minZ: 12.95, maxZ: 27.15 },
    unlockCost: cost(15),
    opens: ["YK 정비동 기초", "골재 더미", "밭길만 달리자"],
    foundation: "workshop",
  },
  hangar: {
    name: "브랜드 마당",
    unlockHint: "사무소 3레벨이 되면 격납고와 골재 창고가 들어설 넓은 땅을 열 수 있습니다.",
    lockedHint: "사무소 3레벨과 정비동 건설이 필요합니다.",
    center: [19.1, 4.1],
    bounds: { minX: 10.0, maxX: 33.6, minZ: -11.6, maxZ: 19.9 },
    unlockCost: cost(16, 10),
    opens: ["브랜드 격납고 기초", "골재 창고 기초", "철근 야적"],
    foundation: "hangar",
  },
  gravelYard: {
    name: "골재 마당",
    unlockHint: "브랜드 마당에 골재 창고 자리가 있습니다.",
    lockedHint: "브랜드 마당을 열면 골재 창고를 지을 수 있습니다.",
    center: [19.1, 4.1],
    bounds: { minX: 10.0, maxX: 33.6, minZ: -11.6, maxZ: 19.9 },
    unlockCost: cost(16, 10),
    opens: ["골재 창고 기초"],
    foundation: "gravelWarehouse",
  },
  steelYard: {
    name: "철근 마당",
    unlockHint: "사무소 4레벨이 되면 철근 창고 부지를 열 수 있습니다.",
    lockedHint: "사무소 4레벨이 필요합니다.",
    center: [-19.1, 0.5],
    bounds: { minX: -33.6, maxX: -10.0, minZ: -10.8, maxZ: 11.8 },
    unlockCost: cost(16, 10, 8),
    opens: ["철근 창고 기초"],
    foundation: "steelWarehouse",
  },
  goldYard: {
    name: "생산 마당",
    unlockHint: "사무소 5레벨이 되면 골드 생산소와 교환소가 들어설 넓은 땅을 열 수 있습니다.",
    lockedHint: "사무소 5레벨이 필요합니다.",
    center: [-9.2, -15.7],
    bounds: { minX: -33.6, maxX: 9.8, minZ: -20.5, maxZ: -11.0 },
    unlockCost: cost(20, 12, 8),
    opens: ["골드 생산소 기초", "교환소 기초"],
    foundation: "goldPlant",
  },
  diamondYard: {
    name: "외곽 생산 마당",
    unlockHint: "사무소 6레벨이 되면 다이아 생산소와 외곽 전시 부지를 열 수 있습니다.",
    lockedHint: "사무소 6레벨이 필요합니다.",
    center: [18.5, -20.0],
    bounds: { minX: 8.8, maxX: 33.6, minZ: -33.6, maxZ: -11.8 },
    unlockCost: cost(24, 14, 10),
    opens: ["다이아 생산소 기초", "외곽 브랜드 전시", "YK갤러리 Cafe"],
    foundation: "diamondPlant",
  },
  outer: {
    name: "외곽 부지",
    unlockHint: "외곽 생산 마당에 전시와 YK갤러리 Cafe 자리가 있습니다.",
    lockedHint: "사무소 6레벨에 외곽 생산 마당을 열 수 있습니다.",
    center: [18.5, -20.0],
    bounds: { minX: 8.8, maxX: 33.6, minZ: -33.6, maxZ: -11.8 },
    unlockCost: cost(18, 14, 12),
    opens: ["외곽 브랜드 전시", "YK갤러리 Cafe"],
    foundation: null,
  },
  north: expansion("북쪽 마당", [-9.2, -26.8], { minX: -33.6, maxX: 9.8, minZ: -33.6, maxZ: -20.3 }, cost(22, 12, 6), "사무소 7레벨에 북쪽 마당을 열 수 있습니다."),
  northWest: expansion("북서 부지", [-15.1, -14.5], { minX: -20.6, maxX: -9.6, minZ: -20.4, maxZ: -8.6 }, cost(24, 14, 8), "북쪽 마당을 연 뒤 북서 부지를 열 수 있습니다."),
  northEast: expansion("북동 부지", [15, -14.4], { minX: 9.6, maxX: 20.4, minZ: -20.4, maxZ: -8.4 }, cost(24, 14, 8), "북쪽 마당을 연 뒤 북동 부지를 열 수 있습니다."),
  west: expansion("서쪽 부지", [-21.6, 22.8], { minX: -33.6, maxX: -10.0, minZ: 12.95, maxZ: 33.6 }, cost(26, 16, 10), "사무소 8레벨에 서쪽 부지를 열 수 있습니다."),
  east: expansion("동쪽 부지", [21.6, 26.6], { minX: 10.0, maxX: 33.6, minZ: 20.1, maxZ: 33.6 }, cost(26, 16, 10), "사무소 9레벨에 동쪽 부지를 열 수 있습니다."),
  south: expansion("남쪽 마당", [0, 30.4], { minX: -10.6, maxX: 9.8, minZ: 27.3, maxZ: 33.6 }, cost(26, 16, 10), "사무소 10레벨에 남쪽 마당을 열 수 있습니다."),
  southWest: expansion("남서 부지", [-15.1, 14], { minX: -20.6, maxX: -9.6, minZ: 8.6, maxZ: 19.2 }, cost(24, 14, 8), "서쪽 부지를 연 뒤 남서 부지를 열 수 있습니다."),
  southEast: expansion("남동 부지", [15, 14], { minX: 9.6, maxX: 20.4, minZ: 8.8, maxZ: 19.2 }, cost(24, 14, 8), "동쪽 부지를 연 뒤 남동 부지를 열 수 있습니다."),
  farNorth: expansion("먼 북쪽", [0, -27.8], { minX: -9.4, maxX: 9.4, minZ: -33.6, maxZ: -20.6 }, cost(32, 22, 14), "북쪽 마당을 연 뒤 먼 북쪽을 열 수 있습니다."),
  farNorthWest: expansion("먼 북서", [-26.6, -14.5], { minX: -32.4, maxX: -20.8, minZ: -20.4, maxZ: -8.6 }, cost(30, 20, 12), "서쪽 부지를 연 뒤 먼 북서를 열 수 있습니다."),
  farNorthEast: expansion("먼 북동", [48.5, -14.4], { minX: 42.6, maxX: 54.4, minZ: -20.4, maxZ: -8.4 }, cost(30, 20, 12), "동쪽 부지를 연 뒤 먼 북동을 열 수 있습니다."),
  farWest: expansion("먼 서쪽", [-38.5, 0], { minX: -44.4, maxX: -32.6, minZ: -8.4, maxZ: 8.4 }, cost(34, 24, 16), "서쪽 부지를 연 뒤 먼 서쪽을 열 수 있습니다."),
  farEast: expansion("먼 동쪽", [60.5, 0.2], { minX: 54.6, maxX: 66.4, minZ: -8.2, maxZ: 8.6 }, cost(34, 24, 16), "동쪽 부지를 연 뒤 먼 동쪽을 열 수 있습니다."),
  farSouth: expansion("먼 남쪽", [0, 36.4], { minX: -9.2, maxX: 9.2, minZ: 30.8, maxZ: 42 }, cost(34, 24, 16), "남쪽 마당을 연 뒤 먼 남쪽을 열 수 있습니다."),
  farSouthWest: expansion("먼 남서", [-26.6, 25], { minX: -32.4, maxX: -20.8, minZ: 19.4, maxZ: 30.6 }, cost(32, 22, 14), "남서 부지를 연 뒤 먼 남서를 열 수 있습니다."),
  farSouthEast: expansion("먼 남동", [48.5, 25], { minX: 42.6, maxX: 54.4, minZ: 19.4, maxZ: 30.6 }, cost(32, 22, 14), "남동 부지를 연 뒤 먼 남동을 열 수 있습니다."),
  northFarWest: expansion("북서 깊은 땅", [-15.1, -27.1], { minX: -20.6, maxX: -9.6, minZ: -33.6, maxZ: -20.6 }, cost(34, 22, 14), "먼 북쪽을 연 뒤 북서 깊은 땅을 열 수 있습니다."),
  northFarEast: expansion("북동 깊은 땅", [15, -27.1], { minX: 9.6, maxX: 20.4, minZ: -33.6, maxZ: -20.6 }, cost(34, 22, 14), "먼 북쪽을 연 뒤 북동 깊은 땅을 열 수 있습니다."),
  farNorthWestOuter: expansion("먼 북서 바깥", [-26.6, -27.1], { minX: -32.4, maxX: -20.8, minZ: -33.6, maxZ: -20.6 }, cost(36, 24, 16), "북서 깊은 땅을 연 뒤 먼 북서 바깥을 열 수 있습니다."),
  farNorthEastOuter: expansion("먼 북동 바깥", [48.5, -27.1], { minX: 42.6, maxX: 54.4, minZ: -33.6, maxZ: -20.6 }, cost(36, 24, 16), "북동 깊은 땅을 연 뒤 먼 북동 바깥을 열 수 있습니다."),
  farNorthWestTip: expansion("북서 끝 땅", [-38.5, -27.1], { minX: -44.4, maxX: -32.6, minZ: -33.6, maxZ: -20.6 }, cost(38, 26, 18), "먼 북서 바깥을 연 뒤 북서 끝 땅을 열 수 있습니다."),
  farNorthEastTip: expansion("북동 끝 땅", [60.5, -27.1], { minX: 54.6, maxX: 66.4, minZ: -33.6, maxZ: -20.6 }, cost(38, 26, 18), "먼 북동 바깥을 연 뒤 북동 끝 땅을 열 수 있습니다."),
  westNorth: expansion("서북 끝 땅", [-38.5, -14.5], { minX: -44.4, maxX: -32.6, minZ: -20.4, maxZ: -8.6 }, cost(36, 24, 16), "먼 서쪽을 연 뒤 서북 끝 땅을 열 수 있습니다."),
  eastNorth: expansion("동북 끝 땅", [60.5, -14.4], { minX: 54.6, maxX: 66.4, minZ: -20.4, maxZ: -8.4 }, cost(36, 24, 16), "먼 동쪽을 연 뒤 동북 끝 땅을 열 수 있습니다."),
  westSouth: expansion("서남 끝 땅", [-38.5, 13.9], { minX: -44.4, maxX: -32.6, minZ: 8.6, maxZ: 19.2 }, cost(36, 24, 16), "먼 서쪽을 연 뒤 서남 끝 땅을 열 수 있습니다."),
  eastSouth: expansion("동남 끝 땅", [60.5, 14], { minX: 54.6, maxX: 66.4, minZ: 8.8, maxZ: 19.2 }, cost(36, 24, 16), "먼 동쪽을 연 뒤 동남 끝 땅을 열 수 있습니다."),
  midWestSouth: expansion("서남 바깥", [-26.6, 13.9], { minX: -32.4, maxX: -20.8, minZ: 8.6, maxZ: 19.2 }, cost(30, 20, 12), "남서 부지를 연 뒤 서남 바깥을 열 수 있습니다."),
  midEastSouth: expansion("동남 바깥", [48.5, 14], { minX: 42.6, maxX: 54.4, minZ: 8.8, maxZ: 19.2 }, cost(30, 20, 12), "남동 부지를 연 뒤 동남 바깥을 열 수 있습니다."),
  southWestOuter: expansion("남서 깊은 땅", [-15.1, 25], { minX: -20.6, maxX: -9.6, minZ: 19.4, maxZ: 30.6 }, cost(30, 20, 12), "남쪽 마당을 연 뒤 남서 깊은 땅을 열 수 있습니다."),
  southEastOuter: expansion("남동 깊은 땅", [15, 25], { minX: 9.6, maxX: 20.4, minZ: 19.4, maxZ: 30.6 }, cost(30, 20, 12), "남쪽 마당을 연 뒤 남동 깊은 땅을 열 수 있습니다."),
  farSouthWestTip: expansion("남서 끝 땅", [-38.5, 25], { minX: -44.4, maxX: -32.6, minZ: 19.4, maxZ: 30.6 }, cost(38, 26, 18), "먼 남서를 연 뒤 남서 끝 땅을 열 수 있습니다."),
  farSouthEastTip: expansion("남동 끝 땅", [60.5, 25], { minX: 54.6, maxX: 66.4, minZ: 19.4, maxZ: 30.6 }, cost(38, 26, 18), "먼 남동을 연 뒤 남동 끝 땅을 열 수 있습니다."),
  farSouthWestOuter: expansion("먼 남서 바깥", [-26.6, 36.4], { minX: -32.4, maxX: -20.8, minZ: 30.8, maxZ: 42 }, cost(38, 26, 18), "먼 남쪽을 연 뒤 먼 남서 바깥을 열 수 있습니다."),
  farSouthEastOuter: expansion("먼 남동 바깥", [48.5, 36.4], { minX: 42.6, maxX: 54.4, minZ: 30.8, maxZ: 42 }, cost(38, 26, 18), "먼 남쪽을 연 뒤 먼 남동 바깥을 열 수 있습니다."),
  southFarWest: expansion("남서 깊은 바깥", [-15.1, 36.4], { minX: -20.6, maxX: -9.6, minZ: 30.8, maxZ: 42 }, cost(36, 24, 16), "먼 남쪽을 연 뒤 남서 깊은 바깥을 열 수 있습니다."),
  southFarEast: expansion("남동 깊은 바깥", [15, 36.4], { minX: 9.6, maxX: 20.4, minZ: 30.8, maxZ: 42 }, cost(36, 24, 16), "먼 남쪽을 연 뒤 남동 깊은 바깥을 열 수 있습니다."),
  farSouthWestEdge: expansion("남서 끝 바깥", [-38.5, 36.4], { minX: -44.4, maxX: -32.6, minZ: 30.8, maxZ: 42 }, cost(40, 28, 18), "먼 남서 바깥을 연 뒤 남서 끝 바깥을 열 수 있습니다."),
  farSouthEastEdge: expansion("남동 끝 바깥", [60.5, 36.4], { minX: 54.6, maxX: 66.4, minZ: 30.8, maxZ: 42 }, cost(40, 28, 18), "먼 남동 바깥을 연 뒤 남동 끝 바깥을 열 수 있습니다."),
};

function expansion(
  name: string,
  center: [number, number],
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  unlockCost: Cost,
  lockedHint: string,
) {
  return {
    name,
    unlockHint: `${name}가 열렸습니다. 기지 확장 공간입니다.`,
    lockedHint,
    center,
    bounds,
    unlockCost,
    opens: ["확장 부지"],
    foundation: null,
  };
}

/** 사무소 레벨이 오를 때마다 여는 구역. 한 레벨에 하나만. */
export const LEVEL_REGION_LADDER: { id: RegionId; need: RegionId; office: number }[] = [
  { id: "workshop", need: "starter", office: 2 },
  { id: "hangar", need: "workshop", office: 3 },
  { id: "steelYard", need: "hangar", office: 4 },
  { id: "goldYard", need: "steelYard", office: 5 },
  { id: "diamondYard", need: "goldYard", office: 6 },
  { id: "north", need: "diamondYard", office: 7 },
  { id: "west", need: "north", office: 8 },
  { id: "east", need: "west", office: 9 },
  { id: "south", need: "east", office: 10 },
];

export const ACTIVE_REGION_IDS: RegionId[] = ["starter", ...LEVEL_REGION_LADDER.map((step) => step.id)];

/**
 * 건물 기초 위치. 빈 땅에도 같은 자리를 쓴다.
 * 도로 격자 옆에 블록 단위로 열을 맞춰, 해금 순서대로 본선이 이어진다.
 */
export type YardRoadSegment = {
  region: RegionId;
  axis: "x" | "z";
  /** axis x면 세로 도로의 x, axis z면 가로 도로의 z */
  at: number;
  min: number;
  max: number;
};

/** 해금된 구역에서만 보이는 본선. 건물은 이 도로 옆에 둔다. */
export const YARD_ROADS: readonly YardRoadSegment[] = [
  { region: "starter", axis: "z", at: 0, min: -10.4, max: 11.6 },
  { region: "starter", axis: "x", at: 0, min: -8.4, max: 12.2 },
  { region: "workshop", axis: "x", at: 0, min: 11.6, max: 30.8 },
  { region: "hangar", axis: "z", at: 0, min: 8.4, max: 31.0 },
  { region: "hangar", axis: "x", at: 19.25, min: -8.8, max: 16.6 },
  { region: "hangar", axis: "z", at: 9.7, min: 14.3, max: 31.0 },
  { region: "steelYard", axis: "z", at: 0, min: -31.0, max: -8.4 },
  { region: "steelYard", axis: "x", at: -19.25, min: -8.4, max: 8.4 },
  { region: "goldYard", axis: "x", at: 0, min: -12.8, max: -10.4 },
  { region: "goldYard", axis: "z", at: -11.7, min: -31.0, max: 8.2 },
  { region: "diamondYard", axis: "x", at: 19.25, min: -31.0, max: -8.8 },
  { region: "diamondYard", axis: "z", at: -11.7, min: 8.2, max: 31.0 },
  { region: "north", axis: "x", at: 0, min: -30.6, max: -12.8 },
  { region: "west", axis: "x", at: -19.25, min: 8.4, max: 28.4 },
  { region: "east", axis: "x", at: 19.25, min: 16.6, max: 31.0 },
  { region: "south", axis: "x", at: 0, min: 25.4, max: 32.2 },
];

export const YARD_ROAD_HALF_WIDTH = 1.18;

export function yardRoadVisible(segment: YardRoadSegment, unlocked: readonly string[]) {
  return regionIsOpen(unlocked, segment.region);
}

export function nearestYardRoad(x: number, z: number, unlocked?: readonly string[]) {
  let best: { x: number; z: number; dist: number } | null = null;
  for (const road of YARD_ROADS) {
    if (unlocked && !yardRoadVisible(road, unlocked)) continue;
    if (road.axis === "x") {
      if (z < road.min - 1.2 || z > road.max + 1.2) continue;
      const hitZ = Math.min(road.max, Math.max(road.min, z));
      const dist = Math.hypot(x - road.at, z - hitZ);
      if (!best || dist < best.dist) best = { x: road.at, z: hitZ, dist };
    } else {
      if (x < road.min - 1.2 || x > road.max + 1.2) continue;
      const hitX = Math.min(road.max, Math.max(road.min, x));
      const dist = Math.hypot(x - hitX, z - road.at);
      if (!best || dist < best.dist) best = { x: hitX, z: road.at, dist };
    }
  }
  return best;
}

export const LOTS: Record<
  BuildingId,
  { region: RegionId; x: number; z: number }
> = {
  office: { region: "starter", x: -5.9, z: -5.7 },
  warehouse: { region: "starter", x: 5.9, z: -5.7 },
  gravelWarehouse: { region: "hangar", x: 23.65, z: -6.2 },
  steelWarehouse: { region: "steelYard", x: -14.35, z: -5.7 },
  goldPlant: { region: "goldYard", x: -14.35, z: -16.45 },
  diamondPlant: { region: "diamondYard", x: 14.45, z: -16.15 },
  workshop: { region: "workshop", x: 5.9, z: 16.5 },
  hangar: { region: "hangar", x: 14.3, z: -6.2 },
  exchange: { region: "goldYard", x: -22.05, z: -16.45 },
  cafe: { region: "diamondYard", x: 14.45, z: -23.68 },
  parking: { region: "starter", x: -5.9, z: 4.55 },
  dirtWarehouse2: { region: "workshop", x: -5.9, z: 16.5 },
  dirtWarehouse3: { region: "north", x: 4.6, z: -23.9 },
  gravelWarehouse2: { region: "goldYard", x: -6.05, z: -16.45 },
  gravelWarehouse3: { region: "west", x: -14.35, z: 20.5 },
  steelWarehouse2: { region: "diamondYard", x: 23.65, z: -16.15 },
  steelWarehouse3: { region: "east", x: 23.65, z: 23.9 },
  yanmarYard: { region: "starter", x: 5.9, z: 4.55 },
  hammYard: { region: "hangar", x: 14.3, z: 5.05 },
  manitouYard: { region: "hangar", x: 14.3, z: 14.45 },
  johndeereYard: { region: "hangar", x: 23.65, z: 14.45 },
  wirtgenYard: { region: "workshop", x: 5.9, z: 23.5 },
  voegleYard: { region: "hangar", x: 23.65, z: 5.05 },
  gehlYard: { region: "steelYard", x: -14.35, z: 5.15 },
  kleemannYard: { region: "steelYard", x: -23.65, z: -5.7 },
};

export const EXCAVATOR_PAD = { x: 2.55, z: 2.35 };
export const COLLECTOR_PAD = { x: -3.2, z: 8.7 };
export const TRUCK_PAD = { x: -3.35, z: 10.55 };
export const GRAVEL_PAD = { x: -5.9, z: 23.5 };
export const STEEL_PAD = { x: 14.3, z: 14.45 };
export const CAFE_PAD = { x: 14.45, z: -23.68 };
export const OUTER_DISPLAY = { x: 23.65, z: -23.68 };

/** 해금된 라인업을 세워 두는 자리. 얀마는 마당을 돌아다니므로 전시에서 빠질 수 있다. */
export const HANGAR_LINEUP_SLOTS = [
  { x: 11.3, z: 18.9 },
  { x: 12.9, z: 18.9 },
  { x: 14.7, z: 18.9 },
  { x: 16.5, z: 18.9 },
  { x: 21.5, z: 18.9 },
  { x: 23.3, z: 18.9 },
  { x: 25.1, z: 18.9 },
  { x: 26.7, z: 18.9 },
] as const;

export const OUTER_LINEUP_SLOTS = [
  { x: 9.65, z: -14.6 },
  { x: 9.65, z: -16.5 },
  { x: 9.65, z: -18.4 },
  { x: 9.65, z: -20.4 },
  { x: 9.65, z: -22.4 },
  { x: 9.65, z: -24.4 },
  { x: 26.7, z: -20.3 },
  { x: 26.7, z: -22.5 },
] as const;

export type LayoutSnapshot = {
  officeBuilt: boolean;
  hangarBuilt: boolean;
  workshopBuilt: boolean;
  warehouseBuilt: boolean;
  gravelWarehouseBuilt: boolean;
  steelWarehouseBuilt: boolean;
  goldPlantBuilt: boolean;
  diamondPlantBuilt: boolean;
  exchangeBuilt: boolean;
  cafeBuilt: boolean;
  parkingBuilt: boolean;
  officeLevel: number;
  hangarLevel: number;
  workshopLevel: number;
  warehouseLevel: number;
  gravelWarehouseLevel: number;
  steelWarehouseLevel: number;
  goldPlantLevel: number;
  diamondPlantLevel: number;
  exchangeLevel: number;
  cafeLevel: number;
  parkingLevel: number;
  layoutMigrated: boolean;
  unlockedRegions: string[];
};

export function builtFlag(id: BuildingId) {
  return `${id}Built` as const;
}

export function isBuildingBuilt(yard: LayoutSnapshot, id: BuildingId) {
  const key = builtFlag(id);
  return key in yard ? Boolean(yard[key as keyof LayoutSnapshot]) : false;
}

export function regionIsOpen(unlocked: readonly string[], id: RegionId) {
  if (unlocked.includes(id)) return true;
  if (id === "hangar") return unlocked.includes("gravelYard");
  if (id === "diamondYard") return unlocked.includes("outer");
  if (id === "gravelYard") return unlocked.includes("hangar");
  if (id === "outer") return unlocked.includes("diamondYard");
  return false;
}

/** 조건만 충족한 구역 (실제 개방 여부와 무관). 한 번에 다음 구역 하나만 연다. */
export function eligibleRegions(yard: LayoutSnapshot): RegionId[] {
  const regions: RegionId[] = ["starter"];
  for (const step of LEVEL_REGION_LADDER) {
    if (!yard.officeBuilt || yard.officeLevel < step.office) break;
    if (!isRegionUnlocked(yard, step.need)) break;
    if (step.id === "hangar" && !yard.workshopBuilt) break;
    regions.push(step.id);
    if (!isRegionUnlocked(yard, step.id)) break;
  }
  return regions;
}

/** @deprecated 이름만 유지. 신규 코드는 eligibleRegions 사용. */
export function progressionRegions(yard: LayoutSnapshot): RegionId[] {
  return eligibleRegions(yard);
}

export function isRegionUnlocked(yard: LayoutSnapshot, id: RegionId) {
  return regionIsOpen(yard.unlockedRegions, id);
}

/** 조건은 충족했으나 아직 CTA로 열지 않은 구역. 사다리 순 첫 번째. */
export function nextUnlockableRegion(yard: LayoutSnapshot): RegionId | null {
  for (const step of LEVEL_REGION_LADDER) {
    if (isRegionUnlocked(yard, step.id)) continue;
    if (eligibleRegions(yard).includes(step.id)) return step.id;
    return null;
  }
  return null;
}

export function regionStatus(yard: LayoutSnapshot, id: RegionId): RegionStatus {
  if (isRegionUnlocked(yard, id)) return "open";
  if (nextUnlockableRegion(yard) === id) return "unlockable";
  return "locked";
}

export function regionUnlockCost(id: RegionId): Cost {
  return REGION_META[id].unlockCost;
}

/** 팻말에 적을 사무소 레벨. 레벨 조건이 없으면 null. */
export function regionUnlockOfficeLevel(id: RegionId): number | null {
  return LEVEL_REGION_LADDER.find((step) => step.id === id)?.office ?? null;
}

/** 잠긴 구역 팻말 문구. 개방 가능하면 호출하지 않는다. */
export function regionLockedSignLabel(id: RegionId): string {
  const level = regionUnlockOfficeLevel(id);
  return level == null ? "잠김" : `Lv.${level}`;
}

/** 레벨 표시는 다음에 열 구역 하나에만 붙인다. */
export function nextSignRegion(unlocked: readonly string[]): RegionId | null {
  for (const step of LEVEL_REGION_LADDER) {
    if (!regionIsOpen(unlocked, step.id)) return step.id;
  }
  return null;
}

export function nextBuildTarget(yard: LayoutSnapshot): BuildingId | null {
  if (!yard.officeBuilt) return "office";
  if (!yard.warehouseBuilt) return "warehouse";
  if (yard.officeLevel < 2) return null;
  if (!isRegionUnlocked(yard, "workshop")) return null;
  if (!yard.workshopBuilt) return "workshop";
  if (!isRegionUnlocked(yard, "hangar")) return null;
  if (!yard.hangarBuilt) return "hangar";
  if (yard.officeLevel >= 3 && isRegionUnlocked(yard, "hangar") && !yard.gravelWarehouseBuilt) {
    return "gravelWarehouse";
  }
  if (yard.officeLevel >= 4 && isRegionUnlocked(yard, "steelYard") && !yard.steelWarehouseBuilt) {
    return "steelWarehouse";
  }
  if (yard.officeLevel >= EXCHANGE_UNLOCK_OFFICE_LEVEL && !yard.exchangeBuilt) return "exchange";
  if (
    yard.officeLevel >= GOLD_PLANT_UNLOCK_OFFICE_LEVEL &&
    isRegionUnlocked(yard, "goldYard") &&
    !yard.goldPlantBuilt
  ) {
    return "goldPlant";
  }
  if (
    yard.officeLevel >= DIAMOND_PLANT_UNLOCK_OFFICE_LEVEL &&
    isRegionUnlocked(yard, "diamondYard") &&
    !yard.diamondPlantBuilt
  ) {
    return "diamondPlant";
  }
  if (isRegionUnlocked(yard, "diamondYard") && !yard.cafeBuilt) {
    return "cafe";
  }
  return null;
}

export function unlockedBounds(regions: readonly string[]) {
  const open = ACTIVE_REGION_IDS.filter((id) => regionIsOpen(regions, id));
  const list = open.length ? open : (["starter"] as RegionId[]);
  return list.reduce(
    (acc, id) => {
      const b = REGION_META[id].bounds;
      return {
        minX: Math.min(acc.minX, b.minX),
        maxX: Math.max(acc.maxX, b.maxX),
        minZ: Math.min(acc.minZ, b.minZ),
        maxZ: Math.max(acc.maxZ, b.maxZ),
      };
    },
    { ...REGION_META.starter.bounds },
  );
}

/** 카메라가 잠긴 구역까지 훑을 수 있게 정사각형 작업장 전체를 포함한다. */
export function worldBounds() {
  return unlockedBounds(ACTIVE_REGION_IDS);
}

/** 2D 기지 맵 줌. 작을수록 더 멀리 보인다. */
export const YARD_ZOOM = {
  min: 0.58,
  max: 1.72,
  default: 0.9,
} as const;

/** 마당 건물 공통 배율. 사무소는 OFFICE_YARD_SCALE을 따로 쓴다. */
export const FACILITY_YARD_SCALE = 1.76;
/** 콘·드럼·나무 등 마당 조형물 배율. */
export const DECOR_YARD_SCALE = 1.16;

export function cameraLimits(regions: readonly string[]) {
  const b = unlockedBounds(regions);
  const openSpan = Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
  const peek = worldBounds();
  const worldSpan = Math.max(peek.maxX - peek.minX, peek.maxZ - peek.minZ);
  return {
    minDistance: 9.5,
    maxDistance: Math.min(320, 160 + worldSpan * 1.6),
    defaultDistance: Math.min(168, 64 + openSpan * 1.2),
    pan: {
      minX: peek.minX - 2.2,
      maxX: peek.maxX + 2.2,
      minZ: peek.minZ - 2.2,
      maxZ: peek.maxZ + 2.2,
    },
  };
}

export function isRegionId(value: string): value is RegionId {
  return (REGION_IDS as readonly string[]).includes(value);
}
