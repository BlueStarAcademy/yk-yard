import { BRAND_LINEUP } from "./company";
import { cost, type Cost, type MaterialId } from "./materials";

export const BUILDING_IDS = [
  "office",
  "hangar",
  "workshop",
  "warehouse",
  "gravelWarehouse",
  "steelWarehouse",
  "dirtWarehouse2",
  "dirtWarehouse3",
  "gravelWarehouse2",
  "gravelWarehouse3",
  "steelWarehouse2",
  "steelWarehouse3",
  "goldPlant",
  "diamondPlant",
  "exchange",
  "cafe",
  "parking",
  "yanmarYard",
  "hammYard",
  "manitouYard",
  "johndeereYard",
  "wirtgenYard",
  "voegleYard",
  "gehlYard",
  "kleemannYard",
] as const;
export const WAREHOUSE_IDS = [
  "warehouse",
  "gravelWarehouse",
  "steelWarehouse",
  "dirtWarehouse2",
  "dirtWarehouse3",
  "gravelWarehouse2",
  "gravelWarehouse3",
  "steelWarehouse2",
  "steelWarehouse3",
] as const;
export type WarehouseId = (typeof WAREHOUSE_IDS)[number];

export const EXCHANGE_UNLOCK_OFFICE_LEVEL = 5;
export const GOLD_PLANT_UNLOCK_OFFICE_LEVEL = 5;
export const DIAMOND_PLANT_UNLOCK_OFFICE_LEVEL = 6;
export const DIAMOND_PLANT_MAX_LEVEL = 5;
const PLANT_DAY_SEC = 86400;
/** 골드 생산소 레벨별 하루 생산량. 처음은 소량이고 업그레이드마다 조금씩 늘어난다. */
const GOLD_PLANT_PER_DAY = [0, 6, 9, 12, 16, 20, 25, 30, 36, 42, 48] as const;
export type BuildingId = (typeof BUILDING_IDS)[number];

export const BUILDING_META: Record<
  BuildingId,
  { name: string; role: string; promo: string }
> = {
  office: {
    name: "YK 사무소",
    role: "기지 레벨과 구역 해금",
    promo: "YK건기 현장 본부의 얼굴입니다.",
  },
  hangar: {
    name: "브랜드 격납고",
    role: "자동 굴착과 출동 장비",
    promo: "YK건기 라인업이 한 대씩 들어옵니다.",
  },
  workshop: {
    name: "YK 정비동",
    role: "골재 생산과 주문 트럭",
    promo: "직영 센터의 정비 서비스를 기지에서 체험합니다.",
  },
  warehouse: {
    name: "흙 창고",
    role: "흙 보유 한도",
    promo: "현장에서 모은 흙을 안전하게 보관합니다.",
  },
  gravelWarehouse: {
    name: "골재 창고",
    role: "골재 보유 한도",
    promo: "정비 마당에서 모은 골재를 따로 보관합니다.",
  },
  steelWarehouse: {
    name: "철근 창고",
    role: "철근 보유 한도",
    promo: "브랜드 마당에서 모은 철근을 따로 보관합니다.",
  },
  goldPlant: {
    name: "골드 생산소",
    role: "골드 자동 생산",
    promo: "처음에는 골드가 아주 천천히 쌓이고, 올릴수록 하루 생산이 조금씩 늘어납니다.",
  },
  diamondPlant: {
    name: "다이아 생산소",
    role: "다이아 자동 생산",
    promo: "다이아는 오래 걸려 쌓입니다. 하루 1개에서 시작해 최대 5개까지 올릴 수 있습니다.",
  },
  exchange: {
    name: "교환소",
    role: "자원과 골드 교환",
    promo: "수수료를 내고 흙·골재·철근을 골드와 바꿉니다.",
  },
  cafe: {
    name: "YK갤러리 Cafe",
    role: "시간마다 선물상자",
    promo: "한 시간에 한 번 선물상자를 열어 자원·재화·행동력·부품을 받습니다.",
  },
  parking: {
    name: "주차장",
    role: "중장비 주차 칸",
    promo: "칸이 늘수록 기지에 들이는 중장비가 늘어납니다.",
  },
  dirtWarehouse2: {
    name: "흙 창고 2",
    role: "흙 보관 한도",
    promo: "흙 창고를 하나 더 두면 보관과 반출이 조금 늘어납니다.",
  },
  dirtWarehouse3: {
    name: "흙 창고 3",
    role: "흙 보관 한도",
    promo: "후반 현장에 맞춰 흙 보관 창고를 더 둡니다.",
  },
  gravelWarehouse2: {
    name: "골재 창고 2",
    role: "골재 보관 한도",
    promo: "골재 창고를 하나 더 두면 보관과 반출이 조금 늘어납니다.",
  },
  gravelWarehouse3: {
    name: "골재 창고 3",
    role: "골재 보관 한도",
    promo: "후반 현장에 맞춰 골재 보관 창고를 더 둡니다.",
  },
  steelWarehouse2: {
    name: "철근 창고 2",
    role: "철근 보관 한도",
    promo: "철근 창고를 하나 더 두면 보관과 반출이 조금 늘어납니다.",
  },
  steelWarehouse3: {
    name: "철근 창고 3",
    role: "철근 보관 한도",
    promo: "후반 현장에 맞춰 철근 보관 창고를 더 둡니다.",
  },
  yanmarYard: {
    name: "얀마 굴착 일터",
    role: "얀마 굴착 작업",
    promo: "얀마 굴착기가 흙을 파는 작업 자리입니다.",
  },
  hammYard: {
    name: "햄 다짐 일터",
    role: "햄 다짐 작업",
    promo: "햄 롤러가 골재를 다지는 작업 자리입니다.",
  },
  manitouYard: {
    name: "마니또 적재 일터",
    role: "마니또 적재 작업",
    promo: "마니또가 철근을 올리고 옮기는 작업 자리입니다.",
  },
  johndeereYard: {
    name: "존디어 정지 일터",
    role: "존디어 부지 정리",
    promo: "존디어 트랙터가 부지를 고르는 작업 자리입니다.",
  },
  wirtgenYard: {
    name: "빌트겐 절삭 일터",
    role: "빌트겐 노면 절삭",
    promo: "빌트겐이 낡은 노면을 걷어 내는 작업 자리입니다.",
  },
  voegleYard: {
    name: "보겔 포설 일터",
    role: "보겔 아스팔트 포설",
    promo: "보겔이 포장을 까는 작업 자리입니다.",
  },
  gehlYard: {
    name: "겔 운반 일터",
    role: "겔 잔해 운반",
    promo: "겔 스키드 로더가 잔해를 옮기는 작업 자리입니다.",
  },
  kleemannYard: {
    name: "클래만 파쇄 일터",
    role: "클래만 암석 파쇄",
    promo: "클래만 크러셔가 암석을 부수는 작업 자리입니다.",
  },
};

