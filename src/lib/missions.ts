import { BRAND_LINEUP } from "./company";
import type { JobId } from "./balance";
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
] as const;

export type MissionId = (typeof MISSION_IDS)[number];

export type MissionRequirement =
  | { type: "partMin"; brandId: string; part: PartId; level: number }
  | { type: "avgParts"; brandId: string; level: number }
  | { type: "gearEquipped"; brandId: string; count: number }
  | { type: "hangarBuilt" }
  | { type: "hangarLevel"; level: number }
  | { type: "jobCleared"; jobId: JobId }
  | { type: "brandOwned"; brandId: string };

export type MissionDef = {
  id: MissionId;
  title: string;
  summary: string;
  /** 완료 시 해제할 중장비. 마지막 미션은 null. */
  unlockBrand: string | null;
  requires: MissionRequirement[];
};

/** 미션을 깨면 다음 중장비가 해제됩니다. 얀마는 처음부터 보유. */
export const MISSIONS: MissionDef[] = [
  {
    id: "yanmar-engine",
    title: "얀마 엔진 정비",
    summary: "얀마 엔진을 2레벨까지 올리고 햄 롤러를 들여오세요.",
    unlockBrand: "hamm",
    requires: [
      { type: "brandOwned", brandId: "yanmar" },
      { type: "partMin", brandId: "yanmar", part: "engine", level: 2 },
    ],
  },
  {
    id: "hamm-ready",
    title: "격납고와 햄",
    summary: "브랜드 격납고를 짓고 햄 엔진을 2레벨로 올리세요.",
    unlockBrand: "manitou",
    requires: [
      { type: "hangarBuilt" },
      { type: "brandOwned", brandId: "hamm" },
      { type: "partMin", brandId: "hamm", part: "engine", level: 2 },
    ],
  },
  {
    id: "manitou-gear",
    title: "마니또 장착",
    summary: "마니또에 장비를 1개 이상 장착하세요.",
    unlockBrand: "johndeere",
    requires: [
      { type: "brandOwned", brandId: "manitou" },
      { type: "gearEquipped", brandId: "manitou", count: 1 },
    ],
  },
  {
    id: "johndeere-parts",
    title: "존디어 부품 평균",
    summary: "존디어 네 부품 평균을 2 이상으로 만드세요.",
    unlockBrand: "wirtgen",
    requires: [
      { type: "brandOwned", brandId: "johndeere" },
      { type: "avgParts", brandId: "johndeere", level: 2 },
    ],
  },
  {
    id: "wirtgen-job",
    title: "골재 파쇄 완료",
    summary: "정비 마당 골재 파쇄를 한 번 완료하세요.",
    unlockBrand: "voegle",
    requires: [
      { type: "brandOwned", brandId: "wirtgen" },
      { type: "jobCleared", jobId: "crush-gravel" },
    ],
  },
  {
    id: "voegle-hangar",
    title: "격납고 확장",
    summary: "브랜드 격납고를 6레벨까지 키우세요.",
    unlockBrand: "gehl",
    requires: [
      { type: "brandOwned", brandId: "voegle" },
      { type: "hangarLevel", level: 6 },
    ],
  },
  {
    id: "gehl-equip",
    title: "겔 장비 장착",
    summary: "겔에 장비를 1개 이상 장착하세요.",
    unlockBrand: "kleemann",
    requires: [
      { type: "brandOwned", brandId: "gehl" },
      { type: "gearEquipped", brandId: "gehl", count: 1 },
    ],
  },
  {
    id: "kleemann-finish",
    title: "라인업 완성",
    summary: "클래만 부품 평균을 2 이상으로 올려 YK건기 라인업을 완성하세요.",
    unlockBrand: null,
    requires: [
      { type: "brandOwned", brandId: "kleemann" },
      { type: "avgParts", brandId: "kleemann", level: 2 },
    ],
  },
];

export function isMissionId(value: string): value is MissionId {
  return (MISSION_IDS as readonly string[]).includes(value);
}

export type MissionEvalContext = {
  hangarBuilt: boolean;
  hangarLevel: number;
  ownedBrandIds: string[];
  partsByBrand: Record<string, Record<PartId, number>>;
  equippedCountByBrand: Record<string, number>;
  clearedJobs: Set<string>;
};

export function requirementMet(req: MissionRequirement, ctx: MissionEvalContext): boolean {
  switch (req.type) {
    case "hangarBuilt":
      return ctx.hangarBuilt;
    case "hangarLevel":
      return ctx.hangarBuilt && ctx.hangarLevel >= req.level;
    case "brandOwned":
      return ctx.ownedBrandIds.includes(req.brandId);
    case "partMin": {
      const parts = ctx.partsByBrand[req.brandId];
      return Boolean(parts && parts[req.part] >= req.level);
    }
    case "avgParts": {
      const parts = ctx.partsByBrand[req.brandId];
      if (!parts) return false;
      const avg = PART_IDS.reduce((sum, id) => sum + parts[id], 0) / PART_IDS.length;
      return avg >= req.level;
    }
    case "gearEquipped":
      return (ctx.equippedCountByBrand[req.brandId] ?? 0) >= req.count;
    case "jobCleared":
      return ctx.clearedJobs.has(req.jobId);
    default:
      return false;
  }
}

export function requirementLabel(req: MissionRequirement): string {
  switch (req.type) {
    case "hangarBuilt":
      return "브랜드 격납고 건설";
    case "hangarLevel":
      return `격납고 ${req.level}레벨`;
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
            : "외곽 운반 완료";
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
