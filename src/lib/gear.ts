import { cost, type Cost } from "./materials";

export const GEAR_IDS = ["boom", "arm", "bucket", "breaker", "grapple", "track"] as const;
export type GearId = (typeof GEAR_IDS)[number];

export const GEAR_MAX_LEVEL = 10;

export type GearBonus = {
  window: number;
  slow: number;
  load: number;
  harvest: number;
  collect: number;
  idle: number;
};

export type GearDefenseBonus = {
  powerMul: number;
  intervalMul: number;
  reachAdd: number;
  bossMul: number;
  slowAdd: number;
};

export type GearStockRow = {
  gearId: string;
  copies: number;
  level: number;
};

export const EMPTY_GEAR_BONUS: GearBonus = {
  window: 0,
  slow: 0,
  load: 0,
  harvest: 0,
  collect: 0,
  idle: 0,
};

export const EMPTY_GEAR_DEFENSE: GearDefenseBonus = {
  powerMul: 1,
  intervalMul: 1,
  reachAdd: 0,
  bossMul: 1,
  slowAdd: 0,
};

export const GEAR_CATALOG: Record<
  GearId,
  {
    id: GearId;
    name: string;
    effect: string;
    defenseEffect: string;
    image: string;
    price: Cost;
    bonus: GearBonus;
  }
> = {
  boom: {
    id: "boom",
    name: "붐",
    effect: "노란 구간이 넓어집니다",
    defenseEffect: "전 중장비 공격력 증가",
    image: "/images/gear/boom-normal.png",
    price: cost(14),
    bonus: { window: 1, slow: 0, load: 0, harvest: 0, collect: 0, idle: 0 },
  },
  arm: {
    id: "arm",
    name: "암",
    effect: "게이지 속도가 느려집니다",
    defenseEffect: "전 중장비 공격 주기 단축",
    image: "/images/gear/arm-normal.png",
    price: cost(14),
    bonus: { window: 0, slow: 1, load: 0, harvest: 0, collect: 0, idle: 0 },
  },
  bucket: {
    id: "bucket",
    name: "버켓",
    effect: "현장 적재량이 늘어납니다",
    defenseEffect: "전 중장비 사거리 증가",
    image: "/images/gear/bucket-normal.png",
    price: cost(12),
    bonus: { window: 0, slow: 0, load: 1, harvest: 0, collect: 0, idle: 0 },
  },
  breaker: {
    id: "breaker",
    name: "브레이커",
    effect: "현장 수확량이 늘어납니다",
    defenseEffect: "보스 피해 증가",
    image: "/images/gear/breaker-normal.png",
    price: cost(16, 4),
    bonus: { window: 0, slow: 0, load: 0, harvest: 1, collect: 0, idle: 0 },
  },
  grapple: {
    id: "grapple",
    name: "집게",
    effect: "수거 적재 한도가 늘어납니다",
    defenseEffect: "일거리 이동 둔화",
    image: "/images/gear/grapple-normal.png",
    price: cost(16, 0, 4),
    bonus: { window: 0, slow: 0, load: 0, harvest: 0, collect: 1, idle: 0 },
  },
  track: {
    id: "track",
    name: "트랙",
    effect: "자동 수확량이 늘어납니다",
    defenseEffect: "전 중장비 재공격 가속",
    image: "/images/gear/track-normal.png",
    price: cost(12),
    bonus: { window: 0, slow: 0, load: 0, harvest: 0, collect: 0, idle: 1 },
  },
};

export function isGearId(value: string): value is GearId {
  return (GEAR_IDS as readonly string[]).includes(value);
}

export function gearLevelOf(stocks: GearStockRow[], gearId: GearId) {
  return Math.max(0, stocks.find((item) => item.gearId === gearId)?.level ?? 0);
}

export function gearCopiesOf(stocks: GearStockRow[], gearId: GearId) {
  return Math.max(0, stocks.find((item) => item.gearId === gearId)?.copies ?? 0);
}

export function collectedGearCount(stocks: GearStockRow[]) {
  return GEAR_IDS.filter((gearId) => gearLevelOf(stocks, gearId) > 0).length;
}

/** 다음 레벨에 필요한 중복 장비 수. 현재 레벨과 같다. */
export function gearUpgradeCopies(level: number) {
  return Math.max(1, level);
}

export function gearUpgradeGold(level: number) {
  return 25 * Math.max(1, level) * Math.max(1, level);
}

export function gearUpgradeDiamonds(level: number) {
  return Math.max(1, Math.ceil(Math.max(1, level) / 2));
}

export function addGearBonus(total: GearBonus, gearId: string, level = 1): GearBonus {
  if (!isGearId(gearId) || level <= 0) return total;
  const bonus = GEAR_CATALOG[gearId].bonus;
  return {
    window: total.window + bonus.window * level,
    slow: total.slow + bonus.slow * level,
    load: total.load + bonus.load * level,
    harvest: total.harvest + bonus.harvest * level,
    collect: total.collect + bonus.collect * level,
    idle: total.idle + bonus.idle * level,
  };
}

export function bonusFromCollection(stocks: GearStockRow[]): GearBonus {
  return stocks.reduce(
    (total, item) => addGearBonus(total, item.gearId, item.level),
    { ...EMPTY_GEAR_BONUS },
  );
}

export function defenseBonusFromCollection(stocks: GearStockRow[]): GearDefenseBonus {
  const level = (gearId: GearId) => gearLevelOf(stocks, gearId);
  return {
    powerMul: 1 + level("boom") * 0.03,
    intervalMul: Math.max(0.62, 1 - level("arm") * 0.02 - level("track") * 0.015),
    reachAdd: level("bucket") * 0.35,
    bossMul: 1 + level("breaker") * 0.05,
    slowAdd: Math.min(0.28, level("grapple") * 0.02),
  };
}

export function gearLevelsOf(stocks: GearStockRow[]): Record<GearId, number> {
  return {
    boom: gearLevelOf(stocks, "boom"),
    arm: gearLevelOf(stocks, "arm"),
    bucket: gearLevelOf(stocks, "bucket"),
    breaker: gearLevelOf(stocks, "breaker"),
    grapple: gearLevelOf(stocks, "grapple"),
    track: gearLevelOf(stocks, "track"),
  };
}

export function stocksFromLevels(levels: Partial<Record<GearId, number>> | undefined): GearStockRow[] {
  return GEAR_IDS.map((gearId) => ({
    gearId,
    copies: 0,
    level: Math.max(0, levels?.[gearId] ?? 0),
  }));
}