export const BUILDING_MARKS: Record<BuildingId, string[]> = {
  office: ["구역 해금", "건물 레벨 한도"],
  hangar: ["브랜드 장비", "철근 생산", "자동 굴착"],
  workshop: ["골재 생산", "골재 더미", "주문 트럭"],
  warehouse: ["흙 보관 한도"],
  gravelWarehouse: ["골재 보관 한도"],
  steelWarehouse: ["철근 보관 한도"],
  goldPlant: ["골드 생산"],
  diamondPlant: ["다이아 생산"],
  exchange: ["자원 교환"],
  cafe: ["선물상자", "1시간 수령"],
  parking: ["주차 칸", "중장비 해금"],
  dirtWarehouse2: ["흙 보관 한도"],
  dirtWarehouse3: ["흙 보관 한도"],
  gravelWarehouse2: ["골재 보관 한도"],
  gravelWarehouse3: ["골재 보관 한도"],
  steelWarehouse2: ["철근 보관 한도"],
  steelWarehouse3: ["철근 보관 한도"],
  yanmarYard: ["얀마 작업"],
  hammYard: ["햄 작업"],
  manitouYard: ["마니또 작업"],
  johndeereYard: ["존디어 작업"],
  wirtgenYard: ["빌트겐 작업"],
  voegleYard: ["보겔 작업"],
  gehlYard: ["겔 작업"],
  kleemannYard: ["클래만 작업"],
};

export const JOB_LEVEL_MAX = 5;

export const JOBS = {
  "load-dirt": {
    id: "load-dirt",
    name: "퍼펙트 로드",
    region: "starter",
    brandId: "yanmar",
    rivalName: "한빛 박소장",
    rivalMs: 18000,
    targetLoads: 3,
    action: "흙 담기",
    rewards: cost(1, 0, 0),
    materialLabel: "흙",
    payout: "materials",
    mode: "scoop",
    hint: "화면을 꾹 누르고 타이밍에 맞춰 손을 떼세요. 스테이지마다 정해진 삽 수의 합계를 1,000kg에 가깝게 맞추면 흙을 더 많이 모읍니다.",
    minClearMs: 2500,
  },
  "roll-grade": {
    id: "roll-grade",
    name: "한 줄 다짐",
    region: "starter",
    brandId: "hamm",
    rivalName: "다짐 최기사",
    rivalMs: 22000,
    targetLoads: 8,
    action: "다짐",
    rewards: cost(0, 1, 0),
    materialLabel: "골재",
    payout: "materials",
    mode: "compact",
    hint: "햄 롤러가 아래에서 위로 올라갑니다. 빛나는 구간을 지날 때 다짐을 누르세요.",
    minClearMs: 8000,
  },
  "stack-steel": {
    id: "stack-steel",
    name: "출동 좀 합시다!",
    region: "hangar",
    brandId: "manitou",
    rivalName: "격납 이팀장",
    rivalMs: 45000,
    targetLoads: 4,
    action: "출동",
    rewards: cost(0, 0, 1),
    materialLabel: "철근",
    payout: "materials",
    mode: "puzzle",
    hint: "장비를 제 방향으로만 밀어 텔레핸들러를 오른쪽 출구로 빼세요.",
    minClearMs: 800,
  },
  "crush-gravel": {
    id: "crush-gravel",
    name: "밭길만 달리자!",
    region: "workshop",
    brandId: "johndeere",
    rivalName: "정비 김반장",
    rivalMs: 45000,
    targetLoads: 12,
    action: "출발",
    rewards: cost(0, 1, 0),
    materialLabel: "골재",
    payout: "materials",
    mode: "runner",
    hint: "트랙터를 좌우로 밀어 건초를 모으고 바위와 차단기를 피하세요.",
    minClearMs: 40000,
  },
  "mill-road": {
    id: "mill-road",
    name: "노면 한 켜",
    region: "workshop",
    brandId: "wirtgen",
    rivalName: "절삭 오반장",
    rivalMs: 24000,
    targetLoads: 4,
    action: "절삭",
    rewards: cost(0.55, 0.45, 0),
    materialLabel: "흙·골재",
    payout: "materials",
    mode: "mill",
    hint: "누르고 있는 동안 절삭 깊이가 올라갑니다. 목표 깊이에서 손을 떼세요.",
    minClearMs: 5000,
  },
  "pave-asphalt": {
    id: "pave-asphalt",
    name: "곧은 포설",
    region: "hangar",
    brandId: "voegle",
    rivalName: "포설 한주임",
    rivalMs: 20000,
    targetLoads: 16,
    action: "포설",
    rewards: cost(0, 0.7, 0.3),
    materialLabel: "골재·철근",
    payout: "materials",
    mode: "pave",
    hint: "스크리드가 한쪽으로 기울면 반대로 밀어 곧게 포설하세요.",
    minClearMs: 12000,
  },
  "haul-rubble": {
    id: "haul-rubble",
    name: "잔해 옮기기",
    region: "workshop",
    brandId: "gehl",
    rivalName: "정리 윤기사",
    rivalMs: 20000,
    targetLoads: 10,
    action: "운반",
    rewards: cost(0.34, 0.33, 0.33),
    materialLabel: "혼합",
    payout: "materials",
    mode: "haul",
    hint: "빛나는 더미를 순서대로 눌러 스키드 로더가 잔해를 옮기게 하세요.",
    minClearMs: 6000,
  },
  "crush-rock": {
    id: "crush-rock",
    name: "암석 파쇄",
    region: "workshop",
    brandId: "kleemann",
    rivalName: "파쇄 정소장",
    rivalMs: 22000,
    targetLoads: 12,
    action: "파쇄",
    rewards: cost(0.15, 0.85, 0),
    materialLabel: "골재",
    payout: "materials",
    mode: "crush",
    hint: "들어온 암석 크기에 맞는 죠를 눌러 크러셔가 막히지 않게 하세요.",
    minClearMs: 8000,
  },
  "gold-vein": {
    id: "gold-vein",
    name: "금맥 고르기",
    region: "starter",
    brandId: "kleemann",
    rivalName: "금맥 한기사",
    rivalMs: 28000,
    targetLoads: 4,
    action: "고르기",
    rewards: cost(0, 0, 0),
    materialLabel: "골드",
    payout: "gold",
    mode: "mill",
    hint: "누르고 있는 동안 깊이가 올라갑니다. 목표 깊이에서 손을 떼 금맥을 고르세요.",
    minClearMs: 5000,
  },
  "diamond-cut": {
    id: "diamond-cut",
    name: "원석 고르기",
    region: "starter",
    brandId: "voegle",
    rivalName: "원석 윤주임",
    rivalMs: 24000,
    targetLoads: 16,
    action: "고르기",
    rewards: cost(0, 0, 0),
    materialLabel: "다이아",
    payout: "diamond",
    mode: "pave",
    hint: "한쪽으로 기울면 반대로 밀어 원석 줄을 곧게 고르세요.",
    minClearMs: 12000,
  },
} as const;

