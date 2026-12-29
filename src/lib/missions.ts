import { BRAND_LINEUP } from "./company";
import { JOBS, type BuildingId, type JobId } from "./balance";
import { JOB_UNLOCK_ORDER, jobStageCap, jobUnlockOpen } from "./job-stages";
import { parkedBrandIds } from "./parking";
import type { PartId } from "./parts";
import { PART_IDS } from "./parts";

export const MISSION_IDS = [
  "build-warehouse",
  "office-2",
  "stage-dirt-1",
  "build-workshop",
  "yanmar-part-2",
  "build-hangar",
  "stage-roll-1",
  "hangar-2",
  "stage-crush-1",
  "office-3-gravel",
  "stage-mill-1",
  "unlock-wirtgen",
  "stage-mill-road-1",
  "office-4-steel",
  "stage-haul-1",
  "stage-rock-1",
  "stage-crush-rock-1",
  "gold-yard",
  "stage-gold-vein-1",
  "lineup-part-3",
  "defense-10",
  "jobs-two-stage-3",
  "diamond-yard",
  "stage-diamond-cut-1",
  "defense-20",
  "stage-dirt-5",
  "office-7",
  "defense-40",
  "jobs-all-stage-5",
  "defense-80",
] as const;

export type MissionId = (typeof MISSION_IDS)[number];

