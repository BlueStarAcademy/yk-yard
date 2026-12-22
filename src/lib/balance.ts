import { cost, type Cost, type MaterialId } from "./materials";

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
    role: "재료 보유 한도",
    promo: "순정 부품과 자재를 안전하게 보관합니다.",
  },
};

export const JOBS = {
  "load-dirt": {
    id: "load-dirt",
    name: "한빛 진입로 흙 싣기",
    region: "starter",
    brandId: "yanmar",
    rivalName: "한빛 박소장",
    rivalMs: 52000,
    targetLoads: 6,
    action: "지금 굴착",
    rewards: cost(1, 0, 0),
    materialLabel: "흙",
    mode: "timing",
    hint: "금색 구간에 맞춰 굴착하고, 한 번 실으면 게이지가 처음부터 다시 흐릅니다",
    minClearMs: 7000,
  },
  "crush-gravel": {
    id: "crush-gravel",
    name: "정비 마당 골재 파쇄",
    region: "workshop",
    brandId: "wirtgen",
    rivalName: "정비 김반장",
    rivalMs: 48000,
    targetLoads: 6,
    action: "지금 파쇄",
    rewards: cost(0, 1, 0),
    materialLabel: "골재",
    mode: "crush",
    hint: "원이 목표에 겹칠 때 깨고, 한 번 실으면 게이지가 처음부터 다시 흐릅니다",
    minClearMs: 7000,
  },
  "stack-steel": {
    id: "stack-steel",
    name: "브랜드 마당 철근 적재",
    region: "hangar",
    brandId: "manitou",
    rivalName: "격납 이팀장",
    rivalMs: 50000,
    targetLoads: 5,
    action: "지금 적재",
    rewards: cost(0, 0, 1),
    materialLabel: "철근",
    mode: "stack",
    hint: "표시된 자리에 철근을 올리고, 한 번 실으면 게이지가 처음부터 다시 흐릅니다",
    minClearMs: 4000,
  },
  "outer-haul": {
    id: "outer-haul",
    name: "외곽 부지 혼합 운반",
    region: "outer",
    brandId: "johndeere",
    rivalName: "외곽 최기사",
    rivalMs: 56000,
    targetLoads: 7,
    action: "지금 운반",
    rewards: cost(0.6, 0.45, 0.35),
    materialLabel: "혼합 재료",
    mode: "haul",
    hint: "불빛에 맞는 재료를 싣고, 한 번 실으면 게이지가 처음부터 다시 흐릅니다",
    minClearMs: 4500,
  },
} as const;

export type JobId = keyof typeof JOBS;
export type JobMode = (typeof JOBS)[JobId]["mode"];

export const STACK_SLOTS = ["왼쪽", "가운데", "오른쪽"] as const;
export const HAUL_ORDER = ["dirt", "gravel", "steel"] as const;

export const JOB_IDS = Object.keys(JOBS) as JobId[];

export function isJobId(value: string): value is JobId {
  return value in JOBS;
}

export const SALVAGE_COOLDOWN_MS = 28000;

