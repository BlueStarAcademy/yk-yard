import { BRAND_LINEUP } from "./company";
import { cost, type Cost } from "./materials";
import { hangarAllowsBrand } from "./parking";

export const PART_IDS = ["engine", "hydraulics", "attachment", "drive"] as const;
export type PartId = (typeof PART_IDS)[number];

export const PART_META: Record<PartId, { name: string; yard: string; defense: string }> = {
  engine: { name: "엔진", yard: "자동 굴착 속도", defense: "작업능력" },
  hydraulics: { name: "유압", yard: "현장 타이밍 창", defense: "작업효율" },
  attachment: { name: "작업장치", yard: "수거 더미 한도", defense: "사거리와 특수능력" },
  drive: { name: "주행부", yard: "장비 외형", defense: "작업효율" },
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

/** 모든 중장비 부품 강화에 골드가 든다. */
export function partUpgradeGold(brandId: string, level: number) {
  const index = brandIndex(brandId);
  const step = Math.max(1, Math.floor(level) || 1);
  return 8 + step * 4 + index * 2;
}

/** 현재 레벨에서 다음 레벨. 첫 강화부터 분 단위로 시작하고, 이후는 시간 단위로 길어진다. */
const PART_UPGRADE_SEC = [0, 90, 240, 720, 1800, 3600, 7200, 14400, 28800] as const;

export function partUpgradeDurationMs(level: number) {
  const index = Math.min(Math.max(1, Math.floor(level) || 1), PART_UPGRADE_SEC.length - 1);
  return PART_UPGRADE_SEC[index] * 1000;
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
  if (!hangarAllowsBrand(brandId, hangarBuilt, hangarLevel)) return false;
  // 라인업은 미션 완료와 격납고 레벨이 모두 맞을 때 해금 후보가 된다. 주차 칸은 호출 쪽에서 본다.
  return missionBrandIds.includes(brandId);
}
