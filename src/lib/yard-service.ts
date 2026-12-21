import type { Yard } from "@/src/generated/prisma/client";
import { prisma } from "./prisma";
import {
  BUILDING_IDS,
  JOB_IDS,
  JOBS,
  SALVAGE_COOLDOWN_MS,
  type BuildingId,
  type JobId,
  type YardPowerInput,
  buildCost,
  buildDurationMs,
  collectorCap,
  excavatorUpgradeCost,
  excavatorUpgradeDurationMs,
  gravelRatePerSec,
  idleRatePerSec,
  isJobId,
  jobPower,
  jobRewardAmounts,
  regionPileCap,
  salvageReward,
  steelRatePerSec,
  truckCap,
  truckRatePerSec,
  upgradeCost,
  upgradeDurationMs,
  upgradePreview,
  warehouseCap,
} from "./balance";
import { BRAND_LINEUP } from "./company";
import {
  LOTS,
  REGION_IDS,
  REGION_META,
  type LayoutSnapshot,
  type RegionId,
  cameraLimits,
  isRegionId,
  nextBuildTarget,
  nextUnlockableRegion,
  regionStatus,
  regionUnlockCost,
} from "./layout";
import {
  canAfford,
  cost,
  formatCost,
  isCollectKind,
  lackMessage,
  type CollectKind,
  type Cost,
} from "./materials";

const upgradeField = {
  office: "officeUpgradeAt",
  hangar: "hangarUpgradeAt",
  workshop: "workshopUpgradeAt",
  warehouse: "warehouseUpgradeAt",
} as const;

const levelField = {
  office: "officeLevel",
  hangar: "hangarLevel",
  workshop: "workshopLevel",
  warehouse: "warehouseLevel",
} as const;

const builtField = {
  office: "officeBuilt",
  hangar: "hangarBuilt",
  workshop: "workshopBuilt",
  warehouse: "warehouseBuilt",
} as const;

function powerInput(yard: Yard): YardPowerInput {
  return {
    officeLevel: yard.officeLevel,
    hangarLevel: yard.hangarLevel,
    workshopLevel: yard.workshopLevel,
    warehouseLevel: yard.warehouseLevel,
    excavatorLevel: yard.excavatorLevel,
    officeBuilt: yard.officeBuilt,
    hangarBuilt: yard.hangarBuilt,
    workshopBuilt: yard.workshopBuilt,
    warehouseBuilt: yard.warehouseBuilt,
  };
}

function layoutOf(yard: Yard): LayoutSnapshot {
  return {
    officeBuilt: yard.officeBuilt,
    hangarBuilt: yard.hangarBuilt,
    workshopBuilt: yard.workshopBuilt,
    warehouseBuilt: yard.warehouseBuilt,
    officeLevel: yard.officeLevel,
    hangarLevel: yard.hangarLevel,
    workshopLevel: yard.workshopLevel,
    warehouseLevel: yard.warehouseLevel,
    layoutMigrated: yard.layoutMigrated,
    unlockedRegions: yard.unlockedRegions,
  };
}

function stockOf(yard: Yard): Cost {
  return cost(yard.materials, yard.gravel, yard.steel);
}

/** 정비 마당 전에는 흙만, 브랜드 마당 전에는 철근을 요구하지 않는다. */
function gatedCost(need: Cost, yard: Yard): Cost {
  return cost(
    need.dirt,
    yard.unlockedRegions.includes("workshop") ? need.gravel : 0,
    yard.unlockedRegions.includes("hangar") ? need.steel : 0,
  );
}

