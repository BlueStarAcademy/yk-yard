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
    center: [0, 0.4],
    bounds: { minX: -9.5, maxX: 9.5, minZ: -8.5, maxZ: 8.2 },
    unlockCost: cost(),
    opens: ["YK 사무소", "흙 창고", "얀마 굴착기", "흙 더미와 주문 트럭"],
    foundation: null,
  },
  workshop: {
    name: "정비 마당",
    unlockHint: "사무소 2레벨이 되면 정비동이 들어설 땅을 열 수 있습니다.",
    lockedHint: "사무소 2레벨에 정비 마당을 열 수 있습니다.",
    center: [0.2, 13.4],
    bounds: { minX: -9.2, maxX: 9.2, minZ: 8.4, maxZ: 19.2 },
    unlockCost: cost(15),
    opens: ["YK 정비동 기초", "골재 더미", "밭길만 달리자"],
    foundation: "workshop",
  },
  hangar: {
    name: "브랜드 마당",
    unlockHint: "정비동을 올리면 격납고 부지를 열 수 있습니다.",
    lockedHint: "정비동을 건설하면 브랜드 마당을 열 수 있습니다.",
    center: [14.2, 0.6],
    bounds: { minX: 9.6, maxX: 20.4, minZ: -8.2, maxZ: 8.6 },
    unlockCost: cost(14, 8),
    opens: ["브랜드 격납고 기초", "철근 야적", "출동 좀 합시다"],
    foundation: "hangar",
  },
  gravelYard: {
    name: "골재 마당",
    unlockHint: "브랜드 마당을 연 뒤 사무소 3레벨이 되면 골재 창고 부지를 열 수 있습니다.",
    lockedHint: "브랜드 마당 개방과 사무소 3레벨이 필요합니다.",
    center: [26.0, 0.2],
    bounds: { minX: 20.6, maxX: 31.4, minZ: -8.2, maxZ: 8.6 },
    unlockCost: cost(16, 10),
    opens: ["골재 창고 기초"],
    foundation: "gravelWarehouse",
  },
  steelYard: {
    name: "철근 마당",
    unlockHint: "골재 마당을 연 뒤 사무소 4레벨이 되면 철근 창고 부지를 열 수 있습니다.",
    lockedHint: "골재 마당 개방과 사무소 4레벨이 필요합니다.",
    center: [37.0, 0.2],
    bounds: { minX: 31.6, maxX: 42.4, minZ: -8.2, maxZ: 8.6 },
    unlockCost: cost(16, 10, 8),
    opens: ["철근 창고 기초"],
    foundation: "steelWarehouse",
  },
  goldYard: {
    name: "골드 마당",
    unlockHint: "철근 마당을 연 뒤 사무소 5레벨이 되면 골드 생산소 부지를 열 수 있습니다.",
    lockedHint: "철근 마당 개방과 사무소 5레벨이 필요합니다.",
    center: [26.0, -14.5],
    bounds: { minX: 20.6, maxX: 31.4, minZ: -20.4, maxZ: -8.6 },
    unlockCost: cost(20, 12, 8),
    opens: ["골드 생산소 기초"],
    foundation: "goldPlant",
  },
  diamondYard: {
    name: "다이아 마당",
    unlockHint: "골드 마당을 연 뒤 사무소 6레벨이 되면 다이아 생산소 부지를 열 수 있습니다.",
    lockedHint: "골드 마당 개방과 사무소 6레벨이 필요합니다.",
    center: [37.0, -14.5],
    bounds: { minX: 31.6, maxX: 42.4, minZ: -20.4, maxZ: -8.6 },
    unlockCost: cost(24, 14, 10),
    opens: ["다이아 생산소 기초"],
    foundation: "diamondPlant",
  },
  outer: {
    name: "외곽 부지",
    unlockHint: "격납고와 사무소 5레벨이 되면 외곽을 열 수 있습니다.",
    lockedHint: "격납고 건설과 사무소 5레벨이 필요합니다.",
    center: [-14.4, 0.4],
    bounds: { minX: -20.6, maxX: -9.6, minZ: -8.4, maxZ: 8.4 },
    unlockCost: cost(18, 14, 12),
    opens: ["외곽 브랜드 전시", "부품 회수"],
    foundation: null,
  },
  north: expansion("북쪽 마당", [0, -14.6], { minX: -9.4, maxX: 9.4, minZ: -20.4, maxZ: -8.7 }, cost(22, 12, 6), "외곽 부지를 연 뒤 북쪽 마당을 열 수 있습니다."),
  northWest: expansion("북서 부지", [-15.1, -14.5], { minX: -20.6, maxX: -9.6, minZ: -20.4, maxZ: -8.6 }, cost(24, 14, 8), "북쪽 마당을 연 뒤 북서 부지를 열 수 있습니다."),
  northEast: expansion("북동 부지", [15, -14.4], { minX: 9.6, maxX: 20.4, minZ: -20.4, maxZ: -8.4 }, cost(24, 14, 8), "북쪽 마당을 연 뒤 북동 부지를 열 수 있습니다."),
  west: expansion("서쪽 부지", [-26.6, 0], { minX: -32.4, maxX: -20.8, minZ: -8.4, maxZ: 8.4 }, cost(26, 16, 10), "북서 부지를 연 뒤 서쪽 부지를 열 수 있습니다."),
  east: expansion("동쪽 부지", [48.5, 0.2], { minX: 42.6, maxX: 54.4, minZ: -8.2, maxZ: 8.6 }, cost(26, 16, 10), "북동 부지를 연 뒤 동쪽 부지를 열 수 있습니다."),
  south: expansion("남쪽 마당", [0, 25], { minX: -9.2, maxX: 9.2, minZ: 19.4, maxZ: 30.6 }, cost(26, 16, 10), "외곽 부지를 연 뒤 남쪽 마당을 열 수 있습니다."),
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

