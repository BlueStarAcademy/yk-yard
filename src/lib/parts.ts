import { BRAND_LINEUP } from "./company";
import { cost, type Cost } from "./materials";

export const PART_IDS = ["engine", "hydraulics", "attachment", "drive"] as const;
export type PartId = (typeof PART_IDS)[number];

export const PART_META: Record<PartId, { name: string; yard: string; defense: string }> = {
  engine: { name: "엔진", yard: "자동 굴착 속도", defense: "공격력" },
  hydraulics: { name: "유압", yard: "현장 타이밍 창", defense: "공격 주기" },
  attachment: { name: "작업장치", yard: "수거 더미 한도", defense: "사거리와 특수능력" },
  drive: { name: "주행부", yard: "장비 외형", defense: "재공격 속도" },
};

export const PART_MAX = 8;

export type PartLevels = Record<PartId, number>;

export function isPartId(value: string): value is PartId {
  return (PART_IDS as readonly string[]).includes(value);
}

export function brandIndex(brandId: string) {
  return Math.max(
    0,
    BRAND_LINEUP.findIndex((brand) => brand.id === brandId),
  );
}

export function partUpgradeCost(brandId: string, level: number): Cost {
  const index = brandIndex(brandId);
  return cost(
    8 + level * 5 + index * 2,
    index >= 1 ? 2 + level : 0,
    index >= 3 ? 2 + Math.floor(level / 2) : 0,
  );
}

export function partUpgradeDurationMs(level: number) {
  return 6000 + level * 1500;
}

export function averageParts(parts: PartLevels) {
  const sum = PART_IDS.reduce((total, id) => total + parts[id], 0);
  return Math.max(1, Math.round(sum / PART_IDS.length));
}

export function machineUnlocked(
  brandId: string,
  hangarBuilt: boolean,
  hangarLevel: number,
  missionBrandIds: readonly string[] = [],
) {
  if (brandId === "yanmar") return true;
  if (missionBrandIds.includes(brandId)) return true;
  const brand = BRAND_LINEUP.find((item) => item.id === brandId);
  if (!brand) return false;
  // 격납고 레벨로도 해제 가능(기존 진행 호환)
  return hangarBuilt && hangarLevel >= brand.unlockHangar;
}
