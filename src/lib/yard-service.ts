import type { Machine, Prisma, Yard } from "@/src/generated/prisma/client";
import { CONSTRUCTION_FULL_MESSAGE, CONSTRUCTION_SLOTS } from "./construction";
import { prisma } from "./prisma";
import { workstationMachineName, workstationPlacement, workstationUnlocked } from "./workstations";
import {
  extraWarehouseCaps,
  extraWarehouseOpen,
  isSiteBuildingId,
  isWorkplaceId,
  migrateSiteWorks,
  readSiteWorks,
  siteWorkOf,
  workplaceOpen,
  writeSiteWorks,
  WORKPLACE_BRAND,
  type SiteBuildingId,
} from "./site-buildings";
import {
  STAMINA_JOB_COST,
  STAMINA_MAX,
  STAMINA_REGEN_MS,
  TICKET_MAX,
  TICKET_REGEN_MS,
  regenMeter,
  spendMeter,
} from "./energy";
import {
  averageParts,
  isPartId,
  machineUnlocked,
  partUpgradeCost,
  partUpgradeDurationMs,
  partUpgradeGold,
  PART_IDS,
  PART_MAX,
  type PartId,
  type PartLevels,
} from "./parts";
import {
  BUILDING_IDS,
  DIAMOND_PLANT_UNLOCK_OFFICE_LEVEL,
  EXCHANGE_UNLOCK_OFFICE_LEVEL,
  GOLD_PLANT_UNLOCK_OFFICE_LEVEL,
  JOB_IDS,
  JOBS,
  type BuildingId,
  type JobId,
  type YardPowerInput,
  buildCost,
  buildDurationMs,
  buildingMaxLevel,
  canUpgradeBuilding,
  collectorCap,
  evaluateUpgradeReqs,
  excavatorUpgradeCost,
  excavatorUpgradeDurationMs,
  formatUnmetUpgradeReqs,
  diamondPlantCap,
  diamondPlantPerDay,
  diamondPlantRatePerSec,
  goldPlantCap,
  goldPlantPerDay,
  goldPlantRatePerSec,
  gravelOpened,
  gravelRatePerSec,
  idleRatePerSec,
  COLLECT_COOLDOWN_MS,
  IDLE_FILL_SEC,
  isJobId,
  JOB_LEVEL_MAX,
  applyJobXp,
  jobXpFromAttempts,
  jobXpPerfectPlay,
  jobDispatch,
  jobCollectStage,
  jobLevelOf,
  jobLevelRewardMul,
  jobPower,
  jobXpNeed,
  regionPileCap,
  steelOpened,
  steelRatePerSec,
  rushDiamondCost,
  upgradeCost,
  upgradeDurationMs,
  upgradePreview,
  upgradeReqsMet,
  visualTier,
  materialWarehouseCap,
  materialWarehouseCaps,
  type BuildingLevelSnapshot,
} from "./balance";
import {
  CAFE_GIFT_COOLDOWN_MS,
  cafeGiftHasLoot,
  cafeGiftMayOverflow,
  decorateCafeGrant,
  rollCafeGift,
  type CafeGiftGrant,
  type CafeGiftStorage,
} from "./cafe";
import { randomInt } from "node:crypto";
import {
  JOB_STAGE_MAX,
  jobStageCap,
  jobStageCleared,
  jobStageOf,
  scoopStageSpec,
  jobLockLabel,
  jobOfficeNeed,
  jobStageUnlocked,
  jobUnlockOpen,
  nextJobStage,
  resolvedClearedStage,
} from "./job-stages";
import {
  bestMaterialSellValue,
  diamondJobBounds,
  diamondJobReward,
  goldJobBounds,
  goldJobReward,
  jobCoreReward,
  jobMaterialAmounts,
  jobMaterialReward,
  jobRewardBounds,
  type JobRewardInput,
} from "./job-rewards";
import { buildDefenseMachine, defenseAttackRole } from "./defense";
import { BRAND_LINEUP } from "./company";
import { hangarAllowsBrand, hangarNeedLabel, parkedBrandIds, parkingSlots } from "./parking";
import {
  CODEX_TOTAL,
  EMPTY_GEAR_BONUS,
  GEAR_BOX_IDS,
  GEAR_BOXES,
  GEAR_CATALOG,
  GEAR_GRADE_META,
  GEAR_GRADES,
  GEAR_IDS,
  GEAR_MAX_LEVEL,
  LEGACY_GEAR_GRADE_MAP,
  bonusFromCollection,
  jobXpBonusPct,
  collectedCodexCount,
  collectedGearCount,
  findGearStock,
  gearBoxPrice,
  gearBoxPullCount,
  gearDisplayName,
  gearEffectMarkers,
  gearEffectSummary,
  gearImage,
  gearUpgradeCopies,
  gearUpgradeGold,
  isGearBoxId,
  isGearBoxPack,
  isGearGrade,
  isGearId,
  normalizeGearGrade,
  rollGearBox,
  type GearBonus,
  type GearBoxId,
  type GearGrade,
  type GearId,
  type GearPull,
  type GearStockRow,
} from "./gear";
import {
  LOTS,
  REGION_IDS,
  REGION_META,
  type LayoutSnapshot,
  type RegionId,
  cameraLimits,
  isRegionId,
  regionIsOpen,
  nextBuildTarget,
  nextUnlockableRegion,
  regionStatus,
  regionUnlockCost,
} from "./layout";
import {
  canAfford,
  cost,
  COLLECT_KINDS,
  formatCost,
  isCollectKind,
  isMaterialId,
  lackMessage,
  type CollectKind,
  type Cost,
} from "./materials";
import {
  TRADE_FEE_RATE,
  TRADE_OFFERS,
  exchangeReceiveAmount,
  isTradeSide,
  maxBuyAmount,
  minSellAmount,
  parseTradeAmount,
  tradeFeePercent,
  tradeGold,
  tradeOffer,
  type TradeSide,
} from "./trade";
import {
  nextTruckOrderPatch,
  refreshTruckOrderPatch,
  settleTruck,
  truckGradeColor,
  truckGradeName,
  truckGradeOf,
  truckOrderNote,
  truckRefreshCost,
  truckRefreshCountOf,
  truckReturnAt,
  truckTripDurationMs,
  truckUnlocked,
  truckWant,
  unskewTruckReturnAt,
  type TruckPhase,
} from "./truck";
import {
  MISSIONS,
  brandsUnlockedByMissions,
  isMissionId,
  migrateCompletedMissions,
  nextMission,
  requirementJump,
  requirementLabel,
  requirementMet,
  requirementProgressLabel,
  type MissionEvalContext,
  type MissionId,
  type MissionJump,
} from "./missions";
import { parseMissionBoard } from "./mission-board";
import { MISSION_TIMEZONE } from "./mission-clock";
import {
  bumpMissionProgress,
  missionBoardJson,
  syncMissionBoard,
  withLockedYard,
} from "./mission-progress";
import {
  DAILY_MISSIONS,
  WEEKLY_MISSIONS,
  buildPeriodMissionRows,
  isPeriodMissionId,
  periodMissionOf,
} from "./period-missions";
import {
  buildRepeatGoals,
  claimedField,
  isRepeatGoalId,
  repeatGoalsOpen,
} from "./repeat-goals";

const upgradeField = {
  office: "officeUpgradeAt",
  hangar: "hangarUpgradeAt",
  workshop: "workshopUpgradeAt",
  warehouse: "warehouseUpgradeAt",
  gravelWarehouse: "gravelWarehouseUpgradeAt",
  steelWarehouse: "steelWarehouseUpgradeAt",
  goldPlant: "goldPlantUpgradeAt",
  diamondPlant: "diamondPlantUpgradeAt",
  exchange: "exchangeUpgradeAt",
  cafe: "cafeUpgradeAt",
  parking: "parkingUpgradeAt",
} as const;

const levelField = {
  office: "officeLevel",
  hangar: "hangarLevel",
  workshop: "workshopLevel",
  warehouse: "warehouseLevel",
  gravelWarehouse: "gravelWarehouseLevel",
  steelWarehouse: "steelWarehouseLevel",
  goldPlant: "goldPlantLevel",
  diamondPlant: "diamondPlantLevel",
  exchange: "exchangeLevel",
  cafe: "cafeLevel",
  parking: "parkingLevel",
} as const;

const builtField = {
  office: "officeBuilt",
  hangar: "hangarBuilt",
  workshop: "workshopBuilt",
  warehouse: "warehouseBuilt",
  gravelWarehouse: "gravelWarehouseBuilt",
  steelWarehouse: "steelWarehouseBuilt",
  goldPlant: "goldPlantBuilt",
  diamondPlant: "diamondPlantBuilt",
  exchange: "exchangeBuilt",
  cafe: "cafeBuilt",
  parking: "parkingBuilt",
} as const;

function partsOf(machine: Machine | undefined, fallback: number): PartLevels {
  return {
    engine: machine?.engine ?? fallback,
    hydraulics: machine?.hydraulics ?? fallback,
    attachment: machine?.attachment ?? fallback,
    drive: machine?.drive ?? fallback,
  };
}

function powerInput(yard: Yard, machine: Machine | undefined, gear: GearBonus = EMPTY_GEAR_BONUS): YardPowerInput {
  return powerFromParts(yard, partsOf(machine, yard.excavatorLevel), gear);
}

function powerFromParts(yard: Yard, parts: PartLevels, gear: GearBonus = EMPTY_GEAR_BONUS): YardPowerInput {
  return {
    officeLevel: yard.officeLevel,
    hangarLevel: yard.hangarLevel,
    workshopLevel: yard.workshopLevel,
    warehouseLevel: yard.warehouseLevel,
    gravelWarehouseLevel: yard.gravelWarehouseLevel,
    steelWarehouseLevel: yard.steelWarehouseLevel,
    excavatorLevel: yard.excavatorLevel,
    engineLevel: parts.engine,
    hydraulicsLevel: parts.hydraulics,
    attachmentLevel: parts.attachment,
    driveLevel: parts.drive,
    officeBuilt: yard.officeBuilt,
    hangarBuilt: yard.hangarBuilt,
    workshopBuilt: yard.workshopBuilt,
    warehouseBuilt: yard.warehouseBuilt,
    gravelWarehouseBuilt: yard.gravelWarehouseBuilt,
    steelWarehouseBuilt: yard.steelWarehouseBuilt,
    gearWindow: gear.window,
    gearSlow: gear.slow,
    gearLoad: gear.load,
    gearHarvest: gear.harvest,
    gearCollect: gear.collect,
    gearIdle: gear.idle,
    gearSpeed: gear.speed,
    gearStorage: gear.storage,
    dirtExtraWarehouses: extraWarehouseCaps(readSiteWorks(yard.siteWorks), "dirt"),
    gravelExtraWarehouses: extraWarehouseCaps(readSiteWorks(yard.siteWorks), "gravel"),
    steelExtraWarehouses: extraWarehouseCaps(readSiteWorks(yard.siteWorks), "steel"),
  };
}

function warehouseCapInput(yard: Yard, gearStorage = 0) {
  const works = readSiteWorks(yard.siteWorks);
  return {
    warehouseLevel: yard.warehouseLevel,
    warehouseBuilt: yard.warehouseBuilt,
    gravelWarehouseLevel: yard.gravelWarehouseLevel,
    gravelWarehouseBuilt: yard.gravelWarehouseBuilt,
    steelWarehouseLevel: yard.steelWarehouseLevel,
    steelWarehouseBuilt: yard.steelWarehouseBuilt,
    gearStorage,
    dirtExtraWarehouses: extraWarehouseCaps(works, "dirt"),
    gravelExtraWarehouses: extraWarehouseCaps(works, "gravel"),
    steelExtraWarehouses: extraWarehouseCaps(works, "steel"),
  };
}

function isCoreBuildingId(id: BuildingId): id is keyof typeof builtField {
  return id in builtField;
}

function buildingBuiltNow(yard: Yard, id: BuildingId) {
  if (isSiteBuildingId(id)) return siteWorkOf(readSiteWorks(yard.siteWorks), id).built;
  return yard[builtField[id]];
}

function buildingLevelNow(yard: Yard, id: BuildingId) {
  if (isSiteBuildingId(id)) return siteWorkOf(readSiteWorks(yard.siteWorks), id).level;
  return yard[levelField[id]];
}

function buildingUpgradeNow(yard: Yard, id: BuildingId) {
  if (isSiteBuildingId(id)) {
    const until = siteWorkOf(readSiteWorks(yard.siteWorks), id).upgradeAt;
    return until ? new Date(until) : null;
  }
  return yard[upgradeField[id]];
}

function patchSiteWork(
  yard: Yard,
  id: SiteBuildingId,
  patch: Partial<{ built: boolean; level: number; upgradeAt: string | null }>,
) {
  const works = readSiteWorks(yard.siteWorks);
  const row = siteWorkOf(works, id);
  works[id] = { ...row, ...patch };
  return writeSiteWorks(works);
}

type CollectStages = { dirt: number; gravel: number; steel: number };

const DIRT_JOBS = ["load-dirt", "mill-road", "haul-rubble"] as const;
const GRAVEL_JOBS = ["roll-grade", "crush-gravel", "mill-road", "pave-asphalt", "haul-rubble", "crush-rock"] as const;
const STEEL_JOBS = ["stack-steel", "pave-asphalt", "haul-rubble"] as const;

async function loadCollectStages(yardId: string): Promise<CollectStages> {
  const [progressRows, bests] = await Promise.all([
    prisma.jobProgress.findMany({ where: { yardId } }),
    prisma.jobBest.findMany({ where: { yardId }, select: { jobId: true, bestMs: true } }),
  ]);
  const levelByJob = new Map(progressRows.map((row) => [row.jobId, row.level]));
  const cleared = new Set(bests.filter((row) => row.bestMs > 0).map((row) => row.jobId));
  const stageOf = (jobId: string) => jobCollectStage(cleared.has(jobId), levelByJob.get(jobId) ?? 1);
  return {
    dirt: Math.max(0, ...DIRT_JOBS.map(stageOf)),
    gravel: Math.max(0, ...GRAVEL_JOBS.map(stageOf)),
    steel: Math.max(0, ...STEEL_JOBS.map(stageOf)),
  };
}

function withStages(power: YardPowerInput, stages: CollectStages): YardPowerInput {
  return { ...power, dirtStage: stages.dirt, gravelStage: stages.gravel, steelStage: stages.steel };
}

function perMinLabel(rate: number) {
  const value = rate * 60;
  return `${value >= 10 ? Math.round(value) : value.toFixed(1)}/분`;
}

function pctLabel(window: number) {
  return `${Math.round(window * 1000) / 10}%`;
}

function secLabel(ms: number) {
  return `${(ms / 1000).toFixed(2)}초`;
}

function lookLabel(level: number) {
  const tier = visualTier(level);
  if (tier >= 3) return "프리미엄";
  if (tier >= 2) return "성장형";
  return "기본형";
}

type StatGroup = "defense" | "yard";
type UpgradeEffect = { label: string; now: string; next: string; group: StatGroup };
type AbilitySummary = { key: string; label: string; value: string; group: StatGroup };

function machineAbilitySummary(
  brandId: string,
  parts: PartLevels,
  yard: Yard,
  gear: GearBonus,
  stages: CollectStages,
): AbilitySummary[] {
  const power = withStages(powerFromParts(yard, parts, gear), stages);
  const defense = buildDefenseMachine(brandId, parts);
  const job = jobPower(power);
  const workshopOpen = yard.unlockedRegions.includes("workshop");
  const hangarOpen = yard.unlockedRegions.includes("hangar");
  const rows: AbilitySummary[] = [
    { key: "power", label: "작업능력", value: String(defense.power), group: "defense" },
    { key: "interval", label: "작업효율", value: secLabel(defense.intervalMs), group: "defense" },
    { key: "reach", label: "사거리", value: defense.reach.toFixed(1), group: "defense" },
    { key: "window", label: "현장 성공 창", value: pctLabel(job.perfectWindow), group: "yard" },
    { key: "cycle", label: "작업 주기", value: secLabel(job.cycleMs), group: "yard" },
  ];

  if (brandId === "yanmar") {
    rows.push(
      { key: "dirt", label: "흙 자동 생산", value: perMinLabel(idleRatePerSec(power)), group: "yard" },
      { key: "pile", label: "흙 더미 한도", value: String(collectorCap(power)), group: "yard" },
      { key: "look", label: "장비 외형", value: lookLabel(averageParts(parts)), group: "yard" },
    );
  } else if (brandId === "wirtgen") {
    rows.push(
      { key: "gravel", label: "골재 자동 생산", value: perMinLabel(gravelRatePerSec(power, workshopOpen)), group: "yard" },
      { key: "pile", label: "골재 야적 한도", value: String(regionPileCap(power)), group: "yard" },
    );
  } else if (brandId === "manitou") {
    rows.push(
      { key: "steel", label: "철근 자동 생산", value: perMinLabel(steelRatePerSec(power, hangarOpen)), group: "yard" },
      { key: "pile", label: "철근 야적 한도", value: String(regionPileCap(power)), group: "yard" },
    );
  }

  return rows;
}