const EXPANSION_STEPS: { id: RegionId; need: RegionId; office: number }[] = [
  { id: "north", need: "outer", office: 5 },
  { id: "northWest", need: "north", office: 5 },
  { id: "northEast", need: "north", office: 5 },
  { id: "west", need: "northWest", office: 6 },
  { id: "east", need: "northEast", office: 6 },
  { id: "south", need: "outer", office: 6 },
  { id: "southWest", need: "west", office: 6 },
  { id: "southEast", need: "east", office: 6 },
  { id: "farNorth", need: "north", office: 7 },
  { id: "farNorthWest", need: "west", office: 7 },
  { id: "farNorthEast", need: "east", office: 7 },
  { id: "farWest", need: "west", office: 8 },
  { id: "farEast", need: "east", office: 8 },
  { id: "farSouth", need: "south", office: 8 },
  { id: "farSouthWest", need: "southWest", office: 8 },
  { id: "farSouthEast", need: "southEast", office: 8 },
  { id: "northFarWest", need: "farNorth", office: 7 },
  { id: "northFarEast", need: "farNorth", office: 7 },
  { id: "farNorthWestOuter", need: "northFarWest", office: 8 },
  { id: "farNorthEastOuter", need: "northFarEast", office: 8 },
  { id: "farNorthWestTip", need: "farNorthWestOuter", office: 9 },
  { id: "farNorthEastTip", need: "farNorthEastOuter", office: 9 },
  { id: "westNorth", need: "farWest", office: 8 },
  { id: "eastNorth", need: "farEast", office: 8 },
  { id: "westSouth", need: "farWest", office: 8 },
  { id: "eastSouth", need: "farEast", office: 8 },
  { id: "midWestSouth", need: "southWest", office: 7 },
  { id: "midEastSouth", need: "southEast", office: 7 },
  { id: "southWestOuter", need: "south", office: 7 },
  { id: "southEastOuter", need: "south", office: 7 },
  { id: "farSouthWestTip", need: "farSouthWest", office: 9 },
  { id: "farSouthEastTip", need: "farSouthEast", office: 9 },
  { id: "southFarWest", need: "farSouth", office: 8 },
  { id: "southFarEast", need: "farSouth", office: 8 },
  { id: "farSouthWestOuter", need: "farSouth", office: 9 },
  { id: "farSouthEastOuter", need: "farSouth", office: 9 },
  { id: "farSouthWestEdge", need: "farSouthWestOuter", office: 9 },
  { id: "farSouthEastEdge", need: "farSouthEastOuter", office: 9 },
];

/** 건물 기초 위치. 빈 땅에 순서대로 올린다. */
export const LOTS: Record<
  BuildingId,
  { region: RegionId; x: number; z: number }
