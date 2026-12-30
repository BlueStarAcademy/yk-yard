import { GEAR_GRADE_META, GEAR_GRADES, isGearGrade, type GearGrade } from "./gear";
import { cost, type Cost } from "./materials";
import { tradeOffer } from "./trade";

export const TRUCK_GRADES = GEAR_GRADES;
export type TruckGrade = GearGrade;

/** 예전 고정 1시간. 레거시 복귀 보정과 기본값으로만 쓴다. */
export const TRUCK_RETURN_MS = 60 * 60 * 1000;
export const TRUCK_MAX_RETURN_MS = 3 * 60 * 60 * 1000;
export const TRUCK_GOLD_MUL = 4;
export const TRUCK_DIAMOND_CHANCE = 0.18;

export type TruckPhase = "order" | "away" | "ready";
export type TruckTrip = "" | "deliver" | "skip";

export type TruckCaps = Cost;

export type TruckSnapshot = {
  officeLevel: number;
  unlockedRegions: string[];
  truckPhase: string;
  truckTrip: string;
  truckGrade?: string;
  truckRefreshCount?: number;
  truckWantDirt: number;
  truckWantGravel: number;
  truckWantSteel: number;
  truckRewardGold: number;
  truckRewardDiamonds: number;
  truckReturnAt: Date | null;
  caps?: TruckCaps;
};

export type TruckOrder = {
  grade: TruckGrade;
  want: Cost;
  rewardGold: number;
  rewardDiamonds: number;
};

export const TRUCK_GRADE_META: Record<
  TruckGrade,
  {
    durationMs: number;
    materialMul: number;
    goldMul: number;
    goldFloor: number;
    diamondsMin: number;
    diamondsMax: number;
    diamondChance: number;
    weight: number;
  }
> = {
  normal: {
    durationMs: 30 * 60 * 1000,
    materialMul: 1,
    goldMul: 1,
    goldFloor: 12,
    diamondsMin: 0,
    diamondsMax: 1,
    diamondChance: 0.25,
    weight: 38,
  },
  advanced: {
    durationMs: 60 * 60 * 1000,
    materialMul: 1.8,
    goldMul: 1.45,
    goldFloor: 90,
    diamondsMin: 1,
    diamondsMax: 2,
    diamondChance: 1,
    weight: 24,
  },
  rare: {
    durationMs: 90 * 60 * 1000,
    materialMul: 2.7,
    goldMul: 2,
    goldFloor: 180,
    diamondsMin: 2,
    diamondsMax: 3,
    diamondChance: 1,
    weight: 16,
  },
  epic: {
    durationMs: 120 * 60 * 1000,
    materialMul: 3.8,
    goldMul: 2.7,
    goldFloor: 320,
    diamondsMin: 4,
    diamondsMax: 5,
    diamondChance: 1,
    weight: 11,
  },
  legendary: {
    durationMs: 150 * 60 * 1000,
    materialMul: 5.2,
    goldMul: 3.5,
    goldFloor: 520,
    diamondsMin: 7,
    diamondsMax: 8,
    diamondChance: 1,
    weight: 7,
  },
  transcendent: {
    durationMs: 180 * 60 * 1000,
    materialMul: 7,
    goldMul: 4.6,
    goldFloor: 820,
    diamondsMin: 12,
    diamondsMax: 14,
    diamondChance: 1,
    weight: 4,
  },
};

export function isTruckPhase(value: string): value is TruckPhase {
  return value === "order" || value === "away" || value === "ready";
}

export function isTruckGrade(value: string | null | undefined): value is TruckGrade {
  return Boolean(value && isGearGrade(value));
}

export function truckGradeOf(yard: Pick<TruckSnapshot, "truckGrade">): TruckGrade {
  return isTruckGrade(yard.truckGrade) ? yard.truckGrade : "normal";
}

export function truckGradeName(grade: TruckGrade) {
  return GEAR_GRADE_META[grade].name;
}

export function truckGradeColor(grade: TruckGrade) {
  return GEAR_GRADE_META[grade].color;
}

export function truckTripDurationMs(grade: TruckGrade) {
  return TRUCK_GRADE_META[grade].durationMs;
}

export function truckRefreshCountOf(yard: Pick<TruckSnapshot, "truckRefreshCount">) {
  return Math.max(0, Math.floor(yard.truckRefreshCount ?? 0));
}

/** 이번 주기에 이미 쓴 새로고침 횟수 기준. 0회=무료, 1회=50, 2회=75, 이후=100. */
export function truckRefreshCost(refreshCount: number) {
  const used = Math.max(0, Math.floor(refreshCount) || 0);
  if (used <= 0) return 0;
  if (used === 1) return 50;
  if (used === 2) return 75;
  return 100;
}