function busy(yard: Yard) {
  return (
    BUILDING_IDS.some((id) => yard[upgradeField[id]]) || Boolean(yard.excavatorUpgradeAt)
  );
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
    layoutMigrated: true,
    unlockedRegions: [...REGION_IDS],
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

function settleIdle(yard: Yard, now: Date) {
  const power = powerInput(yard);
  const cap = warehouseCap(yard.warehouseLevel, yard.warehouseBuilt);
  const pileCap = collectorCap(power);
  const workshopOpen = yard.unlockedRegions.includes("workshop");
  const hangarOpen = yard.unlockedRegions.includes("hangar");
  const dirtRate = idleRatePerSec(power);
  const gravelRate = gravelRatePerSec(power, workshopOpen);
  const steelRate = steelRatePerSec(power, hangarOpen);
  const truckRate = truckRatePerSec(power);
  const dirtPile = collectorCap(power);
  const truckPile = truckCap(power);
  const gravelPile = regionPileCap(power);
  const steelPile = regionPileCap(power);

  const dirt = settleBank({
    bank: yard.idleBank ?? 0,
    lastAt: unskew(yard.lastIdleAt, now) ?? now,
    rate: dirtRate,
    pileCap: dirtPile,
    paused: yard.materials >= cap,
    now,
  });
  const gravel = settleBank({
    bank: yard.idleGravel ?? 0,
    lastAt: unskew(yard.lastGravelAt, now) ?? now,
    rate: gravelRate,
    pileCap: gravelPile,
    paused: !workshopOpen || yard.gravel >= cap,
    now,
  });
  const steel = settleBank({
    bank: yard.idleSteel ?? 0,
    lastAt: unskew(yard.lastSteelAt, now) ?? now,
    rate: steelRate,
    pileCap: steelPile,
    paused: !hangarOpen || yard.steel >= cap,
    now,
  });
  const truck = settleBank({
    bank: yard.truckBank ?? 0,
    lastAt: unskew(yard.lastTruckAt, now) ?? now,
    rate: truckRate,
    pileCap: truckPile,
    paused: yard.materials >= cap,
    now,
  });

  const salvageAt = unskew(yard.lastSalvageAt, now);
  const outerOpen = yard.unlockedRegions.includes("outer");
  const salvageReady =
    outerOpen && (!salvageAt || now.getTime() - salvageAt.getTime() >= SALVAGE_COOLDOWN_MS);
  const salvageWaitMs = !outerOpen
    ? 0
    : salvageAt
      ? Math.max(0, SALVAGE_COOLDOWN_MS - (now.getTime() - salvageAt.getTime()))
      : 0;

  return {
    cap,
    pileCap,
    dirt,
    gravel,
    steel,
    truck,
    dirtRate,
    gravelRate,
    steelRate,
    truckRate,
    gravelPile,
    steelPile,
    truckPile,
    salvageReady,
    salvageWaitMs,
    salvageReward: salvageReward(power),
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
      layoutMigrated: true,
      resourcesMigrated: true,
      unlockedRegions: ["starter"],
    },
  });
  return settleYard(created.id);
}

export async function settleYard(yardId: string) {
  const yard = await prisma.yard.findUniqueOrThrow({ where: { id: yardId } });
  const now = new Date();
  const data: Record<string, unknown> = {};

  const migrated = migrateLayout(yard);
  if (migrated) Object.assign(data, migrated);
  const resourceFix = migrateResources({ ...yard, ...migrated } as Yard);
  if (resourceFix) Object.assign(data, resourceFix);

  const working = { ...yard, ...data } as Yard;
  const skewFix = unskew(working.lastIdleAt, now);
  if (skewFix && working.lastIdleAt && skewFix.getTime() !== working.lastIdleAt.getTime()) {
    data.lastIdleAt = skewFix;
    working.lastIdleAt = skewFix;
  }

  for (const id of BUILDING_IDS) {
    const ends = working[upgradeField[id]];
    if (ends && ends.getTime() <= now.getTime()) {
      if (!working[builtField[id]]) {
        data[builtField[id]] = true;
        data[levelField[id]] = 1;
      } else {
        data[levelField[id]] = working[levelField[id]] + 1;
      }
      data[upgradeField[id]] = null;
    }
  }

  if (working.excavatorUpgradeAt && working.excavatorUpgradeAt.getTime() <= now.getTime()) {
    data.excavatorLevel = working.excavatorLevel + 1;
    data.excavatorUpgradeAt = null;
  }

  const afterBuild = { ...working, ...data } as Yard;
  const idle = settleIdle(afterBuild, now);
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
  if (idle.truck.bank !== afterBuild.truckBank || idle.truck.lastAt.getTime() !== afterBuild.lastTruckAt.getTime()) {
    data.truckBank = idle.truck.bank;
    data.lastTruckAt = idle.truck.lastAt;
  }

  if (Object.keys(data).length === 0) return yard;
  return prisma.yard.update({
    where: { id: yardId },
    data: data as Parameters<typeof prisma.yard.update>[0]["data"],
  });
}