function partUpgradeEffects(
  brandId: string,
  part: PartId,
  parts: PartLevels,
  yard: Yard,
  gear: GearBonus,
  stages: CollectStages,
): UpgradeEffect[] {
  const nextParts = { ...parts, [part]: parts[part] + 1 };
  const nowPower = withStages(powerFromParts(yard, parts, gear), stages);
  const nextPower = withStages(powerFromParts(yard, nextParts, gear), stages);
  const nowDefense = buildDefenseMachine(brandId, parts);
  const nextDefense = buildDefenseMachine(brandId, nextParts);
  const workshopOpen = yard.unlockedRegions.includes("workshop");
  const hangarOpen = yard.unlockedRegions.includes("hangar");
  const rows: UpgradeEffect[] = [];

  if (part === "engine") {
    if (brandId === "yanmar") {
      rows.push({
        label: "흙 자동 생산",
        now: perMinLabel(idleRatePerSec(nowPower)),
        next: perMinLabel(idleRatePerSec(nextPower)),
        group: "yard",
      });
    } else if (brandId === "wirtgen") {
      rows.push({
        label: "골재 자동 생산",
        now: perMinLabel(gravelRatePerSec(nowPower, workshopOpen)),
        next: perMinLabel(gravelRatePerSec(nextPower, workshopOpen)),
        group: "yard",
      });
    } else if (brandId === "manitou") {
      rows.push({
        label: "철근 자동 생산",
        now: perMinLabel(steelRatePerSec(nowPower, hangarOpen)),
        next: perMinLabel(steelRatePerSec(nextPower, hangarOpen)),
        group: "yard",
      });
    }
    rows.push({
      label: "작업능력",
      now: String(nowDefense.power),
      next: String(nextDefense.power),
      group: "defense",
    });
  }

  if (part === "hydraulics") {
    const nowJob = jobPower(nowPower);
    const nextJob = jobPower(nextPower);
    rows.push({
      label: "현장 성공 창",
      now: pctLabel(nowJob.perfectWindow),
      next: pctLabel(nextJob.perfectWindow),
      group: "yard",
    });
    rows.push({
      label: "작업 주기",
      now: secLabel(nowJob.cycleMs),
      next: secLabel(nextJob.cycleMs),
      group: "yard",
    });
    rows.push({
      label: "작업효율",
      now: secLabel(nowDefense.intervalMs),
      next: secLabel(nextDefense.intervalMs),
      group: "defense",
    });
  }

  if (part === "attachment") {
    if (brandId === "yanmar") {
      rows.push({
        label: "흙 더미 한도",
        now: String(collectorCap(nowPower)),
        next: String(collectorCap(nextPower)),
        group: "yard",
      });
    } else if (brandId === "wirtgen" || brandId === "manitou") {
      rows.push({
        label: brandId === "wirtgen" ? "골재 야적 한도" : "철근 야적 한도",
        now: String(regionPileCap(nowPower)),
        next: String(regionPileCap(nextPower)),
        group: "yard",
      });
    }
    rows.push({
      label: "사거리",
      now: nowDefense.reach.toFixed(1),
      next: nextDefense.reach.toFixed(1),
      group: "defense",
    });
  }

  if (part === "drive") {
    const nowAvg = PART_IDS.reduce((sum, id) => sum + parts[id], 0) / PART_IDS.length;
    const nextAvg = PART_IDS.reduce((sum, id) => sum + nextParts[id], 0) / PART_IDS.length;
    rows.push({
      label: "장비 평균",
      now: nowAvg.toFixed(1),
      next: nextAvg.toFixed(1),
      group: "yard",
    });
    if (brandId === "yanmar" && lookLabel(averageParts(parts)) !== lookLabel(averageParts(nextParts))) {
      rows.push({
        label: "장비 외형",
        now: lookLabel(averageParts(parts)),
        next: lookLabel(averageParts(nextParts)),
        group: "yard",
      });
    }
    rows.push({
      label: "작업효율",
      now: secLabel(nowDefense.intervalMs),
      next: secLabel(nextDefense.intervalMs),
      group: "defense",
    });
  }

  return rows;
}

async function loadMachines(yardId: string) {
  return prisma.machine.findMany({ where: { yardId } });
}

function yanmarOf(machines: Machine[]) {
  return machines.find((machine) => machine.brandId === "yanmar");
}

function machineForBrand(machines: Machine[], brandId: string) {
  return machines.find((machine) => machine.brandId === brandId) ?? yanmarOf(machines);
}

async function loadGear(yardId: string): Promise<GearStockRow[]> {
  const rows = await prisma.gearStock.findMany({ where: { yardId } });
  return rows.map((row) => ({
    gearId: row.gearId,
    grade: normalizeGearGrade(row.grade),
    copies: row.copies,
    level: row.level,
  }));
}

async function migrateGearSixGrades(yard: Yard) {
  const rows = await prisma.gearStock.findMany({ where: { yardId: yard.id } });
  const legacyRows = rows.filter((row) => row.grade in LEGACY_GEAR_GRADE_MAP && !isGearGrade(row.grade));
  if (!legacyRows.length) return;
  await prisma.$transaction(async (tx) => {
    for (const row of legacyRows) {
      const nextGrade = LEGACY_GEAR_GRADE_MAP[row.grade];
      if (!nextGrade) continue;
      const existing = await tx.gearStock.findUnique({
        where: {
          yardId_gearId_grade: { yardId: yard.id, gearId: row.gearId, grade: nextGrade },
        },
      });
      if (existing && existing.id !== row.id) {
        const existingOwned = existing.level > 0 ? existing.copies + 1 : existing.copies;
        const rowOwned = row.level > 0 ? row.copies + 1 : row.copies;
        const totalOwned = existingOwned + rowOwned;
        const nextLevel = Math.max(existing.level, row.level, totalOwned > 0 ? 1 : 0);
        await tx.gearStock.update({
          where: { id: existing.id },
          data: {
            level: nextLevel,
            copies: Math.max(0, totalOwned - (nextLevel > 0 ? 1 : 0)),
          },
        });
        await tx.gearStock.delete({ where: { id: row.id } });
        continue;
      }
      await tx.gearStock.update({
        where: { id: row.id },
        data: { grade: nextGrade },
      });
    }
  });
}

async function migrateGearCollection(yard: Yard) {
  await migrateGearSixGrades(yard);
  if (yard.gearMigrated) return yard;
  const owned = await prisma.ownedGear.findMany({ where: { yardId: yard.id } });
  const counts = new Map<string, number>();
  for (const item of owned) {
    if (!isGearId(item.gearId)) continue;
    counts.set(item.gearId, (counts.get(item.gearId) ?? 0) + 1);
  }
  await prisma.$transaction(async (tx) => {
    for (const gearId of GEAR_IDS) {
      const total = counts.get(gearId) ?? 0;
      if (total <= 0) continue;
      await tx.gearStock.upsert({
        where: { yardId_gearId_grade: { yardId: yard.id, gearId, grade: "normal" } },
        create: {
          yardId: yard.id,
          gearId,
          grade: "normal",
          level: 1,
          copies: Math.max(0, total - 1),
        },
        update: {},
      });
    }
    await tx.yard.update({
      where: { id: yard.id },
      data: { gearMigrated: true },
    });
  });
  return prisma.yard.findUniqueOrThrow({ where: { id: yard.id } });
}

export async function addGearCopies(
  yardId: string,
  gearId: GearId,
  amount: number,
  grade: GearGrade = "normal",
) {
  const gain = Math.max(0, Math.floor(amount));
  if (gain <= 0) return;
  const stock = await prisma.gearStock.findUnique({
    where: { yardId_gearId_grade: { yardId, gearId, grade } },
  });
  if (!stock || stock.level <= 0) {
    await prisma.gearStock.upsert({
      where: { yardId_gearId_grade: { yardId, gearId, grade } },
      create: {
        yardId,
        gearId,
        grade,
        level: 1,
        copies: Math.max(0, gain - 1),
      },
      update: {
        level: 1,
        copies: Math.max(0, gain - 1),
      },
    });
    return;
  }
  await prisma.gearStock.update({
    where: { id: stock.id },
    data: { copies: stock.copies + gain },
  });
}

export async function addGearBoxes(yardId: string, amount: number, boxId: GearBoxId = "standard") {
  const gain = Math.max(0, Math.floor(amount));
  if (gain <= 0) return;
  await prisma.yard.update({
    where: { id: yardId },
    data:
      boxId === "premium"
        ? { premiumGearBoxes: { increment: gain } }
        : { gearBoxes: { increment: gain } },
  });
}

function layoutOf(yard: Yard): LayoutSnapshot {
  return {
    officeBuilt: yard.officeBuilt,
    hangarBuilt: yard.hangarBuilt,
    workshopBuilt: yard.workshopBuilt,
    warehouseBuilt: yard.warehouseBuilt,
    gravelWarehouseBuilt: yard.gravelWarehouseBuilt,
    steelWarehouseBuilt: yard.steelWarehouseBuilt,
    goldPlantBuilt: yard.goldPlantBuilt,
    diamondPlantBuilt: yard.diamondPlantBuilt,
    exchangeBuilt: yard.exchangeBuilt,
    cafeBuilt: yard.cafeBuilt,
    parkingBuilt: yard.parkingBuilt,
    officeLevel: yard.officeLevel,
    hangarLevel: yard.hangarLevel,
    workshopLevel: yard.workshopLevel,
    warehouseLevel: yard.warehouseLevel,
    gravelWarehouseLevel: yard.gravelWarehouseLevel,
    steelWarehouseLevel: yard.steelWarehouseLevel,
    goldPlantLevel: yard.goldPlantLevel,
    diamondPlantLevel: yard.diamondPlantLevel,
    exchangeLevel: yard.exchangeLevel,
    cafeLevel: yard.cafeLevel,
    parkingLevel: yard.parkingLevel,
    layoutMigrated: yard.layoutMigrated,
    unlockedRegions: unlockedList(yard),
  };
}

function stockOf(yard: Yard): Cost {
  return cost(yard.materials, yard.gravel, yard.steel);
}

/** 석재·철근은 해당 재료를 여는 업그레이드 전에는 요구하지 않는다. */
function gatedCost(need: Cost, yard: Yard): Cost {
  return cost(
    need.dirt,
    gravelOpened(yard) ? need.gravel : 0,
    steelOpened(yard) ? need.steel : 0,
  );
}

function activeWorkCount(yard: Yard) {
  return BUILDING_IDS.filter((id) => Boolean(buildingUpgradeNow(yard, id))).length;
}

function assertWorkSlot(yard: Yard) {
  if (activeWorkCount(yard) >= CONSTRUCTION_SLOTS) throw new Error(CONSTRUCTION_FULL_MESSAGE);
}

