import { BRAND_LINEUP } from "./company";
import type { BuildingId, JobId } from "./balance";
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
  | { type: "gearEquipped"; brandId: string; count: number }
  | { type: "hangarBuilt" }
  | { type: "hangarLevel"; level: number }
  | { type: "officeLevel"; level: number }
  | { type: "buildingLevel"; buildingId: BuildingId; level: number }
  | { type: "jobCleared"; jobId: JobId }
  | { type: "allJobsCleared" }
  | { type: "outerOpen" }
  | { type: "defenseWaves"; waves: number }
  | { type: "brandOwned"; brandId: string };

export type MissionJump =
  | { kind: "building"; buildingId: BuildingId }
  | { kind: "machine"; brandId: string }
  | { kind: "job"; jobId: JobId }
  | { kind: "jobs" }
  | { kind: "shop" }
  | { kind: "salvage" }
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
    summary: "얀마 엔진을 3레벨까지 올리고 햄 롤러를 들여오세요.",
    unlockBrand: "hamm",
    requires: [
      { type: "brandOwned", brandId: "yanmar" },
      { type: "partMin", brandId: "yanmar", part: "engine", level: 3 },
    ],
  },
  {
    id: "hamm-ready",
    title: "격납고와 햄",
    summary: "사무소 2레벨과 격납고를 갖추고 햄 엔진을 3레벨로 올리세요.",
    unlockBrand: "manitou",
    requires: [
      { type: "officeLevel", level: 2 },
      { type: "hangarBuilt" },
      { type: "brandOwned", brandId: "hamm" },
      { type: "partMin", brandId: "hamm", part: "engine", level: 3 },
    ],
  },
  {
    id: "manitou-gear",
    title: "마니또 장착",
    summary: "마니또에 장비를 2개 이상 장착하세요.",
    unlockBrand: "johndeere",
    requires: [
      { type: "brandOwned", brandId: "manitou" },
      { type: "gearEquipped", brandId: "manitou", count: 2 },
    ],
  },
  {
    id: "johndeere-parts",
    title: "존디어 부품 평균",
    summary: "사무소 3레벨을 찍고 존디어 네 부품 평균을 3 이상으로 만드세요.",
    unlockBrand: "wirtgen",
    requires: [
      { type: "officeLevel", level: 3 },
      { type: "brandOwned", brandId: "johndeere" },
      { type: "avgParts", brandId: "johndeere", level: 3 },
    ],
  },
  {
    id: "wirtgen-job",
    title: "골재·철근 현장",
    summary: "정비동 3레벨과 골재 파쇄·철근 적재를 완료하세요.",
    unlockBrand: "voegle",
    requires: [
      { type: "brandOwned", brandId: "wirtgen" },
      { type: "buildingLevel", buildingId: "workshop", level: 3 },
      { type: "jobCleared", jobId: "crush-gravel" },
      { type: "jobCleared", jobId: "stack-steel" },
    ],
  },
  {
    id: "voegle-hangar",
    title: "격납고 확장",
    summary: "사무소·창고를 받치고 브랜드 격납고를 5레벨까지 키우세요.",
    unlockBrand: "gehl",
    requires: [
      { type: "brandOwned", brandId: "voegle" },
      { type: "officeLevel", level: 5 },
      { type: "buildingLevel", buildingId: "warehouse", level: 4 },
      { type: "hangarLevel", level: 5 },
    ],
  },
  {
    id: "gehl-equip",
    title: "겔 장비 장착",
    summary: "겔에 장비를 2개 장착하고 부품 평균을 3 이상으로 올리세요.",
    unlockBrand: "kleemann",
    requires: [
      { type: "brandOwned", brandId: "gehl" },
      { type: "gearEquipped", brandId: "gehl", count: 2 },
      { type: "avgParts", brandId: "gehl", level: 3 },
    ],
  },
  {
    id: "kleemann-finish",
    title: "라인업 완성",
    summary: "사무소·격납고 6레벨과 클래만 부품 평균 4로 YK건기 라인업을 완성하세요.",
    unlockBrand: null,
    requires: [
      { type: "brandOwned", brandId: "kleemann" },
      { type: "officeLevel", level: 6 },
      { type: "hangarLevel", level: 6 },
      { type: "avgParts", brandId: "kleemann", level: 4 },
    ],
  },
  {
    id: "office-spine",
    title: "기지 골격 강화",
    summary: "사무소 7레벨, 창고·정비동 6레벨로 기지 골격을 맞추세요.",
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
    summary: "세 현장을 모두 깨고 외곽 부지를 열어 부품을 회수하세요.",
    unlockBrand: null,
    requires: [
      { type: "jobCleared", jobId: "load-dirt" },
      { type: "allJobsCleared" },
      { type: "outerOpen" },
    ],
  },
  {
    id: "defense-hold",
    title: "기지 방어 완수",
    summary: "기지 방어에서 20웨이브까지 버티세요.",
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
  workshopBuilt: boolean;
  workshopLevel: number;
  outerOpen: boolean;
  defenseWaves: number;
  ownedBrandIds: string[];
  partsByBrand: Record<string, Record<PartId, number>>;
  equippedCountByBrand: Record<string, number>;
  clearedJobs: Set<string>;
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
        return ctx.warehouseBuilt && ctx.warehouseLevel >= req.level;
      }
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
    case "gearEquipped":
      return (ctx.equippedCountByBrand[req.brandId] ?? 0) >= req.count;
    case "jobCleared":
      return ctx.clearedJobs.has(req.jobId);
    case "allJobsCleared":
      return ["load-dirt", "crush-gravel", "stack-steel"].every((jobId) => ctx.clearedJobs.has(jobId));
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
      return { kind: "building", buildingId: req.buildingId };
    case "brandOwned":
    case "partMin":
    case "avgParts":
      return { kind: "machine", brandId: req.brandId };
    case "allAvgParts":
      return { kind: "machine", brandId: "yanmar" };
    case "gearEquipped":
      return { kind: "machine", brandId: req.brandId };
    case "jobCleared":
      return { kind: "job", jobId: req.jobId };
    case "allJobsCleared":
      return { kind: "jobs" };
    case "outerOpen":
      return { kind: "salvage" };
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
              ? "창고"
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
    case "gearEquipped": {
      const brand = BRAND_LINEUP.find((item) => item.id === req.brandId);
      return `${brand?.brandKo ?? req.brandId} 장비 ${req.count}개 장착`;
    }
    case "jobCleared":
      return req.jobId === "crush-gravel"
        ? "골재 파쇄 완료"
        : req.jobId === "load-dirt"
          ? "흙 싣기 완료"
          : req.jobId === "stack-steel"
            ? "철근 적재 완료"
            : "현장 완료";
    case "allJobsCleared":
      return "흙·골재·철근 현장 모두 완료";
    case "outerOpen":
      return "외곽 부지 개방";
    case "defenseWaves":
      return `기지 방어 ${req.waves}웨이브`;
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
