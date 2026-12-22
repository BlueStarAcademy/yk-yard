import { cost, type Cost } from "./materials";

export const GEAR_IDS = ["boom", "arm", "bucket", "breaker", "grapple", "track"] as const;
export type GearId = (typeof GEAR_IDS)[number];

/** 방어 합성 테두리와 같은 회색→초록→파랑→보라→빨강→금 순서. */
export const GEAR_GRADES = [
  "normal",
  "advanced",
  "rare",
  "epic",
  "legendary",
  "transcendent",
] as const;
export type GearGrade = (typeof GEAR_GRADES)[number];

/** 예전 4등급 보유를 새 6등급으로 옮길 때 쓰는 대응. */
export const LEGACY_GEAR_GRADE_MAP: Record<string, GearGrade> = {
  normal: "normal",
  enhanced: "rare",
  precision: "legendary",
  master: "transcendent",
};

export const GEAR_MAX_LEVEL = 10;

export const GEAR_GRADE_META: Record<
  GearGrade,
  {
    id: GearGrade;
    name: string;
    prefix: string;
    color: string;
    bonusMul: number;
  }
> = {
  normal: { id: "normal", name: "일반", prefix: "일반", color: "#9ca3af", bonusMul: 1 },
  advanced: { id: "advanced", name: "고급", prefix: "고급", color: "#16a34a", bonusMul: 1.25 },
  rare: { id: "rare", name: "희귀", prefix: "희귀", color: "#60a5fa", bonusMul: 1.5 },
  epic: { id: "epic", name: "에픽", prefix: "에픽", color: "#7c3aed", bonusMul: 1.8 },
  legendary: { id: "legendary", name: "전설", prefix: "전설", color: "#f87171", bonusMul: 2.15 },
  transcendent: { id: "transcendent", name: "초월", prefix: "초월", color: "#67e8f9", bonusMul: 2.5 },
};

/** 기존 4등급 파일명을 그대로 쓰고, 고급·에픽만 새 파일을 쓴다. */
export const GEAR_GRADE_IMAGE: Record<GearGrade, string> = {
  normal: "normal",
  advanced: "advanced",
  rare: "enhanced",
  epic: "epic",
  legendary: "precision",
  transcendent: "master",
};

export const GEAR_BOX_IDS = ["standard", "premium"] as const;
export type GearBoxId = (typeof GEAR_BOX_IDS)[number];

export const GEAR_BOXES: Record<
  GearBoxId,
  {
    id: GearBoxId;
    name: string;
    hint: string;
    image: string;
    dirtCost: Cost;
    goldCost: number;
    diamondCost: number;
    grades: Array<{ grade: GearGrade; weight: number }>;
  }
> = {
  standard: {
    id: "standard",
    name: "일반 장비상자",
    hint: "일반이 가장 많이 나오고, 고급·희귀·에픽·전설도 섞여 있습니다.",
    image: "/images/shop/gacha-standard.png",
    dirtCost: cost(14),
    goldCost: 18,
    diamondCost: 2,
    grades: [
      { grade: "normal", weight: 58 },
      { grade: "advanced", weight: 24 },
      { grade: "rare", weight: 12 },
      { grade: "epic", weight: 5 },
      { grade: "legendary", weight: 1 },
    ],
  },
  premium: {
    id: "premium",
    name: "상급 장비상자",
    hint: "희귀 이상이 나오며, 초월 장비도 들어 있습니다.",
    image: "/images/shop/gacha-premium.png",
    dirtCost: cost(0),
    goldCost: 72,
    diamondCost: 5,
    grades: [
      { grade: "rare", weight: 38 },
      { grade: "epic", weight: 32 },
      { grade: "legendary", weight: 22 },
      { grade: "transcendent", weight: 8 },
    ],
  },
};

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
  grade?: string;
  copies: number;
  level: number;
};