> = {
  office: { region: "starter", x: -3.4, z: -2.6 },
  warehouse: { region: "starter", x: 3.8, z: 3.1 },
  gravelWarehouse: { region: "gravelYard", x: 26.0, z: 0.6 },
  steelWarehouse: { region: "steelYard", x: 37.0, z: 0.6 },
  goldPlant: { region: "goldYard", x: 26.0, z: -14.5 },
  diamondPlant: { region: "diamondYard", x: 37.0, z: -14.5 },
  workshop: { region: "workshop", x: 0.2, z: 13.2 },
  hangar: { region: "hangar", x: 14.4, z: 0.4 },
  exchange: { region: "starter", x: -6.5, z: -0.8 },
};

export const EXCAVATOR_PAD = { x: 0.15, z: 0.35 };
export const COLLECTOR_PAD = { x: 2.15, z: -1.15 };
export const TRUCK_PAD = { x: 3.3, z: -1.0 };
export const GRAVEL_PAD = { x: 3.4, z: 11.2 };
export const STEEL_PAD = { x: 12.1, z: 3.2 };
export const SALVAGE_PAD = { x: -12.6, z: 2.6 };
export const OUTER_DISPLAY = { x: -14.2, z: 0.6 };

/** 해금된 라인업을 세워 두는 자리. 얀마는 마당을 돌아다니므로 전시에서 빠질 수 있다. */
export const HANGAR_LINEUP_SLOTS = [
  { x: 11.3, z: -3.4 },
  { x: 13.1, z: -3.4 },
  { x: 14.9, z: -3.4 },
  { x: 16.7, z: -3.4 },
  { x: 11.3, z: -5.2 },
  { x: 13.1, z: -5.2 },
  { x: 14.9, z: -5.2 },
  { x: 16.7, z: -5.2 },
] as const;

export const OUTER_LINEUP_SLOTS = [
  { x: -17.2, z: -2.6 },
  { x: -15.4, z: -2.6 },
  { x: -13.6, z: -2.6 },
  { x: -11.8, z: -2.6 },
  { x: -17.2, z: 3.4 },
  { x: -15.4, z: 3.4 },
  { x: -13.6, z: 3.4 },
  { x: -11.8, z: 3.4 },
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
  officeLevel: number;
  hangarLevel: number;
  workshopLevel: number;
  warehouseLevel: number;
  gravelWarehouseLevel: number;
  steelWarehouseLevel: number;
  goldPlantLevel: number;
  diamondPlantLevel: number;
  exchangeLevel: number;
  layoutMigrated: boolean;
  unlockedRegions: string[];
};

export function builtFlag(id: BuildingId) {
  return `${id}Built` as const;
}

export function isBuildingBuilt(yard: LayoutSnapshot, id: BuildingId) {
  return yard[builtFlag(id)];
}

/** 조건만 충족한 구역 (실제 개방 여부와 무관). */
export function eligibleRegions(yard: LayoutSnapshot): RegionId[] {
  const regions: RegionId[] = ["starter"];
  if (yard.officeBuilt && yard.officeLevel >= 2) regions.push("workshop");
  if (yard.workshopBuilt) regions.push("hangar");
  if (yard.officeBuilt && yard.officeLevel >= 3 && yard.unlockedRegions.includes("hangar")) {
    regions.push("gravelYard");
  }
  if (yard.officeBuilt && yard.officeLevel >= 4 && yard.unlockedRegions.includes("gravelYard")) {
    regions.push("steelYard");
  }
  if (
    yard.officeBuilt &&
    yard.officeLevel >= GOLD_PLANT_UNLOCK_OFFICE_LEVEL &&
    yard.unlockedRegions.includes("steelYard")
  ) {
    regions.push("goldYard");
  }
  if (
    yard.officeBuilt &&
    yard.officeLevel >= DIAMOND_PLANT_UNLOCK_OFFICE_LEVEL &&
    yard.unlockedRegions.includes("goldYard")
  ) {
    regions.push("diamondYard");
  }
  if (yard.hangarBuilt && yard.officeLevel >= 5) regions.push("outer");
  if (yard.unlockedRegions.includes("outer")) {
    for (const step of EXPANSION_STEPS) {
      if (yard.officeLevel >= step.office && yard.unlockedRegions.includes(step.need)) regions.push(step.id);
    }
  }
  return regions;
}

/** @deprecated 이름만 유지. 신규 코드는 eligibleRegions 사용. */
export function progressionRegions(yard: LayoutSnapshot): RegionId[] {
  return eligibleRegions(yard);
}

