import type { BuildingId } from "./balance";
import { cost, type Cost } from "./materials";

/** 기지 토지 구역. 사무소 진행에 맞춰 한 단계씩 열린다. */
export const REGION_IDS = ["starter", "workshop", "hangar", "outer"] as const;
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
    opens: ["YK 사무소", "부품 창고", "얀마 굴착기", "흙 더미와 덤프 하역"],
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
};

/** 건물 기초 위치. 빈 땅에 순서대로 올린다. */
export const LOTS: Record<
  BuildingId,
  { region: RegionId; x: number; z: number }
> = {
  office: { region: "starter", x: -3.4, z: -2.6 },
  warehouse: { region: "starter", x: 3.8, z: 3.1 },
  workshop: { region: "workshop", x: 0.2, z: 13.2 },
  hangar: { region: "hangar", x: 14.4, z: 0.4 },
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
  officeLevel: number;
  hangarLevel: number;
  workshopLevel: number;
  warehouseLevel: number;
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
  if (yard.hangarBuilt && yard.officeLevel >= 5) regions.push("outer");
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

export function nextBuildTarget(yard: LayoutSnapshot): BuildingId | null {
  if (!yard.officeBuilt) return "office";
  if (!yard.warehouseBuilt) return "warehouse";
  if (yard.officeLevel < 2) return null;
  if (!isRegionUnlocked(yard, "workshop")) return null;
  if (!yard.workshopBuilt) return "workshop";
  if (!isRegionUnlocked(yard, "hangar")) return null;
  if (!yard.hangarBuilt) return "hangar";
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

export function cameraLimits(regions: readonly string[]) {
  const b = unlockedBounds(regions);
  const span = Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
  const peek = worldBounds();
  return {
    minDistance: 9.5,
    maxDistance: Math.min(156, 86 + span * 2.05),
    defaultDistance: Math.min(98, 56 + span * 1.35),
    pan: {
      minX: peek.minX - 1.4,
      maxX: peek.maxX + 1.4,
      minZ: peek.minZ - 1.4,
      maxZ: peek.maxZ + 1.4,
    },
  };
}

export function isRegionId(value: string): value is RegionId {
  return (REGION_IDS as readonly string[]).includes(value);
}