export type GearPull = {
  gearId: GearId;
  grade: GearGrade;
  name: string;
  gradeName: string;
  image: string;
  duplicate: boolean;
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

export function isGearGrade(value: string): value is GearGrade {
  return (GEAR_GRADES as readonly string[]).includes(value);
}

export function isGearBoxId(value: string): value is GearBoxId {
  return (GEAR_BOX_IDS as readonly string[]).includes(value);
}

export function normalizeGearGrade(value: string | undefined | null): GearGrade {
  if (value && isGearGrade(value)) return value;
  if (value && LEGACY_GEAR_GRADE_MAP[value]) return LEGACY_GEAR_GRADE_MAP[value];
  return "normal";
}

export function gearImage(gearId: GearId, grade: GearGrade) {
  return `/images/gear/${gearId}-${GEAR_GRADE_IMAGE[grade]}.png`;
}

export function gearDisplayName(gearId: GearId, grade: GearGrade) {
  return `${GEAR_GRADE_META[grade].name} ${GEAR_CATALOG[gearId].name}`;
}

export function gearStockKey(gearId: string, grade: string) {
  return `${gearId}:${normalizeGearGrade(grade)}`;
}

function stockGrade(item: GearStockRow): GearGrade {
  return normalizeGearGrade(item.grade);
}

export function findGearStock(stocks: GearStockRow[], gearId: GearId, grade: GearGrade) {
  return stocks.find((item) => item.gearId === gearId && stockGrade(item) === grade);
}

export function gearLevelOf(stocks: GearStockRow[], gearId: GearId) {
  return stocks
    .filter((item) => item.gearId === gearId)
    .reduce((sum, item) => sum + Math.max(0, item.level) * GEAR_GRADE_META[stockGrade(item)].bonusMul, 0);
}

export function gearCopiesOf(stocks: GearStockRow[], gearId: GearId, grade?: GearGrade) {
  return stocks
    .filter((item) => item.gearId === gearId && (!grade || stockGrade(item) === grade))
    .reduce((sum, item) => sum + Math.max(0, item.copies), 0);
}

export function collectedGearCount(stocks: GearStockRow[]) {
  return GEAR_IDS.filter((gearId) =>
    stocks.some((item) => item.gearId === gearId && item.level > 0),
  ).length;
}

export function collectedCodexCount(stocks: GearStockRow[]) {
  return GEAR_IDS.reduce(
    (total, gearId) =>
      total + GEAR_GRADES.filter((grade) => (findGearStock(stocks, gearId, grade)?.level ?? 0) > 0).length,
    0,
  );
}

export const CODEX_TOTAL = GEAR_IDS.length * GEAR_GRADES.length;

/** 다음 레벨에 필요한 같은 장비·같은 등급 중복 수. 현재 레벨과 같다. */
export function gearUpgradeCopies(level: number) {
  return Math.max(1, level);
}

export function gearUpgradeGold(level: number, grade: GearGrade = "normal") {
  const mul = GEAR_GRADE_META[grade].bonusMul;
  return Math.round(25 * Math.max(1, level) * Math.max(1, level) * mul);
}

/** @deprecated 강화는 골드만 사용합니다. */
export function gearUpgradeDiamonds(_level?: number) {
  return 0;
}

export function addGearBonus(total: GearBonus, gearId: string, level = 1, grade: GearGrade = "normal"): GearBonus {
  if (!isGearId(gearId) || level <= 0) return total;
  const bonus = GEAR_CATALOG[gearId].bonus;
  const scaled = level * GEAR_GRADE_META[grade].bonusMul;
  return {
    window: total.window + bonus.window * scaled,
    slow: total.slow + bonus.slow * scaled,
    load: total.load + bonus.load * scaled,
    harvest: total.harvest + bonus.harvest * scaled,
    collect: total.collect + bonus.collect * scaled,
    idle: total.idle + bonus.idle * scaled,
  };
}

export function bonusFromCollection(stocks: GearStockRow[]): GearBonus {
  return stocks.reduce(
    (total, item) => addGearBonus(total, item.gearId, item.level, stockGrade(item)),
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
    grade: "normal",
    copies: 0,
    level: Math.max(0, levels?.[gearId] ?? 0),
  }));
}

export function rollGearBox(boxId: GearBoxId, random = Math.random): { gearId: GearId; grade: GearGrade } {
  const box = GEAR_BOXES[boxId];
  const gearId = GEAR_IDS[Math.floor(random() * GEAR_IDS.length)] ?? "boom";
  const total = box.grades.reduce((sum, row) => sum + row.weight, 0);
  let ticket = random() * total;
  let grade: GearGrade = box.grades[0]?.grade ?? "normal";
  for (const row of box.grades) {
    ticket -= row.weight;
    if (ticket <= 0) {
      grade = row.grade;
      break;
    }
  }
  return { gearId, grade };
}

export function parseGearRewardToken(token: string): { gearId: GearId; grade: GearGrade } | null {
  const [gearId, gradeRaw] = token.split(":");
  if (!gearId || !isGearId(gearId)) return null;
  return { gearId, grade: normalizeGearGrade(gradeRaw) };
}

export function gearRewardLabel(token: string) {
  if (token.startsWith("box:")) {
    const count = Math.max(0, Number(token.slice(4)) || 0);
    return count > 0 ? `일반 장비상자 ${count}개` : "";
  }
  const parsed = parseGearRewardToken(token);
  if (!parsed) return "";
  return gearDisplayName(parsed.gearId, parsed.grade);
}