/** 동시 요청이 작업 칸을 넘기거나 siteWorks를 덮어쓰지 않도록 기지 행을 잠근다. */
async function withConstructionLock<T>(
  userId: string,
  fn: (tx: Prisma.TransactionClient, yard: Yard) => Promise<T>,
) {
  const { id } = await ensureYard(userId);
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM yk_base."Yard" WHERE id = ${id} FOR UPDATE`;
    const yard = await tx.yard.findUniqueOrThrow({ where: { id } });
    return fn(tx, yard);
  });
}

async function equipmentBusy(yard: Yard) {
  if (yard.excavatorUpgradeAt) return true;
  const machines = await loadMachines(yard.id);
  return machines.some((machine) => machine.upgradeAt);
}

function buildingLevelSnapshot(yard: Yard): BuildingLevelSnapshot {
  return {
    office: { built: yard.officeBuilt, level: yard.officeLevel },
    hangar: { built: yard.hangarBuilt, level: yard.hangarLevel },
    workshop: { built: yard.workshopBuilt, level: yard.workshopLevel },
    warehouse: { built: yard.warehouseBuilt, level: yard.warehouseLevel },
    gravelWarehouse: { built: yard.gravelWarehouseBuilt, level: yard.gravelWarehouseLevel },
    steelWarehouse: { built: yard.steelWarehouseBuilt, level: yard.steelWarehouseLevel },
    goldPlant: { built: yard.goldPlantBuilt, level: yard.goldPlantLevel },
    diamondPlant: { built: yard.diamondPlantBuilt, level: yard.diamondPlantLevel },
    exchange: { built: yard.exchangeBuilt, level: yard.exchangeLevel },
    cafe: { built: yard.cafeBuilt, level: yard.cafeLevel },
    parking: { built: yard.parkingBuilt, level: yard.parkingLevel },
    dirtWarehouse2: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "dirtWarehouse2").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "dirtWarehouse2").level,
    },
    dirtWarehouse3: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "dirtWarehouse3").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "dirtWarehouse3").level,
    },
    gravelWarehouse2: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "gravelWarehouse2").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "gravelWarehouse2").level,
    },
    gravelWarehouse3: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "gravelWarehouse3").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "gravelWarehouse3").level,
    },
    steelWarehouse2: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "steelWarehouse2").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "steelWarehouse2").level,
    },
    steelWarehouse3: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "steelWarehouse3").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "steelWarehouse3").level,
    },
    yanmarYard: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "yanmarYard").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "yanmarYard").level,
    },
    hammYard: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "hammYard").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "hammYard").level,
    },
    manitouYard: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "manitouYard").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "manitouYard").level,
    },
    johndeereYard: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "johndeereYard").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "johndeereYard").level,
    },
    wirtgenYard: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "wirtgenYard").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "wirtgenYard").level,
    },
    voegleYard: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "voegleYard").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "voegleYard").level,
    },
    gehlYard: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "gehlYard").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "gehlYard").level,
    },
    kleemannYard: {
      built: siteWorkOf(readSiteWorks(yard.siteWorks), "kleemannYard").built,
      level: siteWorkOf(readSiteWorks(yard.siteWorks), "kleemannYard").level,
    },
  };
}

function assertAfford(yard: Yard, need: Cost) {
  const lack = lackMessage(stockOf(yard), need);
  if (lack) throw new Error(lack);
}

function spend(yard: Yard, need: Cost) {
  return {
    materials: yard.materials - need.dirt,
    gravel: yard.gravel - need.gravel,
    steel: yard.steel - need.steel,
  };
}

function addCapped(current: number, gain: number, cap: number) {
  const next = Math.min(cap, current + Math.max(0, gain));
  return { next, added: next - current };
}

/** 기존 세이브: 네 건물이 이미 있던 기지를 전부 짓고 구역을 연다. */
function migrateLayout(yard: Yard): Record<string, unknown> | null {
  if (yard.layoutMigrated) return null;
  return {
    officeBuilt: true,
    hangarBuilt: true,
    workshopBuilt: true,
    warehouseBuilt: true,
    gravelWarehouseBuilt: true,
    steelWarehouseBuilt: true,
    layoutMigrated: true,
    unlockedRegions: [...REGION_IDS],
  };
}

/** 예전 부품 창고는 흙·골재·철근 창고로 나눠 같은 한도와 진행을 유지한다. */
function migrateWarehouses(yard: Yard): Record<string, unknown> | null {
  if (yard.warehousesMigrated) return null;
  const data: Record<string, unknown> = { warehousesMigrated: true };
  if (!yard.warehouseBuilt) return data;
  data.gravelWarehouseBuilt = true;
  data.steelWarehouseBuilt = true;
  data.gravelWarehouseLevel = Math.max(1, yard.warehouseLevel);
  data.steelWarehouseLevel = Math.max(1, yard.warehouseLevel);
  data.unlockedRegions = [...new Set([...yard.unlockedRegions, "gravelYard", "steelYard"])];
  return data;
}

/** 기존 기지는 주차장을 두고, 이미 보유한 중장비 수만큼 칸이 나오게 레벨을 맞춘다. */
async function migrateParking(yard: Yard): Promise<Record<string, unknown> | null> {
  const machines = await loadMachines(yard.id);
  const owned = Math.max(1, machines.length);
  const current = Math.max(1, yard.parkingLevel ?? 1);
  const nextLevel = Math.min(8, Math.max(current, owned));
  if (yard.parkingBuilt && current >= nextLevel) return null;
  return {
    parkingBuilt: true,
    parkingLevel: nextLevel,
  };
}

/** 단일 자재 세이브는 흙으로 옮기고, 이미 연 구역이 있으면 다음 재료를 조금 준다. */
function migrateResources(yard: Yard): Record<string, unknown> | null {
  if (yard.resourcesMigrated) return null;
  const data: Record<string, unknown> = { resourcesMigrated: true };
  if (yard.unlockedRegions.includes("workshop") && yard.gravel === 0) data.gravel = 16;
  if (yard.unlockedRegions.includes("hangar") && yard.steel === 0) data.steel = 12;
  return data;
}

/** timestamp without time zone + Asia/Seoul 세션이면 +9h로 읽히는 경우를 되돌린다. */
function unskew(date: Date | null | undefined, now: Date) {
  if (!date) return date ?? null;
  const delta = date.getTime() - now.getTime();
  if (delta > 2 * 60 * 1000 && delta < 14 * 60 * 60 * 1000) {
    return new Date(date.getTime() - 9 * 60 * 60 * 1000);
  }
  return date;
}

function settleBank(opts: {
  bank: number;
  lastAt: Date;
  rate: number;
  pileCap: number;
  paused: boolean;
  now: Date;
}) {
  const lastTick = opts.lastAt;
  const elapsedSec = Math.max(0, (opts.now.getTime() - lastTick.getTime()) / 1000);
  let bank = opts.bank;
  let lastAt = lastTick;
  if (opts.paused || opts.rate <= 0) {
    lastAt = opts.now;
  } else if (elapsedSec > 0) {
    const produced = Math.floor(opts.rate * elapsedSec);
    if (produced > 0) {
      bank = Math.min(opts.pileCap, bank + produced);
      const consumedMs = (produced / opts.rate) * 1000;
      lastAt = new Date(lastTick.getTime() + consumedMs);
      if (bank >= opts.pileCap) lastAt = opts.now;
    }
  }
  return { bank, lastAt };
}

async function settleIdle(
  yard: Yard,
  now: Date,
  machines: Machine[] = [],
  gearItems: GearStockRow[] = [],
) {
  const yanmar = yanmarOf(machines);
  const gravelMachine = machineForBrand(machines, "wirtgen");
  const steelMachine = machineForBrand(machines, "manitou");
  const gear = bonusFromCollection(gearItems);
  const stages = await loadCollectStages(yard.id);
  const power = withStages(powerInput(yard, yanmar, gear), stages);
  const gravelPower = withStages(powerInput(yard, gravelMachine, gear), stages);
  const steelPower = withStages(powerInput(yard, steelMachine, gear), stages);
  const caps = materialWarehouseCaps(warehouseCapInput(yard, gear.storage));
  const pileCap = collectorCap(power);
  const workshopOpen = yard.unlockedRegions.includes("workshop");
  const hangarOpen = yard.unlockedRegions.includes("hangar");
  const dirtRate = idleRatePerSec(power);
  const ownedMachines = machines.map((machine) => machine.brandId);
  const gravelRate = workstationUnlocked("gravel", ownedMachines)
    ? gravelRatePerSec(gravelPower, workshopOpen)
    : 0;
  const steelRate = workstationUnlocked("steel", ownedMachines)
    ? steelRatePerSec(steelPower, hangarOpen)
    : 0;
  const dirtPile = collectorCap(power);
  const gravelPile = regionPileCap(gravelPower);
  const steelPile = regionPileCap(steelPower);

  const dirt = settleBank({
    bank: yard.idleBank ?? 0,
    lastAt: unskew(yard.lastIdleAt, now) ?? now,
    rate: dirtRate,
    pileCap: dirtPile,
    paused: yard.materials >= caps.dirt,
    now,
  });
  const gravel = settleBank({
    bank: yard.idleGravel ?? 0,
    lastAt: unskew(yard.lastGravelAt, now) ?? now,
    rate: gravelRate,
    pileCap: gravelPile,
    paused: !workshopOpen || yard.gravel >= caps.gravel,
    now,
  });
  const steel = settleBank({
    bank: yard.idleSteel ?? 0,
    lastAt: unskew(yard.lastSteelAt, now) ?? now,
    rate: steelRate,
    pileCap: steelPile,
    paused: !hangarOpen || yard.steel >= caps.steel,
    now,
  });
  const goldRate = goldPlantRatePerSec(yard.goldPlantLevel, yard.goldPlantBuilt);
  const goldPile = goldPlantCap(yard.goldPlantLevel, yard.goldPlantBuilt);
  const diamondRate = diamondPlantRatePerSec(yard.diamondPlantLevel, yard.diamondPlantBuilt);
  const diamondPile = diamondPlantCap(yard.diamondPlantLevel, yard.diamondPlantBuilt);
  const gold = settleBank({
    bank: yard.idleGold ?? 0,
    lastAt: unskew(yard.lastGoldAt, now) ?? now,
    rate: goldRate,
    pileCap: Math.max(1, goldPile),
    paused: !yard.goldPlantBuilt || goldPile <= 0,
    now,
  });
  const diamond = settleBank({
    bank: yard.idleDiamonds ?? 0,
    lastAt: unskew(yard.lastDiamondAt, now) ?? now,
    rate: diamondRate,
    pileCap: Math.max(1, diamondPile),
    paused: !yard.diamondPlantBuilt || diamondPile <= 0,
    now,
  });
  return {
    cap: caps.dirt,
    caps,
    pileCap,
    dirt,
    gravel,
    steel,
    dirtRate,
    gravelRate,
    steelRate,
    goldRate,
    diamondRate,
    gravelPile,
    steelPile,
    goldPile,
    diamondPile,
    gold,
    diamond,
    stages,
  };
}

function cafeRandom() {
  return randomInt(0, 1_000_000) / 1_000_000;
}

function cafeGiftStorage(yard: Yard, caps: Cost): CafeGiftStorage {
  const unlocked = unlockedList(yard);
  return {
    caps,
    unlocked: {
      dirt: true,
      gravel: unlocked.includes("workshop"),
      steel: unlocked.includes("hangar"),
    },
  };
}

function cafeOverflowRisk(yard: Yard, storage: CafeGiftStorage, stamina: number) {
  return cafeGiftMayOverflow(yard.cafeLevel, storage, { ...stockOf(yard), stamina, staminaMax: STAMINA_MAX });
}

function jobRewardInputs(yard: Yard, machines: Machine[], gear: GearBonus, levelOf: (id: JobId) => number) {
  const ownedIds = machines.map((machine) => machine.brandId);
  const inputs = new Map<JobId, JobRewardInput>();
  for (const id of JOB_IDS) {
    const machine = machineForBrand(machines, jobDispatch(id, ownedIds).dispatchedBrandId);
    const { rewardBase, loadSize } = jobPower(powerInput(yard, machine, gear));
    inputs.set(id, { rewardBase, loadSize, level: jobLevelOf(levelOf(id)) });
  }
  return (id: JobId) => inputs.get(id)!;
}

function cafeGiftStatus(yard: Yard, now: Date) {
  const lastAt = unskew(yard.lastCafeGiftAt, now);
  const open = Boolean(yard.cafeBuilt);
  const elapsed = lastAt ? now.getTime() - lastAt.getTime() : CAFE_GIFT_COOLDOWN_MS;
  const ready = open && (!lastAt || elapsed >= CAFE_GIFT_COOLDOWN_MS);
  const waitMs = !open || ready || !lastAt ? 0 : Math.max(0, CAFE_GIFT_COOLDOWN_MS - elapsed);
  const nextAt =
    open && lastAt && !ready ? new Date(lastAt.getTime() + CAFE_GIFT_COOLDOWN_MS).toISOString() : null;
  return {
    open,
    ready,
    waitMs,
    nextAt,
    lastAt: lastAt?.toISOString() ?? null,
    cooldownMs: CAFE_GIFT_COOLDOWN_MS,
  };
}

export async function ensureYard(userId: string) {
  const existing = await prisma.yard.findUnique({ where: { userId } });
  if (existing) return settleYard(existing.id);
  const created = await prisma.yard.create({
    data: {
      userId,
      materials: 48,
      officeBuilt: true,
      hangarBuilt: false,
      workshopBuilt: false,
      warehouseBuilt: false,
      gravelWarehouseBuilt: false,
      steelWarehouseBuilt: false,
      goldPlantBuilt: false,
      diamondPlantBuilt: false,
      exchangeBuilt: false,
      cafeBuilt: false,
      parkingBuilt: true,
      parkingLevel: 1,
      siteWorks: { yanmarYard: { built: true, level: 1, upgradeAt: null } },
      layoutMigrated: true,
      resourcesMigrated: true,
      warehousesMigrated: true,
      gearMigrated: true,
      unlockedRegions: ["starter"],
    },
  });
  return settleYard(created.id);
}

function missionBrandIds(yard: Yard) {
  return brandsUnlockedByMissions(yard.completedMissions ?? []);
}

async function ensureMachines(yard: Yard) {
  const existing = await loadMachines(yard.id);
  const have = new Set(existing.map((machine) => machine.brandId));
  const seed = yard.partsMigrated ? 1 : Math.max(1, yard.excavatorLevel);
  const missionIds = missionBrandIds(yard);
  const slots = parkingSlots(yard.parkingLevel);
  let ownedCount = have.size;
  for (const brand of BRAND_LINEUP) {
    if (have.has(brand.id)) continue;
    if (!machineUnlocked(brand.id, yard.hangarBuilt, yard.hangarLevel, missionIds)) continue;
    // 기존 보유 장비는 유지하고, 새 해금만 빈 주차 칸을 요구한다.
    if (brand.id !== "yanmar" && ownedCount >= slots) continue;
    const level = brand.id === "yanmar" ? seed : 1;
    await prisma.machine.create({
      data: {
        yardId: yard.id,
        brandId: brand.id,
        engine: level,
        hydraulics: level,
        attachment: level,
        drive: level,
      },
    });
    have.add(brand.id);
    ownedCount += 1;
  }
  if (!yard.partsMigrated) {
    const yanmar = (await loadMachines(yard.id)).find((machine) => machine.brandId === "yanmar");
    if (yanmar) {
      await prisma.machine.update({
        where: { id: yanmar.id },
        data: {
          engine: seed,
          hydraulics: seed,
          attachment: seed,
          drive: seed,
        },
      });
    }
    await prisma.yard.update({
      where: { id: yard.id },
      data: { partsMigrated: true },
    });
  }
  return loadMachines(yard.id);
}

export async function settleYard(yardId: string) {
  const yard = await migrateGearCollection(
    await prisma.yard.findUniqueOrThrow({ where: { id: yardId } }),
  );
  const now = new Date();
  const data: Record<string, unknown> = {};

  const migrated = migrateLayout(yard);
  if (migrated) Object.assign(data, migrated);
  const resourceFix = migrateResources({ ...yard, ...migrated } as Yard);
  if (resourceFix) Object.assign(data, resourceFix);
  const warehouseFix = migrateWarehouses({ ...yard, ...data } as Yard);
  if (warehouseFix) Object.assign(data, warehouseFix);
  const parkingFix = await migrateParking({ ...yard, ...data } as Yard);
  if (parkingFix) Object.assign(data, parkingFix);
  const ownedNow = (await loadMachines(yard.id)).map((machine) => machine.brandId);
  const siteFix = migrateSiteWorks(({ ...yard, ...data } as Yard).siteWorks, ownedNow.length ? ownedNow : ["yanmar"]);
  if (siteFix) {
    data.siteWorks = writeSiteWorks(siteFix);
  }

  const working = { ...yard, ...data } as Yard;
  const skewFix = unskew(working.lastIdleAt, now);
  if (skewFix && working.lastIdleAt && skewFix.getTime() !== working.lastIdleAt.getTime()) {
    data.lastIdleAt = skewFix;
    working.lastIdleAt = skewFix;
  }

  // Building construction stays pending until the player confirms completion.

  if (working.excavatorUpgradeAt && working.excavatorUpgradeAt.getTime() <= now.getTime()) {
    data.excavatorLevel = working.excavatorLevel + 1;
    data.excavatorUpgradeAt = null;
  }

  const afterBuild = { ...working, ...data } as Yard;
  let machines = await ensureMachines(afterBuild);
  const siteAfterMachines = migrateSiteWorks(
    ((data.siteWorks as Yard["siteWorks"] | undefined) ?? afterBuild.siteWorks),
    machines.map((machine) => machine.brandId),
  );
  if (siteAfterMachines) {
    data.siteWorks = writeSiteWorks(siteAfterMachines);
    afterBuild.siteWorks = data.siteWorks as Yard["siteWorks"];
  }
  let machineUpgradesFinished = 0;
  for (const machine of machines) {
    if (!machine.upgradeAt || machine.upgradeAt.getTime() > now.getTime() || !machine.upgradePart) continue;
    if (!isPartId(machine.upgradePart)) continue;
    const nextLevel = Math.min(PART_MAX, machine[machine.upgradePart] + 1);
    await prisma.machine.update({
      where: { id: machine.id },
      data: {
        [machine.upgradePart]: nextLevel,
        upgradePart: null,
        upgradeAt: null,
      },
    });
    machineUpgradesFinished += 1;
    if (machine.brandId === "yanmar") {
      const parts = partsOf({ ...machine, [machine.upgradePart]: nextLevel }, afterBuild.excavatorLevel);
      data.excavatorLevel = averageParts(parts);
    }
  }
  if (machineUpgradesFinished > 0) {
    await bumpMissionProgress(yardId, { machineUpgrade: machineUpgradesFinished });
  }
  machines = await loadMachines(yardId);
  const gearItems = await loadGear(yardId);
  const powered = { ...afterBuild, excavatorLevel: (data.excavatorLevel as number | undefined) ?? afterBuild.excavatorLevel };
  const idle = await settleIdle(powered, now, machines, gearItems);

  const stamina = regenMeter(
    afterBuild.stamina,
    unskew(afterBuild.staminaAt, now) ?? now,
    STAMINA_MAX,
    STAMINA_REGEN_MS,
    now,
  );
  if (stamina.value !== afterBuild.stamina || stamina.at.getTime() !== afterBuild.staminaAt.getTime()) {
    data.stamina = stamina.value;
    data.staminaAt = stamina.at;
  }
  const tickets = regenMeter(
    afterBuild.tickets,
    unskew(afterBuild.ticketsAt, now) ?? now,
    TICKET_MAX,
    TICKET_REGEN_MS,
    now,
  );
  if (tickets.value !== afterBuild.tickets || tickets.at.getTime() !== afterBuild.ticketsAt.getTime()) {
    data.tickets = tickets.value;
    data.ticketsAt = tickets.at;
  }
  if (idle.dirt.bank !== afterBuild.idleBank || idle.dirt.lastAt.getTime() !== afterBuild.lastIdleAt.getTime()) {
    data.idleBank = idle.dirt.bank;
    data.lastIdleAt = idle.dirt.lastAt;
  }
  if (idle.gravel.bank !== afterBuild.idleGravel || idle.gravel.lastAt.getTime() !== afterBuild.lastGravelAt.getTime()) {
    data.idleGravel = idle.gravel.bank;
    data.lastGravelAt = idle.gravel.lastAt;
  }
  if (idle.steel.bank !== afterBuild.idleSteel || idle.steel.lastAt.getTime() !== afterBuild.lastSteelAt.getTime()) {
    data.idleSteel = idle.steel.bank;
    data.lastSteelAt = idle.steel.lastAt;
  }
  if (idle.gold.bank !== afterBuild.idleGold || idle.gold.lastAt.getTime() !== afterBuild.lastGoldAt.getTime()) {
    data.idleGold = idle.gold.bank;
    data.lastGoldAt = idle.gold.lastAt;
  }
  if (
    idle.diamond.bank !== afterBuild.idleDiamonds ||
    idle.diamond.lastAt.getTime() !== afterBuild.lastDiamondAt.getTime()
  ) {
    data.idleDiamonds = idle.diamond.bank;
    data.lastDiamondAt = idle.diamond.lastAt;
  }

  const truckReady = { ...afterBuild, ...data } as Yard;
  if ((truckReady.truckBank ?? 0) > 0) {
    const held = (data.materials as number | undefined) ?? truckReady.materials;
    const moved = addCapped(held, truckReady.truckBank, idle.caps.dirt);
    data.materials = moved.next;
    data.truckBank = 0;
  }
  const truckFix = settleTruck(
    {
      officeLevel: truckReady.officeLevel,
      unlockedRegions: truckReady.unlockedRegions,
      truckPhase: truckReady.truckPhase,
      truckTrip: truckReady.truckTrip,
      truckGrade: truckReady.truckGrade,
      truckRefreshCount: truckReady.truckRefreshCount,
      truckWantDirt: truckReady.truckWantDirt,
      truckWantGravel: truckReady.truckWantGravel,
      truckWantSteel: truckReady.truckWantSteel,
      truckRewardGold: truckReady.truckRewardGold,
      truckRewardDiamonds: truckReady.truckRewardDiamonds,
      truckReturnAt: unskewTruckReturnAt(truckReady.truckReturnAt, now),
      caps: materialWarehouseCaps(warehouseCapInput(truckReady)),
    },
    now,
  );
  if (truckFix) Object.assign(data, truckFix);
  const correctedReturn = unskewTruckReturnAt(truckReady.truckReturnAt, now);
  if (
    correctedReturn &&
    truckReady.truckReturnAt &&
    correctedReturn.getTime() !== truckReady.truckReturnAt.getTime() &&
    !(truckFix && "truckReturnAt" in truckFix)
  ) {
    data.truckReturnAt = correctedReturn;
  }

  if (Object.keys(data).length === 0) {
    return syncMissionBoard(yard);
  }
  const updated = await prisma.yard.update({
    where: { id: yardId },
    data: data as Parameters<typeof prisma.yard.update>[0]["data"],
  });
  return syncMissionBoard(updated);
}

function unlockedList(yard: Yard): RegionId[] {
  const filtered = yard.unlockedRegions.filter((id): id is RegionId =>
    (REGION_IDS as readonly string[]).includes(id),
  );
  const open = new Set(filtered.length ? filtered : (["starter"] as RegionId[]));
  if (open.has("gravelYard")) open.add("hangar");
  if (open.has("hangar")) open.add("gravelYard");
  if (open.has("outer")) open.add("diamondYard");
  if (open.has("diamondYard")) open.add("outer");
  return [...open] as RegionId[];
}

export async function getYardState(userId: string) {
  let yard = await ensureYard(userId);
  let machines = await ensureMachines(yard);
  yard = await syncMissionCatalog(yard);
  yard = await syncHangarMissionProgress(yard, machines);
  yard = await syncMissionCatalog(yard);
  machines = await ensureMachines(yard);
  yard = await syncMissionBoard(yard);
  const yanmar = yanmarOf(machines);
  const gearItems = await loadGear(yard.id);
  const bests = await prisma.jobBest.findMany({ where: { yardId: yard.id } });
  const bestByJob = new Map(bests.map((row) => [row.jobId, row.bestMs]));
  const progressRows = await prisma.jobProgress.findMany({ where: { yardId: yard.id } });
  const levelByJob = new Map(progressRows.map((row) => [row.jobId, row.level]));
  const xpByJob = new Map(progressRows.map((row) => [row.jobId, row.xp]));
  const clearedStageByJob = new Map(progressRows.map((row) => [row.jobId, row.clearedStage]));
  const gearBonus = bonusFromCollection(gearItems);
  const powerIn = powerInput(yard, yanmar, gearBonus);
  const gravelPowerIn = powerInput(yard, machineForBrand(machines, "wirtgen"), gearBonus);
  const power = jobPower(powerIn);
  const caps = materialWarehouseCaps(warehouseCapInput(yard, gearBonus.storage));
  const cap = caps.dirt;
  const missionIds = missionBrandIds(yard);
  const ownedBrandIds = new Set(machines.map((machine) => machine.brandId));
  const brands = BRAND_LINEUP.filter(
    (brand) =>
      ownedBrandIds.has(brand.id) ||
      machineUnlocked(brand.id, yard.hangarBuilt, yard.hangarLevel, missionIds),
  );
  const defenseRuns = await prisma.defenseRun.findMany({
    where: { yardId: yard.id, finishedAt: { not: null } },
    select: { wavesCleared: true },
  });
  const defenseWaves = defenseRuns.reduce((best, run) => Math.max(best, run.wavesCleared), 0);
  const layout = layoutOf(yard);
  const nextBuild = nextBuildTarget(layout);
  const unlockable = nextUnlockableRegion(layout);
  const now = new Date();
  const idle = await settleIdle(yard, now, machines, gearItems);
  const unlockedRegions = unlockedList(yard);
  const stock = stockOf(yard);
  const stamina = regenMeter(
    yard.stamina,
    unskew(yard.staminaAt, now) ?? now,
    STAMINA_MAX,
    STAMINA_REGEN_MS,
    now,
  );
  const tickets = regenMeter(
    yard.tickets,
    unskew(yard.ticketsAt, now) ?? now,
    TICKET_MAX,
    TICKET_REGEN_MS,
    now,
  );

  const ownedIds = machines.map((machine) => machine.brandId);
  const parkedIds = parkedBrandIds(ownedIds, yard.parkingLevel);
  const clearedOf = (id: JobId) =>
    resolvedClearedStage(clearedStageByJob.get(id) ?? 0, (bestByJob.get(id) ?? 0) > 0);
  const rewardInputOf = jobRewardInputs(yard, machines, gearBonus, (id) => levelByJob.get(id) ?? 1);
  const jobs = JOB_IDS.map((id) => {
    const job = JOBS[id];
    const unlockState = {
      parkedBrandIds: parkedIds,
      officeLevel: yard.officeLevel,
      clearedStageOf: clearedOf,
    };
    const open = jobUnlockOpen(id, unlockState);
    const dispatch = jobDispatch(id, parkedIds);
    const machine = machineForBrand(machines, dispatch.dispatchedBrandId);
    const jobStats = jobPower(powerInput(yard, machine, gearBonus));
    const level = jobLevelOf(levelByJob.get(id) ?? 1);
    const xpNeed = jobXpNeed(level);
    const xp = level >= JOB_LEVEL_MAX ? 0 : Math.max(0, xpByJob.get(id) ?? 0);
    const cleared = (bestByJob.get(id) ?? 0) > 0;
    const stageCap = jobStageCap(yard.officeLevel);
    const clearedStage = resolvedClearedStage(clearedStageByJob.get(id) ?? 0, cleared);
    const nextStage = nextJobStage(clearedStage, stageCap);
    const rewardInput = rewardInputOf(id);
    const bounds = jobRewardBounds(id, nextStage, rewardInput);
    const nextBounds =
      level < JOB_LEVEL_MAX ? jobRewardBounds(id, nextStage, { ...rewardInput, level: level + 1 }) : bounds;
    const goldByStage =
      id === "gold-vein"
        ? Array.from({ length: stageCap }, (_, index) =>
            goldJobBounds(bestMaterialSellValue(index + 1, rewardInputOf)),
          )
        : [];
    const gold = goldByStage[nextStage - 1] ?? { min: 0, max: 0 };
    const diamond = id === "diamond-cut" ? diamondJobBounds(nextStage, clearedStage) : { min: 0, max: 0, chance: 0 };
    return {
      ...job,
      ...jobStats,
      rewardMin: bounds.min,
      rewardMax: bounds.max,
      nextRewardMin: nextBounds.min,
      nextRewardMax: nextBounds.max,
      unlocked: open,
      bestMs: bestByJob.get(id) ?? null,
      dispatch,
      level,
      maxLevel: JOB_LEVEL_MAX,
      xp,
      xpNeed,
      xpPerPlay: jobXpPerfectPlay(id),
      rewardMul: jobLevelRewardMul(level),
      nextRewardMul: level < JOB_LEVEL_MAX ? jobLevelRewardMul(level + 1) : jobLevelRewardMul(level),
      cleared,
      clearedStage,
      stageMax: JOB_STAGE_MAX,
      stageCap,
      nextStage,
      lockLabel: jobLockLabel(id, unlockState),
      goldMin: gold.min,
      goldMax: gold.max,
      goldByStage,
      diamondMin: diamond.min,
      diamondMax: diamond.max,
      diamondChance: diamond.chance,
    };
  });

  return {
    yard: {
      materials: yard.materials,
      dirt: yard.materials,
      gravel: yard.gravel,
      steel: yard.steel,
      gold: yard.gold,
      diamonds: yard.diamonds,
      cap,
      caps,
      officeLevel: yard.officeLevel,
      hangarLevel: yard.hangarLevel,
      workshopLevel: yard.workshopLevel,
      warehouseLevel: yard.warehouseLevel,
      gravelWarehouseLevel: yard.gravelWarehouseLevel,
      steelWarehouseLevel: yard.steelWarehouseLevel,
      goldPlantLevel: yard.goldPlantLevel,
      diamondPlantLevel: yard.diamondPlantLevel,
      exchangeLevel: yard.exchangeLevel,
      cafeLevel: yard.cafeLevel,
      parkingLevel: yard.parkingLevel,
      excavatorLevel: yard.excavatorLevel,
      officeBuilt: yard.officeBuilt,
      hangarBuilt: yard.hangarBuilt,
      workshopBuilt: yard.workshopBuilt,
      warehouseBuilt: yard.warehouseBuilt,
      gravelWarehouseBuilt: yard.gravelWarehouseBuilt,
      steelWarehouseBuilt: yard.steelWarehouseBuilt,
      goldPlantBuilt: yard.goldPlantBuilt,
      diamondPlantBuilt: yard.diamondPlantBuilt,
      exchangeBuilt: yard.exchangeBuilt,
      cafeBuilt: yard.cafeBuilt,
      parkingBuilt: yard.parkingBuilt,
      siteWorks: readSiteWorks(yard.siteWorks),
      unlockedRegions,
      upgrades: {
        office: yard.officeUpgradeAt?.toISOString() ?? null,
        hangar: yard.hangarUpgradeAt?.toISOString() ?? null,
        workshop: yard.workshopUpgradeAt?.toISOString() ?? null,
        warehouse: yard.warehouseUpgradeAt?.toISOString() ?? null,
        gravelWarehouse: yard.gravelWarehouseUpgradeAt?.toISOString() ?? null,
        steelWarehouse: yard.steelWarehouseUpgradeAt?.toISOString() ?? null,
        goldPlant: yard.goldPlantUpgradeAt?.toISOString() ?? null,
        diamondPlant: yard.diamondPlantUpgradeAt?.toISOString() ?? null,
        exchange: yard.exchangeUpgradeAt?.toISOString() ?? null,
        cafe: yard.cafeUpgradeAt?.toISOString() ?? null,
        parking: yard.parkingUpgradeAt?.toISOString() ?? null,
        excavator: yard.excavatorUpgradeAt?.toISOString() ?? null,
        dirtWarehouse2: siteWorkOf(readSiteWorks(yard.siteWorks), "dirtWarehouse2").upgradeAt,
        dirtWarehouse3: siteWorkOf(readSiteWorks(yard.siteWorks), "dirtWarehouse3").upgradeAt,
        gravelWarehouse2: siteWorkOf(readSiteWorks(yard.siteWorks), "gravelWarehouse2").upgradeAt,
        gravelWarehouse3: siteWorkOf(readSiteWorks(yard.siteWorks), "gravelWarehouse3").upgradeAt,
        steelWarehouse2: siteWorkOf(readSiteWorks(yard.siteWorks), "steelWarehouse2").upgradeAt,
        steelWarehouse3: siteWorkOf(readSiteWorks(yard.siteWorks), "steelWarehouse3").upgradeAt,
        yanmarYard: siteWorkOf(readSiteWorks(yard.siteWorks), "yanmarYard").upgradeAt,
        hammYard: siteWorkOf(readSiteWorks(yard.siteWorks), "hammYard").upgradeAt,
        manitouYard: siteWorkOf(readSiteWorks(yard.siteWorks), "manitouYard").upgradeAt,
        johndeereYard: siteWorkOf(readSiteWorks(yard.siteWorks), "johndeereYard").upgradeAt,
        wirtgenYard: siteWorkOf(readSiteWorks(yard.siteWorks), "wirtgenYard").upgradeAt,
        voegleYard: siteWorkOf(readSiteWorks(yard.siteWorks), "voegleYard").upgradeAt,
        gehlYard: siteWorkOf(readSiteWorks(yard.siteWorks), "gehlYard").upgradeAt,
        kleemannYard: siteWorkOf(readSiteWorks(yard.siteWorks), "kleemannYard").upgradeAt,
      },
    },
    idle: {
      bank: yard.idleBank,
      ratePerSec: idle.dirtRate,
      ratePerMin: Math.round(idle.dirtRate * 60),
      pileCap: idle.pileCap,
      paused: yard.materials >= caps.dirt,
      lastIdleAt: yard.lastIdleAt.toISOString(),
      lastCollectedAt: readCollectAt(yard.collectAt).dirt ?? new Date(0).toISOString(),
      collectCooldownMs: collectCooldownLeftMs(yard, "dirt", now),
      fillSec: IDLE_FILL_SEC,
      stage: idle.stages.dirt,
    },
    collect: collectCooldownState(yard, now),
    gravelIdle: {
      bank: yard.idleGravel,
      ratePerSec: idle.gravelRate,
      pileCap: idle.gravelPile,
      paused: !unlockedRegions.includes("workshop") || yard.gravel >= caps.gravel,
      lastAt: yard.lastGravelAt.toISOString(),
      open: unlockedRegions.includes("workshop"),
      stage: idle.stages.gravel,
    },
    steelIdle: {
      bank: yard.idleSteel,
      ratePerSec: idle.steelRate,
      pileCap: idle.steelPile,
      paused: !unlockedRegions.includes("hangar") || yard.steel >= caps.steel,
      lastAt: yard.lastSteelAt.toISOString(),
      open: unlockedRegions.includes("hangar"),
      stage: idle.stages.steel,
    },
    goldIdle: {
      bank: yard.idleGold,
      ratePerSec: idle.goldRate,
      perDay: goldPlantPerDay(yard.goldPlantLevel),
      pileCap: idle.goldPile,
      paused: !yard.goldPlantBuilt,
      lastAt: yard.lastGoldAt.toISOString(),
      open: yard.goldPlantBuilt,
    },
    diamondIdle: {
      bank: yard.idleDiamonds,
      ratePerSec: idle.diamondRate,
      perDay: diamondPlantPerDay(yard.diamondPlantLevel),
      pileCap: idle.diamondPile,
      paused: !yard.diamondPlantBuilt,
      lastAt: yard.lastDiamondAt.toISOString(),
      open: yard.diamondPlantBuilt,
    },
    truck: {
      open: truckUnlocked(yard),
      phase: (yard.truckPhase === "away" || yard.truckPhase === "ready" ? yard.truckPhase : "order") as TruckPhase,
      trip: yard.truckTrip === "skip" || yard.truckTrip === "deliver" ? yard.truckTrip : "",
      grade: truckGradeOf(yard),
      gradeName: truckGradeName(truckGradeOf(yard)),
      gradeColor: truckGradeColor(truckGradeOf(yard)),
      durationMs: truckTripDurationMs(truckGradeOf(yard)),
      note: truckOrderNoteOf(yard),
      refreshCount: truckRefreshCountOf(yard),
      refreshCost: truckRefreshCost(truckRefreshCountOf(yard)),
      want: truckWant(yard),
      rewardGold: yard.truckRewardGold,
      rewardDiamonds: yard.truckRewardDiamonds,
      returnAt: unskewTruckReturnAt(yard.truckReturnAt, now)?.toISOString() ?? null,
      waitMs: yard.truckReturnAt
        ? Math.max(0, (unskewTruckReturnAt(yard.truckReturnAt, now)?.getTime() ?? now.getTime()) - now.getTime())
        : 0,
    },
    cafeGift: {
      ...cafeGiftStatus(yard, now),
      overflowRisk: cafeOverflowRisk(yard, cafeGiftStorage(yard, idle.caps), stamina.value),
    },
    buildings: BUILDING_IDS.map((id) => {
      const built = buildingBuiltNow(yard, id);
      const level = buildingLevelNow(yard, id);
      const until = buildingUpgradeNow(yard, id);
      const constructing = Boolean(until) && !built;
      const need = gatedCost(built ? upgradeCost(id, level) : buildCost(id), yard);
      const levels = buildingLevelSnapshot(yard);
      const officeLevel = levels.office.built ? levels.office.level : 0;
      const maxLevel = buildingMaxLevel(id, officeLevel);
      const atMax = built && level >= maxLevel;
      const reqs = built && !atMax ? evaluateUpgradeReqs(id, level, levels) : [];
      const reqsMet = built ? (!atMax && upgradeReqsMet(id, level, levels)) : true;
      return {
        id,
        built,
        constructing,
        level: built ? level : 0,
        maxLevel,
        atMax,
        cost: need,
        costLabel: formatCost(need),
        affordable: canAfford(stock, need),
        reqs,
        reqsMet,
        canUpgrade: built ? canUpgradeBuilding(id, level, levels) : false,
        durationMs: built ? upgradeDurationMs(id, level) : buildDurationMs(id),
        upgradingUntil: until?.toISOString() ?? null,
        rushDiamonds: until ? rushDiamondCost(until.getTime() - now.getTime()) : 0,
        canRush: Boolean(until) && yard.diamonds >= rushDiamondCost((until?.getTime() ?? now.getTime()) - now.getTime()),
        preview:
          built &&
          id !== "exchange" &&
          id !== "goldPlant" &&
          id !== "diamondPlant" &&
          id !== "cafe" &&
          id !== "parking" &&
          !isWorkplaceId(id)
            ? upgradePreview(
                withStages(id === "workshop" ? gravelPowerIn : powerIn, idle.stages),
                id,
                { workshop: unlockedRegions.includes("workshop") && workstationUnlocked("gravel", ownedIds) },
              )
            : null,
      };
    }),
    energy: {
      stamina: stamina.value,
      staminaMax: STAMINA_MAX,
      staminaNextMs: stamina.nextMs,
      collectCost: 0,
      jobCost: STAMINA_JOB_COST,
      tickets: tickets.value,
      ticketMax: TICKET_MAX,
      ticketNextMs: tickets.nextMs,
    },
    machines: machines.map((machine) => {
      const brand = BRAND_LINEUP.find((item) => item.id === machine.brandId);
      const parts = partsOf(machine, 1);
      return {
        brandId: machine.brandId,
        brandKo: brand?.brandKo ?? machine.brandId,
        brandEn: brand?.brandEn ?? machine.brandId,
        category: brand?.category ?? "장비",
        blurb: brand?.blurb ?? "",
        level: averageParts(parts),
        attackRole: defenseAttackRole(machine.brandId),
        summary: machineAbilitySummary(machine.brandId, parts, yard, gearBonus, idle.stages),
        parts: PART_IDS.map((part) => {
          const level = parts[part];
          const need = gatedCost(partUpgradeCost(machine.brandId, level), yard);
          const goldCost = level >= PART_MAX ? 0 : partUpgradeGold(machine.brandId, level);
          return {
            id: part,
            level,
            max: level >= PART_MAX,
            cost: need,
            goldCost,
            costLabel: formatCost(need),
            affordable: canAfford(stock, need) && yard.gold >= goldCost,
            durationMs: partUpgradeDurationMs(level),
            upgrading: machine.upgradePart === part,
            upgradingUntil: machine.upgradePart === part ? machine.upgradeAt?.toISOString() ?? null : null,
            effects: level >= PART_MAX ? [] : partUpgradeEffects(machine.brandId, part, parts, yard, gearBonus, idle.stages),
          };
        }),
      };
    }),
    shop: GEAR_BOX_IDS.map((boxId) => {
      const box = GEAR_BOXES[boxId];
      const held = boxId === "premium" ? yard.premiumGearBoxes : yard.gearBoxes;
      const balance = box.payWith === "diamond" ? yard.diamonds : yard.gold;
      return {
        boxId,
        name: box.name,
        hint: box.hint,
        image: box.image,
        held,
        payWith: box.payWith,
        priceOne: box.priceOne,
        priceTen: box.priceTen,
        canBuyOne: balance >= box.priceOne,
        canBuyTen: balance >= box.priceTen,
        canOpen: held > 0,
        rates: box.grades.map((row) => ({
          grade: row.grade,
          name: GEAR_GRADE_META[row.grade].name,
          color: GEAR_GRADE_META[row.grade].color,
          weight: row.weight,
        })),
      };
    }),
    gear: GEAR_IDS.flatMap((gearId) =>
      GEAR_GRADES.map((grade) => {
        const item = GEAR_CATALOG[gearId];
        const row = findGearStock(gearItems, gearId, grade);
        const level = row?.level ?? 0;
        const copies = row?.copies ?? 0;
        const maxed = level >= GEAR_MAX_LEVEL;
        const needCopies = gearUpgradeCopies(Math.max(1, level));
        const needGold = gearUpgradeGold(Math.max(1, level), grade);
        return {
          gearId,
          grade,
          name: gearDisplayName(gearId, grade),
          partName: item.name,
          gradeName: GEAR_GRADE_META[grade].name,
          gradeColor: GEAR_GRADE_META[grade].color,
          effect: gearEffectSummary(gearId, grade, level),
          description: item.effect,
          effects: gearEffectMarkers(gearId, grade, level),
          defenseEffect: item.defenseEffect,
          special: item.special,
          image: gearImage(gearId, grade),
          level,
          copies,
          owned: copies + (level > 0 ? 1 : 0),
          locked: level <= 0,
          maxed,
          needCopies,
          needGold,
          canUpgrade: level > 0 && !maxed && copies >= needCopies && yard.gold >= needGold,
        };
      }),
    ),
    gearCodex: {
      collected: collectedCodexCount(gearItems),
      total: CODEX_TOTAL,
    },
    excavator: {
      level: yard.excavatorLevel,
      cost: gatedCost(excavatorUpgradeCost(yard.excavatorLevel), yard),
      costLabel: formatCost(gatedCost(excavatorUpgradeCost(yard.excavatorLevel), yard)),
      affordable: canAfford(stock, gatedCost(excavatorUpgradeCost(yard.excavatorLevel), yard)),
      durationMs: excavatorUpgradeDurationMs(yard.excavatorLevel),
      upgradingUntil: yard.excavatorUpgradeAt?.toISOString() ?? null,
      preview: upgradePreview(withStages(powerIn, idle.stages), "excavator"),
    },
    job: {
      ...JOBS["load-dirt"],
      ...power,
      bestMs: bestByJob.get("load-dirt") ?? null,
    },
    jobs,
    parking: {
      level: yard.parkingLevel,
      slots: parkingSlots(yard.parkingLevel),
      used: machines.length,
      lineup: BRAND_LINEUP.map((brand) => {
        const owned = ownedBrandIds.has(brand.id);
        const hangarOk = hangarAllowsBrand(brand.id, yard.hangarBuilt, yard.hangarLevel);
        const missionOk = brand.id === "yanmar" || missionIds.includes(brand.id);
        const slotOk = owned || machines.length < parkingSlots(yard.parkingLevel);
        return {
          id: brand.id,
          brandKo: brand.brandKo,
          category: brand.category,
          owned,
          hangarOk,
          missionOk,
          slotOk,
          canUnlock: !owned && hangarOk && missionOk && slotOk,
          lockLabel: owned
            ? ""
            : !hangarOk
              ? hangarNeedLabel(brand.id) || "격납고 필요"
              : !missionOk
                ? "미션 필요"
                : !slotOk
                  ? "주차 칸 부족"
                  : "",
        };
      }),
    },
    unlockedBrands: brands,
    missions: buildMissionRows(
      yard,
      machines,
      gearItems,
      bestByJob,
      defenseWaves,
      levelByJob,
      clearedStageByJob,
    ),
    dailyMissions: buildPeriodMissionRows(DAILY_MISSIONS, parseMissionBoard(yard.missionBoard).daily),
    weeklyMissions: buildPeriodMissionRows(WEEKLY_MISSIONS, parseMissionBoard(yard.missionBoard).weekly),
    missionReset: {
      timezone: MISSION_TIMEZONE,
      dailyKey: parseMissionBoard(yard.missionBoard).dailyKey,
      weeklyKey: parseMissionBoard(yard.missionBoard).weeklyKey,
    },
    repeatGoals: repeatGoalsOpen(yard.completedMissions ?? [], MISSIONS.length)
      ? buildRepeatGoals({
          collectCount: yard.collectCount,
          jobClearCount: yard.jobClearCount,
          defenseWaves: (
            await prisma.defenseRun.findMany({
              where: { yardId: yard.id, finishedAt: { not: null } },
              select: { wavesCleared: true },
            })
          ).reduce((sum, run) => sum + run.wavesCleared, 0),
          collectClaimed: yard.repeatCollectClaimed,
          jobClaimed: yard.repeatJobClaimed,
          waveClaimed: yard.repeatWaveClaimed,
        })
      : [],
    exchange: {
      unlocked: yard.officeBuilt && yard.officeLevel >= EXCHANGE_UNLOCK_OFFICE_LEVEL,
      built: yard.exchangeBuilt,
      feeRate: TRADE_FEE_RATE,
      feePercent: tradeFeePercent(),
    },
    market: TRADE_OFFERS.map((offer) => {
      const open =
        yard.exchangeBuilt &&
        (offer.unlock === "always" ||
          (offer.unlock === "workshop" && unlockedRegions.includes("workshop")) ||
          (offer.unlock === "hangar" && unlockedRegions.includes("hangar")));
      const held = stock[offer.material];
      const room = Math.max(0, caps[offer.material] - held);
      const maxSell = held;
      const maxBuy = maxBuyAmount(offer, yard.gold, room);
      return {
        material: offer.material,
        name: offer.name,
        unitWorth: offer.unitWorth,
        sellGold: tradeGold("sell", offer, 10),
        buyGold: tradeGold("buy", offer, 1),
        open,
        held,
        room,
        maxSell,
        maxBuy,
        canSell: open && tradeGold("sell", offer, maxSell) >= 1 && maxSell >= minSellAmount(offer),
        canBuy: open && maxBuy >= 1,
        lockHint: !yard.exchangeBuilt
          ? "교환소를 지으면 거래할 수 있습니다"
          : offer.unlock === "workshop"
            ? "정비 마당을 열면 거래할 수 있습니다"
            : offer.unlock === "hangar"
              ? "브랜드 마당을 열면 거래할 수 있습니다"
              : "",
      };
    }),
    fleet: brands.map((brand) => ({
      id: brand.id,
      brandKo: brand.brandKo,
      brandEn: brand.brandEn,
      category: brand.category,
      blurb: brand.blurb,
      owned: machines.some((machine) => machine.brandId === brand.id),
    })),
    nextBuild,
    unlockableRegion: unlockable,
    camera: cameraLimits(unlockedRegions),
    regions: REGION_IDS.map((id) => {
      const status = regionStatus(layout, id);
      const meta = REGION_META[id];
      const need = gatedCost(regionUnlockCost(id), yard);
      return {
        id,
        name: meta.name,
        status,
        unlocked: status === "open",
        unlockable: status === "unlockable",
        cost: need,
        costLabel: formatCost(need),
        affordable: canAfford(stock, need),
        opens: meta.opens,
        foundation: meta.foundation,
        hint:
          status === "open"
            ? meta.unlockHint
            : status === "unlockable"
              ? `${meta.name}을 열 수 있습니다.`
              : meta.lockedHint,
      };
    }),
  };
}

/** 조건 충족 구역을 플레이어 CTA로 개방. 재료 소모 후 unlockedRegions에 추가. */
export async function unlockRegion(userId: string, regionId: RegionId) {
  if (regionId === "starter") {
    throw new Error("시작 마당은 이미 열려 있습니다.");
  }
  if (!isRegionId(regionId)) {
    throw new Error("알 수 없는 구역입니다.");
  }
  const yard = await ensureYard(userId);
  const layout = layoutOf(yard);
  if (layout.unlockedRegions.includes(regionId)) {
    throw new Error("이미 열린 구역입니다.");
  }
  if (regionStatus(layout, regionId) !== "unlockable") {
    throw new Error(REGION_META[regionId].lockedHint || "아직 열 수 없는 구역입니다.");
  }
  const need = gatedCost(regionUnlockCost(regionId), yard);
  assertAfford(yard, need);
  const nextUnlocked = [...new Set([...yard.unlockedRegions, regionId])];
  const now = new Date();
  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      ...spend(yard, need),
      unlockedRegions: nextUnlocked,
      lastGravelAt: regionId === "workshop" ? now : undefined,
      lastSteelAt: regionId === "hangar" ? now : undefined,
      lastCafeGiftAt: regionId === "diamondYard" ? null : undefined,
    },
  });
  return getYardState(userId);
}

export type YardState = Awaited<ReturnType<typeof getYardState>>;

export async function startUpgrade(userId: string, buildingId: BuildingId) {
  await withConstructionLock(userId, async (tx, yard) => {
    if (!buildingBuiltNow(yard, buildingId)) {
      throw new Error("먼저 빈 기초에 건물을 올려 주세요.");
    }
    if (buildingId === "exchange") {
      throw new Error("교환소는 업그레이드하지 않습니다.");
    }
    if (buildingUpgradeNow(yard, buildingId)) {
      throw new Error("이미 업그레이드 중입니다.");
    }
    assertWorkSlot(yard);
    const level = buildingLevelNow(yard, buildingId);
    const unmet = formatUnmetUpgradeReqs(buildingId, level, buildingLevelSnapshot(yard));
    if (unmet) {
      throw new Error(unmet);
    }
    const need = gatedCost(upgradeCost(buildingId, level), yard);
    assertAfford(yard, need);
    const ends = new Date(Date.now() + upgradeDurationMs(buildingId, level));
    await tx.yard.update({
      where: { id: yard.id },
      data: {
        ...spend(yard, need),
        ...(isSiteBuildingId(buildingId)
          ? { siteWorks: patchSiteWork(yard, buildingId, { upgradeAt: ends.toISOString() }) }
          : { [upgradeField[buildingId]]: ends }),
      },
    });
  });
  return getYardState(userId);
}

export async function startBuild(userId: string, buildingId: BuildingId) {
  await withConstructionLock(userId, async (tx, yard) => {
    if (buildingBuiltNow(yard, buildingId)) {
      throw new Error("이미 올라간 건물입니다.");
    }
    if (buildingUpgradeNow(yard, buildingId)) {
      throw new Error("이미 건설 중입니다.");
    }
    assertWorkSlot(yard);
    const lotRegion = LOTS[buildingId].region;
    const lotOpen =
      buildingId === "cafe"
        ? regionIsOpen(yard.unlockedRegions, "diamondYard") || regionIsOpen(yard.unlockedRegions, "outer")
        : regionIsOpen(yard.unlockedRegions, lotRegion);
    if (!lotOpen) {
      throw new Error(`${REGION_META[lotRegion].name}을 먼저 개방하세요.`);
    }
    if (
      buildingId === "dirtWarehouse2" ||
      buildingId === "dirtWarehouse3" ||
      buildingId === "gravelWarehouse2" ||
      buildingId === "gravelWarehouse3" ||
      buildingId === "steelWarehouse2" ||
      buildingId === "steelWarehouse3"
    ) {
      if (!extraWarehouseOpen(buildingId, yard)) {
        throw new Error("아직 이 창고를 지을 수 없습니다.");
      }
    }
    if (isWorkplaceId(buildingId)) {
      const owned = (await tx.machine.findMany({ where: { yardId: yard.id } })).map(
        (machine) => machine.brandId,
      );
      if (!workplaceOpen(buildingId, owned, yard.unlockedRegions)) {
        throw new Error("해당 중장비를 먼저 들이세요.");
      }
    }
    if (buildingId === "office" && yard.officeBuilt) {
      throw new Error("사무소는 이미 있습니다.");
    }
    if (buildingId === "exchange" && (!yard.officeBuilt || yard.officeLevel < EXCHANGE_UNLOCK_OFFICE_LEVEL)) {
      throw new Error(`사무소 ${EXCHANGE_UNLOCK_OFFICE_LEVEL}레벨부터 교환소를 지을 수 있습니다.`);
    }
    if (buildingId === "goldPlant" && (!yard.officeBuilt || yard.officeLevel < GOLD_PLANT_UNLOCK_OFFICE_LEVEL)) {
      throw new Error(`사무소 ${GOLD_PLANT_UNLOCK_OFFICE_LEVEL}레벨부터 골드 생산소를 지을 수 있습니다.`);
    }
    if (
      buildingId === "diamondPlant" &&
      (!yard.officeBuilt || yard.officeLevel < DIAMOND_PLANT_UNLOCK_OFFICE_LEVEL)
    ) {
      throw new Error(`사무소 ${DIAMOND_PLANT_UNLOCK_OFFICE_LEVEL}레벨부터 다이아 생산소를 지을 수 있습니다.`);
    }
    const need = gatedCost(buildCost(buildingId), yard);
    assertAfford(yard, need);
    const ends = new Date(Date.now() + buildDurationMs(buildingId));
    await tx.yard.update({
      where: { id: yard.id },
      data: {
        ...spend(yard, need),
        ...(isSiteBuildingId(buildingId)
          ? { siteWorks: patchSiteWork(yard, buildingId, { upgradeAt: ends.toISOString() }) }
          : { [upgradeField[buildingId]]: ends }),
      },
    });
  });
  return getYardState(userId);
}

export async function startPartUpgrade(userId: string, brandId: string, part: string) {
  if (!isPartId(part)) throw new Error("알 수 없는 부품입니다.");
  const yard = await ensureYard(userId);
  const ownedMachines = await loadMachines(yard.id);
  if (!ownedMachines.some((machine) => machine.brandId === brandId)) {
    throw new Error("아직 해금되지 않은 장비입니다.");
  }
  if (await equipmentBusy(yard)) {
    throw new Error("다른 장비 업그레이드가 끝난 뒤 시작할 수 있습니다.");
  }
  const machines = await ensureMachines(yard);
  const machine = machines.find((item) => item.brandId === brandId);
  if (!machine) throw new Error("장비를 찾을 수 없습니다.");
  const level = machine[part as PartId];
  if (level >= PART_MAX) throw new Error("이 부품은 최대 레벨입니다.");
  const need = gatedCost(partUpgradeCost(brandId, level), yard);
  const goldNeed = partUpgradeGold(brandId, level);
  assertAfford(yard, need);
  if (yard.gold < goldNeed) throw new Error("골드가 부족합니다.");
  const ends = new Date(Date.now() + partUpgradeDurationMs(level));
  await prisma.$transaction([
    prisma.yard.update({
      where: { id: yard.id },
      data: { ...spend(yard, need), gold: yard.gold - goldNeed },
    }),
    prisma.machine.update({
      where: { id: machine.id },
      data: { upgradePart: part, upgradeAt: ends },
    }),
  ]);
  return getYardState(userId);
}

export async function startExcavatorUpgrade(userId: string) {
  return startPartUpgrade(userId, "yanmar", "engine");
}

/** 진행 중 건설·업그레이드를 다이아로 즉시 완료. 플레이어가 고를 때만 쓴다. */
export async function rushConstruction(userId: string, buildingIdRaw: string) {
  if (!BUILDING_IDS.includes(buildingIdRaw as BuildingId)) {
    throw new Error("알 수 없는 건물입니다.");
  }
  const buildingId = buildingIdRaw as BuildingId;
  await withConstructionLock(userId, async (tx, yard) => {
    const ends = buildingUpgradeNow(yard, buildingId);
    if (!ends) throw new Error("진행 중인 건설이 없습니다.");
    const remain = ends.getTime() - Date.now();
    if (remain <= 0) return;
    const need = rushDiamondCost(remain);
    if (yard.diamonds < need) {
      throw new Error(`다이아가 ${need}개 필요합니다. 최후의 현장을 마치면 들어옵니다.`);
    }
    await tx.yard.update({
      where: { id: yard.id },
      data: {
        diamonds: yard.diamonds - need,
        ...(isSiteBuildingId(buildingId)
          ? { siteWorks: patchSiteWork(yard, buildingId, { upgradeAt: new Date(Date.now() - 1000).toISOString() }) }
          : { [upgradeField[buildingId]]: new Date(Date.now() - 1000) }),
      },
    });
  });
  return getYardState(userId);
}

export async function completeConstruction(userId: string, buildingIdRaw: string) {
  if (!BUILDING_IDS.includes(buildingIdRaw as BuildingId)) {
    throw new Error("알 수 없는 건물입니다.");
  }
  const id = buildingIdRaw as BuildingId;
  await withConstructionLock(userId, async (tx, yard) => {
    const ends = buildingUpgradeNow(yard, id);
    if (!ends) return;
    if (ends.getTime() > Date.now()) {
      throw new Error("아직 건설 중입니다.");
    }
    const built = buildingBuiltNow(yard, id);
    const level = buildingLevelNow(yard, id);
    if (isSiteBuildingId(id)) {
      await tx.yard.update({
        where: { id: yard.id },
        data: {
          siteWorks: patchSiteWork(yard, id, {
            built: true,
            level: built ? level + 1 : 1,
            upgradeAt: null,
          }),
        },
      });
      return;
    }
    await tx.yard.update({
      where: { id: yard.id },
      data: {
        [builtField[id]]: true,
        [levelField[id]]: built ? level + 1 : 1,
        [upgradeField[id]]: null,
      },
    });
  });
  return getYardState(userId);
}

async function spendStamina(yard: Yard, cost: number, now: Date) {
  try {
    const spent = spendMeter(
      yard.stamina,
      unskew(yard.staminaAt, now) ?? now,
      STAMINA_MAX,
      STAMINA_REGEN_MS,
      cost,
      now,
    );
    await prisma.yard.update({
      where: { id: yard.id },
      data: { stamina: spent.value, staminaAt: spent.at },
    });
  } catch {
    throw new Error("행동력이 부족합니다.");
  }
}

function liveBank(bank: number, lastAt: Date, rate: number, pileCap: number, paused: boolean, now: Date) {
  if (paused || rate <= 0) return bank;
  const extra = Math.floor(((now.getTime() - lastAt.getTime()) / 1000) * rate);
  return Math.min(pileCap, bank + Math.max(0, extra));
}

type CollectAtMap = Partial<Record<CollectKind, string>>;

function readCollectAt(raw: Prisma.JsonValue | null | undefined): CollectAtMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const source = raw as Record<string, unknown>;
  const next: CollectAtMap = {};
  for (const kind of COLLECT_KINDS) {
    const value = source[kind];
    if (typeof value === "string" && Number.isFinite(Date.parse(value))) next[kind] = value;
  }
  return next;
}

function collectCooldownLeftMs(yard: Yard, kind: CollectKind, now: Date) {
  const iso = readCollectAt(yard.collectAt)[kind];
  if (!iso) return 0;
  return Math.max(0, COLLECT_COOLDOWN_MS - (now.getTime() - Date.parse(iso)));
}

function nextCollectAt(yard: Yard, kind: CollectKind, now: Date): Prisma.InputJsonValue {
  return {
    ...readCollectAt(yard.collectAt),
    [kind]: now.toISOString(),
  } as Prisma.InputJsonValue;
}

function collectCooldownState(yard: Yard, now: Date) {
  const stamps = readCollectAt(yard.collectAt);
  const next = {} as Record<CollectKind, { lastAt: string | null; cooldownMs: number }>;
  for (const kind of COLLECT_KINDS) {
    const lastAt = stamps[kind] ?? null;
    next[kind] = {
      lastAt,
      cooldownMs: lastAt ? Math.max(0, COLLECT_COOLDOWN_MS - (now.getTime() - Date.parse(lastAt))) : 0,
    };
  }
  return next;
}

export async function collectYard(userId: string, kind: CollectKind = "dirt") {
  if (!isCollectKind(kind)) throw new Error("알 수 없는 수거입니다.");
  const yard = await ensureYard(userId);
  const now = new Date();
  const waitMs = collectCooldownLeftMs(yard, kind, now);
  if (waitMs > 0) {
    throw new Error(`재료는 획득 후 1분이 지나야 다시 모을 수 있습니다. ${Math.ceil(waitMs / 1000)}초 남았습니다.`);
  }
  const machines = await ensureMachines(yard);
  const idle = await settleIdle(yard, now, machines, await loadGear(yard.id));
  const caps = idle.caps;

  if (kind === "gold" || kind === "diamond") {
    const plantBuilt = kind === "gold" ? yard.goldPlantBuilt : yard.diamondPlantBuilt;
    if (!plantBuilt) {
      throw new Error(kind === "gold" ? "골드 생산소를 먼저 지으세요." : "다이아 생산소를 먼저 지으세요.");
    }
    const bank = liveBank(
      kind === "gold" ? yard.idleGold : yard.idleDiamonds,
      unskew(kind === "gold" ? yard.lastGoldAt : yard.lastDiamondAt, now) ?? now,
      kind === "gold" ? idle.goldRate : idle.diamondRate,
      kind === "gold" ? idle.goldPile : idle.diamondPile,
      false,
      now,
    );
    if (bank <= 0) {
      return {
        collected: 0,
        rewards: cost(),
        leftover: 0,
        full: false,
        label: kind === "gold" ? "아직 쌓인 골드가 적습니다." : "아직 쌓인 다이아가 없습니다.",
        state: await getYardState(userId),
      };
    }
    await prisma.yard.update({
      where: { id: yard.id },
      data:
        kind === "gold"
          ? {
              gold: yard.gold + bank,
              idleGold: 0,
              lastGoldAt: now,
              lastCollectedAt: now,
              collectAt: nextCollectAt(yard, kind, now),
              collectCount: { increment: 1 },
            }
          : {
              diamonds: yard.diamonds + bank,
              idleDiamonds: 0,
              lastDiamondAt: now,
              lastCollectedAt: now,
              collectAt: nextCollectAt(yard, kind, now),
              collectCount: { increment: 1 },
            },
    });
    if (kind === "gold") await bumpMissionProgress(yard.id, { gold: bank });
    return {
      collected: bank,
      rewards: cost(),
      leftover: 0,
      full: false,
      label: kind === "gold" ? `골드 ${bank}` : `다이아 ${bank}`,
      state: await getYardState(userId),
    };
  }

  const source =
    kind === "gravel"
      ? {
          material: "gravel" as const,
          held: yard.gravel,
          cap: caps.gravel,
          fullLabel: "골재 창고가 가득 찼습니다.",
          bank: liveBank(
            yard.idleGravel,
            unskew(yard.lastGravelAt, now) ?? now,
            idle.gravelRate,
            idle.gravelPile,
            idle.gravelRate <= 0 || yard.gravel >= caps.gravel,
            now,
          ),
          open: workstationPlacement("gravel", yard.unlockedRegions).visible,
          closed: "정비 마당을 먼저 여세요.",
          empty: workstationUnlocked("gravel", machines.map((machine) => machine.brandId))
            ? "아직 쌓인 골재가 적습니다."
            : `${workstationMachineName("gravel")}를 해금하면 골재 작업장이 가동됩니다.`,
          field: "gravel" as const,
          bankField: "idleGravel" as const,
          timeField: "lastGravelAt" as const,
        }
      : kind === "steel"
        ? {
            material: "steel" as const,
            held: yard.steel,
            cap: caps.steel,
            fullLabel: "철근 창고가 가득 찼습니다.",
            bank: liveBank(
              yard.idleSteel,
              unskew(yard.lastSteelAt, now) ?? now,
              idle.steelRate,
              idle.steelPile,
              idle.steelRate <= 0 || yard.steel >= caps.steel,
              now,
            ),
          open: workstationPlacement("steel", yard.unlockedRegions).visible,
          closed: "브랜드 마당을 먼저 여세요.",
            empty: workstationUnlocked("steel", machines.map((machine) => machine.brandId))
            ? "아직 쌓인 철근이 적습니다."
            : `${workstationMachineName("steel")}를 해금하면 철재 작업장이 가동됩니다.`,
            field: "steel" as const,
            bankField: "idleSteel" as const,
            timeField: "lastSteelAt" as const,
          }
        : {
              material: "dirt" as const,
              held: yard.materials,
              cap: caps.dirt,
              fullLabel: "흙 창고가 가득 찼습니다.",
              bank: liveBank(
                yard.idleBank,
                unskew(yard.lastIdleAt, now) ?? now,
                idle.dirtRate,
                idle.pileCap,
                yard.materials >= caps.dirt,
                now,
              ),
              open: true,
              closed: "",
              empty: "아직 쌓인 흙이 적습니다.",
              field: "materials" as const,
              bankField: "idleBank" as const,
              timeField: "lastIdleAt" as const,
            };

  if (!source.open) throw new Error(source.closed);
  const room = Math.max(0, source.cap - source.held);
  const take = Math.min(source.bank, room);
  if (take <= 0) {
    return {
      collected: 0,
      rewards: cost(),
      leftover: source.bank,
      full: source.held >= source.cap,
      label: source.held >= source.cap ? source.fullLabel : source.empty,
      state: await getYardState(userId),
    };
  }

  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      [source.field]: source.held + take,
      [source.bankField]: source.bank - take,
      [source.timeField]: now,
      lastCollectedAt: now,
      collectAt: nextCollectAt(yard, kind, now),
      collectCount: { increment: 1 },
    },
  });
  await bumpMissionProgress(yard.id, { resources: take });
  const rewards =
    source.material === "gravel"
      ? cost(0, take, 0)
      : source.material === "steel"
        ? cost(0, 0, take)
        : cost(take, 0, 0);
  return {
    collected: take,
    rewards,
    leftover: source.bank - take,
    full: source.held + take >= source.cap,
    label: formatCost(rewards),
    state: await getYardState(userId),
  };
}

/** @deprecated collectYard 사용 */
export async function collectIdle(userId: string) {
  return collectYard(userId, "dirt");
}

async function grantCafeGear(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  yardId: string,
  gearId: GearId,
  grade: GearGrade,
) {
  const stock = await tx.gearStock.findUnique({
    where: { yardId_gearId_grade: { yardId, gearId, grade } },
  });
  if (!stock || stock.level <= 0) {
    await tx.gearStock.upsert({
      where: { yardId_gearId_grade: { yardId, gearId, grade } },
      create: { yardId, gearId, grade, level: 1, copies: 0 },
      update: { level: 1, copies: 0 },
    });
    return;
  }
  await tx.gearStock.update({
    where: { id: stock.id },
    data: { copies: stock.copies + 1 },
  });
}

/** 카페 선물상자는 서버가 추첨하고 저장한다. 1시간 쿨다운. */
export async function claimCafeGift(userId: string, confirmOverflow = false) {
  const yard = await ensureYard(userId);
  const now = new Date();
  if (!yard.cafeBuilt) {
    throw new Error("YK갤러리 Cafe를 먼저 지으세요.");
  }
  const machines = await ensureMachines(yard);
  const idle = await settleIdle(yard, now, machines, await loadGear(yard.id));
  const status = cafeGiftStatus(yard, now);
  if (!status.ready) {
    throw new Error("다음 선물상자는 1시간 뒤에 받을 수 있습니다.");
  }

  const storage = cafeGiftStorage(yard, idle.caps);
  if (!confirmOverflow) {
    const staminaBefore = regenMeter(yard.stamina, unskew(yard.staminaAt, now) ?? now, STAMINA_MAX, STAMINA_REGEN_MS, now);
    if (cafeOverflowRisk(yard, storage, staminaBefore.value)) {
      return { needsConfirm: true, reward: null, empty: false, state: await getYardState(userId) };
    }
  }
  const drop = rollCafeGift(yard.cafeLevel, cafeRandom, storage);
  const cutoff = new Date(now.getTime() - CAFE_GIFT_COOLDOWN_MS);

  const granted = await prisma.$transaction(async (tx) => {
    const locked = await tx.yard.updateMany({
      where: {
        id: yard.id,
        cafeBuilt: true,
        OR: [{ lastCafeGiftAt: null }, { lastCafeGiftAt: { lte: cutoff } }],
      },
      data: { lastCafeGiftAt: now },
    });
    if (locked.count === 0) {
      throw new Error("다음 선물상자는 1시간 뒤에 받을 수 있습니다.");
    }

    const fresh = await tx.yard.findUniqueOrThrow({ where: { id: yard.id } });
    const dirt = addCapped(fresh.materials, drop.dirt, idle.caps.dirt);
    const gravel = addCapped(fresh.gravel, drop.gravel, idle.caps.gravel);
    const steel = addCapped(fresh.steel, drop.steel, idle.caps.steel);
    const staminaNow = regenMeter(
      fresh.stamina,
      unskew(fresh.staminaAt, now) ?? now,
      STAMINA_MAX,
      STAMINA_REGEN_MS,
      now,
    );
    const staminaNext = Math.min(STAMINA_MAX, staminaNow.value + drop.stamina);
    const staminaAdded = staminaNext - staminaNow.value;

    await tx.yard.update({
      where: { id: yard.id },
      data: {
        materials: dirt.next,
        gravel: gravel.next,
        steel: steel.next,
        gold: fresh.gold + drop.gold,
        diamonds: fresh.diamonds + drop.diamonds,
        stamina: staminaNext,
        staminaAt: staminaNext >= STAMINA_MAX ? now : staminaNow.at,
      },
    });

    if (drop.gear) {
      await grantCafeGear(tx, yard.id, drop.gear.gearId, drop.gear.grade);
    }

    return decorateCafeGrant(drop, {
      dirt: dirt.added,
      gravel: gravel.added,
      steel: steel.added,
      gold: drop.gold,
      diamonds: drop.diamonds,
      stamina: staminaAdded,
      leftoverDirt: Math.max(0, drop.dirt - dirt.added),
      leftoverGravel: Math.max(0, drop.gravel - gravel.added),
      leftoverSteel: Math.max(0, drop.steel - steel.added),
      leftoverStamina: Math.max(0, drop.stamina - staminaAdded),
    });
  });

  await bumpMissionProgress(yard.id, {
    resources: granted.dirt + granted.gravel + granted.steel,
    gold: granted.gold,
  });

  return {
    needsConfirm: false,
    reward: granted,
    empty: !cafeGiftHasLoot(granted),
    state: await getYardState(userId),
  };
}

export async function actTruck(userId: string, action: string) {
  if (action !== "fill" && action !== "refresh" && action !== "claim") {
    throw new Error("알 수 없는 트럭 요청입니다.");
  }
  const yard = await ensureYard(userId);
  if (!truckUnlocked(yard)) throw new Error("정비소 2레벨부터 주문 트럭이 옵니다.");
  const now = new Date();
  const phase = yard.truckPhase === "away" || yard.truckPhase === "ready" ? yard.truckPhase : "order";

  if (action === "claim") {
    if (phase !== "ready") throw new Error("트럭이 아직 돌아오지 않았습니다.");
    const gold = Math.max(0, yard.truckRewardGold);
    const diamonds = Math.max(0, yard.truckRewardDiamonds);
    if (gold <= 0 && diamonds <= 0) throw new Error("받을 보상이 없습니다.");
    await prisma.yard.update({
      where: { id: yard.id },
      data: {
        gold: yard.gold + gold,
        diamonds: yard.diamonds + diamonds,
        ...nextTruckOrderPatch(truckRollYard(yard)),
      },
    });
    await bumpMissionProgress(yard.id, { gold });
    return getYardState(userId);
  }

  if (phase !== "order") {
    throw new Error(phase === "away" ? "트럭이 돌아와야 다시 실을 수 있습니다." : "돌아온 보상부터 받으세요.");
  }

  if (action === "refresh") {
    const refreshCost = truckRefreshCost(truckRefreshCountOf(yard));
    if (refreshCost > 0 && yard.gold < refreshCost) throw new Error("골드가 부족합니다.");
    await prisma.yard.update({
      where: { id: yard.id },
      data: {
        gold: yard.gold - refreshCost,
        ...refreshTruckOrderPatch(truckRollYard(yard), truckOrderNoteOf(yard)),
      },
    });
    return getYardState(userId);
  }

  const want = truckWant(yard);
  if (want.dirt + want.gravel + want.steel <= 0) throw new Error("트럭 주문이 아직 없습니다.");
  const stock = { dirt: yard.materials, gravel: yard.gravel, steel: yard.steel };
  const lack = lackMessage(stock, want);
  if (lack) throw new Error(lack);
  const grade = truckGradeOf(yard);
  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      materials: yard.materials - want.dirt,
      gravel: yard.gravel - want.gravel,
      steel: yard.steel - want.steel,
      truckPhase: "away",
      truckTrip: "deliver",
      truckGrade: grade,
      truckRefreshCount: 0,
      truckReturnAt: truckReturnAt(now, grade),
    },
  });
  return getYardState(userId);
}

function truckOrderNoteOf(yard: Yard) {
  return truckOrderNote({
    grade: truckGradeOf(yard),
    want: truckWant(yard),
    rewardGold: yard.truckRewardGold,
    rewardDiamonds: yard.truckRewardDiamonds,
  });
}

function truckRollYard(yard: Yard) {
  return {
    officeLevel: yard.officeLevel,
    unlockedRegions: yard.unlockedRegions,
    truckRefreshCount: yard.truckRefreshCount,
    caps: materialWarehouseCaps(warehouseCapInput(yard)),
  };
}

export async function startJob(userId: string, jobId: string, stage = 1) {
  if (!isJobId(jobId)) throw new Error("아직 열리지 않은 현장입니다.");
  if (!Number.isInteger(stage) || stage < 1 || stage > JOB_STAGE_MAX) {
    throw new Error("알 수 없는 스테이지입니다.");
  }
  const yard = await ensureYard(userId);
  const job = JOBS[jobId as JobId];
  const progressRows = await prisma.jobProgress.findMany({ where: { yardId: yard.id } });
  const bests = await prisma.jobBest.findMany({ where: { yardId: yard.id } });
  const clearedStageByJob = new Map(progressRows.map((row) => [row.jobId, row.clearedStage]));
  const bestByJob = new Map(bests.map((row) => [row.jobId, row.bestMs]));
  const clearedOf = (id: JobId) =>
    resolvedClearedStage(clearedStageByJob.get(id) ?? 0, (bestByJob.get(id) ?? 0) > 0);
  const machinesForUnlock = await ensureMachines(yard);
  const parkedIds = parkedBrandIds(
    machinesForUnlock.map((item) => item.brandId),
    yard.parkingLevel,
  );
  const unlockState = {
    parkedBrandIds: parkedIds,
    officeLevel: yard.officeLevel,
    clearedStageOf: clearedOf,
  };
  if (!jobUnlockOpen(jobId as JobId, unlockState)) {
    throw new Error(jobLockLabel(jobId as JobId, unlockState) || "아직 열리지 않은 현장입니다.");
  }
  const progress = progressRows.find((row) => row.jobId === jobId) ?? null;
  const best = bests.find((row) => row.jobId === jobId) ?? null;
  const clearedStage = resolvedClearedStage(progress?.clearedStage ?? 0, Boolean(best && best.bestMs > 0));
  const playStage = jobStageOf(stage);
  const stageCap = jobStageCap(yard.officeLevel);
  if (playStage > stageCap) {
    throw new Error(`사무소 Lv.${jobOfficeNeed(playStage)}이 필요합니다.`);
  }
  if (!jobStageUnlocked(playStage, clearedStage, stageCap)) {
    throw new Error("이전 스테이지를 먼저 클리어하세요.");
  }
  const now = new Date();
  await spendStamina(yard, STAMINA_JOB_COST, now);
  const machines = machinesForUnlock;
  const gearItems = await loadGear(yard.id);
  const dispatch = jobDispatch(jobId, parkedIds);
  const machine = machineForBrand(machines, dispatch.dispatchedBrandId);
  const run = await prisma.jobRun.create({
    data: { yardId: yard.id, jobId, stage: playStage },
  });
  return {
    sessionId: run.id,
    startedAt: run.startedAt.toISOString(),
    job,
    dispatch,
    stage: playStage,
    jobLevel: jobLevelOf(progress?.level ?? 1),
    jobXp: Math.max(0, progress?.xp ?? 0),
    jobXpNeed: jobXpNeed(progress?.level ?? 1),
    power: jobPower(powerInput(yard, machine, bonusFromCollection(gearItems))),
    excavatorLevel: yard.excavatorLevel,
    hangarLevel: yard.hangarBuilt ? yard.hangarLevel : 1,
    hangarBuilt: yard.hangarBuilt,
  };
}

export async function finishJob(
  userId: string,
  sessionId: string,
  loads: number,
  clearedMs: number,
  perfects = 0,
  goods = 0,
  successes?: number,
  misses?: number,
) {
  const yard = await ensureYard(userId);
  const run = await prisma.jobRun.findUnique({ where: { id: sessionId } });
  if (!run || run.yardId !== yard.id) throw new Error("현장 기록을 찾을 수 없습니다.");
  if (run.finishedAt) {
    return { alreadyFinished: true, reward: run.reward, state: await getYardState(userId) };
  }
  if (!isJobId(run.jobId)) throw new Error("알 수 없는 현장입니다.");
  const job = JOBS[run.jobId as JobId];

  const machines = await ensureMachines(yard);
  const parkedIds = parkedBrandIds(
    machines.map((item) => item.brandId),
    yard.parkingLevel,
  );
  const progressRows = await prisma.jobProgress.findMany({ where: { yardId: yard.id } });
  const bestsForUnlock = await prisma.jobBest.findMany({ where: { yardId: yard.id } });
  const clearedStageByJob = new Map(progressRows.map((row) => [row.jobId, row.clearedStage]));
  const bestByJobForUnlock = new Map(bestsForUnlock.map((row) => [row.jobId, row.bestMs]));
  const unlockState = {
    parkedBrandIds: parkedIds,
    officeLevel: yard.officeLevel,
    clearedStageOf: (id: JobId) =>
      resolvedClearedStage(clearedStageByJob.get(id) ?? 0, (bestByJobForUnlock.get(id) ?? 0) > 0),
  };
  if (!jobUnlockOpen(run.jobId as JobId, unlockState)) {
    throw new Error(jobLockLabel(run.jobId as JobId, unlockState) || "아직 열리지 않은 현장입니다.");
  }
  const gearItems = await loadGear(yard.id);
  const dispatch = jobDispatch(run.jobId as JobId, parkedIds);
  const machine = machineForBrand(machines, dispatch.dispatchedBrandId);
  const power = jobPower(powerInput(yard, machine, bonusFromCollection(gearItems)));
  const jobId = run.jobId as JobId;
  const loadCap =
    job.mode === "runner"
      ? 47
      : job.mode === "puzzle"
        ? 16
        : job.mode === "pave"
          ? 40
          : job.mode === "scoop"
            ? 6
            : job.mode === "haul"
              ? 28
              : job.mode === "compact"
                ? 24
                : job.mode === "crush"
                  ? 26
                  : job.mode === "mill"
                    ? 10
                    : 40;
  const safeLoads = Math.max(0, Math.min(loadCap, Math.floor(loads)));
  const rawMs = Math.max(0, Math.floor(clearedMs));
  const safeMs = Math.max(1000, Math.min(180000, rawMs));
  const stage = jobStageOf(run.stage ?? 1);
  const scoopKg =
    job.mode === "scoop"
      ? Math.max(0, Math.min(scoopStageSpec(stage).count * 500, Math.floor(perfects)))
      : 0;
  const safePerfects =
    job.mode === "scoop"
      ? scoopKg
      : Math.max(0, Math.min(Math.max(safeLoads, 1), Math.floor(perfects)));
  const safeGoods = Math.max(0, Math.floor(goods));
  const tooFast = rawMs < job.minClearMs;
  const finishedRound =
    job.mode === "scoop"
      ? safeLoads >= 1 || rawMs >= scoopStageSpec(stage).limitMs - 1000
      : rawMs >= job.minClearMs;
  const stageClear =
    finishedRound &&
    !tooFast &&
    jobStageCleared(
      run.jobId as JobId,
      stage,
      safeLoads,
      job.mode === "scoop" ? scoopKg : Math.max(0, Math.floor(perfects)),
      successes ?? safeLoads,
    );
  const success = stageClear;
  const progress = await prisma.jobProgress.findUnique({
    where: { yardId_jobId: { yardId: yard.id, jobId: run.jobId } },
  });
  const jobLevel = jobLevelOf(progress?.level ?? 1);
  const jobXp = Math.max(0, progress?.xp ?? 0);
  const xpCounts = jobXpFromAttempts(
    run.jobId as JobId,
    successes ?? safeLoads,
    misses ?? 0,
  );
  const xpBonusPct = jobXpBonusPct(gearItems, job.brandId);
  const xpBase = xpCounts.base;
  const xpBonus = Math.max(0, Math.round(xpBase * xpBonusPct));
  const xpGained = xpBase + xpBonus;
  const nextProgress = applyJobXp(jobLevel, jobXp, xpGained);
  const rewardInput = { rewardBase: power.rewardBase, loadSize: power.loadSize, level: jobLevel };
  const outcome = { success, score: safePerfects, clearedMs: safeMs };
  const reward = jobMaterialReward(jobId, stage, rewardInput, outcome);
  const prevClearedNow = resolvedClearedStage(
    progress?.clearedStage ?? 0,
    Boolean(
      (
        await prisma.jobBest.findUnique({
          where: { yardId_jobId: { yardId: yard.id, jobId: run.jobId } },
        })
      )?.bestMs,
    ),
  );
  const gearBonus = bonusFromCollection(gearItems);
  let bestSell = 0;
  if (jobId === "gold-vein" && success) {
    const rows = await prisma.jobProgress.findMany({ where: { yardId: yard.id } });
    const levels = new Map(rows.map((row) => [row.jobId, row.level]));
    bestSell = bestMaterialSellValue(stage, jobRewardInputs(yard, machines, gearBonus, (id) => levels.get(id) ?? 1));
  }
  const diamondRoll = cafeRandom();
  const premium = { gold: jobId === "gold-vein" ? goldJobReward(bestSell, stage, outcome) : 0, diamonds: 0 };
  const wanted = jobMaterialAmounts(jobId, reward, success);
  const caps = materialWarehouseCaps(warehouseCapInput(yard, gearBonus.storage));
  const dirt = addCapped(yard.materials, wanted.dirt, caps.dirt);
  const gravel = addCapped(yard.gravel, wanted.gravel, caps.gravel);
  const steel = addCapped(yard.steel, wanted.steel, caps.steel);
  const added = cost(dirt.added, gravel.added, steel.added);
  const coreWanted = jobMaterialAmounts(jobId, jobCoreReward(jobId, rewardInput, outcome, reward), success);
  const rewardBonus = cost(
    Math.max(0, added.dirt - Math.min(added.dirt, coreWanted.dirt)),
    Math.max(0, added.gravel - Math.min(added.gravel, coreWanted.gravel)),
    Math.max(0, added.steel - Math.min(added.steel, coreWanted.steel)),
  );

  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM yk_base."Yard" WHERE id = ${yard.id} FOR UPDATE`;
    const latestProgress = await tx.jobProgress.findUnique({
      where: { yardId_jobId: { yardId: yard.id, jobId: run.jobId } },
      select: { clearedStage: true },
    });
    if (jobId === "diamond-cut") {
      premium.diamonds = diamondJobReward(
        stage,
        success,
        Math.max(prevClearedNow, latestProgress?.clearedStage ?? 0),
        diamondRoll,
      );
    }
    await tx.jobRun.update({
      where: { id: run.id },
      data: {
        finishedAt: new Date(),
        clearedMs: safeMs,
        loads: safeLoads,
        perfects: safePerfects,
        goods: safeGoods,
        reward,
      },
    });
    await tx.yard.update({
      where: { id: yard.id },
      data: {
        materials: dirt.next,
        gravel: gravel.next,
        steel: steel.next,
        gold: premium.gold > 0 ? { increment: premium.gold } : undefined,
        diamonds: premium.diamonds > 0 ? { increment: premium.diamonds } : undefined,
        jobClearCount: success ? { increment: 1 } : undefined,
      },
    });
    if (success) {
      const best = await tx.jobBest.findUnique({
        where: { yardId_jobId: { yardId: yard.id, jobId: run.jobId } },
      });
      if (!best || safeMs < best.bestMs) {
        await tx.jobBest.upsert({
          where: { yardId_jobId: { yardId: yard.id, jobId: run.jobId } },
          create: { yardId: yard.id, jobId: run.jobId, bestMs: safeMs },
          update: { bestMs: safeMs },
        });
      }
    }
    const prevBest = await tx.jobBest.findUnique({
      where: { yardId_jobId: { yardId: yard.id, jobId: run.jobId } },
    });
    const prevCleared = resolvedClearedStage(
      Math.max(progress?.clearedStage ?? 0, latestProgress?.clearedStage ?? 0),
      Boolean(prevBest),
    );
    const nextCleared = stageClear ? Math.max(prevCleared, stage) : prevCleared;
    if (xpGained > 0 || nextCleared !== (progress?.clearedStage ?? 0)) {
      await tx.jobProgress.upsert({
        where: { yardId_jobId: { yardId: yard.id, jobId: run.jobId } },
        create: {
          yardId: yard.id,
          jobId: run.jobId,
          level: nextProgress.level,
          xp: nextProgress.xp,
          clearedStage: nextCleared,
        },
        update: {
          ...(xpGained > 0 ? { level: nextProgress.level, xp: nextProgress.xp } : {}),
          clearedStage: nextCleared,
        },
      });
    }
  });

  await bumpMissionProgress(yard.id, {
    resources: added.dirt + added.gravel + added.steel,
  });

  return {
    alreadyFinished: false,
    success,
    reward: added.dirt + added.gravel + added.steel + premium.gold + premium.diamonds,
    rewards: added,
    rewardBonus,
    rewardLabel: formatCost(added),
    goldGained: premium.gold,
    diamondGained: premium.diamonds,
    capped:
      yard.materials + wanted.dirt > caps.dirt ||
      yard.gravel + wanted.gravel > caps.gravel ||
      yard.steel + wanted.steel > caps.steel,
    clearedMs: safeMs,
    rivalMs: job.rivalMs,
    rivalName: job.rivalName,
    beatRival: success && safeMs <= job.rivalMs,
    perfects: safePerfects,
    goods: safeGoods,
    xpGained,
    xpBase,
    xpBonus,
    xpSuccesses: xpCounts.successes,
    xpFails: xpCounts.fails,
    jobLevel: nextProgress.level,
    jobXp: nextProgress.xp,
    jobXpNeed: nextProgress.xpNeed,
    leveledUp: nextProgress.level > jobLevel,
    state: await getYardState(userId),
  };
}