export function truckUnlocked(yard: { workshopBuilt: boolean; workshopLevel: number }) {
  return yard.workshopBuilt && yard.workshopLevel >= 2;
}

export function truckWant(yard: TruckSnapshot): Cost {
  return cost(yard.truckWantDirt, yard.truckWantGravel, yard.truckWantSteel);
}

export function truckOrderOpen(yard: Pick<TruckSnapshot, "unlockedRegions">) {
  return {
    gravel: yard.unlockedRegions.includes("workshop"),
    steel: yard.unlockedRegions.includes("hangar"),
  };
}

function jitter(base: number) {
  const span = Math.max(1, Math.round(base * 0.2));
  return Math.max(1, base + Math.floor(Math.random() * (span * 2 + 1)) - span);
}

function unitSellGold(material: "dirt" | "gravel" | "steel") {
  const offer = tradeOffer(material);
  if (!offer) return 0;
  return offer.unitWorth;
}

export function truckSellGold(want: Cost) {
  return (
    want.dirt * unitSellGold("dirt") +
    want.gravel * unitSellGold("gravel") +
    want.steel * unitSellGold("steel")
  );
}

export function truckRewardGoldOf(want: Cost) {
  return Math.max(12, Math.round(truckSellGold(want) * TRUCK_GOLD_MUL));
}

function rollGrade(): TruckGrade {
  const total = TRUCK_GRADES.reduce((sum, grade) => sum + TRUCK_GRADE_META[grade].weight, 0);
  let ticket = Math.random() * total;
  for (const grade of TRUCK_GRADES) {
    ticket -= TRUCK_GRADE_META[grade].weight;
    if (ticket <= 0) return grade;
  }
  return "normal";
}

function pickMaterialCount(grade: TruckGrade, poolSize: number) {
  if (poolSize <= 1) return 1;
  const rank = TRUCK_GRADES.indexOf(grade);
  if (rank <= 0) return 1;
  if (rank === 1) return Math.random() < 0.55 ? 1 : Math.min(2, poolSize);
  if (rank === 2) return Math.min(2, poolSize);
  return poolSize;
}

function clampWant(want: Cost, caps?: TruckCaps) {
  if (!caps) return want;
  return cost(
    want.dirt > 0 ? Math.min(want.dirt, Math.max(1, caps.dirt)) : 0,
    want.gravel > 0 ? Math.min(want.gravel, Math.max(1, caps.gravel)) : 0,
    want.steel > 0 ? Math.min(want.steel, Math.max(1, caps.steel)) : 0,
  );
}

function rollGradeDiamonds(grade: TruckGrade) {
  const meta = TRUCK_GRADE_META[grade];
  if (Math.random() >= meta.diamondChance) return 0;
  if (meta.diamondsMax <= meta.diamondsMin) return Math.max(0, meta.diamondsMin);
  return meta.diamondsMin + Math.floor(Math.random() * (meta.diamondsMax - meta.diamondsMin + 1));
}

function rollGradeGold(want: Cost, grade: TruckGrade, office: number) {
  const meta = TRUCK_GRADE_META[grade];
  const scaledFloor = Math.round(meta.goldFloor * (1 + Math.max(0, office - 1) * 0.12));
  return Math.max(scaledFloor, Math.round(truckRewardGoldOf(want) * meta.goldMul));
}

export function rollTruckOrder(
  yard: Pick<TruckSnapshot, "officeLevel" | "unlockedRegions"> & { caps?: TruckCaps },
): TruckOrder {
  const office = Math.max(1, Math.floor(yard.officeLevel) || 1);
  const open = truckOrderOpen(yard);
  const grade = rollGrade();
  const meta = TRUCK_GRADE_META[grade];
  const pool: Array<"dirt" | "gravel" | "steel"> = ["dirt"];
  if (open.gravel) pool.push("gravel");
  if (open.steel) pool.push("steel");

  const picked = new Set<"dirt" | "gravel" | "steel">();
  const count = pickMaterialCount(grade, pool.length);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  for (const id of shuffled.slice(0, count)) picked.add(id);
  if (picked.size === 0) picked.add("dirt");

  const want = clampWant(
    cost(
      picked.has("dirt") ? jitter(Math.max(1, Math.round((10 + office * 4) * meta.materialMul))) : 0,
      picked.has("gravel") ? jitter(Math.max(1, Math.round((4 + office * 2) * meta.materialMul))) : 0,
      picked.has("steel") ? jitter(Math.max(1, Math.round((3 + office * 2) * meta.materialMul))) : 0,
    ),
    yard.caps,
  );
  if (want.dirt + want.gravel + want.steel <= 0) {
    want.dirt = Math.min(
      jitter(Math.max(1, Math.round((10 + office * 4) * meta.materialMul))),
      Math.max(1, yard.caps?.dirt ?? Number.POSITIVE_INFINITY),
    );
  }

  return {
    grade,
    want,
    rewardGold: rollGradeGold(want, grade, office),
    rewardDiamonds: rollGradeDiamonds(grade),
  };
}

