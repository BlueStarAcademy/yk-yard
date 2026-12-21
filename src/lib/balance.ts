export const BUILDING_IDS = ["office", "hangar", "workshop", "warehouse"] as const;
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
    role: "타이밍 창과 작업 속도",
    promo: "직영 센터의 정비 서비스를 기지에서 체험합니다.",
  },
  warehouse: {
    name: "부품 창고",
    role: "자재 보유 한도",
    promo: "순정 부품과 자재를 안전하게 보관합니다.",
  },
};

export const JOBS = {
  "load-dirt": {
    id: "load-dirt",
    name: "한빛 진입로 흙 싣기",
    brandId: "yanmar",
    rivalName: "한빛 박소장",
    rivalMs: 52000,
    targetLoads: 6,
  },
} as const;

export type JobId = keyof typeof JOBS;

export type YardPowerInput = {
  officeLevel: number;
  hangarLevel: number;
  workshopLevel: number;
  warehouseLevel: number;
  excavatorLevel: number;
  officeBuilt: boolean;
  hangarBuilt: boolean;
  workshopBuilt: boolean;
  warehouseBuilt: boolean;
};

export function warehouseCap(level: number, built = true) {
  if (!built) return 56;
  return 80 + level * 55;
}

export function visualTier(level: number) {
  if (level >= 4) return 3;
  if (level >= 2) return 2;
  return 1;
}

export function buildCost(buildingId: BuildingId) {
  if (buildingId === "office") return 12;
  if (buildingId === "warehouse") return 18;
  if (buildingId === "workshop") return 26;
  return 34;
}

export function buildDurationMs(buildingId: BuildingId) {
  if (buildingId === "office") return 8000;
  if (buildingId === "warehouse") return 12000;
  if (buildingId === "workshop") return 16000;
  return 18000;
}

export function upgradeCost(buildingId: BuildingId, level: number) {
  const base = buildingId === "office" ? 28 : 22;
  return Math.round(base * level ** 1.45);
}

export function upgradeDurationMs(buildingId: BuildingId, level: number) {
  const base = buildingId === "office" ? 22000 : 16000;
  return Math.round(base * level ** 1.2);
}

export function excavatorUpgradeCost(level: number) {
  return Math.round(16 * level ** 1.4);
}

export function excavatorUpgradeDurationMs(level: number) {
  return Math.round(12000 * level ** 1.15);
}

/** 자동 굴착: 초당 자재. 격납고·정비·굴착기 레벨이 체감되게 오른다. */
export function idleRatePerSec(yard: YardPowerInput) {
  const hangar = yard.hangarBuilt ? yard.hangarLevel : 0;
  const shop = yard.workshopBuilt ? yard.workshopLevel : 0;
  const office = yard.officeBuilt ? yard.officeLevel : 1;
  return (
    0.1 +
    yard.excavatorLevel * 0.055 +
    hangar * 0.09 +
    shop * 0.07 +
    Math.max(0, office - 1) * 0.025
  );
}

export function collectorCap(yard: YardPowerInput) {
  const hangar = yard.hangarBuilt ? yard.hangarLevel : 1;
  return 18 + yard.excavatorLevel * 6 + hangar * 8;
}

export function jobPower(yard: YardPowerInput) {
  // 미건설은 0 — 기본 난이도가 장비 보너스에 잠기지 않게 한다.
  const hangar = yard.hangarBuilt ? yard.hangarLevel : 0;
  const shop = yard.workshopBuilt ? yard.workshopLevel : 0;
  const excavator = Math.max(1, yard.excavatorLevel);

  // 바 비율(0~1). 시각 금색/파란 구간과 판정이 동일 수식.
  // 기본 Perfect ~18%, Good ~36% — 한손 탭에 읽히게 넉넉히.
  const perfectWindow = Math.min(
    0.34,
    0.18 + excavator * 0.02 + shop * 0.016 + hangar * 0.012,
  );
  const goodWindow = Math.min(
    0.58,
    perfectWindow + 0.18 + hangar * 0.015 + shop * 0.01,
  );

  // sweepMs = 마커가 바를 한쪽 끝→반대 끝까지 가는 시간(ms).
  // 기본 ~1.75초, 업그레이드로 조금 빨라지되 바닥은 1.2초.
  const sweepMs = Math.max(1200, 1750 - shop * 40 - excavator * 28 - hangar * 22);

  return {
    loadSize: 1 + Math.floor(Math.max(0, hangar - 1) / 2),
    cycleMs: Math.max(720, 1500 - shop * 90 - hangar * 50 - excavator * 40),
    rewardBase: 14 + hangar * 3 + shop * 2 + excavator * 2,
    perfectWindow,
    goodWindow,
    sweepMs,
  };
}

export function excavatorScale(hangarLevel: number, excavatorLevel: number, hangarBuilt: boolean) {
  const hangar = hangarBuilt ? hangarLevel : 1;
  return 1 + Math.min(0.42, (hangar - 1) * 0.05 + (excavatorLevel - 1) * 0.045);
}

export function upgradePreview(yard: YardPowerInput, target: BuildingId | "excavator") {
  const nowRate = idleRatePerSec(yard);
  const nowPower = jobPower(yard);
  const nowCap = warehouseCap(yard.warehouseLevel, yard.warehouseBuilt);
  const next = { ...yard };
  if (target === "excavator") next.excavatorLevel += 1;
  else if (target === "office") next.officeLevel += 1;
  else if (target === "hangar") next.hangarLevel += 1;
  else if (target === "workshop") next.workshopLevel += 1;
  else next.warehouseLevel += 1;

  return {
    now: {
      ratePerMin: Math.round(nowRate * 60),
      cap: nowCap,
      perfectPct: Math.round(nowPower.perfectWindow * 100),
      look: visualTier(
        target === "excavator"
          ? yard.excavatorLevel
          : target === "office"
            ? yard.officeLevel
            : target === "hangar"
              ? yard.hangarLevel
              : target === "workshop"
                ? yard.workshopLevel
                : yard.warehouseLevel,
      ),
    },
    next: {
      ratePerMin: Math.round(idleRatePerSec(next) * 60),
      cap: warehouseCap(next.warehouseLevel, next.warehouseBuilt),
      perfectPct: Math.round(jobPower(next).perfectWindow * 100),
      look: visualTier(
        target === "excavator"
          ? next.excavatorLevel
          : target === "office"
            ? next.officeLevel
            : target === "hangar"
              ? next.hangarLevel
              : target === "workshop"
                ? next.workshopLevel
                : next.warehouseLevel,
      ),
    },
  };
}