export type YardPowerInput = {
  officeLevel: number;
  hangarLevel: number;
  workshopLevel: number;
  warehouseLevel: number;
  excavatorLevel: number;
  engineLevel: number;
  hydraulicsLevel: number;
  attachmentLevel: number;
  driveLevel: number;
  officeBuilt: boolean;
  hangarBuilt: boolean;
  workshopBuilt: boolean;
  warehouseBuilt: boolean;
  gearWindow?: number;
  gearSlow?: number;
  gearLoad?: number;
  gearHarvest?: number;
  gearCollect?: number;
  gearIdle?: number;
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

/** 초반 건설은 흙만 쓴다. 정비동부터 구역 재료가 붙는다. */
export function buildCost(buildingId: BuildingId): Cost {
  if (buildingId === "office") return cost(12);
  if (buildingId === "warehouse") return cost(18);
  if (buildingId === "workshop") return cost(16, 10);
  return cost(18, 8, 8);
}

export function buildDurationMs(buildingId: BuildingId) {
  if (buildingId === "office") return 8000;
  if (buildingId === "warehouse") return 12000;
  if (buildingId === "workshop") return 16000;
  return 18000;
}

export function upgradeCost(buildingId: BuildingId, level: number): Cost {
  const base = buildingId === "office" ? 28 : 22;
  const dirt = Math.round(base * level ** 1.45);
  if (buildingId === "office") {
    return level >= 2 ? cost(dirt, Math.round(6 * level ** 1.2)) : cost(dirt);
  }
  if (buildingId === "warehouse") {
    return level >= 2 ? cost(dirt, Math.round(4 * level)) : cost(dirt);
  }
  if (buildingId === "workshop") {
    return cost(dirt, Math.round(8 * level ** 1.2));
  }
  return cost(dirt, Math.round(4 * level), Math.round(6 * level ** 1.15));
}

export function upgradeDurationMs(buildingId: BuildingId, level: number) {
  const base = buildingId === "office" ? 22000 : 16000;
  return Math.round(base * level ** 1.2);
}

/** 건물 절대 상한. 사무소만 이 값까지, 나머지는 사무소 레벨로 한 번 더 막힘. */
export const BUILDING_LEVEL_HARD_MAX = 10;

/** 다른 건물이 최소 이 레벨이어야 업그레이드 가능 */
export type BuildingLevelReq = {
  buildingId: BuildingId;
  minLevel: number;
};

export type BuildingLevelSnapshot = Record<BuildingId, { built: boolean; level: number }>;

/**
 * 사무소 레벨이 다른 건물의 최대 레벨.
 * 사무소 자신은 HARD_MAX까지, 창고·정비·격납고는 사무소를 넘을 수 없음.
 */
export function buildingMaxLevel(buildingId: BuildingId, officeLevel: number) {
  if (buildingId === "office") return BUILDING_LEVEL_HARD_MAX;
  return Math.min(BUILDING_LEVEL_HARD_MAX, Math.max(1, officeLevel));
}

/**
 * 현재 레벨에서 다음 레벨로 올릴 때 필요한 다른 건물 최소 레벨.
 * 사무소 한도는 buildingMaxLevel로 따로 검사한다.
 */
export function upgradeLevelReqs(buildingId: BuildingId, level: number): BuildingLevelReq[] {
  const next = level + 1;

  if (buildingId === "office") {
    // 사무소 2+: 창고가 한 발 뒤따라와야 보관 인프라가 받쳐 줌
    if (next >= 2) return [{ buildingId: "warehouse", minLevel: next - 1 }];
    return [];
  }
  if (buildingId === "warehouse") {
    return [];
  }
  if (buildingId === "workshop") {
    return [{ buildingId: "warehouse", minLevel: Math.max(1, next - 1) }];
  }
  // hangar
  return [{ buildingId: "workshop", minLevel: Math.max(1, next - 1) }];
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
    if (buildingId === "office") return `최대 레벨 Lv${maxLevel}`;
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

export function excavatorUpgradeDurationMs(level: number) {
  return Math.round(12000 * level ** 1.15);
}

/** 자동 굴착: 초당 흙. 격납고·정비·굴착기 레벨이 체감되게 오른다. */
export function idleRatePerSec(yard: YardPowerInput) {
  const hangar = yard.hangarBuilt ? yard.hangarLevel : 0;
  const shop = yard.workshopBuilt ? yard.workshopLevel : 0;
  const office = yard.officeBuilt ? yard.officeLevel : 1;
  return (
    0.1 +
    yard.engineLevel * 0.055 +
    hangar * 0.09 +
    shop * 0.07 +
    Math.max(0, office - 1) * 0.025 +
    (yard.gearIdle ?? 0) * 0.05
  );
}

/** 정비 마당을 열면 골재 더미가 쌓인다. 정비동을 올리면 더 빨라진다. */
export function gravelRatePerSec(yard: YardPowerInput, workshopOpen: boolean) {
  if (!workshopOpen) return 0;
  const shop = yard.workshopBuilt ? yard.workshopLevel : 0;
  return 0.04 + shop * 0.05 + yard.engineLevel * 0.01 + (yard.gearIdle ?? 0) * 0.03;
}

/** 브랜드 마당을 열면 철근 야적이 쌓인다. */
export function steelRatePerSec(yard: YardPowerInput, hangarOpen: boolean) {
  if (!hangarOpen) return 0;
  const hangar = yard.hangarBuilt ? yard.hangarLevel : 0;
  return 0.032 + hangar * 0.045 + yard.engineLevel * 0.008 + (yard.gearIdle ?? 0) * 0.025;
}

export function truckRatePerSec(yard: YardPowerInput) {
  return 0.055 + yard.engineLevel * 0.028 + (yard.gearIdle ?? 0) * 0.02;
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

export function salvageReward(yard: YardPowerInput): Cost {
  return cost(
    4 + yard.attachmentLevel,
    2 + (yard.workshopBuilt ? yard.workshopLevel : 1),
    2 + (yard.hangarBuilt ? yard.hangarLevel : 1),
  );
}

export function jobRewardAmounts(jobId: JobId, reward: number): Cost {
  const weights = JOBS[jobId].rewards;
  return {
    dirt: Math.round(reward * weights.dirt),
    gravel: Math.round(reward * weights.gravel),
    steel: Math.round(reward * weights.steel),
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

  // 기본은 좁고 빠른 판정. 붐을 달면 노란 구간이 넓어지고, 암을 달면 게이지가 느려진다.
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

export function upgradePreview(yard: YardPowerInput, target: BuildingId | "excavator") {
  const nowRate = idleRatePerSec(yard);
  const nowPower = jobPower(yard);
  const nowCap = warehouseCap(yard.warehouseLevel, yard.warehouseBuilt);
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