/** 재료 현장 지급 배율. 예전 지급 대비 약 40%만 준다. */
export const JOB_MATERIAL_PAYOUT_MUL = 0.4;

export type JobId = keyof typeof JOBS;
export type JobMode = (typeof JOBS)[JobId]["mode"];

/** 시도 1회 성공 경험치의 기본 단위. 실패는 이 값의 25%. */
export const JOB_XP_UNIT_SUCCESS = 4;
export const JOB_XP_UNIT_FAIL = 1;
/** 시도가 많은 현장도 한 판 만점이 이 값 근처가 되게 환산한다. */
export const JOB_XP_PERFECT_TARGET = 16;

/** 현장마다 정해진 시도 횟수. 하지 않은 시도는 경험치 0. */
export const JOB_ATTEMPTS: Record<JobId, number> = {
  "load-dirt": 6,
  "roll-grade": 22,
  "stack-steel": 16,
  "crush-gravel": 47,
  "mill-road": 8,
  "pave-asphalt": 38,
  "haul-rubble": 26,
  "crush-rock": 22,
  "gold-vein": 8,
  "diamond-cut": 38,
};

export const STACK_SLOTS = ["왼쪽", "가운데", "오른쪽"] as const;

export const JOB_IDS = Object.keys(JOBS) as JobId[];

export function isJobId(value: string): value is JobId {
  return value in JOBS;
}

export function jobForBrand(brandId: string) {
  return (
    JOB_IDS.map((id) => JOBS[id]).find(
      (job) => job.brandId === brandId && job.payout === "materials",
    ) ?? null
  );
}

/** 현장 구역이 열렸는지. 실제 출동은 앞 게임 클리어까지 본다. 필요 브랜드가 없으면 렌탈로 나간다. */
export function jobUnlockedInRegion(jobId: JobId, unlockedRegions: readonly string[]) {
  return unlockedRegions.includes(JOBS[jobId].region);
}

export function jobLevelRewardMul(level: number) {
  const safe = Math.max(1, Math.min(JOB_LEVEL_MAX, Math.floor(level) || 1));
  return 1 + (safe - 1) * 0.22;
}

export function jobLevelOf(level: number) {
  return Math.max(1, Math.min(JOB_LEVEL_MAX, Math.floor(level) || 1));
}

/** 현재 레벨에서 다음 레벨까지 필요한 경험치. 최대 레벨이면 0. */
export function jobXpNeed(level: number) {
  const safe = jobLevelOf(level);
  if (safe >= JOB_LEVEL_MAX) return 0;
  return safe * 20;
}

export function jobAttemptXp(jobId: JobId) {
  const attempts = JOB_ATTEMPTS[jobId];
  const rawPerfect = attempts * JOB_XP_UNIT_SUCCESS;
  const scale = rawPerfect <= JOB_XP_PERFECT_TARGET ? 1 : JOB_XP_PERFECT_TARGET / rawPerfect;
  return {
    attempts,
    successXp: JOB_XP_UNIT_SUCCESS * scale,
    failXp: JOB_XP_UNIT_FAIL * scale,
    scale,
  };
}

/** 성공·실패 횟수로 기본 경험치를 구한다. 실패는 차감하지 않고 성공의 25%만 준다. */
export function jobXpFromAttempts(jobId: JobId, successes: number, fails: number) {
  const { attempts, scale } = jobAttemptXp(jobId);
  const safeSuccess = Math.max(0, Math.min(attempts, Math.floor(successes) || 0));
  const safeFail = Math.max(0, Math.min(attempts, Math.floor(fails) || 0));
  if (safeSuccess + safeFail <= 0) {
    return { successes: 0, fails: 0, skipped: attempts, base: 0 };
  }
  const raw = safeSuccess * JOB_XP_UNIT_SUCCESS + safeFail * JOB_XP_UNIT_FAIL;
  return {
    successes: safeSuccess,
    fails: safeFail,
    skipped: Math.max(0, attempts - safeSuccess),
    base: Math.max(1, Math.round(raw * scale)),
  };
}

export function jobXpPerfectPlay(jobId: JobId) {
  return jobXpFromAttempts(jobId, JOB_ATTEMPTS[jobId], 0).base;
}

export function applyJobXp(level: number, xp: number, gained: number) {
  let nextLevel = jobLevelOf(level);
  let nextXp = Math.max(0, Math.floor(xp) || 0) + Math.max(0, Math.floor(gained) || 0);
  while (nextLevel < JOB_LEVEL_MAX) {
    const need = jobXpNeed(nextLevel);
    if (need <= 0 || nextXp < need) break;
    nextXp -= need;
    nextLevel += 1;
  }
  if (nextLevel >= JOB_LEVEL_MAX) nextXp = 0;
  return { level: nextLevel, xp: nextXp, xpNeed: jobXpNeed(nextLevel) };
}

export type JobDispatch = {
  requiredBrandId: string;
  requiredBrandKo: string;
  requiredBrandEn: string;
  requiredCategory: string;
  owned: boolean;
  rental: boolean;
  dispatchedBrandId: string;
  dispatchedBrandKo: string;
  label: string;
};

