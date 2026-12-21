import { cost, type Cost } from "./materials";

export const GEAR_IDS = ["boom", "arm", "bucket", "breaker", "grapple", "track"] as const;
export type GearId = (typeof GEAR_IDS)[number];

export type GearBonus = {
  window: number;
  slow: number;
  load: number;
  harvest: number;
  collect: number;
  idle: number;
};

export const EMPTY_GEAR_BONUS: GearBonus = {
  window: 0,
  slow: 0,
  load: 0,
  harvest: 0,
  collect: 0,
  idle: 0,
};

export const GEAR_CATALOG: Record<
  GearId,
  {
    id: GearId;
    name: string;
    effect: string;
    image: string;
    price: Cost;
    bonus: GearBonus;
  }
> = {
  boom: {
    id: "boom",
    name: "붐",
    effect: "노란 구간이 넓어집니다",
    image: "/images/gear/boom-normal.png",
    price: cost(14),
    bonus: { window: 1, slow: 0, load: 0, harvest: 0, collect: 0, idle: 0 },
  },
  arm: {
    id: "arm",
    name: "암",
    effect: "게이지 속도가 느려집니다",
    image: "/images/gear/arm-normal.png",
    price: cost(14),
    bonus: { window: 0, slow: 1, load: 0, harvest: 0, collect: 0, idle: 0 },
  },
  bucket: {
    id: "bucket",
    name: "버켓",
    effect: "현장 적재량이 늘어납니다",
    image: "/images/gear/bucket-normal.png",
    price: cost(12),
    bonus: { window: 0, slow: 0, load: 1, harvest: 0, collect: 0, idle: 0 },
  },
  breaker: {
    id: "breaker",
    name: "브레이커",
    effect: "현장 수확량이 늘어납니다",
    image: "/images/gear/breaker-normal.png",
    price: cost(16, 4),
    bonus: { window: 0, slow: 0, load: 0, harvest: 1, collect: 0, idle: 0 },
  },
  grapple: {
    id: "grapple",
    name: "집게",
    effect: "수거 적재 한도가 늘어납니다",
    image: "/images/gear/grapple-normal.png",
    price: cost(16, 0, 4),
    bonus: { window: 0, slow: 0, load: 0, harvest: 0, collect: 1, idle: 0 },
  },
  track: {
    id: "track",
    name: "트랙",
    effect: "자동 수확량이 늘어납니다",
    image: "/images/gear/track-normal.png",
    price: cost(12),
    bonus: { window: 0, slow: 0, load: 0, harvest: 0, collect: 0, idle: 1 },
  },
};

export function isGearId(value: string): value is GearId {
  return (GEAR_IDS as readonly string[]).includes(value);
}

export function addGearBonus(total: GearBonus, gearId: string): GearBonus {
  if (!isGearId(gearId)) return total;
  const bonus = GEAR_CATALOG[gearId].bonus;
  return {
    window: total.window + bonus.window,
    slow: total.slow + bonus.slow,
    load: total.load + bonus.load,
    harvest: total.harvest + bonus.harvest,
    collect: total.collect + bonus.collect,
    idle: total.idle + bonus.idle,
  };
}

export function bonusForBrand(
  items: Array<{ gearId: string; equippedBrandId: string | null }>,
  brandId: string,
): GearBonus {
  return items
    .filter((item) => item.equippedBrandId === brandId)
    .reduce((total, item) => addGearBonus(total, item.gearId), { ...EMPTY_GEAR_BONUS });
}