function unlockedList(yard: Yard): RegionId[] {
  const filtered = yard.unlockedRegions.filter((id): id is RegionId =>
    (REGION_IDS as readonly string[]).includes(id),
  );
  return (filtered.length ? filtered : (["starter"] as RegionId[])) as RegionId[];
}

export async function getYardState(userId: string) {
  const yard = await ensureYard(userId);
  const bests = await prisma.jobBest.findMany({ where: { yardId: yard.id } });
  const bestByJob = new Map(bests.map((row) => [row.jobId, row.bestMs]));
  const powerIn = powerInput(yard);
  const power = jobPower(powerIn);
  const cap = warehouseCap(yard.warehouseLevel, yard.warehouseBuilt);
  const unlockedBrands = BRAND_LINEUP.filter(
    (brand) => yard.hangarBuilt && yard.hangarLevel >= brand.unlockHangar,
  );
  const hangarLevelForBrands = yard.hangarBuilt ? yard.hangarLevel : 0;
  const brands = BRAND_LINEUP.filter((brand) => hangarLevelForBrands >= brand.unlockHangar);
  const layout = layoutOf(yard);
  const nextBuild = nextBuildTarget(layout);
  const unlockable = nextUnlockableRegion(layout);
  const idle = settleIdle(yard, new Date());
  const unlockedRegions = unlockedList(yard);
  const stock = stockOf(yard);

  const jobs = JOB_IDS.map((id) => {
    const job = JOBS[id];
    const open = unlockedRegions.includes(job.region);
    return {
      ...job,
      ...power,
      unlocked: open,
      bestMs: bestByJob.get(id) ?? null,
    };
  });

  return {
    yard: {
      materials: yard.materials,
      dirt: yard.materials,
      gravel: yard.gravel,
      steel: yard.steel,
      cap,
      officeLevel: yard.officeLevel,
      hangarLevel: yard.hangarLevel,
      workshopLevel: yard.workshopLevel,
      warehouseLevel: yard.warehouseLevel,
      excavatorLevel: yard.excavatorLevel,
      officeBuilt: yard.officeBuilt,
      hangarBuilt: yard.hangarBuilt,
      workshopBuilt: yard.workshopBuilt,
      warehouseBuilt: yard.warehouseBuilt,
      unlockedRegions,
      upgrades: {
        office: yard.officeUpgradeAt?.toISOString() ?? null,
        hangar: yard.hangarUpgradeAt?.toISOString() ?? null,
        workshop: yard.workshopUpgradeAt?.toISOString() ?? null,
        warehouse: yard.warehouseUpgradeAt?.toISOString() ?? null,
        excavator: yard.excavatorUpgradeAt?.toISOString() ?? null,
      },
    },
    idle: {
      bank: yard.idleBank,
      ratePerSec: idle.dirtRate,
      ratePerMin: Math.round(idle.dirtRate * 60),
      pileCap: idle.pileCap,
      paused: yard.materials >= cap,
      lastIdleAt: yard.lastIdleAt.toISOString(),
      lastCollectedAt: yard.lastCollectedAt.toISOString(),
    },
    gravelIdle: {
      bank: yard.idleGravel,
      ratePerSec: idle.gravelRate,
      pileCap: idle.gravelPile,
      paused: !unlockedRegions.includes("workshop") || yard.gravel >= cap,
      lastAt: yard.lastGravelAt.toISOString(),
      open: unlockedRegions.includes("workshop"),
    },
    steelIdle: {
      bank: yard.idleSteel,
      ratePerSec: idle.steelRate,
      pileCap: idle.steelPile,
      paused: !unlockedRegions.includes("hangar") || yard.steel >= cap,
      lastAt: yard.lastSteelAt.toISOString(),
      open: unlockedRegions.includes("hangar"),
    },
    truck: {
      bank: yard.truckBank,
      ratePerSec: idle.truckRate,
      pileCap: idle.truckPile,
      paused: yard.materials >= cap,
      lastAt: yard.lastTruckAt.toISOString(),
    },
    salvage: {
      open: unlockedRegions.includes("outer"),
      ready: idle.salvageReady,
      waitMs: idle.salvageWaitMs,
      reward: idle.salvageReward,
      lastAt: yard.lastSalvageAt?.toISOString() ?? null,
    },
    buildings: BUILDING_IDS.map((id) => {
      const built = yard[builtField[id]];
      const level = yard[levelField[id]];
      const constructing = Boolean(yard[upgradeField[id]]) && !built;
      const need = gatedCost(built ? upgradeCost(id, level) : buildCost(id), yard);
      return {
        id,
        built,
        constructing,
        level: built ? level : 0,
        cost: need,
        costLabel: formatCost(need),
        affordable: canAfford(stock, need),
        durationMs: built ? upgradeDurationMs(id, level) : buildDurationMs(id),
        upgradingUntil: yard[upgradeField[id]]?.toISOString() ?? null,
        preview: built ? upgradePreview(powerIn, id) : null,
      };
    }),
    excavator: {
      level: yard.excavatorLevel,
      cost: gatedCost(excavatorUpgradeCost(yard.excavatorLevel), yard),
      costLabel: formatCost(gatedCost(excavatorUpgradeCost(yard.excavatorLevel), yard)),
      affordable: canAfford(stock, gatedCost(excavatorUpgradeCost(yard.excavatorLevel), yard)),
      durationMs: excavatorUpgradeDurationMs(yard.excavatorLevel),
      upgradingUntil: yard.excavatorUpgradeAt?.toISOString() ?? null,
      preview: upgradePreview(powerIn, "excavator"),
    },
    job: {
      ...JOBS["load-dirt"],
      ...power,
      bestMs: bestByJob.get("load-dirt") ?? null,
    },
    jobs,
    unlockedBrands: brands.length ? brands : unlockedBrands,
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
      lastSalvageAt: regionId === "outer" ? null : undefined,
    },
  });
  return getYardState(userId);
}