function orderPatch(order: TruckOrder) {
  return {
    truckPhase: "order" as const,
    truckTrip: "" as const,
    truckGrade: order.grade,
    truckWantDirt: order.want.dirt,
    truckWantGravel: order.want.gravel,
    truckWantSteel: order.want.steel,
    truckRewardGold: order.rewardGold,
    truckRewardDiamonds: order.rewardDiamonds,
    truckReturnAt: null,
  };
}

export function orderIsValid(yard: TruckSnapshot) {
  const want = truckWant(yard);
  if (want.dirt + want.gravel + want.steel <= 0) return false;
  const open = truckOrderOpen(yard);
  if (want.gravel > 0 && !open.gravel) return false;
  if (want.steel > 0 && !open.steel) return false;
  if (yard.truckRewardGold <= 0 && yard.truckRewardDiamonds <= 0) return false;
  if (!isTruckGrade(yard.truckGrade)) return false;
  return true;
}

/** 복귀 시각이 지났거나, 주문이 비어 있으면 트럭 상태를 맞춘다. */
export function settleTruck(yard: TruckSnapshot, now: Date) {
  const phase = isTruckPhase(yard.truckPhase) ? yard.truckPhase : "order";

  if (phase === "away") {
    const due = yard.truckReturnAt?.getTime() ?? 0;
    if (due > now.getTime()) {
      if (!isTruckGrade(yard.truckGrade)) return { truckGrade: "normal" };
      return null;
    }
    if (yard.truckTrip === "skip") return orderPatch(rollTruckOrder(yard));
    return {
      truckPhase: "ready" as const,
      truckTrip: "deliver" as const,
      truckGrade: truckGradeOf(yard),
      truckReturnAt: null,
    };
  }

  if (phase === "ready") {
    if (yard.truckRewardGold > 0 || yard.truckRewardDiamonds > 0) {
      if (!isTruckGrade(yard.truckGrade)) return { truckGrade: "normal" };
      return null;
    }
    return { ...orderPatch(rollTruckOrder(yard)), truckRefreshCount: 0 };
  }

  if (!orderIsValid(yard)) return orderPatch(rollTruckOrder(yard));
  if (phase !== "order" || yard.truckTrip !== "" || yard.truckReturnAt) {
    return {
      truckPhase: "order" as const,
      truckTrip: "" as const,
      truckReturnAt: null,
    };
  }
  return null;
}

export function truckReturnAt(now: Date, grade: TruckGrade = "normal") {
  return new Date(now.getTime() + truckTripDurationMs(grade));
}

/** 복귀 예정 시각이 +9시간으로 읽히면 되돌린다. 최대 운행은 초월 3시간이다. */
export function unskewTruckReturnAt(date: Date | null | undefined, now: Date) {
  if (!date) return date ?? null;
  const delta = date.getTime() - now.getTime();
  if (delta > TRUCK_MAX_RETURN_MS + 5 * 60 * 1000 && delta < TRUCK_MAX_RETURN_MS + 14 * 60 * 60 * 1000) {
    return new Date(date.getTime() - 9 * 60 * 60 * 1000);
  }
  return date;
}

export function nextTruckOrderPatch(
  yard: Pick<TruckSnapshot, "officeLevel" | "unlockedRegions"> & { caps?: TruckCaps },
) {
  return { ...orderPatch(rollTruckOrder(yard)), truckRefreshCount: 0 };
}

export function refreshTruckOrderPatch(
  yard: Pick<TruckSnapshot, "officeLevel" | "unlockedRegions" | "truckRefreshCount"> & { caps?: TruckCaps },
  previousNote = "",
) {
  let order = rollTruckOrder(yard);
  for (let attempt = 0; attempt < 20 && previousNote && truckOrderNote(order) === previousNote; attempt += 1) {
    order = rollTruckOrder(yard);
  }
  return {
    ...orderPatch(order),
    truckRefreshCount: truckRefreshCountOf(yard) + 1,
  };
}

export function truckDurationLabel(ms: number) {
  const total = Math.max(0, Math.round(ms / 60000));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours <= 0) return `${minutes}분`;
  return minutes > 0 ? `${hours}시간 ${minutes}분` : `${hours}시간`;
}