/** 필요 브랜드가 없으면 출동을 막지 않고, 그 현장 장비를 렌탈로 보낸다. */
export function jobDispatch(jobId: JobId, ownedBrandIds: readonly string[]): JobDispatch {
  const job = JOBS[jobId];
  const required =
    BRAND_LINEUP.find((brand) => brand.id === job.brandId) ?? BRAND_LINEUP[0];
  const owned = ownedBrandIds.includes(job.brandId);
  const rental = !owned;
  return {
    requiredBrandId: required.id,
    requiredBrandKo: required.brandKo,
    requiredBrandEn: required.brandEn,
    requiredCategory: required.category,
    owned,
    rental,
    dispatchedBrandId: required.id,
    dispatchedBrandKo: required.brandKo,
    label: rental
      ? `필요 ${required.brandKo} ${required.category} · YK건기 렌탈 ${required.brandKo}로 출동`
      : `${required.brandKo} ${required.category} 출동`,
  };
}

export type YardPowerInput = {
  officeLevel: number;
  hangarLevel: number;
  workshopLevel: number;
  warehouseLevel: number;
  gravelWarehouseLevel: number;
  steelWarehouseLevel: number;
  excavatorLevel: number;
  engineLevel: number;
  hydraulicsLevel: number;
  attachmentLevel: number;
  driveLevel: number;
  officeBuilt: boolean;
  hangarBuilt: boolean;
  workshopBuilt: boolean;
  warehouseBuilt: boolean;
  gravelWarehouseBuilt: boolean;
  steelWarehouseBuilt: boolean;
  gearWindow?: number;
  gearSlow?: number;
  gearLoad?: number;
  gearHarvest?: number;
  gearCollect?: number;
  gearIdle?: number;
  gearSpeed?: number;
  gearStorage?: number;
  dirtStage?: number;
  gravelStage?: number;
  steelStage?: number;
  dirtExtraWarehouses?: { built: boolean; level: number }[];
  gravelExtraWarehouses?: { built: boolean; level: number }[];
  steelExtraWarehouses?: { built: boolean; level: number }[];
};

export function warehouseCap(level: number, built = true, storageBonus = 0) {
  const base = !built ? 56 : 80 + level * 55;
  return base + Math.max(0, Math.round(storageBonus));
}

/** 추가 창고 한 동의 보관. 1호 창고보다 작게 잡아 기존 한도를 유지한다. */
export function extraWarehouseCap(level: number, built = true) {
  if (!built) return 0;
  return 36 + Math.max(1, Math.floor(level) || 1) * 20;
}

export function extraWarehouseBoost(extras: { built: boolean; level: number }[] | undefined) {
  const count = (extras ?? []).filter((row) => row.built).length;
  return 1 + Math.min(2, count) * 0.04;
}

function extraLevel(extras: { built: boolean; level: number }[] | undefined, index: number) {
  const row = extras?.[index];
  return row?.built ? row.level : 1;
}

function bumpExtra(extras: { built: boolean; level: number }[] | undefined, index: number) {
  const next = [...(extras ?? [{ built: false, level: 1 }, { built: false, level: 1 }])];
  while (next.length <= index) next.push({ built: false, level: 1 });
  const row = next[index] ?? { built: false, level: 1 };
  next[index] = { built: true, level: row.level + (row.built ? 1 : 0) || 1 };
  if (!row.built) next[index] = { built: true, level: 1 };
  else next[index] = { built: true, level: row.level + 1 };
  return next;
}

export function isWarehouseId(value: string): value is WarehouseId {
  return (WAREHOUSE_IDS as readonly string[]).includes(value);
}

export function warehouseMaterial(id: WarehouseId): MaterialId {
  if (id === "gravelWarehouse" || id === "gravelWarehouse2" || id === "gravelWarehouse3") return "gravel";
  if (id === "steelWarehouse" || id === "steelWarehouse2" || id === "steelWarehouse3") return "steel";
  return "dirt";
}

function extraCapSum(extras: { built: boolean; level: number }[] | undefined) {
  return (extras ?? []).reduce((sum, row) => sum + extraWarehouseCap(row.level, row.built), 0);
}

export function materialWarehouseCap(
  yard: Pick<
    YardPowerInput,
    | "warehouseLevel"
    | "warehouseBuilt"
    | "gravelWarehouseLevel"
    | "gravelWarehouseBuilt"
    | "steelWarehouseLevel"
    | "steelWarehouseBuilt"
    | "gearStorage"
    | "dirtExtraWarehouses"
    | "gravelExtraWarehouses"
    | "steelExtraWarehouses"
  >,
  material: MaterialId,
) {
  const bonus = yard.gearStorage ?? 0;
  if (material === "gravel") {
    return warehouseCap(yard.gravelWarehouseLevel, yard.gravelWarehouseBuilt, bonus) + extraCapSum(yard.gravelExtraWarehouses);
  }
  if (material === "steel") {
    return warehouseCap(yard.steelWarehouseLevel, yard.steelWarehouseBuilt, bonus) + extraCapSum(yard.steelExtraWarehouses);
  }
  return warehouseCap(yard.warehouseLevel, yard.warehouseBuilt, bonus) + extraCapSum(yard.dirtExtraWarehouses);
}

export function materialWarehouseCaps(
  yard: Parameters<typeof materialWarehouseCap>[0],
) {
  return {
    dirt: materialWarehouseCap(yard, "dirt"),
    gravel: materialWarehouseCap(yard, "gravel"),
    steel: materialWarehouseCap(yard, "steel"),
  };
}

export function jobCollectStage(cleared: boolean, level: number) {
  if (!cleared) return 0;
  return Math.max(1, Math.min(JOB_LEVEL_MAX, Math.floor(level) || 1));
}

function stageOf(stage: number | undefined) {
  return Math.max(0, Math.floor(stage ?? 0));
}

/** 현장 레벨이 올라도 자동 생산이 급하게 커지지 않게 한다. 1레벨은 그대로, 최대 레벨은 약 1.7배. */
function collectStageMul(stage: number) {
  if (stage <= 0) return 0;
  const level = Math.min(JOB_LEVEL_MAX, Math.max(1, Math.floor(stage)));
  return 1 + (level - 1) * 0.18;
}

function speedMul(yard: YardPowerInput) {
  return 1 + Math.max(0, yard.gearSpeed ?? 0) * 0.04;
}

export function visualTier(level: number) {
  if (level >= 4) return 3;
  if (level >= 2) return 2;
  return 1;
}