export type YardState = Awaited<ReturnType<typeof getYardState>>;

export async function startUpgrade(userId: string, buildingId: BuildingId) {
  const yard = await ensureYard(userId);
  if (!yard[builtField[buildingId]]) {
    throw new Error("먼저 빈 기초에 건물을 올려 주세요.");
  }
  if (yard[upgradeField[buildingId]]) {
    throw new Error("이미 업그레이드 중입니다.");
  }
  if (busy(yard)) {
    throw new Error("다른 건설이 끝난 뒤 시작할 수 있습니다.");
  }
  const level = yard[levelField[buildingId]];
  const need = gatedCost(upgradeCost(buildingId, level), yard);
  assertAfford(yard, need);
  const ends = new Date(Date.now() + upgradeDurationMs(buildingId, level));
  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      ...spend(yard, need),
      [upgradeField[buildingId]]: ends,
    },
  });
  return getYardState(userId);
}

export async function startBuild(userId: string, buildingId: BuildingId) {
  const yard = await ensureYard(userId);
  if (yard[builtField[buildingId]]) {
    throw new Error("이미 올라간 건물입니다.");
  }
  if (yard[upgradeField[buildingId]]) {
    throw new Error("이미 건설 중입니다.");
  }
  if (busy(yard)) {
    throw new Error("다른 건설이 끝난 뒤 시작할 수 있습니다.");
  }
  const lotRegion = LOTS[buildingId].region;
  if (!yard.unlockedRegions.includes(lotRegion)) {
    throw new Error(`${REGION_META[lotRegion].name}을 먼저 개방하세요.`);
  }
  if (buildingId === "office" && yard.officeBuilt) {
    throw new Error("사무소는 이미 있습니다.");
  }
  const need = gatedCost(buildCost(buildingId), yard);
  assertAfford(yard, need);
  const ends = new Date(Date.now() + buildDurationMs(buildingId));
  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      ...spend(yard, need),
      [upgradeField[buildingId]]: ends,
    },
  });
  return getYardState(userId);
}