const TRUCK_ORDER_NOTES: Record<string, readonly string[]> = {
  dirt: [
    "해솔 아파트 공사현장에 흙이 필요합니다.",
    "달무리 공원 꽃밭에 덮을 흙을 구합니다.",
    "누리초 운동장을 고를 흙이 급합니다.",
    "가람마을 제방에 쌓을 흙을 보내 주세요.",
    "별빛 캠핑장 터 닦기에 흙이 모자랍니다.",
    "솔내 주택단지 성토용 흙을 주문합니다.",
    "미리내 농장 비닐하우스 터에 흙이 필요합니다.",
    "여울 산책로 경사면을 메울 흙을 부탁합니다.",
  ],
  gravel: [
    "온새미로 주차장에 깔 골재가 필요합니다.",
    "한울 물류센터 진입로에 골재를 보내 주세요.",
    "도담 공영주차장 바닥 골재가 급합니다.",
    "푸른들 자전거길 노반용 골재를 구합니다.",
    "새봄 시장 배수로에 채울 골재를 주문합니다.",
    "마루 체육공원 산책로 골재가 모자랍니다.",
    "나래 산업단지 도로 기초 골재를 부탁합니다.",
    "해든 항구 야적장에 골재가 필요합니다.",
  ],
  steel: [
    "라온 타워 기둥에 넣을 철근이 필요합니다.",
    "가온대교 교각 보강용 철근을 보내 주세요.",
    "별하 도서관 골조 공사에 철근이 급합니다.",
    "이음 병원 증축 현장에 철근을 주문합니다.",
    "소담 전망대 기초에 쓸 철근을 구합니다.",
    "하랑 지하차도 벽체 철근이 모자랍니다.",
    "윤슬 오피스텔 슬래브용 철근을 부탁합니다.",
    "다온 터널 입구 보강에 철근이 필요합니다.",
  ],
  "dirt+gravel": [
    "아라 신도시 택지 조성에 흙과 골재가 필요합니다.",
    "미르 축구장 바닥을 다질 흙과 골재를 구합니다.",
    "초롱 마을길 확장에 쓸 흙과 골재를 보내 주세요.",
    "해랑 호수공원 산책로용 흙과 골재가 급합니다.",
    "누비 농공단지 부지 조성 흙과 골재를 주문합니다.",
    "단비 저수지 둑 보강에 흙과 골재를 부탁합니다.",
  ],
  "dirt+steel": [
    "새솔 아파트 기초 공사에 흙과 철근이 필요합니다.",
    "한빛 옹벽 현장에 흙과 철근을 보내 주세요.",
    "여명 학교 체육관 터에 흙과 철근이 급합니다.",
    "고운 전원주택 단지용 흙과 철근을 구합니다.",
    "다솜 지하주차장 공사 흙과 철근을 주문합니다.",
    "푸름 생태통로 공사에 흙과 철근을 부탁합니다.",
  ],
  "gravel+steel": [
    "하늘재 교량 상판에 골재와 철근이 필요합니다.",
    "청솔 물류창고 바닥에 골재와 철근을 보내 주세요.",
    "바름 환승센터 공사에 골재와 철근이 급합니다.",
    "새벽 방파제 보강용 골재와 철근을 구합니다.",
    "오름 고가도로 현장 골재와 철근을 주문합니다.",
    "이든 정수장 수조 공사에 골재와 철근을 부탁합니다.",
  ],
  "dirt+gravel+steel": [
    "한결 복합단지 공사에 흙·골재·철근이 필요합니다.",
    "누리온 경기장 현장에 흙·골재·철근을 보내 주세요.",
    "은가람 댐 보수에 흙·골재·철근이 급합니다.",
    "새누리 역세권 개발용 흙·골재·철근을 구합니다.",
    "늘봄 대학병원 신축 흙·골재·철근을 주문합니다.",
    "온누리 항만 확장에 흙·골재·철근을 부탁합니다.",
  ],
};

/** 같은 주문이면 새로고침(리로드)·출발 뒤에도 같은 의뢰 내용을 고른다. */
export function truckOrderNote(order: TruckOrder) {
  const key = (["dirt", "gravel", "steel"] as const).filter((id) => order.want[id] > 0).join("+");
  const notes = TRUCK_ORDER_NOTES[key];
  if (!notes) return "";
  const seed = `${order.grade}|${order.want.dirt}|${order.want.gravel}|${order.want.steel}|${order.rewardGold}|${order.rewardDiamonds}`;
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0x5bd1e995);
  hash ^= hash >>> 15;
  return notes[(hash >>> 0) % notes.length];
}