/** 초반 건설은 흙만 쓴다. 첫 골재 건물인 정비동도 흙만 쓴다. */
export function buildCost(buildingId: BuildingId): Cost {
  if (buildingId === "office") return cost(12);
  if (buildingId === "warehouse") return cost(18);
  if (buildingId === "gravelWarehouse") return cost(16, 10);
  if (buildingId === "steelWarehouse") return cost(16, 8, 8);
  if (buildingId === "goldPlant") return cost(22, 12, 8);
  if (buildingId === "diamondPlant") return cost(28, 16, 12);
  if (buildingId === "workshop") return cost(16);
  if (buildingId === "exchange") return cost(24, 16, 10);
  if (buildingId === "cafe") return cost(26, 14, 10);
  if (buildingId === "parking") return cost(14);
  if (buildingId === "dirtWarehouse2") return cost(20, 6);
  if (buildingId === "dirtWarehouse3") return cost(24, 10, 6);
  if (buildingId === "gravelWarehouse2") return cost(18, 14);
  if (buildingId === "gravelWarehouse3") return cost(22, 16, 8);
  if (buildingId === "steelWarehouse2") return cost(18, 10, 12);
  if (buildingId === "steelWarehouse3") return cost(22, 12, 14);
  return cost(18, 8, 8);
}

export function buildDurationMs(buildingId: BuildingId) {
  if (buildingId === "office") return 8000;
  if (
    buildingId === "warehouse" ||
    buildingId === "gravelWarehouse" ||
    buildingId === "steelWarehouse" ||
    buildingId === "dirtWarehouse2" ||
    buildingId === "dirtWarehouse3" ||
    buildingId === "gravelWarehouse2" ||
    buildingId === "gravelWarehouse3" ||
    buildingId === "steelWarehouse2" ||
    buildingId === "steelWarehouse3" ||
    buildingId === "goldPlant" ||
    buildingId === "diamondPlant"
  ) {
    return buildingId === "diamondPlant" ? 24000 : 12000;
  }
  if (buildingId === "workshop") return 16000;
  if (buildingId === "exchange") return 20000;
  if (buildingId === "cafe") return 20000;
  if (buildingId === "parking") return 10000;
  return 18000;
}

export function upgradeCost(buildingId: BuildingId, level: number): Cost {
  const base = buildingId === "office" ? 28 : 22;
  const pace = level >= 5 ? 1.58 : 1.45;
  const dirt = Math.round(base * level ** pace);
  if (buildingId === "office") {
    return level >= 2 ? cost(dirt, Math.round(6 * level ** 1.25)) : cost(dirt);
  }
  if (buildingId === "warehouse" || buildingId === "dirtWarehouse2" || buildingId === "dirtWarehouse3") {
    return level >= 2 ? cost(dirt, Math.round(4 * level ** 1.1)) : cost(dirt);
  }
  if (buildingId === "gravelWarehouse" || buildingId === "gravelWarehouse2" || buildingId === "gravelWarehouse3") {
    return cost(dirt, Math.round(5 * level ** 1.15));
  }
  if (buildingId === "steelWarehouse" || buildingId === "steelWarehouse2" || buildingId === "steelWarehouse3") {
    return cost(dirt, Math.round(3 * level), Math.round(4 * level ** 1.12));
  }
  if (buildingId === "goldPlant") {
    return cost(dirt, Math.round(4 * level ** 1.15), Math.round(3 * level));
  }
  if (buildingId === "diamondPlant") {
    return cost(dirt, Math.round(5 * level ** 1.2), Math.round(4 * level ** 1.15));
  }
  if (buildingId === "workshop") {
    return level >= 2 ? cost(dirt, Math.round(8 * level ** 1.25)) : cost(dirt);
  }
  if (buildingId === "cafe") {
    return cost(dirt, Math.round(5 * level ** 1.15), Math.round(4 * level ** 1.1));
  }
  if (buildingId === "parking") {
    return level >= 2 ? cost(dirt, Math.round(4 * level ** 1.1)) : cost(dirt);
  }
  if (buildingId === "hangar") {
    return level >= 2
      ? cost(dirt, Math.round(4 * level), Math.round(6 * level ** 1.22))
      : cost(dirt, Math.round(4 * level));
  }
  return cost(dirt, Math.round(4 * level), Math.round(6 * level ** 1.22));
}

/** 정비동 2레벨과 주차장 2레벨이 되면 석재를 열 수 있다. 이미 진행한 기지는 그대로 둔다. */
export function gravelOpened(yard: {
  workshopBuilt: boolean;
  workshopLevel: number;
  parkingLevel: number;
  officeLevel: number;
  gravelWarehouseBuilt: boolean;
}) {
  if (yard.gravelWarehouseBuilt || yard.officeLevel >= 3) return true;
  return yard.workshopBuilt && yard.workshopLevel >= 2 && yard.parkingLevel >= 2;
}

/** 격납고 2레벨과 주차장 3레벨이 되면 철근을 열 수 있다. 이미 진행한 기지는 그대로 둔다. */
export function steelOpened(yard: {
  hangarBuilt: boolean;
  hangarLevel: number;
  parkingLevel: number;
  officeLevel: number;
  steelWarehouseBuilt: boolean;
}) {
  if (yard.steelWarehouseBuilt || yard.officeLevel >= 4) return true;
  return yard.hangarBuilt && yard.hangarLevel >= 2 && yard.parkingLevel >= 3;
}

/** 현재 레벨에서 다음 레벨. 초반은 분 단위, 이후 시간·일 단위로 길어진다. */
const OFFICE_UPGRADE_SEC = [0, 180, 900, 2700, 7200, 21600, 43200, 86400, 172800, 259200] as const;
const SUPPORT_UPGRADE_SEC = [0, 120, 600, 1800, 5400, 14400, 28800, 64800, 129600, 216000] as const;

export function upgradeDurationMs(buildingId: BuildingId, level: number) {
  const table = buildingId === "office" || buildingId === "diamondPlant" ? OFFICE_UPGRADE_SEC : SUPPORT_UPGRADE_SEC;
  const index = Math.min(Math.max(1, Math.floor(level)), table.length - 1);
  return table[index] * 1000;
}

/** 남은 건설 시간을 다이아로 바로 끝낼 때. 20초당 1개, 최소 1. 미접속해도 줄지 않는다. */
export function rushDiamondCost(remainMs: number) {
  return Math.max(1, Math.ceil(Math.max(0, remainMs) / 20000));
}