export async function startExcavatorUpgrade(userId: string) {
  const yard = await ensureYard(userId);
  if (yard.excavatorUpgradeAt) {
    throw new Error("이미 장비 강화 중입니다.");
  }
  if (busy(yard)) {
    throw new Error("다른 건설이 끝난 뒤 시작할 수 있습니다.");
  }
  const need = gatedCost(excavatorUpgradeCost(yard.excavatorLevel), yard);
  assertAfford(yard, need);
  const ends = new Date(Date.now() + excavatorUpgradeDurationMs(yard.excavatorLevel));
  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      ...spend(yard, need),
      excavatorUpgradeAt: ends,
    },
  });
  return getYardState(userId);
}

function liveBank(bank: number, lastAt: Date, rate: number, pileCap: number, paused: boolean, now: Date) {
  if (paused || rate <= 0) return bank;
  const extra = Math.floor(((now.getTime() - lastAt.getTime()) / 1000) * rate);
  return Math.min(pileCap, bank + Math.max(0, extra));
}

export async function collectYard(userId: string, kind: CollectKind = "dirt") {
  if (!isCollectKind(kind)) throw new Error("알 수 없는 수거입니다.");
  const yard = await ensureYard(userId);
  const now = new Date();
  const idle = settleIdle(yard, now);
  const cap = idle.cap;

  if (kind === "salvage") {
    if (!yard.unlockedRegions.includes("outer")) {
      throw new Error("외곽 부지를 먼저 여세요.");
    }
    if (!idle.salvageReady) {
      return {
        collected: 0,
        rewards: cost(),
        leftover: 0,
        full: false,
        label: "외곽 정리는 잠시 뒤에 다시 할 수 있습니다.",
        state: await getYardState(userId),
      };
    }
    const reward = idle.salvageReward;
    const dirt = addCapped(yard.materials, reward.dirt, cap);
    const gravel = addCapped(yard.gravel, reward.gravel, cap);
    const steel = addCapped(yard.steel, reward.steel, cap);
    const added = cost(dirt.added, gravel.added, steel.added);
    await prisma.yard.update({
      where: { id: yard.id },
      data: {
        materials: dirt.next,
        gravel: gravel.next,
        steel: steel.next,
        lastSalvageAt: now,
        lastCollectedAt: now,
      },
    });
    return {
      collected: added.dirt + added.gravel + added.steel,
      rewards: added,
      leftover: 0,
      full: added.dirt + added.gravel + added.steel === 0,
      label: formatCost(added),
      state: await getYardState(userId),
    };
  }

  const source =
    kind === "gravel"
      ? {
          material: "gravel" as const,
          held: yard.gravel,
          bank: liveBank(
            yard.idleGravel,
            unskew(yard.lastGravelAt, now) ?? now,
            idle.gravelRate,
            idle.gravelPile,
            idle.gravelRate <= 0 || yard.gravel >= cap,
            now,
          ),
          open: yard.unlockedRegions.includes("workshop"),
          closed: "정비 마당을 먼저 여세요.",
          empty: "아직 쌓인 골재가 적습니다.",
          field: "gravel" as const,
          bankField: "idleGravel" as const,
          timeField: "lastGravelAt" as const,
        }
      : kind === "steel"
        ? {
            material: "steel" as const,
            held: yard.steel,
            bank: liveBank(
              yard.idleSteel,
              unskew(yard.lastSteelAt, now) ?? now,
              idle.steelRate,
              idle.steelPile,
              idle.steelRate <= 0 || yard.steel >= cap,
              now,
            ),
            open: yard.unlockedRegions.includes("hangar"),
            closed: "브랜드 마당을 먼저 여세요.",
            empty: "아직 쌓인 철근이 적습니다.",
            field: "steel" as const,
            bankField: "idleSteel" as const,
            timeField: "lastSteelAt" as const,
          }
        : kind === "truck"
          ? {
              material: "dirt" as const,
              held: yard.materials,
              bank: liveBank(
                yard.truckBank,
                unskew(yard.lastTruckAt, now) ?? now,
                idle.truckRate,
                idle.truckPile,
                yard.materials >= cap,
                now,
              ),
              open: true,
              closed: "",
              empty: "덤프에 실린 흙이 아직 적습니다.",
              field: "materials" as const,
              bankField: "truckBank" as const,
              timeField: "lastTruckAt" as const,
            }
          : {
              material: "dirt" as const,
              held: yard.materials,
              bank: liveBank(
                yard.idleBank,
                unskew(yard.lastIdleAt, now) ?? now,
                idle.dirtRate,
                idle.pileCap,
                yard.materials >= cap,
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
  const room = Math.max(0, cap - source.held);
  const take = Math.min(source.bank, room);
  if (take <= 0) {
    return {
      collected: 0,
      rewards: cost(),
      leftover: source.bank,
      full: source.held >= cap,
      label: source.held >= cap ? "창고가 가득 찼습니다." : source.empty,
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
    },
  });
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
    full: source.held + take >= cap,
    label: formatCost(rewards),
    state: await getYardState(userId),
  };
}