export function isRegionUnlocked(yard: LayoutSnapshot, id: RegionId) {
  return yard.unlockedRegions.includes(id);
}

/** 조건은 충족했으나 아직 CTA로 열지 않은 구역. 사다리 순 첫 번째. */
export function nextUnlockableRegion(yard: LayoutSnapshot): RegionId | null {
  for (const id of REGION_IDS) {
    if (id === "starter") continue;
    if (isRegionUnlocked(yard, id)) continue;
    if (eligibleRegions(yard).includes(id)) return id;
  }
  return null;
}

export function regionStatus(yard: LayoutSnapshot, id: RegionId): RegionStatus {
  if (isRegionUnlocked(yard, id)) return "open";
  if (eligibleRegions(yard).includes(id)) return "unlockable";
  return "locked";
}

export function regionUnlockCost(id: RegionId): Cost {
  return REGION_META[id].unlockCost;
}

/** 팻말에 적을 사무소 레벨. 레벨 조건이 없으면 null. */
export function regionUnlockOfficeLevel(id: RegionId): number | null {
  if (id === "workshop") return 2;
  if (id === "gravelYard") return 3;
  if (id === "steelYard") return 4;
  if (id === "goldYard") return GOLD_PLANT_UNLOCK_OFFICE_LEVEL;
  if (id === "diamondYard") return DIAMOND_PLANT_UNLOCK_OFFICE_LEVEL;
  if (id === "outer") return 5;
  return EXPANSION_STEPS.find((step) => step.id === id)?.office ?? null;
}

/** 잠긴 구역 팻말 문구. 개방 가능하면 호출하지 않는다. */
export function regionLockedSignLabel(id: RegionId): string {
  if (id === "hangar") return "정비동";
  const level = regionUnlockOfficeLevel(id);
  return level == null ? "잠김" : `Lv.${level}`;
}

export function nextBuildTarget(yard: LayoutSnapshot): BuildingId | null {
  if (!yard.officeBuilt) return "office";
  if (!yard.warehouseBuilt) return "warehouse";
  if (yard.officeLevel < 2) return null;
  if (!isRegionUnlocked(yard, "workshop")) return null;
  if (!yard.workshopBuilt) return "workshop";
  if (!isRegionUnlocked(yard, "hangar")) return null;
  if (!yard.hangarBuilt) return "hangar";
  if (yard.officeLevel >= 3 && isRegionUnlocked(yard, "gravelYard") && !yard.gravelWarehouseBuilt) {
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
  return null;
}

export function unlockedBounds(regions: readonly string[]) {
  const open = REGION_IDS.filter((id) => regions.includes(id));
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

/** 카메라가 잠긴 구역까지 훑을 수 있게 전 구역을 포함한다. */
export function worldBounds() {
  return unlockedBounds(REGION_IDS);
}

/** 2D 기지 맵 줌. 작을수록 더 멀리 보인다. */
export const YARD_ZOOM = {
  min: 0.58,
  max: 1.72,
  default: 0.9,
} as const;

const HOME_FRAME_REGIONS = ["starter", "workshop", "hangar"] as const;

function boundsTouch(
  a: { minX: number; maxX: number; minZ: number; maxZ: number },
  b: { minX: number; maxX: number; minZ: number; maxZ: number },
  gap = 1.6,
) {
  return a.minX <= b.maxX + gap && a.maxX >= b.minX - gap && a.minZ <= b.maxZ + gap && a.maxZ >= b.minZ - gap;
}

/** 열린 땅과 맞닿은 잠긴 구역만 현장 팻말을 세운다. */
export function regionOnUnlockFrontier(id: RegionId, unlocked: readonly string[]) {
  if (unlocked.includes(id)) return false;
  const bounds = REGION_META[id].bounds;
  return unlocked.some((other) => isRegionId(other) && boundsTouch(bounds, REGION_META[other].bounds));
}

export function cameraLimits(regions: readonly string[]) {
  const framed = HOME_FRAME_REGIONS.filter((id) => regions.includes(id));
  const b = unlockedBounds(framed.length ? framed : regions);
  const frameSpan = Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
  const peek = worldBounds();
  const worldSpan = Math.max(peek.maxX - peek.minX, peek.maxZ - peek.minZ);
  return {
    minDistance: 9.5,
    maxDistance: Math.min(240, 110 + worldSpan * 1.2),
    defaultDistance: Math.min(64, Math.max(32, 26 + frameSpan * 1.02)),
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