/** 건물 절대 상한. 사무소는 이 값까지, 주차장은 8레벨에서 Max, 나머지는 사무소 레벨로 한 번 더 막힘. */
export const BUILDING_LEVEL_HARD_MAX = 10;

/** 다른 건물이 최소 이 레벨이어야 업그레이드 가능 */
export type BuildingLevelReq = {
  buildingId: BuildingId;
  minLevel: number;
};

export type BuildingLevelSnapshot = Record<BuildingId, { built: boolean; level: number }>;

/**
 * 사무소 레벨이 다른 건물의 최대 레벨.
 * 사무소 자신은 HARD_MAX까지, 주차장은 8칸에서 Max, 창고·정비·격납고는 사무소를 넘을 수 없음.
 */
export function buildingMaxLevel(buildingId: BuildingId, officeLevel: number) {
  if (buildingId === "office") return BUILDING_LEVEL_HARD_MAX;
  if (buildingId === "parking") return 8;
  if (buildingId === "exchange") return 1;
  if (buildingId === "diamondPlant") return Math.min(DIAMOND_PLANT_MAX_LEVEL, Math.max(1, officeLevel));
  return Math.min(BUILDING_LEVEL_HARD_MAX, Math.max(1, officeLevel));
}

/**
 * 현재 레벨에서 다음 레벨로 올릴 때 필요한 다른 건물 최소 레벨.
 * 사무소 한도는 buildingMaxLevel로 따로 검사한다.
 */
export function upgradeLevelReqs(buildingId: BuildingId, level: number): BuildingLevelReq[] {
  const next = level + 1;

  if (buildingId === "office") {
    // 사무소 N→N+1: 흙 창고 Lv N-1. 골재 창고는 사무소 3부터, 철근 창고는 4부터 따라온다.
    const reqs: BuildingLevelReq[] = [];
    if (next >= 2) reqs.push({ buildingId: "warehouse", minLevel: next - 1 });
    if (next >= 3) {
      reqs.push({ buildingId: "workshop", minLevel: 2 });
      reqs.push({ buildingId: "parking", minLevel: 2 });
    }
    if (next >= 4) {
      reqs.push({ buildingId: "hangar", minLevel: 2 });
      reqs.push({ buildingId: "parking", minLevel: 3 });
      reqs.push({ buildingId: "gravelWarehouse", minLevel: Math.max(1, next - 3) });
    }
    if (next >= 5) reqs.push({ buildingId: "steelWarehouse", minLevel: Math.max(1, next - 4) });
    return reqs;
  }
  if (
    buildingId === "warehouse" ||
    buildingId === "gravelWarehouse" ||
    buildingId === "steelWarehouse" ||
    buildingId === "dirtWarehouse2" ||
    buildingId === "dirtWarehouse3" ||
    buildingId === "gravelWarehouse2" ||
    buildingId === "gravelWarehouse3" ||
    buildingId === "steelWarehouse2" ||
    buildingId === "steelWarehouse3" ||
    buildingId === "yanmarYard" ||
    buildingId === "hammYard" ||
    buildingId === "manitouYard" ||
    buildingId === "johndeereYard" ||
    buildingId === "wirtgenYard" ||
    buildingId === "voegleYard" ||
    buildingId === "gehlYard" ||
    buildingId === "kleemannYard"
  ) {
    return [];
  }
  if (buildingId === "workshop") {
    return [{ buildingId: "warehouse", minLevel: Math.max(1, next - 1) }];
  }
  if (
    buildingId === "exchange" ||
    buildingId === "goldPlant" ||
    buildingId === "diamondPlant" ||
    buildingId === "cafe" ||
    buildingId === "parking"
  ) {
    return [];
  }
  if (buildingId === "hangar") {
    return [{ buildingId: "workshop", minLevel: Math.max(1, next - 1) }];
  }
  return [];
}

export function evaluateUpgradeReqs(
  buildingId: BuildingId,
  level: number,
  snapshot: BuildingLevelSnapshot,
) {
  return upgradeLevelReqs(buildingId, level).map((req) => {
    const other = snapshot[req.buildingId];
    const current = other.built ? other.level : 0;
    return {
      buildingId: req.buildingId,
      name: BUILDING_META[req.buildingId].name,
      minLevel: req.minLevel,
      current,
      met: current >= req.minLevel,
    };
  });
}

export function upgradeReqsMet(
  buildingId: BuildingId,
  level: number,
  snapshot: BuildingLevelSnapshot,
) {
  return evaluateUpgradeReqs(buildingId, level, snapshot).every((req) => req.met);
}

export function canUpgradeBuilding(
  buildingId: BuildingId,
  level: number,
  snapshot: BuildingLevelSnapshot,
) {
  const officeLevel = snapshot.office.built ? snapshot.office.level : 0;
  const maxLevel = buildingMaxLevel(buildingId, officeLevel);
  if (level >= maxLevel) return false;
  return upgradeReqsMet(buildingId, level, snapshot);
}

export function formatUnmetUpgradeReqs(
  buildingId: BuildingId,
  level: number,
  snapshot: BuildingLevelSnapshot,
) {
  const officeLevel = snapshot.office.built ? snapshot.office.level : 0;
  const maxLevel = buildingMaxLevel(buildingId, officeLevel);
  if (level >= maxLevel) {
    if (buildingId === "office" || buildingId === "diamondPlant" || buildingId === "parking") {
      return `최대 레벨 Lv${maxLevel}`;
    }
    return `사무소 Lv${officeLevel} 한도 (최대 Lv${maxLevel})`;
  }
  const unmet = evaluateUpgradeReqs(buildingId, level, snapshot).filter((req) => !req.met);
  if (!unmet.length) return null;
  return unmet
    .map((req) => `${req.name} Lv${req.minLevel} 필요 (현재 ${req.current || "미건설"})`)
    .join(" · ");
}

export function excavatorUpgradeCost(level: number): Cost {
  const dirt = Math.round(16 * level ** 1.4);
  if (level <= 1) return cost(dirt);
  if (level < 4) return cost(dirt, Math.round(5 * level));
  return cost(dirt, Math.round(5 * level), Math.round(4 * level));
}