export async function upgradeJob(_userId: string, jobIdRaw: string) {
  if (!isJobId(jobIdRaw)) throw new Error("알 수 없는 현장입니다.");
  throw new Error("자원수집 레벨은 현장을 플레이하면 오릅니다.");
}

function boxField(boxId: GearBoxId) {
  return boxId === "premium" ? "premiumGearBoxes" : "gearBoxes";
}

async function pullGearBox(yardId: string, boxId: GearBoxId): Promise<GearPull> {
  const pull = rollGearBox(boxId);
  const before = await prisma.gearStock.findUnique({
    where: {
      yardId_gearId_grade: { yardId, gearId: pull.gearId, grade: pull.grade },
    },
  });
  await addGearCopies(yardId, pull.gearId, 1, pull.grade);
  await bumpMissionProgress(yardId, { gacha: 1 });
  const after = await prisma.gearStock.findUnique({
    where: {
      yardId_gearId_grade: { yardId, gearId: pull.gearId, grade: pull.grade },
    },
  });
  return {
    gearId: pull.gearId,
    grade: pull.grade,
    name: gearDisplayName(pull.gearId, pull.grade),
    gradeName: GEAR_GRADE_META[pull.grade].name,
    gradeColor: GEAR_GRADE_META[pull.grade].color,
    image: gearImage(pull.gearId, pull.grade),
    duplicate: Boolean(before && before.level > 0),
    copies: after?.copies ?? 0,
    level: after?.level ?? 1,
  };
}

