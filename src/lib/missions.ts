import { BRAND_LINEUP } from "./company";
import { JOB_IDS, JOBS, type BuildingId, type JobId } from "./balance";
import type { PartId } from "./parts";
import { PART_IDS } from "./parts";

export const MISSION_IDS = [
  "yanmar-engine",
  "hamm-ready",
  "manitou-gear",
  "johndeere-parts",
  "wirtgen-job",
  "voegle-hangar",
  "gehl-equip",
  "kleemann-finish",
  "office-spine",
  "fleet-tune",
  "field-master",
  "defense-hold",
] as const;

export type MissionId = (typeof MISSION_IDS)[number];

export type MissionRequirement =
  | { type: "partMin"; brandId: string; part: PartId; level: number }
  | { type: "avgParts"; brandId: string; level: number }
  | { type: "allAvgParts"; level: number }
  | { type: "gearCollected"; count: number }
  | { type: "hangarBuilt" }
  | { type: "hangarLevel"; level: number }
  | { type: "officeLevel"; level: number }
  | { type: "buildingLevel"; buildingId: BuildingId; level: number }
  | { type: "jobCleared"; jobId: JobId }
  | { type: "jobLevel"; jobId: JobId; level: number }
  | { type: "allJobsCleared" }
  | { type: "allJobsLevel"; level: number }
  | { type: "outerOpen" }
  | { type: "defenseWaves"; waves: number }
  | { type: "brandOwned"; brandId: string };

export type MissionJump =
  | { kind: "building"; buildingId: BuildingId }
  | { kind: "machine"; brandId: string }
  | { kind: "job"; jobId: JobId }
  | { kind: "jobs" }
  | { kind: "shop" }
  | { kind: "defense" };

export type MissionDef = {
  id: MissionId;
  title: string;
  summary: string;
  /** 완료 시 해제할 중장비. 라인업 이후 미션은 null. */
  unlockBrand: string | null;
  requires: MissionRequirement[];
};

/** 미션을 깨면 다음 중장비가 해제됩니다. 얀마는 처음부터 보유. */
export const MISSIONS: MissionDef[] = [
  {
    id: "yanmar-engine",
    title: "얀마 엔진 정비",
    summary: "퍼펙트 로드를 끝내고 얀마 엔진을 3레벨까지 올린 뒤 햄 롤러를 들여오세요.",
    unlockBrand: "hamm",
    requires: [
      { type: "brandOwned", brandId: "yanmar" },
      { type: "jobCleared", jobId: "load-dirt" },
      { type: "partMin", brandId: "yanmar", part: "engine", level: 3 },
    ],
  },
  {
    id: "hamm-ready",
    title: "격납고와 햄",
    summary: "한 줄 다짐을 끝내고 사무소 2레벨·격납고와 햄 엔진 3레벨을 갖추세요.",
    unlockBrand: "manitou",
    requires: [
      { type: "officeLevel", level: 2 },
      { type: "hangarBuilt" },
      { type: "brandOwned", brandId: "hamm" },
      { type: "jobCleared", jobId: "roll-grade" },
      { type: "partMin", brandId: "hamm", part: "engine", level: 3 },
    ],
  },
  {
    id: "manitou-gear",
    title: "마니또와 장비 수집",
    summary: "출동 현장을 끝내고 장비를 2종 이상 수집하세요.",
    unlockBrand: "johndeere",
    requires: [
      { type: "brandOwned", brandId: "manitou" },
      { type: "jobCleared", jobId: "stack-steel" },
      { type: "gearCollected", count: 2 },
    ],
  },
  {
    id: "johndeere-parts",
    title: "존디어 부품 평균",
    summary: "밭길 현장을 끝내고 사무소 3레벨과 존디어 부품 평균 3을 맞추세요.",
    unlockBrand: "wirtgen",
    requires: [
      { type: "officeLevel", level: 3 },
      { type: "brandOwned", brandId: "johndeere" },
      { type: "jobCleared", jobId: "crush-gravel" },
      { type: "avgParts", brandId: "johndeere", level: 3 },
    ],
  },
  {
    id: "wirtgen-job",
    title: "노면 절삭 현장",
    summary: "정비동 3레벨과 노면 한 켜를 끝내고 빌트겐 작업을 2레벨로 올리세요.",
    unlockBrand: "voegle",
    requires: [
      { type: "brandOwned", brandId: "wirtgen" },
      { type: "buildingLevel", buildingId: "workshop", level: 3 },
      { type: "jobCleared", jobId: "mill-road" },
      { type: "jobLevel", jobId: "mill-road", level: 2 },
    ],
  },
  {
    id: "voegle-hangar",
    title: "격납고 확장",
    summary: "곧은 포설을 끝내고 사무소·재료 창고·격납고를 키우세요.",
    unlockBrand: "gehl",
    requires: [
      { type: "brandOwned", brandId: "voegle" },
      { type: "jobCleared", jobId: "pave-asphalt" },
      { type: "officeLevel", level: 5 },
      { type: "buildingLevel", buildingId: "warehouse", level: 4 },
      { type: "hangarLevel", level: 5 },
    ],
  },
  {
    id: "gehl-equip",
    title: "겔과 장비 수집",
    summary: "잔해 옮기기를 끝내고 장비 2종과 겔 부품 평균 3을 맞추세요.",
    unlockBrand: "kleemann",
    requires: [
      { type: "brandOwned", brandId: "gehl" },
      { type: "jobCleared", jobId: "haul-rubble" },
      { type: "gearCollected", count: 2 },
      { type: "avgParts", brandId: "gehl", level: 3 },
    ],
  },
  {
    id: "kleemann-finish",
    title: "라인업 완성",
    summary: "암석 파쇄를 끝내고 사무소·격납고 6레벨과 클래만 부품 평균 4로 라인업을 완성하세요.",
    unlockBrand: null,
    requires: [
      { type: "brandOwned", brandId: "kleemann" },
      { type: "jobCleared", jobId: "crush-rock" },
      { type: "officeLevel", level: 6 },
      { type: "hangarLevel", level: 6 },
      { type: "avgParts", brandId: "kleemann", level: 4 },
    ],
  },
  {
    id: "office-spine",
    title: "기지 골격 강화",
    summary: "사무소 7레벨, 재료 창고·정비동 6레벨로 기지 골격을 맞추세요.",
    unlockBrand: null,
    requires: [
      { type: "officeLevel", level: 7 },
      { type: "buildingLevel", buildingId: "warehouse", level: 6 },
      { type: "buildingLevel", buildingId: "workshop", level: 6 },
    ],
  },
  {
    id: "fleet-tune",
    title: "전 장비 정비",
    summary: "보유한 모든 중장비 부품 평균을 4 이상으로 맞추세요.",
    unlockBrand: null,
    requires: [{ type: "allAvgParts", level: 4 }],
  },
  {
    id: "field-master",
    title: "현장·외곽 숙련",
    summary: "여덟 장비 현장을 모두 깨고 작업을 2레벨까지 올린 뒤 외곽 부지를 여세요.",
    unlockBrand: null,
    requires: [
      { type: "jobCleared", jobId: "load-dirt" },
      { type: "allJobsCleared" },
      { type: "allJobsLevel", level: 2 },
      { type: "outerOpen" },
    ],
  },
  {
    id: "defense-hold",
    title: "최후의 현장 완수",
    summary: "YK건기 최후의 현장(TD)에서 20웨이브까지 버티세요.",
    unlockBrand: null,
    requires: [{ type: "defenseWaves", waves: 20 }],
  },
];