/** 얀마 부품 강화와 같은 초반 학습 후, 후반만 분 단위로 늘린다. */
const EXCAVATOR_UPGRADE_SEC = [0, 15, 40, 90, 180, 360, 720, 1200, 1800] as const;

export function excavatorUpgradeDurationMs(level: number) {
  const index = Math.min(Math.max(1, Math.floor(level)), EXCAVATOR_UPGRADE_SEC.length - 1);
  return EXCAVATOR_UPGRADE_SEC[index] * 1000;
}

/** 기본 자동 생산 속도. 더미와 창고가 너무 빨리 차지 않게 늦춘다. */
const IDLE_PACE = 0.16;

function previewRatePerMin(rate: number) {
  const value = rate * 60;
  return value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
}

/** 자동 굴착: 자원수집을 끝내기 전에는 0. 작업 단계가 오를수록 생산량이 조금씩 커진다. */
export function idleRatePerSec(yard: YardPowerInput) {
  const stage = stageOf(yard.dirtStage);
  if (stage <= 0) return 0;
  const hangar = yard.hangarBuilt ? yard.hangarLevel : 0;
  const shop = yard.workshopBuilt ? yard.workshopLevel : 0;
  const office = yard.officeBuilt ? yard.officeLevel : 1;
  const base =
    0.03 +
    yard.engineLevel * 0.014 +
    hangar * 0.018 +
    shop * 0.012 +
    Math.max(0, office - 1) * 0.006 +
    (yard.gearIdle ?? 0) * 0.014;
  return base * collectStageMul(stage) * speedMul(yard) * IDLE_PACE * extraWarehouseBoost(yard.dirtExtraWarehouses);
}

/** 골재 작업 단계를 올린 뒤에만 골재 더미가 쌓인다. */
export function gravelRatePerSec(yard: YardPowerInput, workshopOpen: boolean) {
  const stage = stageOf(yard.gravelStage);
  if (!workshopOpen || stage <= 0) return 0;
  const shop = yard.workshopBuilt ? yard.workshopLevel : 0;
  const base = 0.018 + shop * 0.016 + yard.engineLevel * 0.006 + (yard.gearIdle ?? 0) * 0.01;
  return base * collectStageMul(stage) * speedMul(yard) * IDLE_PACE * extraWarehouseBoost(yard.gravelExtraWarehouses);
}

/** 철근 작업 단계를 올린 뒤에만 철근 야적이 쌓인다. */
export function steelRatePerSec(yard: YardPowerInput, hangarOpen: boolean) {
  const stage = stageOf(yard.steelStage);
  if (!hangarOpen || stage <= 0) return 0;
  const hangar = yard.hangarBuilt ? yard.hangarLevel : 0;
  const base = 0.014 + hangar * 0.014 + yard.engineLevel * 0.005 + (yard.gearIdle ?? 0) * 0.008;
  return base * collectStageMul(stage) * speedMul(yard) * IDLE_PACE * extraWarehouseBoost(yard.steelExtraWarehouses);
}

export function goldPlantPerDay(level: number) {
  const index = Math.min(GOLD_PLANT_PER_DAY.length - 1, Math.max(1, Math.floor(level) || 1));
  return GOLD_PLANT_PER_DAY[index];
}

export function goldPlantRatePerSec(level: number, built: boolean) {
  if (!built) return 0;
  return goldPlantPerDay(level) / PLANT_DAY_SEC;
}

export function goldPlantCap(level: number, built: boolean) {
  if (!built) return 0;
  return 4 + Math.max(1, Math.floor(level) || 1) * 2;
}

export function diamondPlantPerDay(level: number) {
  return Math.min(DIAMOND_PLANT_MAX_LEVEL, Math.max(1, Math.floor(level) || 1));
}

export function diamondPlantRatePerSec(level: number, built: boolean) {
  if (!built) return 0;
  return diamondPlantPerDay(level) / PLANT_DAY_SEC;
}

export function diamondPlantCap(level: number, built: boolean) {
  if (!built) return 0;
  return diamondPlantPerDay(level);
}

export function truckRatePerSec(yard: YardPowerInput) {
  const stage = stageOf(yard.dirtStage);
  if (stage <= 0) return 0;
  const base = 0.02 + yard.engineLevel * 0.01 + (yard.gearIdle ?? 0) * 0.008;
  return base * collectStageMul(stage) * speedMul(yard) * IDLE_PACE;
}

export function collectorCap(yard: YardPowerInput) {
  const hangar = yard.hangarBuilt ? yard.hangarLevel : 1;
  return 18 + yard.attachmentLevel * 6 + hangar * 8 + (yard.gearCollect ?? 0) * 6;
}

export function truckCap(yard: YardPowerInput) {
  return 8 + yard.attachmentLevel * 3 + (yard.gearCollect ?? 0) * 3;
}

export function regionPileCap(yard: YardPowerInput) {
  return 10 + yard.attachmentLevel * 4 + (yard.workshopBuilt ? yard.workshopLevel * 2 : 0) + (yard.gearCollect ?? 0) * 4;
}

export function jobRewardAmounts(jobId: JobId, reward: number): Cost {
  const weights = JOBS[jobId].rewards;
  return {
    dirt: Math.round(reward * weights.dirt),
    gravel: Math.round(reward * weights.gravel),
    steel: Math.round(reward * weights.steel),
  };
}

function jobLoadCap(jobId: JobId) {
  const job = JOBS[jobId];
  if (job.mode === "runner") return 47;
  if (job.mode === "puzzle") return 16;
  if (job.mode === "pave") return 40;
  return job.targetLoads;
}

/** 성공 시 받을 수 있는 자원의 최소·최대. 느린 성공과 빠른 고득점을 기준으로 한다. */
export function jobRewardBounds(
  jobId: JobId,
  rewardBase: number,
  loadSize: number,
  level: number,
) {
  const job = JOBS[jobId];
  if (job.payout !== "materials") {
    return {
      min: jobRewardAmounts(jobId, 0),
      max: jobRewardAmounts(jobId, 0),
    };
  }
  const base = rewardBase * loadSize;
  const fastestMs = Math.max(1000, job.minClearMs);
  const timeBonus = Math.max(0, 8 - Math.floor(fastestMs / 10000));
  const skillBonus = Math.max(jobLoadCap(jobId), 1) * 2;
  const mul = jobLevelRewardMul(level) * JOB_MATERIAL_PAYOUT_MUL;
  if (job.mode === "scoop") {
    const maxReward = Math.max(1, Math.round((base + timeBonus) * mul));
    return {
      min: jobRewardAmounts(jobId, 0),
      max: jobRewardAmounts(jobId, maxReward),
    };
  }
  const minReward = Math.max(1, Math.round(base * mul));
  const maxReward = Math.max(minReward, Math.round((base + timeBonus + skillBonus) * mul));
  return {
    min: jobRewardAmounts(jobId, minReward),
    max: jobRewardAmounts(jobId, maxReward),
  };
}