export async function buyGearBox(userId: string, boxIdRaw: string, packRaw: string) {
  if (!isGearBoxId(boxIdRaw)) throw new Error("상점에 없는 부품상자입니다.");
  const pack = packRaw || "one";
  if (!isGearBoxPack(pack)) throw new Error("1개 또는 10+1개 구매를 선택하세요.");
  const yard = await ensureYard(userId);
  const box = GEAR_BOXES[boxIdRaw];
  const price = gearBoxPrice(boxIdRaw, pack);
  const count = gearBoxPullCount(pack);
  if (box.payWith === "diamond") {
    if (yard.diamonds < price) throw new Error("다이아가 부족합니다. 최후의 현장을 마치면 들어옵니다.");
  } else if (yard.gold < price) {
    throw new Error("골드가 부족합니다.");
  }
  await prisma.yard.update({
    where: { id: yard.id },
    data: box.payWith === "diamond" ? { diamonds: yard.diamonds - price } : { gold: yard.gold - price },
  });
  const lastPulls: GearPull[] = [];
  for (let index = 0; index < count; index += 1) {
    lastPulls.push(await pullGearBox(yard.id, boxIdRaw));
  }
  return {
    ...(await getYardState(userId)),
    lastPull: lastPulls[lastPulls.length - 1],
    lastPulls,
  };
}