export function isMissionId(value: string): value is MissionId {
  return (MISSION_IDS as readonly string[]).includes(value);
}

export type MissionEvalContext = {
  hangarBuilt: boolean;
  hangarLevel: number;
  officeLevel: number;
  warehouseBuilt: boolean;
  warehouseLevel: number;
  gravelWarehouseBuilt: boolean;
  gravelWarehouseLevel: number;
  steelWarehouseBuilt: boolean;
  steelWarehouseLevel: number;
  workshopBuilt: boolean;
  workshopLevel: number;
  outerOpen: boolean;
  defenseWaves: number;
  ownedBrandIds: string[];
  partsByBrand: Record<string, Record<PartId, number>>;
  collectedGearCount: number;
  clearedJobs: Set<string>;
  jobLevels: Record<string, number>;
};

function avgOf(parts: Record<PartId, number> | undefined) {
  if (!parts) return 0;
  return PART_IDS.reduce((sum, id) => sum + parts[id], 0) / PART_IDS.length;
}

export function requirementMet(req: MissionRequirement, ctx: MissionEvalContext): boolean {
  switch (req.type) {
    case "hangarBuilt":
      return ctx.hangarBuilt;
    case "hangarLevel":
      return ctx.hangarBuilt && ctx.hangarLevel >= req.level;
    case "officeLevel":
      return ctx.officeLevel >= req.level;
    case "buildingLevel": {
      if (req.buildingId === "office") return ctx.officeLevel >= req.level;
      if (req.buildingId === "hangar") return ctx.hangarBuilt && ctx.hangarLevel >= req.level;
      if (req.buildingId === "warehouse") {
        return (
          ctx.warehouseBuilt &&
          ctx.warehouseLevel >= req.level &&
          ctx.gravelWarehouseBuilt &&
          ctx.gravelWarehouseLevel >= req.level &&
          ctx.steelWarehouseBuilt &&
          ctx.steelWarehouseLevel >= req.level
        );
      }
      if (req.buildingId === "gravelWarehouse") {
        return ctx.gravelWarehouseBuilt && ctx.gravelWarehouseLevel >= req.level;
      }
      if (req.buildingId === "steelWarehouse") {
        return ctx.steelWarehouseBuilt && ctx.steelWarehouseLevel >= req.level;
      }
      if (req.buildingId === "goldPlant" || req.buildingId === "diamondPlant") return false;
      if (req.buildingId === "exchange") return false;
      return ctx.workshopBuilt && ctx.workshopLevel >= req.level;
    }
    case "brandOwned":
      return ctx.ownedBrandIds.includes(req.brandId);
    case "partMin": {
      const parts = ctx.partsByBrand[req.brandId];
      return Boolean(parts && parts[req.part] >= req.level);
    }
    case "avgParts":
      return avgOf(ctx.partsByBrand[req.brandId]) >= req.level;
    case "allAvgParts":
      return (
        ctx.ownedBrandIds.length > 0 &&
        ctx.ownedBrandIds.every((brandId) => avgOf(ctx.partsByBrand[brandId]) >= req.level)
      );
    case "gearCollected":
      return ctx.collectedGearCount >= req.count;
    case "jobCleared":
      return ctx.clearedJobs.has(req.jobId);
    case "jobLevel":
      return (ctx.jobLevels[req.jobId] ?? 1) >= req.level;
    case "allJobsCleared":
      return JOB_IDS.every((jobId) => ctx.clearedJobs.has(jobId));
    case "allJobsLevel":
      return JOB_IDS.every((jobId) => (ctx.jobLevels[jobId] ?? 1) >= req.level);
    case "outerOpen":
      return ctx.outerOpen;
    case "defenseWaves":
      return ctx.defenseWaves >= req.waves;
    default:
      return false;
  }
}