export function primaryMaterial(jobId: JobId): MaterialId | "mixed" {
  const rewards = JOBS[jobId].rewards;
  const filled = (["dirt", "gravel", "steel"] as MaterialId[]).filter((id) => rewards[id] > 0);
  if (filled.length === 1) return filled[0];
  return "mixed";
}

export function jobPower(yard: YardPowerInput) {
  // 미건설은 0 — 기본 난이도가 장비 보너스에 잠기지 않게 한다.
  const hangar = yard.hangarBuilt ? yard.hangarLevel : 0;
  const shop = yard.workshopBuilt ? yard.workshopLevel : 0;
  const hydraulics = Math.max(0, yard.hydraulicsLevel - 1);
  const windowBonus = yard.gearWindow ?? 0;
  const slowBonus = yard.gearSlow ?? 0;
  const loadBonus = yard.gearLoad ?? 0;
  const harvestBonus = yard.gearHarvest ?? 0;

  // 기본은 좁고 빠른 판정. 붐을 수집하면 노란 구간이 넓어지고, 암을 수집하면 게이지가 느려진다.
  const perfectWindow = Math.min(0.3, 0.08 + windowBonus * 0.08 + hydraulics * 0.004);
  const goodWindow = Math.min(0.48, perfectWindow + 0.08 + windowBonus * 0.06);

  // sweepMs = 마커가 바를 한쪽 끝→반대 끝까지 가는 시간(ms). 기본은 약 1.05초.
  const sweepMs = Math.min(2200, 1050 + slowBonus * 360);

  return {
    loadSize: 1 + loadBonus + Math.floor(Math.max(0, hangar - 1) / 2),
    cycleMs: Math.max(720, 1500 - shop * 90 - hangar * 50 - hydraulics * 20),
    rewardBase: 12 + hangar * 2 + shop + harvestBonus * 5 + loadBonus * 4,
    perfectWindow,
    goodWindow,
    sweepMs,
  };
}

export function excavatorScale(hangarLevel: number, excavatorLevel: number, hangarBuilt: boolean) {
  const hangar = hangarBuilt ? hangarLevel : 1;
  return 1 + Math.min(0.42, (hangar - 1) * 0.05 + (excavatorLevel - 1) * 0.045);
}

export function upgradePreview(
  yard: YardPowerInput,
  target: BuildingId | "excavator",
  regionOpen?: { workshop?: boolean },
) {
  const rateOf = (input: YardPowerInput) => {
    if (target === "workshop") {
      return gravelRatePerSec(input, regionOpen?.workshop ?? Boolean(input.workshopBuilt));
    }
    return idleRatePerSec(input);
  };
  const nowRate = rateOf(yard);
  const nowPower = jobPower(yard);
  const previewMaterial = isWarehouseId(target) ? warehouseMaterial(target) : "dirt";
  const nowCap = materialWarehouseCap(yard, previewMaterial);
  const next = { ...yard };
  if (target === "excavator") {
    next.excavatorLevel += 1;
    next.engineLevel += 1;
    next.hydraulicsLevel += 1;
    next.attachmentLevel += 1;
    next.driveLevel += 1;
  }
  else if (target === "office") next.officeLevel += 1;
  else if (target === "hangar") next.hangarLevel += 1;
  else if (target === "workshop") next.workshopLevel += 1;
  else if (target === "warehouse") next.warehouseLevel += 1;
  else if (target === "gravelWarehouse") next.gravelWarehouseLevel += 1;
  else if (target === "steelWarehouse") next.steelWarehouseLevel += 1;
  else if (target === "dirtWarehouse2" || target === "dirtWarehouse3") {
    next.dirtExtraWarehouses = bumpExtra(next.dirtExtraWarehouses, target === "dirtWarehouse2" ? 0 : 1);
  } else if (target === "gravelWarehouse2" || target === "gravelWarehouse3") {
    next.gravelExtraWarehouses = bumpExtra(next.gravelExtraWarehouses, target === "gravelWarehouse2" ? 0 : 1);
  } else if (target === "steelWarehouse2" || target === "steelWarehouse3") {
    next.steelExtraWarehouses = bumpExtra(next.steelExtraWarehouses, target === "steelWarehouse2" ? 0 : 1);
  }

  const lookOf = (input: YardPowerInput) =>
    visualTier(
      target === "excavator"
        ? input.excavatorLevel
        : target === "office"
          ? input.officeLevel
          : target === "hangar"
            ? input.hangarLevel
            : target === "workshop"
              ? input.workshopLevel
              : target === "warehouse"
                ? input.warehouseLevel
                : target === "gravelWarehouse"
                  ? input.gravelWarehouseLevel
                  : target === "steelWarehouse"
                    ? input.steelWarehouseLevel
                    : target === "dirtWarehouse2"
                      ? extraLevel(input.dirtExtraWarehouses, 0)
                      : target === "dirtWarehouse3"
                        ? extraLevel(input.dirtExtraWarehouses, 1)
                        : target === "gravelWarehouse2"
                          ? extraLevel(input.gravelExtraWarehouses, 0)
                          : target === "gravelWarehouse3"
                            ? extraLevel(input.gravelExtraWarehouses, 1)
                            : target === "steelWarehouse2"
                              ? extraLevel(input.steelExtraWarehouses, 0)
                              : target === "steelWarehouse3"
                                ? extraLevel(input.steelExtraWarehouses, 1)
                                : 1,
    );

  return {
    now: {
      ratePerMin: previewRatePerMin(nowRate),
      cap: nowCap,
      perfectPct: Math.round(nowPower.perfectWindow * 100),
      look: lookOf(yard),
    },
    next: {
      ratePerMin: previewRatePerMin(rateOf(next)),
      cap: materialWarehouseCap(next, previewMaterial),
      perfectPct: Math.round(jobPower(next).perfectWindow * 100),
      look: lookOf(next),
    },
  };
}