export async function openGearBox(userId: string, boxIdRaw: string) {
  if (!isGearBoxId(boxIdRaw)) throw new Error("열 수 없는 부품상자입니다.");
  const yard = await ensureYard(userId);
  const field = boxField(boxIdRaw);
  if (yard[field] <= 0) throw new Error("보유한 부품상자가 없습니다. 보상으로 받은 상자가 있으면 여기서 열 수 있습니다.");
  await prisma.yard.update({
    where: { id: yard.id },
    data: { [field]: yard[field] - 1 },
  });
  const lastPull = await pullGearBox(yard.id, boxIdRaw);
  return {
    ...(await getYardState(userId)),
    lastPull,
    lastPulls: [lastPull],
  };
}

export async function tradeMaterial(
  userId: string,
  sideRaw: string,
  materialRaw: string,
  amountRaw: unknown,
) {
  if (!isTradeSide(sideRaw)) throw new Error("판매 또는 구매를 선택하세요.");
  if (!isMaterialId(materialRaw)) throw new Error("거래할 수 없는 재료입니다.");
  const amount = parseTradeAmount(amountRaw);
  if (!amount) throw new Error("거래 수량을 선택하세요.");
  const side: TradeSide = sideRaw;
  const offer = tradeOffer(materialRaw);
  if (!offer) throw new Error("거래할 수 없는 재료입니다.");
  const goldAmount = tradeGold(side, offer, amount);
  const yard = await ensureYard(userId);
  if (!yard.exchangeBuilt) throw new Error("교환소를 지은 뒤 거래할 수 있습니다.");
  const unlocked = unlockedList(yard);
  if (offer.unlock === "workshop" && !unlocked.includes("workshop")) {
    throw new Error("정비 마당을 먼저 여세요.");
  }
  if (offer.unlock === "hangar" && !unlocked.includes("hangar")) {
    throw new Error("브랜드 마당을 먼저 여세요.");
  }

  const field = offer.material === "dirt" ? "materials" : offer.material;
  const held = offer.material === "dirt" ? yard.materials : offer.material === "gravel" ? yard.gravel : yard.steel;
  const cap = materialWarehouseCap(
    warehouseCapInput(yard, bonusFromCollection(await loadGear(yard.id)).storage),
    offer.material,
  );

  if (side === "sell") {
    if (held < amount) throw new Error(`${offer.name}이 부족합니다.`);
    if (goldAmount < 1) throw new Error("판매 수량이 너무 적어 골드가 나오지 않습니다.");
    await prisma.yard.update({
      where: { id: yard.id },
      data: {
        [field]: held - amount,
        gold: yard.gold + goldAmount,
      },
    });
    await bumpMissionProgress(yard.id, { gold: goldAmount });
    return getYardState(userId);
  }

  if (goldAmount < 1) throw new Error("구매 수량을 선택하세요.");
  if (yard.gold < goldAmount) throw new Error("골드가 부족합니다.");
  if (held + amount > cap) {
    throw new Error(
      offer.material === "gravel"
        ? "골재 창고가 가득 찼습니다."
        : offer.material === "steel"
          ? "철근 창고가 가득 찼습니다."
          : "흙 창고가 가득 찼습니다.",
    );
  }
  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      [field]: held + amount,
      gold: yard.gold - goldAmount,
    },
  });
  return getYardState(userId);
}