/** @deprecated collectYard 사용 */
export async function collectIdle(userId: string) {
  return collectYard(userId, "dirt");
}

export async function startJob(userId: string, jobId: string) {
  if (!isJobId(jobId)) throw new Error("아직 열리지 않은 현장입니다.");
  const yard = await ensureYard(userId);
  const job = JOBS[jobId];
  if (!yard.unlockedRegions.includes(job.region)) {
    throw new Error(`${REGION_META[job.region].name}을 먼저 여세요.`);
  }
  const run = await prisma.jobRun.create({
    data: { yardId: yard.id, jobId },
  });
  return {
    sessionId: run.id,
    startedAt: run.startedAt.toISOString(),
    job,
    power: jobPower(powerInput(yard)),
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
) {
  const yard = await ensureYard(userId);
  const run = await prisma.jobRun.findUnique({ where: { id: sessionId } });
  if (!run || run.yardId !== yard.id) throw new Error("현장 기록을 찾을 수 없습니다.");
  if (run.finishedAt) {
    return { alreadyFinished: true, reward: run.reward, state: await getYardState(userId) };
  }
  if (!isJobId(run.jobId)) throw new Error("알 수 없는 현장입니다.");
  const job = JOBS[run.jobId as JobId];

  const power = jobPower(powerInput(yard));
  const safeLoads = Math.max(0, Math.min(job.targetLoads + 2, Math.floor(loads)));
  const rawMs = Math.max(0, Math.floor(clearedMs));
  const safeMs = Math.max(5000, Math.min(180000, rawMs));
  const safePerfects = Math.max(0, Math.min(safeLoads, Math.floor(perfects)));
  const safeGoods = Math.max(0, Math.min(safeLoads - safePerfects, Math.floor(goods)));
  const tooFast = safeLoads >= job.targetLoads && rawMs < job.minClearMs;
  const success = safeLoads >= job.targetLoads && !tooFast;
  const skillBonus = safePerfects * 2 + safeGoods;
  const reward = success
    ? power.rewardBase + Math.max(0, 8 - Math.floor(safeMs / 10000)) + skillBonus
    : Math.max(4, Math.floor(power.rewardBase / 3));
  const wanted = jobRewardAmounts(run.jobId, reward);
  const cap = warehouseCap(yard.warehouseLevel, yard.warehouseBuilt);
  const dirt = addCapped(yard.materials, wanted.dirt, cap);
  const gravel = addCapped(yard.gravel, wanted.gravel, cap);
  const steel = addCapped(yard.steel, wanted.steel, cap);
  const added = cost(dirt.added, gravel.added, steel.added);

  await prisma.$transaction(async (tx) => {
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
  });

  return {
    alreadyFinished: false,
    success,
    reward: added.dirt + added.gravel + added.steel,
    rewards: added,
    rewardLabel: formatCost(added),
    capped:
      yard.materials + wanted.dirt > cap ||
      yard.gravel + wanted.gravel > cap ||
      yard.steel + wanted.steel > cap,
    clearedMs: safeMs,
    rivalMs: job.rivalMs,
    rivalName: job.rivalName,
    beatRival: success && safeMs <= job.rivalMs,
    perfects: safePerfects,
    goods: safeGoods,
    state: await getYardState(userId),
  };
}
