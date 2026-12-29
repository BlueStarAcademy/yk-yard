import { BRAND_LINEUP } from "./company";
import { BUILDING_LEVEL_HARD_MAX } from "./balance";

/** 기지에 들일 수 있는 중장비 종류 수. */
export const PARKING_MACHINE_CAP = BRAND_LINEUP.length;

/**
 * 주차장 레벨별 주차 칸.
 * 1레벨은 시작 장비 얀마 1칸이고, 이후 레벨마다 1칸씩 늘어 8레벨에 8대가 모두 들어간다.
 */
export function parkingSlots(level: number) {
  const safe = Math.max(1, Math.min(BUILDING_LEVEL_HARD_MAX, Math.floor(level) || 1));
  return Math.min(PARKING_MACHINE_CAP, safe);
}

/** 격납고가 허용하는 최소 레벨. 얀마는 격납고 없이 시작 장비다. */
export const HANGAR_BRAND_LEVEL: Record<string, number> = {
  yanmar: 0,
  hamm: 1,
  manitou: 2,
  johndeere: 3,
  wirtgen: 3,
  voegle: 4,
  gehl: 4,
  kleemann: 4,
};

export function hangarAllowsBrand(brandId: string, hangarBuilt: boolean, hangarLevel: number) {
  if (brandId === "yanmar") return true;
  if (!hangarBuilt) return false;
  const need = HANGAR_BRAND_LEVEL[brandId];
  if (need == null) return false;
  return hangarLevel >= need;
}

export function hangarNeedLabel(brandId: string) {
  const need = HANGAR_BRAND_LEVEL[brandId] ?? 0;
  if (brandId === "yanmar" || need <= 0) return "";
  if (need <= 1) return "격납고 필요";
  return `격납고 Lv.${need}`;
}