function yardMaterialField(material: "dirt" | "gravel" | "steel") {
  return material === "dirt" ? "materials" : material;
}

function yardMaterialHeld(
  yard: { materials: number; gravel: number; steel: number },
  material: "dirt" | "gravel" | "steel",
) {
  if (material === "dirt") return yard.materials;
  if (material === "gravel") return yard.gravel;
  return yard.steel;
}

function warehouseFullMessage(material: "dirt" | "gravel" | "steel") {
  if (material === "gravel") return "골재 창고가 가득 찼습니다.";
  if (material === "steel") return "철근 창고가 가득 찼습니다.";
  return "흙 창고가 가득 찼습니다.";
}

function assertTradeUnlock(
  offer: { unlock: "always" | "workshop" | "hangar" },
  unlocked: string[],
) {
  if (offer.unlock === "workshop" && !unlocked.includes("workshop")) {
    throw new Error("정비 마당을 먼저 여세요.");
  }
  if (offer.unlock === "hangar" && !unlocked.includes("hangar")) {
    throw new Error("브랜드 마당을 먼저 여세요.");
  }
}

/** 클라이언트가 보낸 수량만 받고, 받을 재료 수량은 서버가 판매·구매 스프레드로 계산한다. */
export async function exchangeMaterials(
  userId: string,
  fromRaw: string,
  toRaw: string,
  amountRaw: unknown,
) {
  if (!isMaterialId(fromRaw) || !isMaterialId(toRaw)) {
    throw new Error("교환할 수 없는 재료입니다.");
  }
  if (fromRaw === toRaw) throw new Error("서로 다른 재료를 선택하세요.");
  const amount = parseTradeAmount(amountRaw);
  if (!amount) throw new Error("교환 수량을 선택하세요.");
  const fromOffer = tradeOffer(fromRaw);
  const toOffer = tradeOffer(toRaw);
  if (!fromOffer || !toOffer) throw new Error("교환할 수 없는 재료입니다.");

  const receiveAmount = exchangeReceiveAmount(fromOffer, toOffer, amount);
  if (receiveAmount < 1) throw new Error("교환 수량이 너무 적어 받을 재료가 없습니다.");

  const yard = await ensureYard(userId);
  if (!yard.exchangeBuilt) throw new Error("교환소를 지은 뒤 거래할 수 있습니다.");
  const unlocked = unlockedList(yard);
  assertTradeUnlock(fromOffer, unlocked);
  assertTradeUnlock(toOffer, unlocked);

  const fromHeld = yardMaterialHeld(yard, fromOffer.material);
  const toHeld = yardMaterialHeld(yard, toOffer.material);
  if (fromHeld < amount) throw new Error(`${fromOffer.name}이 부족합니다.`);

  const gearStorage = bonusFromCollection(await loadGear(yard.id)).storage;
  const toCap = materialWarehouseCap(warehouseCapInput(yard, gearStorage), toOffer.material);
  if (toHeld + receiveAmount > toCap) throw new Error(warehouseFullMessage(toOffer.material));

  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      [yardMaterialField(fromOffer.material)]: fromHeld - amount,
      [yardMaterialField(toOffer.material)]: toHeld + receiveAmount,
    },
  });
  return getYardState(userId);
}

