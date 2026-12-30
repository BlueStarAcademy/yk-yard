import { jobForBrand } from "./balance";
import { cost, type Cost } from "./materials";

/** 해당 장비 계열 현장 경험치. 스케일 1당 5%. */
export const GEAR_JOB_XP_PCT_PER_LEVEL = 5;

/** 강화 1레벨마다 더해지는 비율. 1레벨 효과 대비 꾸준히 조금씩 오른다. */
export const GEAR_UPGRADE_STEP = 0.3;

export const GEAR_IDS = [
  "boom",
  "arm",
  "bucket",
  "breaker",
  "grapple",
  "track",
  "drum",
  "fork",
  "blade",
  "cutter",
  "screed",
  "jaw",
  "loader",
] as const;
export type GearId = (typeof GEAR_IDS)[number];

export const LEGACY_GEAR_IDS = ["boom", "arm", "bucket", "breaker", "grapple", "track"] as const;

export const GEAR_FAMILIES: Array<{ id: string; name: string; gearIds: GearId[] }> = [
  { id: "yanmar", name: "얀마 굴착기", gearIds: ["boom", "arm", "bucket", "breaker", "grapple", "track"] },
  { id: "hamm", name: "햄 롤러", gearIds: ["drum"] },
  { id: "manitou", name: "마니또 텔레핸들러", gearIds: ["fork"] },
  { id: "johndeere", name: "존디어 트랙터", gearIds: ["blade"] },
  { id: "wirtgen", name: "빌트겐 절삭기", gearIds: ["cutter"] },
  { id: "voegle", name: "보겔 포설기", gearIds: ["screed"] },
  { id: "kleemann", name: "클래만 크러셔", gearIds: ["jaw"] },
  { id: "gehl", name: "겔 스키드 로더", gearIds: ["loader"] },
];

/** 긴급현장 등급 테두리와 같은 회색→초록→파랑→보라→빨강→금 순서. */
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
  advanced: { id: "advanced", name: "고급", prefix: "고급", color: "#16a34a", bonusMul: 1.18 },
  rare: { id: "rare", name: "희귀", prefix: "희귀", color: "#60a5fa", bonusMul: 1.42 },
  epic: { id: "epic", name: "에픽", prefix: "에픽", color: "#7c3aed", bonusMul: 1.72 },
  legendary: { id: "legendary", name: "전설", prefix: "전설", color: "#f87171", bonusMul: 2.12 },
  transcendent: { id: "transcendent", name: "초월", prefix: "초월", color: "#67e8f9", bonusMul: 2.7 },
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

export const GEAR_BOX_PACKS = ["one", "ten"] as const;
export type GearBoxPack = (typeof GEAR_BOX_PACKS)[number];
export type GearBoxPay = "gold" | "diamond";

export const GEAR_BOXES: Record<
  GearBoxId,
  {
    id: GearBoxId;
    name: string;
    hint: string;
    image: string;
    dirtCost: Cost;
    payWith: GearBoxPay;
    priceOne: number;
    priceTen: number;
    grades: Array<{ grade: GearGrade; weight: number }>;
  }