export const LEGACY_MISSION_IDS = [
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

type LegacyMissionId = (typeof LEGACY_MISSION_IDS)[number];

/** 예전 미션을 마친 지점까지 새 성장 경로를 완료 처리한다. */
const LEGACY_COMPLETE_THROUGH: Record<LegacyMissionId, MissionId | "all"> = {
  "yanmar-engine": "build-hangar",
  "hamm-ready": "hangar-2",
  "manitou-gear": "office-3-gravel",
  "johndeere-parts": "unlock-wirtgen",
  "wirtgen-job": "stage-mill-road-1",
  "voegle-hangar": "stage-haul-1",
  "gehl-equip": "stage-rock-1",
  "kleemann-finish": "stage-gold-vein-1",
  "office-spine": "office-7",
  "fleet-tune": "stage-gold-vein-1",
  "field-master": "jobs-all-stage-5",
  "defense-hold": "all",
};

export type MissionRequirement =
  | { type: "partMin"; brandId: string; part: PartId; level: number }
  | { type: "anyPartMin"; brandId: string; level: number }
  | { type: "anyOwnedPartMin"; level: number }
  | { type: "avgParts"; brandId: string; level: number }
  | { type: "allAvgParts"; level: number }
  | { type: "gearCollected"; count: number }
  | { type: "hangarBuilt" }
  | { type: "hangarLevel"; level: number }
  | { type: "officeLevel"; level: number }
  | { type: "buildingBuilt"; buildingId: BuildingId }
  | { type: "buildingLevel"; buildingId: BuildingId; level: number }
  | { type: "jobCleared"; jobId: JobId }
  | { type: "jobStage"; jobId: JobId; stage: number }
  | { type: "jobsAtStage"; count: number; stage: number }
  | { type: "allJobsStage"; stage: number }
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
  | { kind: "market" }
  | { kind: "defense" };

export type MissionDef = {
  id: MissionId;
  title: string;
  summary: string;
  /** 완료 시 해제할 중장비. 라인업 이후 미션은 null. */
  unlockBrand: string | null;
  requires: MissionRequirement[];
  gold: number;
};

/** 기지를 순서대로 키우는 메인 미션. 얀마는 처음부터 보유. */
export const MISSIONS: MissionDef[] = [
  {
    id: "build-warehouse",
    title: "흙 창고",
    summary: "흙 창고를 지으세요.",
    unlockBrand: null,
    gold: 8,
    requires: [{ type: "buildingBuilt", buildingId: "warehouse" }],
  },
  {
    id: "office-2",
    title: "사무소 증축",
    summary: "사무소를 2레벨로 올리세요.",
    unlockBrand: null,
    gold: 10,
    requires: [{ type: "officeLevel", level: 2 }],
  },
  {
    id: "stage-dirt-1",
    title: "첫 자원수집",
    summary: "퍼펙트 로드 1스테이지를 깨세요.",
    unlockBrand: null,
    gold: 10,
    requires: [{ type: "jobStage", jobId: "load-dirt", stage: 1 }],
  },
  {
    id: "build-workshop",
    title: "정비동",
    summary: "정비 마당을 열고 정비동을 지으세요.",
    unlockBrand: null,
    gold: 12,
    requires: [{ type: "buildingBuilt", buildingId: "workshop" }],
  },
  {
    id: "yanmar-part-2",
    title: "얀마 정비",
    summary: "얀마 부품 하나를 2레벨로 올리세요.",
    unlockBrand: null,
    gold: 12,
    requires: [{ type: "anyPartMin", brandId: "yanmar", level: 2 }],
  },
  {
    id: "build-hangar",
    title: "정비동과 햄",
    summary: "정비동과 주차장을 2레벨로 올린 뒤 햄 롤러를 들이세요.",
    unlockBrand: "hamm",
    gold: 14,
    requires: [
      { type: "buildingLevel", buildingId: "workshop", level: 2 },
      { type: "buildingLevel", buildingId: "parking", level: 2 },
    ],
  },
  {
    id: "stage-roll-1",
    title: "한 줄 다짐",
    summary: "한 줄 다짐 1스테이지를 깨세요.",
    unlockBrand: null,
    gold: 12,
    requires: [
      { type: "brandOwned", brandId: "hamm" },
      { type: "jobStage", jobId: "roll-grade", stage: 1 },
    ],
  },
  {
    id: "hangar-2",
    title: "격납고 확장",
    summary: "격납고를 2레벨, 주차장을 3레벨로 올리고 마니또를 들이세요.",
    unlockBrand: "manitou",
    gold: 14,
    requires: [
      { type: "hangarLevel", level: 2 },
      { type: "buildingLevel", buildingId: "parking", level: 3 },
      { type: "anyPartMin", brandId: "hamm", level: 2 },
    ],
  },
  {
    id: "stage-crush-1",
    title: "출동 좀 합시다",
    summary: "사무소 3레벨과 출동 좀 합시다 1스테이지.",
    unlockBrand: null,
    gold: 14,
    requires: [
      { type: "officeLevel", level: 3 },
      { type: "jobStage", jobId: "stack-steel", stage: 1 },
    ],
  },
  {
    id: "office-3-gravel",
    title: "골재 창고",
    summary: "골재 창고를 짓고 격납고 3레벨, 주차장 4레벨로 존디어를 들이세요.",
    unlockBrand: "johndeere",
    gold: 16,
    requires: [
      { type: "buildingBuilt", buildingId: "gravelWarehouse" },
      { type: "hangarLevel", level: 3 },
      { type: "buildingLevel", buildingId: "parking", level: 4 },
    ],
  },
  {
    id: "stage-mill-1",
    title: "밭길만 달리자",
    summary: "밭길만 달리자 1스테이지를 깨세요.",
    unlockBrand: null,
    gold: 14,
    requires: [{ type: "jobStage", jobId: "crush-gravel", stage: 1 }],
  },
  {
    id: "unlock-wirtgen",
    title: "빌트겐 합류",
    summary: "정비동 3레벨과 주차장 5레벨로 빌트겐을 들이세요.",
    unlockBrand: "wirtgen",
    gold: 16,
    requires: [
      { type: "buildingLevel", buildingId: "workshop", level: 3 },
      { type: "hangarLevel", level: 3 },
      { type: "buildingLevel", buildingId: "parking", level: 5 },
      { type: "anyPartMin", brandId: "johndeere", level: 2 },
    ],
  },
  {
    id: "stage-mill-road-1",
    title: "노면 한 켜",
    summary: "노면 한 켜 1스테이지를 깨세요.",
    unlockBrand: null,
    gold: 14,
    requires: [{ type: "jobStage", jobId: "mill-road", stage: 1 }],
  },
  {
    id: "office-4-steel",
    title: "철근 창고",
    summary: "사무소 4레벨, 철근 창고, 격납고 4레벨, 주차장 6레벨로 보겔을 들이세요.",
    unlockBrand: "voegle",
    gold: 18,
    requires: [
      { type: "officeLevel", level: 4 },
      { type: "buildingBuilt", buildingId: "steelWarehouse" },
      { type: "hangarLevel", level: 4 },
      { type: "buildingLevel", buildingId: "parking", level: 6 },
    ],
  },
  {
    id: "stage-haul-1",
    title: "곧은 포설",
    summary: "곧은 포설 1스테이지를 깨고 주차장 7레벨로 겔을 들이세요.",
    unlockBrand: "gehl",
    gold: 16,
    requires: [
      { type: "jobStage", jobId: "pave-asphalt", stage: 1 },
      { type: "hangarLevel", level: 4 },
      { type: "buildingLevel", buildingId: "parking", level: 7 },
    ],
  },
  {
    id: "stage-rock-1",
    title: "잔해 옮기기",
    summary: "잔해 옮기기 1스테이지를 깨고 주차장 8레벨로 클래만을 들이세요.",
    unlockBrand: "kleemann",
    gold: 18,
    requires: [
      { type: "jobStage", jobId: "haul-rubble", stage: 1 },
      { type: "hangarLevel", level: 4 },
      { type: "buildingLevel", buildingId: "parking", level: 8 },
    ],
  },
  {
    id: "stage-crush-rock-1",
    title: "암석 파쇄",
    summary: "암석 파쇄 1스테이지를 깨세요.",
    unlockBrand: null,
    gold: 16,
    requires: [
      { type: "brandOwned", brandId: "kleemann" },
      { type: "jobStage", jobId: "crush-rock", stage: 1 },
    ],
  },
  {
    id: "gold-yard",
    title: "골드 생산",
    summary: "사무소 5레벨과 골드 생산소를 갖추세요.",
    unlockBrand: null,
    gold: 20,
    requires: [
      { type: "officeLevel", level: 5 },
      { type: "buildingBuilt", buildingId: "goldPlant" },
    ],
  },
  {
    id: "stage-gold-vein-1",
    title: "금맥 고르기",
    summary: "금맥 고르기 1스테이지를 깨세요.",
    unlockBrand: null,
    gold: 18,
    requires: [
      { type: "officeLevel", level: 5 },
      { type: "jobStage", jobId: "crush-rock", stage: 1 },
      { type: "jobStage", jobId: "gold-vein", stage: 1 },
    ],
  },
  {
    id: "lineup-part-3",
    title: "라인업 정비",
    summary: "보유 중장비 부품 하나를 3레벨로 올리세요.",
    unlockBrand: null,
    gold: 20,
    requires: [
      { type: "brandOwned", brandId: "kleemann" },
      { type: "anyOwnedPartMin", level: 3 },
    ],
  },
  {
    id: "defense-10",
    title: "최후의 현장 10",
    summary: "최후의 현장에서 10웨이브를 버티세요.",
    unlockBrand: null,
    gold: 22,
    requires: [{ type: "defenseWaves", waves: 10 }],
  },
  {
    id: "jobs-two-stage-3",
    title: "자원수집 숙련",
    summary: "자원수집 두 곳을 3스테이지까지 깨세요.",
    unlockBrand: null,
    gold: 22,
    requires: [{ type: "jobsAtStage", count: 2, stage: 3 }],
  },
  {
    id: "diamond-yard",
    title: "다이아 생산",
    summary: "사무소 6레벨과 다이아 생산소를 갖추세요.",
    unlockBrand: null,
    gold: 24,
    requires: [
      { type: "officeLevel", level: 6 },
      { type: "buildingBuilt", buildingId: "diamondPlant" },
    ],
  },
  {
    id: "stage-diamond-cut-1",
    title: "원석 고르기",
    summary: "원석 고르기 1스테이지를 깨세요.",
    unlockBrand: null,
    gold: 20,
    requires: [
      { type: "officeLevel", level: 6 },
      { type: "jobStage", jobId: "gold-vein", stage: 1 },
      { type: "jobStage", jobId: "diamond-cut", stage: 1 },
    ],
  },
  {
    id: "defense-20",
    title: "최후의 현장 20",
    summary: "최후의 현장에서 20웨이브를 버티세요.",
    unlockBrand: null,
    gold: 26,
    requires: [{ type: "defenseWaves", waves: 20 }],
  },
  {
    id: "stage-dirt-5",
    title: "퍼펙트 로드 12",
    summary: "퍼펙트 로드 12스테이지를 깨세요.",
    unlockBrand: null,
    gold: 24,
    requires: [
      { type: "officeLevel", level: 4 },
      { type: "jobStage", jobId: "load-dirt", stage: 12 },
    ],
  },
  {
    id: "office-7",
    title: "기지 골격",
    summary: "사무소 7레벨과 재료 창고·정비동 6레벨.",
    unlockBrand: null,
    gold: 28,
    requires: [
      { type: "officeLevel", level: 7 },
      { type: "buildingLevel", buildingId: "warehouse", level: 6 },
      { type: "buildingLevel", buildingId: "workshop", level: 6 },
    ],
  },
  {
    id: "defense-40",
    title: "최후의 현장 40",
    summary: "최후의 현장에서 40웨이브를 버티세요.",
    unlockBrand: null,
    gold: 32,
    requires: [{ type: "defenseWaves", waves: 40 }],
  },
  {
    id: "jobs-all-stage-5",
    title: "여덟 현장 15",
    summary: "여덟 자원수집을 모두 15스테이지까지 깨세요.",
    unlockBrand: null,
    gold: 32,
    requires: [
      { type: "officeLevel", level: 5 },
      { type: "allJobsStage", stage: 15 },
    ],
  },
  {
    id: "defense-80",
    title: "최후의 현장 완수",
    summary: "최후의 현장에서 80웨이브를 버티세요.",
    unlockBrand: null,
    gold: 40,
    requires: [{ type: "defenseWaves", waves: 80 }],
  },
];

export function isMissionId(value: string): value is MissionId {
  return (MISSION_IDS as readonly string[]).includes(value);
}

export function isLegacyMissionId(value: string): value is LegacyMissionId {
  return (LEGACY_MISSION_IDS as readonly string[]).includes(value);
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
  goldPlantBuilt: boolean;
  goldPlantLevel: number;
  diamondPlantBuilt: boolean;
  diamondPlantLevel: number;
  exchangeBuilt: boolean;
  cafeBuilt: boolean;
  cafeLevel: number;
  parkingBuilt: boolean;
  parkingLevel: number;
  outerOpen: boolean;
  defenseWaves: number;
  ownedBrandIds: string[];
  partsByBrand: Record<string, Record<PartId, number>>;
  collectedGearCount: number;
  clearedJobs: Set<string>;
  jobLevels: Record<string, number>;
  jobStages: Record<string, number>;
};

function avgOf(parts: Record<PartId, number> | undefined) {
  if (!parts) return 0;
  return PART_IDS.reduce((sum, id) => sum + parts[id], 0) / PART_IDS.length;
}

function maxPart(parts: Record<PartId, number> | undefined) {
  if (!parts) return 0;
  return PART_IDS.reduce((max, id) => Math.max(max, parts[id] ?? 0), 0);
}

function buildingBuiltOf(ctx: MissionEvalContext, buildingId: BuildingId) {
  if (buildingId === "office") return true;
  if (buildingId === "hangar") return ctx.hangarBuilt;
  if (buildingId === "warehouse") return ctx.warehouseBuilt;
  if (buildingId === "gravelWarehouse") return ctx.gravelWarehouseBuilt;
  if (buildingId === "steelWarehouse") return ctx.steelWarehouseBuilt;
  if (buildingId === "workshop") return ctx.workshopBuilt;
  if (buildingId === "goldPlant") return ctx.goldPlantBuilt;
  if (buildingId === "diamondPlant") return ctx.diamondPlantBuilt;
  if (buildingId === "exchange") return ctx.exchangeBuilt;
  if (buildingId === "cafe") return ctx.cafeBuilt;
  if (buildingId === "parking") return ctx.parkingBuilt;
  return false;
}

function buildingLevelOf(ctx: MissionEvalContext, buildingId: BuildingId) {
  if (!buildingBuiltOf(ctx, buildingId)) return 0;
  if (buildingId === "office") return ctx.officeLevel;
  if (buildingId === "hangar") return ctx.hangarLevel;
  if (buildingId === "warehouse") return ctx.warehouseLevel;
  if (buildingId === "gravelWarehouse") return ctx.gravelWarehouseLevel;
  if (buildingId === "steelWarehouse") return ctx.steelWarehouseLevel;
  if (buildingId === "workshop") return ctx.workshopLevel;
  if (buildingId === "goldPlant") return ctx.goldPlantLevel;
  if (buildingId === "diamondPlant") return ctx.diamondPlantLevel;
  if (buildingId === "cafe") return ctx.cafeLevel;
  if (buildingId === "parking") return ctx.parkingLevel;
  return 1;
}

function jobStageOpen(ctx: MissionEvalContext, jobId: JobId, stage: number) {
  if (stage > jobStageCap(ctx.officeLevel)) return false;
  // 이미 깬 스테이지는 미션 진행에 남기고, 새로 열려면 주차장 배치를 본다.
  if ((ctx.jobStages[jobId] ?? 0) >= stage) return true;
  return jobUnlockOpen(jobId, {
    parkedBrandIds: parkedBrandIds(ctx.ownedBrandIds, ctx.parkingLevel),
    officeLevel: ctx.officeLevel,
    clearedStageOf: (id) => ctx.jobStages[id] ?? 0,
  });
}

function buildingName(buildingId: BuildingId) {
  if (buildingId === "office") return "사무소";
  if (buildingId === "hangar") return "격납고";
  if (buildingId === "warehouse") return "흙 창고";
  if (buildingId === "gravelWarehouse") return "골재 창고";
  if (buildingId === "steelWarehouse") return "철근 창고";
  if (buildingId === "goldPlant") return "골드 생산소";
  if (buildingId === "diamondPlant") return "다이아 생산소";
  if (buildingId === "exchange") return "교환소";
  if (buildingId === "cafe") return "YK갤러리 Cafe";
  if (buildingId === "parking") return "주차장";
  if (buildingId === "dirtWarehouse2") return "흙 창고 2";
  if (buildingId === "dirtWarehouse3") return "흙 창고 3";
  if (buildingId === "gravelWarehouse2") return "골재 창고 2";
  if (buildingId === "gravelWarehouse3") return "골재 창고 3";
  if (buildingId === "steelWarehouse2") return "철근 창고 2";
  if (buildingId === "steelWarehouse3") return "철근 창고 3";
  return "정비동";
}

export function requirementMet(req: MissionRequirement, ctx: MissionEvalContext): boolean {
  switch (req.type) {
    case "hangarBuilt":
      return ctx.hangarBuilt;
    case "hangarLevel":
      return ctx.hangarBuilt && ctx.hangarLevel >= req.level;
    case "officeLevel":
      return ctx.officeLevel >= req.level;
    case "buildingBuilt":
      return buildingBuiltOf(ctx, req.buildingId);
    case "buildingLevel": {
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
      return buildingLevelOf(ctx, req.buildingId) >= req.level;
    }
    case "brandOwned":
      return ctx.ownedBrandIds.includes(req.brandId);
    case "partMin": {
      const parts = ctx.partsByBrand[req.brandId];
      return Boolean(parts && parts[req.part] >= req.level);
    }
    case "anyPartMin":
      return maxPart(ctx.partsByBrand[req.brandId]) >= req.level;
    case "anyOwnedPartMin":
      return ctx.ownedBrandIds.some((brandId) => maxPart(ctx.partsByBrand[brandId]) >= req.level);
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
      return jobStageOpen(ctx, req.jobId, 1) && ((ctx.jobStages[req.jobId] ?? 0) >= 1 || ctx.clearedJobs.has(req.jobId));
    case "jobStage":
      return jobStageOpen(ctx, req.jobId, req.stage) && (ctx.jobStages[req.jobId] ?? 0) >= req.stage;
    case "jobsAtStage":
      return (
        JOB_UNLOCK_ORDER.filter(
          (jobId) => jobStageOpen(ctx, jobId, req.stage) && (ctx.jobStages[jobId] ?? 0) >= req.stage,
        ).length >= req.count
      );
    case "allJobsStage":
      return JOB_UNLOCK_ORDER.every(
        (jobId) => jobStageOpen(ctx, jobId, req.stage) && (ctx.jobStages[jobId] ?? 0) >= req.stage,
      );
    case "jobLevel":
      return (ctx.jobLevels[req.jobId] ?? 1) >= req.level;
    case "allJobsCleared":
      return JOB_UNLOCK_ORDER.every(
        (jobId) => (ctx.jobStages[jobId] ?? 0) >= 1 || ctx.clearedJobs.has(jobId),
      );
    case "allJobsLevel":
      return JOB_UNLOCK_ORDER.every((jobId) => (ctx.jobLevels[jobId] ?? 1) >= req.level);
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
    case "buildingBuilt":
    case "buildingLevel":
      if (req.buildingId === "warehouse") return { kind: "building", buildingId: "warehouse" };
      return { kind: "building", buildingId: req.buildingId };
    case "brandOwned":
    case "partMin":
    case "anyPartMin":
    case "avgParts":
      return { kind: "machine", brandId: req.brandId };
    case "anyOwnedPartMin":
    case "allAvgParts":
      return { kind: "machine", brandId: "yanmar" };
    case "gearCollected":
      return { kind: "shop" };
    case "jobCleared":
    case "jobStage":
    case "jobLevel":
      return { kind: "job", jobId: req.jobId };
    case "jobsAtStage":
    case "allJobsStage":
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
    case "buildingBuilt":
      return `${buildingName(req.buildingId)} 건설`;
    case "buildingLevel": {
      if (req.buildingId === "warehouse") return `흙·골재·철근 창고 ${req.level}레벨`;
      return `${buildingName(req.buildingId)} ${req.level}레벨`;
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
    case "anyPartMin": {
      const brand = BRAND_LINEUP.find((item) => item.id === req.brandId);
      return `${brand?.brandKo ?? req.brandId} 부품 ${req.level}레벨`;
    }
    case "anyOwnedPartMin":
      return `보유 중장비 부품 ${req.level}레벨`;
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
    case "jobStage":
      return `${JOBS[req.jobId].name} ${req.stage}스테이지`;
    case "jobsAtStage":
      return `자원수집 ${req.count}곳 ${req.stage}스테이지`;
    case "allJobsStage":
      return `여덟 현장 ${req.stage}스테이지`;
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

export function requirementProgressLabel(req: MissionRequirement, ctx: MissionEvalContext): string {
  const base = requirementLabel(req);
  if (req.type === "defenseWaves") return `${base} ${Math.min(ctx.defenseWaves, req.waves)}/${req.waves}`;
  if (req.type === "jobStage") {
    return `${base} ${Math.min(ctx.jobStages[req.jobId] ?? 0, req.stage)}/${req.stage}`;
  }
  if (req.type === "jobsAtStage") {
    const count = JOB_UNLOCK_ORDER.filter((jobId) => (ctx.jobStages[jobId] ?? 0) >= req.stage).length;
    return `${base} ${Math.min(count, req.count)}/${req.count}`;
  }
  if (req.type === "allJobsStage") {
    const count = JOB_UNLOCK_ORDER.filter((jobId) => (ctx.jobStages[jobId] ?? 0) >= req.stage).length;
    return `${base} ${Math.min(count, JOB_UNLOCK_ORDER.length)}/${JOB_UNLOCK_ORDER.length}`;
  }
  if (req.type === "officeLevel") return `${base} ${Math.min(ctx.officeLevel, req.level)}/${req.level}`;
  if (req.type === "hangarLevel") {
    return `${base} ${Math.min(ctx.hangarBuilt ? ctx.hangarLevel : 0, req.level)}/${req.level}`;
  }
  if (req.type === "buildingLevel") {
    const current =
      req.buildingId === "warehouse"
        ? Math.min(
            ctx.warehouseBuilt ? ctx.warehouseLevel : 0,
            ctx.gravelWarehouseBuilt ? ctx.gravelWarehouseLevel : 0,
            ctx.steelWarehouseBuilt ? ctx.steelWarehouseLevel : 0,
          )
        : buildingLevelOf(ctx, req.buildingId);
    return `${base} ${Math.min(current, req.level)}/${req.level}`;
  }
  if (req.type === "anyPartMin") {
    return `${base} ${Math.min(maxPart(ctx.partsByBrand[req.brandId]), req.level)}/${req.level}`;
  }
  if (req.type === "anyOwnedPartMin") {
    const current = ctx.ownedBrandIds.reduce(
      (max, brandId) => Math.max(max, maxPart(ctx.partsByBrand[brandId])),
      0,
    );
    return `${base} ${Math.min(current, req.level)}/${req.level}`;
  }
  return base;
}

export function brandsUnlockedByMissions(completed: string[]): string[] {
  const unlocked = new Set<string>(["yanmar"]);
  for (const mission of MISSIONS) {
    if (completed.includes(mission.id) && mission.unlockBrand) {
      unlocked.add(mission.unlockBrand);
    }
  }
  for (const brand of BRAND_LINEUP) {
    if (brand.unlockMission && completed.includes(brand.unlockMission)) {
      unlocked.add(brand.id);
    }
  }
  return [...unlocked];
}

export function nextMission(completed: string[]): MissionDef | null {
  return MISSIONS.find((mission) => !completed.includes(mission.id)) ?? null;
}

export function sealCompletedPrefix(completed: readonly string[]): string[] | null {
  const kept = completed.filter((id) => isMissionId(id));
  let last = -1;
  for (let index = 0; index < MISSIONS.length; index += 1) {
    if (kept.includes(MISSIONS[index].id)) last = index;
  }
  if (last < 0) return kept.length === completed.length ? null : [];
  const sealed = MISSIONS.slice(0, last + 1).map((mission) => mission.id);
  if (sealed.length === completed.length && sealed.every((id, index) => completed[index] === id)) {
    return null;
  }
  return sealed;
}

export function migrateCompletedMissions(completed: readonly string[]): string[] | null {
  const incoming = [...completed];
  const hasLegacy = incoming.some((id) => isLegacyMissionId(id));
  const kept = incoming.filter((id) => isMissionId(id));
  if (!hasLegacy) {
    const sealed = sealCompletedPrefix(kept);
    if (sealed) return sealed;
    return kept.length === incoming.length ? null : kept;
  }
  if (incoming.includes("defense-hold") || LEGACY_MISSION_IDS.every((id) => incoming.includes(id))) {
    return [...MISSION_IDS];
  }
  let through = -1;
  for (const legacy of LEGACY_MISSION_IDS) {
    if (!incoming.includes(legacy)) continue;
    const target = LEGACY_COMPLETE_THROUGH[legacy];
    if (target === "all") {
      through = MISSIONS.length - 1;
      break;
    }
    through = Math.max(through, MISSIONS.findIndex((mission) => mission.id === target));
  }
  const migrated = new Set(kept);
  for (let index = 0; index <= through; index += 1) {
    migrated.add(MISSIONS[index].id);
  }
  return MISSIONS.map((mission) => mission.id).filter((id) => migrated.has(id));
}