export function requirementJump(req: MissionRequirement): MissionJump {
  switch (req.type) {
    case "hangarBuilt":
    case "hangarLevel":
      return { kind: "building", buildingId: "hangar" };
    case "officeLevel":
      return { kind: "building", buildingId: "office" };
    case "buildingLevel":
      if (req.buildingId === "warehouse") return { kind: "building", buildingId: "warehouse" };
      return { kind: "building", buildingId: req.buildingId };
    case "brandOwned":
    case "partMin":
    case "avgParts":
      return { kind: "machine", brandId: req.brandId };
    case "allAvgParts":
      return { kind: "machine", brandId: "yanmar" };
    case "gearCollected":
      return { kind: "shop" };
    case "jobCleared":
    case "jobLevel":
      return { kind: "job", jobId: req.jobId };
    case "allJobsCleared":
    case "allJobsLevel":
      return { kind: "jobs" };
    case "outerOpen":
      return { kind: "building", buildingId: "cafe" };
    case "defenseWaves":
      return { kind: "defense" };
    default:
      return { kind: "jobs" };
  }
}

export function requirementLabel(req: MissionRequirement): string {
  switch (req.type) {
    case "hangarBuilt":
      return "브랜드 격납고 건설";
    case "hangarLevel":
      return `격납고 ${req.level}레벨`;
    case "officeLevel":
      return `사무소 ${req.level}레벨`;
    case "buildingLevel": {
      const name =
        req.buildingId === "office"
          ? "사무소"
          : req.buildingId === "hangar"
            ? "격납고"
            : req.buildingId === "warehouse"
              ? "흙·골재·철근 창고"
              : req.buildingId === "gravelWarehouse"
                ? "골재 창고"
                : req.buildingId === "steelWarehouse"
                  ? "철근 창고"
                  : req.buildingId === "goldPlant"
                    ? "골드 생산소"
                    : req.buildingId === "diamondPlant"
                      ? "다이아 생산소"
                      : req.buildingId === "exchange"
                        ? "교환소"
                        : "정비동";
      return `${name} ${req.level}레벨`;
    }
    case "brandOwned": {
      const brand = BRAND_LINEUP.find((item) => item.id === req.brandId);
      return `${brand?.brandKo ?? req.brandId} 보유`;
    }
    case "partMin": {
      const brand = BRAND_LINEUP.find((item) => item.id === req.brandId);
      const partName =
        req.part === "engine"
          ? "엔진"
          : req.part === "hydraulics"
            ? "유압"
            : req.part === "attachment"
              ? "작업장치"
              : "주행부";
      return `${brand?.brandKo ?? req.brandId} ${partName} ${req.level}레벨`;
    }
    case "avgParts": {
      const brand = BRAND_LINEUP.find((item) => item.id === req.brandId);
      return `${brand?.brandKo ?? req.brandId} 부품 평균 ${req.level}`;
    }
    case "allAvgParts":
      return `전 장비 부품 평균 ${req.level}`;
    case "gearCollected":
      return `장비 ${req.count}종 수집`;
    case "jobCleared":
      return `${JOBS[req.jobId].name} 완료`;
    case "jobLevel":
      return `${JOBS[req.jobId].name} ${req.level}레벨`;
    case "allJobsCleared":
      return "여덟 장비 현장 모두 완료";
    case "allJobsLevel":
      return `여덟 현장 작업 ${req.level}레벨`;
    case "outerOpen":
      return "외곽 부지 개방";
    case "defenseWaves":
      return `최후의 현장 ${req.waves}웨이브`;
    default:
      return "조건";
  }
}

export function brandsUnlockedByMissions(completed: string[]): string[] {
  const unlocked = new Set<string>(["yanmar"]);
  for (const mission of MISSIONS) {
    if (completed.includes(mission.id) && mission.unlockBrand) {
      unlocked.add(mission.unlockBrand);
    }
  }
  return [...unlocked];
}

export function nextMission(completed: string[]): MissionDef | null {
  return MISSIONS.find((mission) => !completed.includes(mission.id)) ?? null;
}