export async function upgradeGear(userId: string, gearId: string, gradeRaw = "normal") {
  if (!isGearId(gearId)) throw new Error("강화할 수 없는 부품입니다.");
  if (!isGearGrade(gradeRaw)) throw new Error("알 수 없는 부품 등급입니다.");
  const yard = await ensureYard(userId);
  const stock = await prisma.gearStock.findUnique({
    where: { yardId_gearId_grade: { yardId: yard.id, gearId, grade: gradeRaw } },
  });
  if (!stock || stock.level <= 0) throw new Error("먼저 부품상자에서 해당 등급을 수집하세요.");
  if (stock.level >= GEAR_MAX_LEVEL) throw new Error("이미 최대 레벨입니다.");
  const needCopies = gearUpgradeCopies(stock.level);
  const needGold = gearUpgradeGold(stock.level, gradeRaw);
  if (stock.copies < needCopies) {
    throw new Error(`같은 등급 중복이 ${needCopies}개 필요합니다. 부품상자를 더 여세요.`);
  }
  if (yard.gold < needGold) throw new Error("골드가 부족합니다. 교환소에서 자원을 팔아 골드를 모으세요.");
  await prisma.$transaction([
    prisma.yard.update({
      where: { id: yard.id },
      data: { gold: yard.gold - needGold },
    }),
    prisma.gearStock.update({
      where: { id: stock.id },
      data: {
        copies: stock.copies - needCopies,
        level: stock.level + 1,
      },
    }),
  ]);
  await bumpMissionProgress(yard.id, { gearUpgrade: 1 });
  return getYardState(userId);
}

function jobStagesOf(
  bestByJob: Map<string, number>,
  clearedStageByJob: Map<string, number>,
) {
  return Object.fromEntries(
    JOB_IDS.map((jobId) => [
      jobId,
      resolvedClearedStage(clearedStageByJob.get(jobId) ?? 0, (bestByJob.get(jobId) ?? 0) > 0),
    ]),
  );
}

function buildMissionContext(
  yard: Yard,
  machines: Machine[],
  gearItems: GearStockRow[],
  bestByJob: Map<string, number>,
  defenseWaves: number,
  levelByJob: Map<string, number>,
  clearedStageByJob: Map<string, number>,
): MissionEvalContext {
  const partsByBrand: MissionEvalContext["partsByBrand"] = {};
  for (const machine of machines) {
    partsByBrand[machine.brandId] = partsOf(machine, 1);
  }
  return {
    hangarBuilt: yard.hangarBuilt,
    hangarLevel: yard.hangarLevel,
    officeLevel: yard.officeLevel,
    warehouseBuilt: yard.warehouseBuilt,
    warehouseLevel: yard.warehouseLevel,
    gravelWarehouseBuilt: yard.gravelWarehouseBuilt,
    gravelWarehouseLevel: yard.gravelWarehouseLevel,
    steelWarehouseBuilt: yard.steelWarehouseBuilt,
    steelWarehouseLevel: yard.steelWarehouseLevel,
    workshopBuilt: yard.workshopBuilt,
    workshopLevel: yard.workshopLevel,
    goldPlantBuilt: yard.goldPlantBuilt,
    goldPlantLevel: yard.goldPlantLevel,
    diamondPlantBuilt: yard.diamondPlantBuilt,
    diamondPlantLevel: yard.diamondPlantLevel,
    exchangeBuilt: yard.exchangeBuilt,
    cafeBuilt: yard.cafeBuilt,
    cafeLevel: yard.cafeLevel,
    parkingBuilt: yard.parkingBuilt,
    parkingLevel: yard.parkingLevel,
    outerOpen: yard.unlockedRegions.includes("outer") || yard.unlockedRegions.includes("diamondYard"),
    defenseWaves,
    ownedBrandIds: machines.map((machine) => machine.brandId),
    partsByBrand,
    collectedGearCount: collectedGearCount(gearItems),
    clearedJobs: new Set(
      [...bestByJob.entries()].filter(([, ms]) => ms > 0).map(([jobId]) => jobId),
    ),
    jobLevels: Object.fromEntries(
      JOB_IDS.map((jobId) => [jobId, Math.max(1, levelByJob.get(jobId) ?? 1)]),
    ),
    jobStages: jobStagesOf(bestByJob, clearedStageByJob),
  };
}

function buildMissionRows(
  yard: Yard,
  machines: Machine[],
  gearItems: GearStockRow[],
  bestByJob: Map<string, number>,
  defenseWaves: number,
  levelByJob: Map<string, number>,
  clearedStageByJob: Map<string, number>,
) {
  const completed = new Set(yard.completedMissions ?? []);
  const ctx = buildMissionContext(
    yard,
    machines,
    gearItems,
    bestByJob,
    defenseWaves,
    levelByJob,
    clearedStageByJob,
  );
  const active = nextMission([...completed]);
  const rows = MISSIONS.map((mission) => {
    const done = completed.has(mission.id);
    const reqs = mission.requires.map((req) => ({
      label: requirementProgressLabel(req, ctx),
      met: requirementMet(req, ctx),
      jump: requirementJump(req),
    }));
    const locked = !done && active?.id !== mission.id;
    const ready = !done && !locked && reqs.every((req) => req.met);
    const nextJump: MissionJump | null = ready
      ? null
      : (reqs.find((req) => !req.met)?.jump ?? null);
    const unlockBrand = mission.unlockBrand
      ? BRAND_LINEUP.find((brand) => brand.id === mission.unlockBrand) ?? null
      : null;
    return {
      id: mission.id,
      title: mission.title,
      summary: mission.summary,
      completed: done,
      ready,
      active: active?.id === mission.id,
      locked,
      requirements: reqs,
      nextJump,
      gold: mission.gold,
      diamonds: 0,
      unlockBrand: unlockBrand
        ? {
            id: unlockBrand.id,
            brandKo: unlockBrand.brandKo,
            brandEn: unlockBrand.brandEn,
            category: unlockBrand.category,
          }
        : null,
    };
  });
  return [...rows.filter((row) => !row.completed), ...rows.filter((row) => row.completed)];
}

async function syncMissionCatalog(yard: Yard) {
  const migrated = migrateCompletedMissions(yard.completedMissions ?? []);
  if (!migrated) return yard;
  return prisma.yard.update({
    where: { id: yard.id },
    data: { completedMissions: migrated },
  });
}

/** 이미 보유한 중장비의 해금 미션은 건너뛰어 기존 라인업을 유지한다. */
async function syncHangarMissionProgress(yard: Yard, machines: Machine[]) {
  const owned = new Set(machines.map((machine) => machine.brandId));
  const completed = new Set(yard.completedMissions ?? []);
  let changed = false;
  for (const mission of MISSIONS) {
    if (completed.has(mission.id)) continue;
    if (mission.unlockBrand && owned.has(mission.unlockBrand)) {
      completed.add(mission.id);
      changed = true;
    }
  }
  if (!changed) return yard;
  const ordered = MISSIONS.map((mission) => mission.id).filter((id) => completed.has(id));
  return prisma.yard.update({
    where: { id: yard.id },
    data: { completedMissions: ordered },
  });
}

async function loadMissionEval(yard: Yard, machines: Machine[]) {
  const gearItems = await loadGear(yard.id);
  const bests = await prisma.jobBest.findMany({ where: { yardId: yard.id } });
  const bestByJob = new Map(bests.map((row) => [row.jobId, row.bestMs]));
  const progressRows = await prisma.jobProgress.findMany({ where: { yardId: yard.id } });
  const levelByJob = new Map(progressRows.map((row) => [row.jobId, row.level]));
  const clearedStageByJob = new Map(progressRows.map((row) => [row.jobId, row.clearedStage]));
  const defenseRuns = await prisma.defenseRun.findMany({
    where: { yardId: yard.id, finishedAt: { not: null } },
    select: { wavesCleared: true },
  });
  const defenseWaves = defenseRuns.reduce((best, run) => Math.max(best, run.wavesCleared), 0);
  return buildMissionContext(
    yard,
    machines,
    gearItems,
    bestByJob,
    defenseWaves,
    levelByJob,
    clearedStageByJob,
  );
}

export async function claimMission(userId: string, missionId: string) {
  if (isPeriodMissionId(missionId)) return claimPeriodMission(userId, missionId);
  if (!isMissionId(missionId)) throw new Error("알 수 없는 미션입니다.");
  let yard = await ensureYard(userId);
  let machines = await ensureMachines(yard);
  yard = await syncMissionCatalog(yard);
  yard = await syncHangarMissionProgress(yard, machines);
  yard = await syncMissionCatalog(yard);
  machines = await ensureMachines(yard);

  const completed = yard.completedMissions ?? [];
  if (completed.includes(missionId)) throw new Error("이미 완료한 미션입니다.");

  const active = nextMission(completed);
  if (!active || active.id !== missionId) {
    throw new Error("아직 진행할 수 없는 미션입니다.");
  }

  const ctx = await loadMissionEval(yard, machines);
  const unmet = active.requires.find((req) => !requirementMet(req, ctx));
  if (unmet) {
    throw new Error(`아직 조건이 부족합니다 · ${requirementLabel(unmet)}`);
  }
  if (active.unlockBrand && !machines.some((machine) => machine.brandId === active.unlockBrand)) {
    if (!hangarAllowsBrand(active.unlockBrand, yard.hangarBuilt, yard.hangarLevel)) {
      throw new Error(hangarNeedLabel(active.unlockBrand) || "격납고 레벨이 부족합니다.");
    }
    if (machines.length >= parkingSlots(yard.parkingLevel)) {
      throw new Error("주차 칸이 부족합니다.");
    }
  }

  const nextCompleted = [...completed, missionId as MissionId];
  await withLockedYard(yard.id, async (tx, locked) => {
    const current = locked.completedMissions ?? [];
    if (current.includes(missionId)) throw new Error("이미 완료한 미션입니다.");
    const lockedActive = nextMission(current);
    if (!lockedActive || lockedActive.id !== missionId) {
      throw new Error("아직 진행할 수 없는 미션입니다.");
    }
    await tx.yard.update({
      where: { id: locked.id },
      data: {
        completedMissions: [...current, missionId],
        gold: locked.gold + active.gold,
      },
    });
  });
  const refreshed = await ensureYard(userId);
  await ensureMachines({ ...refreshed, completedMissions: nextCompleted });
  return getYardState(userId);
}

export async function unlockMachine(userId: string, brandId: string) {
  const brand = BRAND_LINEUP.find((item) => item.id === brandId);
  if (!brand) throw new Error("알 수 없는 장비입니다.");
  if (brand.id === "yanmar") throw new Error("얀마는 처음부터 있습니다.");
  const yard = await ensureYard(userId);
  const machines = await loadMachines(yard.id);
  if (machines.some((machine) => machine.brandId === brand.id)) {
    throw new Error("이미 보유한 장비입니다.");
  }
  if (!hangarAllowsBrand(brand.id, yard.hangarBuilt, yard.hangarLevel)) {
    throw new Error(hangarNeedLabel(brand.id) || "격납고 레벨이 부족합니다.");
  }
  if (!missionBrandIds(yard).includes(brand.id)) {
    throw new Error("해금 미션을 먼저 완료하세요.");
  }
  if (machines.length >= parkingSlots(yard.parkingLevel)) {
    throw new Error("주차 칸이 부족합니다.");
  }
  await prisma.machine.create({
    data: {
      yardId: yard.id,
      brandId: brand.id,
      engine: 1,
      hydraulics: 1,
      attachment: 1,
      drive: 1,
    },
  });
  return getYardState(userId);
}

export async function claimPeriodMission(userId: string, missionId: string) {
  const def = periodMissionOf(missionId);
  if (!def) throw new Error("알 수 없는 미션입니다.");
  const yard = await ensureYard(userId);
  await withLockedYard(yard.id, async (tx, locked, board) => {
    const bucket = def.tab === "daily" ? board.daily : board.weekly;
    if (bucket.claimed.includes(def.id)) throw new Error("이미 수령한 미션입니다.");
    if (bucket[def.counter] < def.target) throw new Error("아직 미션을 채우지 못했습니다.");
    const nextBucket = { ...bucket, claimed: [...bucket.claimed, def.id] };
    const nextBoard =
      def.tab === "daily" ? { ...board, daily: nextBucket } : { ...board, weekly: nextBucket };
    await tx.yard.update({
      where: { id: locked.id },
      data: {
        missionBoard: missionBoardJson(nextBoard),
        gold: locked.gold + def.gold,
        diamonds: locked.diamonds + def.diamonds,
      },
    });
  });
  return getYardState(userId);
}

export async function claimRepeatGoal(userId: string, goalIdRaw: string) {
  if (!isRepeatGoalId(goalIdRaw)) throw new Error("알 수 없는 반복 목표입니다.");
  const yard = await ensureYard(userId);
  if (!repeatGoalsOpen(yard.completedMissions ?? [], MISSIONS.length)) {
    throw new Error("기지 미션을 모두 마친 뒤에 반복 목표가 열립니다.");
  }
  const runs = await prisma.defenseRun.findMany({
    where: { yardId: yard.id, finishedAt: { not: null } },
    select: { wavesCleared: true },
  });
  const waveSum = runs.reduce((sum, run) => sum + run.wavesCleared, 0);
  let boxes = 0;
  await withLockedYard(yard.id, async (tx, locked) => {
    if (!repeatGoalsOpen(locked.completedMissions ?? [], MISSIONS.length)) {
      throw new Error("기지 미션을 모두 마친 뒤에 반복 목표가 열립니다.");
    }
    const goals = buildRepeatGoals({
      collectCount: locked.collectCount,
      jobClearCount: locked.jobClearCount,
      defenseWaves: waveSum,
      collectClaimed: locked.repeatCollectClaimed,
      jobClaimed: locked.repeatJobClaimed,
      waveClaimed: locked.repeatWaveClaimed,
    });
    const goal = goals.find((item) => item.id === goalIdRaw);
    if (!goal) throw new Error("반복 목표를 찾을 수 없습니다.");
    if (!goal.ready) throw new Error("아직 반복 목표를 채우지 못했습니다.");
    boxes = goal.boxes;
    const field = claimedField(goal.id);
    await tx.yard.update({
      where: { id: locked.id },
      data: {
        gold: locked.gold + goal.gold,
        [field]: (locked[field] ?? 0) + 1,
      },
    });
  });
  if (boxes > 0) {
    await addGearBoxes(yard.id, boxes, "standard");
  }
  return getYardState(userId);
}
