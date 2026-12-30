import { BRAND_LINEUP } from "./company";

/** 기지에 들일 수 있는 중장비 종류 수. */
export const PARKING_MACHINE_CAP = BRAND_LINEUP.length;

/** 주차장 최대 레벨. 8칸이 되면 Max. */
export const PARKING_MAX_LEVEL = PARKING_MACHINE_CAP;

/**
 * 주차장 레벨별 주차 칸.
 * 1레벨은 시작 장비 얀마 1칸이고, 이후 레벨마다 1칸씩 늘어 8레벨에 8대가 모두 들어간다.
 */
export function parkingSlots(level: number) {
  const safe = Math.max(1, Math.min(PARKING_MAX_LEVEL, Math.floor(level) || 1));
  return Math.min(PARKING_MACHINE_CAP, safe);
}

/**
 * 주차장 칸에 실제로 들어간 중장비.
 * 보유만 하고 칸 밖으로 밀린 장비는 빠진다.
 */
export function parkedBrandIds(ownedBrandIds: readonly string[], parkingLevel: number) {
  const slots = parkingSlots(parkingLevel);
  const owned = new Set(ownedBrandIds);
  return BRAND_LINEUP.map((brand) => brand.id).filter((id) => owned.has(id)).slice(0, slots);
}

/** 격납고가 허용하는 최소 레벨. 얀마는 격납고 없이 시작 장비다. */
export const HANGAR_BRAND_LEVEL: Record<string, number> = {
  yanmar: 0,
  hamm: 0,
  manitou: 2,
  johndeere: 3,
  wirtgen: 3,
  voegle: 4,
  gehl: 4,
  kleemann: 4,
};

export function hangarAllowsBrand(brandId: string, hangarBuilt: boolean, hangarLevel: number) {
  if (brandId === "yanmar" || brandId === "hamm") return true;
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