> = {
  standard: {
    id: "standard",
    name: "일반 부품상자",
    hint: "일반이 가장 많이 나오고, 고급·희귀·에픽·전설도 섞여 있습니다.",
    image: "/images/shop/gacha-standard.webp",
    dirtCost: cost(14),
    payWith: "gold",
    priceOne: 500,
    priceTen: 5000,
    grades: [
      { grade: "normal", weight: 60 },
      { grade: "advanced", weight: 20 },
      { grade: "rare", weight: 15 },
      { grade: "epic", weight: 4 },
      { grade: "legendary", weight: 1 },
    ],
  },
  premium: {
    id: "premium",
    name: "상급 부품상자",
    hint: "희귀 이상이 나오며, 초월 부품도 들어 있습니다.",
    image: "/images/shop/gacha-premium.webp",
    dirtCost: cost(0),
    payWith: "diamond",
    priceOne: 10,
    priceTen: 100,
    grades: [
      { grade: "rare", weight: 48 },
      { grade: "epic", weight: 41 },
      { grade: "legendary", weight: 10 },
      { grade: "transcendent", weight: 1 },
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
  speed: number;
  storage: number;
};

export type GearDefenseBonus = {
  powerMul: number;
  intervalMul: number;
  reachAdd: number;
  bossMul: number;
  slowAdd: number;
  /** 붐 스케일에서 나온 최후의 현장 등급상승 성공률 가산. 기존 세이브는 레벨에서 다시 계산한다. */
  upgradeChanceAdd: number;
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
  gradeColor: string;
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
  speed: 0,
  storage: 0,
};

export const EMPTY_GEAR_DEFENSE: GearDefenseBonus = {
  powerMul: 1,
  intervalMul: 1,
  reachAdd: 0,
  bossMul: 1,
  slowAdd: 0,
  upgradeChanceAdd: 0,
};

/** 붐 1스케일당 등급상승 성공률. 상한 7%로 초월이 흔해지지 않게 막는다. */
export const BOOM_UPGRADE_CHANCE_PER_SCALE = 0.0055;
export const BOOM_UPGRADE_CHANCE_CAP = 0.07;

export function boomUpgradeChanceAdd(scaledBoom: number) {
  return Math.min(BOOM_UPGRADE_CHANCE_CAP, Math.max(0, scaledBoom) * BOOM_UPGRADE_CHANCE_PER_SCALE);
}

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
    special: string;
  }
> = {
  boom: {
    id: "boom",
    name: "붐",
    effect: "퍼펙트 로드 성공 범위 증가",
    defenseEffect: "전 중장비 작업능력 증가 · 등급상승 성공률 증가",
    image: "/images/gear/boom-normal.webp",
    price: cost(14),
    bonus: { window: 1, slow: 0, load: 0, harvest: 0, collect: 0, idle: 0, speed: 0, storage: 0 },
    special: "전설부터 자원수집 판정이 더 넓어지고, 초월은 최후의 현장 작업능력이 크게 오릅니다",
  },
  arm: {
    id: "arm",
    name: "암",
    effect: "퍼펙트 로드 게이지 감속",
    defenseEffect: "전 중장비 작업효율 향상",
    image: "/images/gear/arm-normal.webp",
    price: cost(14),
    bonus: { window: 0, slow: 1, load: 0, harvest: 0, collect: 0, idle: 0, speed: 0, storage: 0 },
    special: "전설부터 생산 속도가 붙고, 초월은 최후의 현장 작업효율이 크게 좋아집니다",
  },
  bucket: {
    id: "bucket",
    name: "버켓",
    effect: "퍼펙트 로드 적재 보상 증가",
    defenseEffect: "전 중장비 사거리 증가",
    image: "/images/gear/bucket-normal.webp",
    price: cost(12),
    bonus: { window: 0, slow: 0, load: 1, harvest: 0, collect: 0, idle: 0, speed: 0, storage: 1 },
    special: "희귀부터 창고 한도가 늘고, 초월은 한 번에 담는 양이 크게 늘어납니다",
  },
  breaker: {
    id: "breaker",
    name: "브레이커",
    effect: "퍼펙트 로드 보상 증가",
    defenseEffect: "보스 피해 증가",
    image: "/images/gear/breaker-normal.webp",
    price: cost(16, 4),
    bonus: { window: 0, slow: 0, load: 0, harvest: 1, collect: 0, idle: 0, speed: 0, storage: 0 },
    special: "에픽부터 보스 피해가 커지고, 초월은 자원수집 보상이 크게 늘어납니다",
  },
  grapple: {
    id: "grapple",
    name: "집게",
    effect: "기지 수거 한도 증가",
    defenseEffect: "일거리 이동 둔화",
    image: "/images/gear/grapple-normal.webp",
    price: cost(16, 0, 4),
    bonus: { window: 0, slow: 0, load: 0, harvest: 0, collect: 1, idle: 0, speed: 0, storage: 1 },
    special: "전설부터 수거 한도가 늘고, 초월은 최후의 현장 이동을 크게 늦춥니다",
  },
  track: {
    id: "track",
    name: "트랙",
    effect: "기지 자동생산 증가",
    defenseEffect: "전 중장비 작업효율 향상",
    image: "/images/gear/track-normal.webp",
    price: cost(12),
    bonus: { window: 0, slow: 0, load: 0, harvest: 0, collect: 0, idle: 1, speed: 1, storage: 0 },
    special: "고급부터 자동생산이 늘고, 초월은 생산 속도와 생산량이 함께 크게 오릅니다",
  },
  drum: {
    id: "drum",
    name: "다짐 드럼",
    effect: "한 줄 다짐 성공 범위 증가",
    defenseEffect: "롤러 계열 작업효율 향상",
    image: "/images/gear/drum-normal.webp",
    price: cost(14, 4),
    bonus: { window: 1, slow: 0, load: 0, harvest: 0, collect: 0, idle: 0, speed: 0, storage: 0 },
    special: "에픽부터 최후의 현장 작업효율이 좋아지고, 초월은 다짐 판정이 크게 넓어집니다",
  },
  fork: {
    id: "fork",
    name: "포크",
    effect: "출동 좀 합시다! 보상·철근 창고 증가",
    defenseEffect: "텔레핸들러 사거리 증가",
    image: "/images/gear/fork-normal.webp",
    price: cost(12, 0, 4),
    bonus: { window: 0, slow: 0, load: 0, harvest: 1, collect: 0, idle: 0, speed: 0, storage: 1 },
    special: "희귀부터 창고 한도가 늘고, 초월은 철근 자동생산이 크게 늘어납니다",
  },
  blade: {
    id: "blade",
    name: "블레이드",
    effect: "밭길만 달리자! 보상·골재 생산 증가",
    defenseEffect: "트랙터 작업능력 증가",
    image: "/images/gear/blade-normal.webp",
    price: cost(14, 4),
    bonus: { window: 0, slow: 0, load: 0, harvest: 1, collect: 0, idle: 1, speed: 0, storage: 0 },
    special: "전설부터 골재 자동생산이 붙고, 초월은 수확량과 작업능력이 함께 크게 오릅니다",
  },
  cutter: {
    id: "cutter",
    name: "절삭날",
    effect: "노면 한 켜 성공 범위 증가",
    defenseEffect: "절삭기 작업효율 향상",
    image: "/images/gear/cutter-normal.webp",
    price: cost(16, 6),
    bonus: { window: 0, slow: 1, load: 0, harvest: 0, collect: 0, idle: 0, speed: 0, storage: 0 },
    special: "에픽부터 생산 속도가 붙고, 초월은 절삭 판정이 크게 느려집니다",
  },
  screed: {
    id: "screed",
    name: "스크리드",
    effect: "곧은 포설 안정 범위 증가",
    defenseEffect: "포설기 사거리 증가",
    image: "/images/gear/screed-normal.webp",
    price: cost(14, 6, 2),
    bonus: { window: 1, slow: 0, load: 0, harvest: 0, collect: 0, idle: 0, speed: 0, storage: 0 },
    special: "전설부터 창고 한도가 늘고, 초월은 포설 판정과 사거리가 크게 오릅니다",
  },
  jaw: {
    id: "jaw",
    name: "파쇄 죠",
    effect: "암석 파쇄 보상·골재 생산 증가",
    defenseEffect: "보스 피해 증가",
    image: "/images/gear/jaw-normal.webp",
    price: cost(12, 8),
    bonus: { window: 0, slow: 0, load: 0, harvest: 1, collect: 0, idle: 1, speed: 0, storage: 0 },
    special: "에픽부터 보스 피해가 커지고, 초월은 골재 생산량이 크게 늘어납니다",
  },
  loader: {
    id: "loader",
    name: "로더 버켓",
    effect: "잔해 옮기기 보상·수거 한도 증가",
    defenseEffect: "스키드 로더 작업효율 향상",
    image: "/images/gear/loader-normal.webp",
    price: cost(12, 4),
    bonus: { window: 0, slow: 0, load: 1, harvest: 0, collect: 1, idle: 0, speed: 0, storage: 1 },
    special: "희귀부터 수거 한도가 늘고, 초월은 운반 보상과 창고 한도가 크게 오릅니다",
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

export function isGearBoxPack(value: string): value is GearBoxPack {
  return (GEAR_BOX_PACKS as readonly string[]).includes(value);
}

export function gearBoxPullCount(pack: GearBoxPack) {
  return pack === "ten" ? 11 : 1;
}

export function gearBoxPrice(boxId: GearBoxId, pack: GearBoxPack) {
  const box = GEAR_BOXES[boxId];
  return pack === "ten" ? box.priceTen : box.priceOne;
}

export function normalizeGearGrade(value: string | undefined | null): GearGrade {
  if (value && isGearGrade(value)) return value;
  if (value && LEGACY_GEAR_GRADE_MAP[value]) return LEGACY_GEAR_GRADE_MAP[value];
  return "normal";
}

export function gearImage(gearId: GearId, grade: GearGrade) {
  const file = (LEGACY_GEAR_IDS as readonly string[]).includes(gearId) ? GEAR_GRADE_IMAGE[grade] : grade;
  return `/images/gear/${gearId}-${file}.webp`;
}

export function gearGradeRank(grade: GearGrade) {
  return GEAR_GRADES.indexOf(grade);
}

/** 레벨 곡선. 1레벨은 1, 이후 강화마다 GEAR_UPGRADE_STEP만 더한다. */
export function gearLevelFactor(level: number) {
  const lv = Math.max(0, level);
  if (lv <= 0) return 0;
  return 1 + (lv - 1) * GEAR_UPGRADE_STEP;
}

/** 등급 배수와 레벨 곡선을 곱한 부품 효과 스케일. */
export function gearScale(grade: GearGrade, level: number) {
  if (level <= 0) return 0;
  return gearLevelFactor(level) * GEAR_GRADE_META[grade].bonusMul;
}

/** 표시·적용 옵션 상한. 기존 세이브도 이 공식으로 다시 계산한다. */
export function gearOptionCap(grade: GearGrade) {
  const rank = gearGradeRank(grade);
  if (rank >= gearGradeRank("legendary")) return 6;
  return 5;
}

export function gearFamilyJobName(gearId: GearId) {
  const family = GEAR_FAMILIES.find((row) => row.gearIds.includes(gearId));
  return (family ? jobForBrand(family.id)?.name : null) ?? "자원수집";
}

export function gearJobXpPct(gearId: GearId, grade: GearGrade, level: number) {
  if (!isGearId(gearId) || level <= 0) return 0;
  return gearScale(grade, level) * GEAR_JOB_XP_PCT_PER_LEVEL;
}

export function jobXpBonusPct(stocks: GearStockRow[], brandId: string) {
  const family = GEAR_FAMILIES.find((row) => row.id === brandId);
  if (!family) return 0;
  const pct = stocks.reduce((sum, item) => {
    if (!isGearId(item.gearId) || !family.gearIds.includes(item.gearId)) return sum;
    return sum + gearJobXpPct(item.gearId, stockGrade(item), item.level);
  }, 0);
  return pct / 100;
}

export type GearEffectMarker = {
  key: string;
  label: string;
  value: string;
  delta: string | null;
};

function trimNumber(value: number, digits: number) {
  const rounded = Number(value.toFixed(digits));
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(digits).replace(/0+$/, "").replace(/\.$/, "");
}

function signedLabel(value: number, digits: number, suffix = "") {
  const sign = value < 0 ? "-" : "+";
  return `${sign}${trimNumber(Math.abs(value), digits)}${suffix}`;
}

function pushMarker(
  markers: GearEffectMarker[],
  key: string,
  label: string,
  now: number,
  next: number | null,
  digits: number,
  suffix = "",
) {
  if (Math.abs(now) < 0.0005 && (next == null || Math.abs(next) < 0.0005)) return;
  const delta = next == null ? null : next - now;
  markers.push({
    key,
    label,
    value: signedLabel(now, digits, suffix),
    delta: delta != null && Math.abs(delta) >= 0.0005 ? signedLabel(delta, digits, suffix) : null,
  });
}

function gearBonusOf(gearId: GearId, grade: GearGrade, level: number) {
  return addGearBonus({ ...EMPTY_GEAR_BONUS }, gearId, level, grade);
}

function gearDefenseOf(gearId: GearId, grade: GearGrade, level: number) {
  return defenseBonusFromCollection([{ gearId, grade, copies: 0, level }]);
}

/** 부품 모달용 효과 마커. 보유 중이면 다음 강화 증가분을 delta로 준다. */
export function gearEffectMarkers(gearId: GearId, grade: GearGrade, level: number): GearEffectMarker[] {
  const owned = level > 0;
  const shown = owned ? level : 1;
  const upcoming = owned && level < GEAR_MAX_LEVEL ? level + 1 : null;
  const now = gearBonusOf(gearId, grade, shown);
  const next = upcoming ? gearBonusOf(gearId, grade, upcoming) : null;
  const nowDefense = gearDefenseOf(gearId, grade, shown);
  const nextDefense = upcoming ? gearDefenseOf(gearId, grade, upcoming) : null;
  const markers: GearEffectMarker[] = [];

  pushMarker(markers, "xp", "경험치", gearJobXpPct(gearId, grade, shown), upcoming ? gearJobXpPct(gearId, grade, upcoming) : null, 1, "%");
  pushMarker(markers, "window", "판정", now.window * 8, next ? next.window * 8 : null, 1, "%");
  pushMarker(markers, "slow", "게이지", now.slow * 0.36, next ? next.slow * 0.36 : null, 2, "초");
  pushMarker(markers, "load", "적재", now.load, next ? next.load : null, 1);
  pushMarker(markers, "harvest", "수확", now.harvest * 5, next ? next.harvest * 5 : null, 1);
  pushMarker(markers, "collect", "수거", now.collect * 6, next ? next.collect * 6 : null, 1);
  pushMarker(markers, "idle", "자동생산", now.idle * 0.014 * 60, next ? next.idle * 0.014 * 60 : null, 2, "/분");
  pushMarker(markers, "speed", "작업속도", now.speed * 4, next ? next.speed * 4 : null, 1, "%");
  pushMarker(markers, "storage", "창고", now.storage, next ? next.storage : null, 1);
  pushMarker(markers, "power", "작업능력", (nowDefense.powerMul - 1) * 100, nextDefense ? (nextDefense.powerMul - 1) * 100 : null, 1, "%");
  pushMarker(markers, "interval", "작업효율", (nowDefense.intervalMul - 1) * 100, nextDefense ? (nextDefense.intervalMul - 1) * 100 : null, 1, "%");
  pushMarker(markers, "reach", "사거리", nowDefense.reachAdd, nextDefense ? nextDefense.reachAdd : null, 2);
  pushMarker(markers, "boss", "보스피해", (nowDefense.bossMul - 1) * 100, nextDefense ? (nextDefense.bossMul - 1) * 100 : null, 1, "%");
  pushMarker(markers, "fieldSlow", "둔화", nowDefense.slowAdd * 100, nextDefense ? nextDefense.slowAdd * 100 : null, 1, "%");
  if (gearId === "boom") {
    pushMarker(
      markers,
      "upgradeChance",
      "강화확률",
      boomUpgradeChanceAdd(gearScale(grade, shown)) * 100,
      upcoming ? boomUpgradeChanceAdd(gearScale(grade, upcoming)) * 100 : null,
      1,
      "%",
    );
  }
  return markers.slice(0, gearOptionCap(grade));
}

export function gearEffectSummary(gearId: GearId, grade: GearGrade, level: number) {
  const item = GEAR_CATALOG[gearId];
  const scaled = gearScale(grade, Math.max(0, level));
  const jobName = gearFamilyJobName(gearId);
  const bits = [item.effect];
  bits.push(
    level > 0
      ? `${jobName} 경험치 +${gearJobXpPct(gearId, grade, level).toFixed(0)}%`
      : `${jobName} 경험치 증가`,
  );
  if (gearGradeRank(grade) >= gearGradeRank("rare")) bits.push("기본 옵션 강화");
  if (gearGradeRank(grade) >= gearGradeRank("epic")) bits.push(item.defenseEffect);
  if (gearId === "boom" && level > 0) {
    bits.push(`등급상승 성공률 +${(boomUpgradeChanceAdd(gearScale(grade, level)) * 100).toFixed(1)}%`);
  }
  if (gearGradeRank(grade) >= gearGradeRank("legendary")) bits.push("핵심 옵션 추가 강화");
  if (grade === "transcendent") bits.push(item.special);
  if (level > 0) bits.push(`현재 효과 ${scaled.toFixed(1)}`);
  return bits.join(" · ");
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
    .reduce((sum, item) => sum + gearScale(stockGrade(item), item.level), 0);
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

function addGradeIdentity(total: GearBonus, gearId: GearId, grade: GearGrade, scaled: number): GearBonus {
  const native = GEAR_CATALOG[gearId].bonus;
  const rank = gearGradeRank(grade);
  const next = { ...total };

  // 희귀·에픽은 기본 옵션 수치만 등급 배수로 올린다. 관계없는 옵션을 새로 붙이지 않는다.
  if (rank >= gearGradeRank("rare")) {
    next.window += native.window * scaled * 0.08;
    next.slow += native.slow * scaled * 0.08;
    next.load += native.load * scaled * 0.08;
    next.harvest += native.harvest * scaled * 0.08;
    next.collect += native.collect * scaled * 0.08;
    next.idle += native.idle * scaled * 0.08;
    next.speed += native.speed * scaled * 0.08;
    next.storage += native.storage * scaled * 0.64;
  }

  // 전설은 그 부품이 원래 가진 창고·생산 축만 조금 더 키운다.
  if (rank >= gearGradeRank("legendary")) {
    next.storage += native.storage > 0 ? 2.2 * scaled : 0;
    next.idle += native.idle > 0 ? 0.22 * scaled : 0;
    next.collect += native.collect > 0 ? 0.12 * scaled : 0;
    next.harvest += native.harvest > 0 ? 0.12 * scaled : 0;
    next.window += native.window > 0 ? 0.1 * scaled : 0;
    next.slow += native.slow > 0 ? 0.1 * scaled : 0;
    next.load += native.load > 0 ? 0.1 * scaled : 0;
    next.speed += native.speed > 0 ? 0.1 * scaled : 0;
  }

  if (grade !== "transcendent") return next;

  next.window += native.window * scaled * 0.28;
  next.slow += native.slow * scaled * 0.28;
  next.load += native.load * scaled * 0.24;
  next.harvest += native.harvest * scaled * 0.24;
  next.collect += native.collect * scaled * 0.24;
  next.idle += native.idle * scaled * 0.28;
  next.speed += native.speed * scaled * 0.28;
  next.storage += native.storage * scaled * 2.8;

  switch (gearId) {
    case "arm":
      next.speed += 0.28 * scaled;
      break;
    case "fork":
      next.idle += 0.26 * scaled;
      break;
    case "blade":
      next.idle += 0.24 * scaled;
      break;
    case "screed":
      next.storage += 3.2 * scaled;
      break;
    case "jaw":
      next.idle += 0.26 * scaled;
      break;
    case "cutter":
      next.slow += 0.18 * scaled;
      break;
    case "drum":
      next.window += 0.22 * scaled;
      break;
    case "boom":
      next.window += 0.18 * scaled;
      break;
    case "bucket":
      next.load += 0.22 * scaled;
      break;
    case "breaker":
      next.harvest += 0.28 * scaled;
      break;
    case "grapple":
      next.collect += 0.22 * scaled;
      break;
    case "track":
      next.idle += 0.2 * scaled;
      next.speed += 0.12 * scaled;
      break;
    case "loader":
      next.load += 0.16 * scaled;
      next.storage += 2.4 * scaled;
      break;
  }
  return next;
}

export function addGearBonus(total: GearBonus, gearId: string, level = 1, grade: GearGrade = "normal"): GearBonus {
  if (!isGearId(gearId) || level <= 0) return total;
  const bonus = GEAR_CATALOG[gearId].bonus;
  const scaled = gearScale(grade, level);
  const next: GearBonus = {
    window: total.window + bonus.window * scaled,
    slow: total.slow + bonus.slow * scaled,
    load: total.load + bonus.load * scaled,
    harvest: total.harvest + bonus.harvest * scaled,
    collect: total.collect + bonus.collect * scaled,
    idle: total.idle + bonus.idle * scaled,
    speed: total.speed + bonus.speed * scaled,
    storage: total.storage + bonus.storage * scaled * 8,
  };
  return addGradeIdentity(next, gearId, grade, scaled);
}

export function bonusFromCollection(stocks: GearStockRow[]): GearBonus {
  return stocks.reduce(
    (total, item) => addGearBonus(total, item.gearId, item.level, stockGrade(item)),
    { ...EMPTY_GEAR_BONUS },
  );
}

function defenseBonusFromScaledLevel(level: (gearId: GearId) => number): GearDefenseBonus {
  return {
    powerMul: 1 + level("boom") * 0.03 + level("blade") * 0.02,
    intervalMul: Math.max(
      0.55,
      1 - level("arm") * 0.02 - level("track") * 0.015 - level("drum") * 0.012 - level("cutter") * 0.01 - level("loader") * 0.01,
    ),
    reachAdd: level("bucket") * 0.35 + level("fork") * 0.2 + level("screed") * 0.18,
    bossMul: 1 + level("breaker") * 0.05 + level("jaw") * 0.04,
    slowAdd: Math.min(0.34, level("grapple") * 0.02),
    upgradeChanceAdd: boomUpgradeChanceAdd(level("boom")),
  };
}

export function defenseBonusFromCollection(stocks: GearStockRow[]): GearDefenseBonus {
  return defenseBonusFromScaledLevel((gearId) => gearLevelOf(stocks, gearId));
}

/** 방어 출격 데이터는 이미 합산된 스케일 값을 넘긴다. 레벨 곡선을 다시 적용하지 않는다. */
export function defenseBonusFromScaledLevels(levels: Partial<Record<GearId, number>> | undefined): GearDefenseBonus {
  return defenseBonusFromScaledLevel((gearId) => Math.max(0, levels?.[gearId] ?? 0));
}

export function gearLevelsOf(stocks: GearStockRow[]): Record<GearId, number> {
  return Object.fromEntries(GEAR_IDS.map((gearId) => [gearId, gearLevelOf(stocks, gearId)])) as Record<GearId, number>;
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
    return count > 0 ? `일반 부품상자 ${count}개` : "";
  }
  const parsed = parseGearRewardToken(token);
  if (!parsed) return "";
  return gearDisplayName(parsed.gearId, parsed.grade);
}
