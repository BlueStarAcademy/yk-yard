import type { Yard } from "@/src/generated/prisma/client";
import { prisma } from "./prisma";
import {
  BUILDING_IDS,
  JOBS,
  type BuildingId,
  type YardPowerInput,
  buildCost,
  buildDurationMs,
  collectorCap,
  excavatorUpgradeCost,
  excavatorUpgradeDurationMs,
  idleRatePerSec,
  jobPower,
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

function busy(yard: Yard) {
  return (
    BUILDING_IDS.some((id) => yard[upgradeField[id]]) || Boolean(yard.excavatorUpgradeAt)
  );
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

/** timestamp without time zone + Asia/Seoul 세션이면 +9h로 읽히는 경우를 되돌린다. */
function unskew(date: Date | null | undefined, now: Date) {
  if (!date) return date ?? null;
  const delta = date.getTime() - now.getTime();
  if (delta > 2 * 60 * 1000 && delta < 14 * 60 * 60 * 1000) {
    return new Date(date.getTime() - 9 * 60 * 60 * 1000);
  }
  return date;
}

function settleIdle(yard: Yard, now: Date) {
  const power = powerInput(yard);
  const cap = warehouseCap(yard.warehouseLevel, yard.warehouseBuilt);
  const pileCap = collectorCap(power);
  const paused = yard.materials >= cap;
  const rate = idleRatePerSec(power);
  const lastTick = unskew(yard.lastIdleAt, now) ?? now;
  const elapsedSec = Math.max(0, (now.getTime() - lastTick.getTime()) / 1000);
  let idleBank = yard.idleBank ?? 0;
  let lastIdleAt = lastTick;
  if (paused) {
    lastIdleAt = now;
  } else if (elapsedSec > 0 && rate > 0) {
    const produced = Math.floor(rate * elapsedSec);
    if (produced > 0) {
      idleBank = Math.min(pileCap, idleBank + produced);
      const consumedMs = (produced / rate) * 1000;
      lastIdleAt = new Date(lastTick.getTime() + consumedMs);
      if (idleBank >= pileCap) lastIdleAt = now;
    }
  }
  return {
    idleBank,
    lastIdleAt,
    paused,
    ratePerSec: rate,
    pileCap,
    cap,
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

  const working = { ...yard, ...migrated } as Yard;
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
  // 구역은 조건 충족만으로 자동 개방하지 않는다. unlockRegion CTA로만 연다.
  // 기존 unlockedRegions는 보존한다.

  const idleSource = { ...afterBuild, ...data } as Yard;
  const idle = settleIdle(idleSource, now);
  if (idle.idleBank !== idleSource.idleBank || idle.lastIdleAt.getTime() !== idleSource.lastIdleAt.getTime()) {
    data.idleBank = idle.idleBank;
    data.lastIdleAt = idle.lastIdleAt;
  }

  if (Object.keys(data).length === 0) return yard;
  return prisma.yard.update({
    where: { id: yardId },
    data: data as Parameters<typeof prisma.yard.update>[0]["data"],
  });
}

export async function getYardState(userId: string) {
  const yard = await ensureYard(userId);
  const best = await prisma.jobBest.findUnique({
    where: { yardId_jobId: { yardId: yard.id, jobId: "load-dirt" } },
  });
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
  const unlockedRegions = (yard.unlockedRegions.filter((id): id is RegionId =>
    (REGION_IDS as readonly string[]).includes(id),
  ).length
    ? yard.unlockedRegions.filter((id): id is RegionId =>
        (REGION_IDS as readonly string[]).includes(id),
      )
    : (["starter"] as RegionId[])) as RegionId[];

  return {
    yard: {
      materials: yard.materials,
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
      ratePerSec: idle.ratePerSec,
      ratePerMin: Math.round(idle.ratePerSec * 60),
      pileCap: idle.pileCap,
      paused: yard.materials >= cap,
      lastIdleAt: yard.lastIdleAt.toISOString(),
      lastCollectedAt: yard.lastCollectedAt.toISOString(),
    },
    buildings: BUILDING_IDS.map((id) => {
      const built = yard[builtField[id]];
      const level = yard[levelField[id]];
      const constructing = Boolean(yard[upgradeField[id]]) && !built;
      return {
        id,
        built,
        constructing,
        level: built ? level : 0,
        cost: built ? upgradeCost(id, level) : buildCost(id),
        durationMs: built ? upgradeDurationMs(id, level) : buildDurationMs(id),
        upgradingUntil: yard[upgradeField[id]]?.toISOString() ?? null,
        preview: built
          ? upgradePreview(powerIn, id)
          : null,
      };
    }),
    excavator: {
      level: yard.excavatorLevel,
      cost: excavatorUpgradeCost(yard.excavatorLevel),
      durationMs: excavatorUpgradeDurationMs(yard.excavatorLevel),
      upgradingUntil: yard.excavatorUpgradeAt?.toISOString() ?? null,
      preview: upgradePreview(powerIn, "excavator"),
    },
    job: {
      ...JOBS["load-dirt"],
      ...power,
      bestMs: best?.bestMs ?? null,
    },
    unlockedBrands: brands.length ? brands : unlockedBrands,
    nextBuild,
    unlockableRegion: unlockable,
    camera: cameraLimits(unlockedRegions),
    regions: REGION_IDS.map((id) => {
      const status = regionStatus(layout, id);
      const meta = REGION_META[id];
      return {
        id,
        name: meta.name,
        status,
        unlocked: status === "open",
        unlockable: status === "unlockable",
        cost: regionUnlockCost(id),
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

/** 조건 충족 구역을 플레이어 CTA로 개방. 자재 소모 후 unlockedRegions에 추가. */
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
  const cost = regionUnlockCost(regionId);
  if (yard.materials < cost) {
    throw new Error("자재가 부족합니다.");
  }
  const nextUnlocked = [...new Set([...yard.unlockedRegions, regionId])];
  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      materials: yard.materials - cost,
      unlockedRegions: nextUnlocked,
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
  const cost = upgradeCost(buildingId, level);
  if (yard.materials < cost) {
    throw new Error("자재가 부족합니다.");
  }
  const ends = new Date(Date.now() + upgradeDurationMs(buildingId, level));
  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      materials: yard.materials - cost,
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
  const cost = buildCost(buildingId);
  if (yard.materials < cost) {
    throw new Error("자재가 부족합니다.");
  }
  const ends = new Date(Date.now() + buildDurationMs(buildingId));
  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      materials: yard.materials - cost,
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
  const cost = excavatorUpgradeCost(yard.excavatorLevel);
  if (yard.materials < cost) {
    throw new Error("자재가 부족합니다.");
  }
  const ends = new Date(Date.now() + excavatorUpgradeDurationMs(yard.excavatorLevel));
  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      materials: yard.materials - cost,
      excavatorUpgradeAt: ends,
    },
  });
  return getYardState(userId);
}

export async function collectIdle(userId: string) {
  const yard = await ensureYard(userId);
  const cap = warehouseCap(yard.warehouseLevel, yard.warehouseBuilt);
  const room = Math.max(0, cap - yard.materials);
  const take = Math.min(yard.idleBank, room);
  if (take <= 0) {
    return {
      collected: 0,
      leftover: yard.idleBank,
      full: yard.materials >= cap,
      state: await getYardState(userId),
    };
  }
  await prisma.yard.update({
    where: { id: yard.id },
    data: {
      materials: yard.materials + take,
      idleBank: yard.idleBank - take,
      lastCollectedAt: new Date(),
    },
  });
  return {
    collected: take,
    leftover: yard.idleBank - take,
    full: yard.materials + take >= cap,
    state: await getYardState(userId),
  };
}

export async function startJob(userId: string, jobId: string) {
  if (jobId !== "load-dirt") throw new Error("아직 열리지 않은 현장입니다.");
  const yard = await ensureYard(userId);
  const run = await prisma.jobRun.create({
    data: { yardId: yard.id, jobId },
  });
  return {
    sessionId: run.id,
    startedAt: run.startedAt.toISOString(),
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

  const power = jobPower(powerInput(yard));
  const safeLoads = Math.max(0, Math.min(JOBS["load-dirt"].targetLoads + 2, Math.floor(loads)));
  const safeMs = Math.max(5000, Math.min(180000, Math.floor(clearedMs)));
  const safePerfects = Math.max(0, Math.min(safeLoads, Math.floor(perfects)));
  const safeGoods = Math.max(0, Math.min(safeLoads - safePerfects, Math.floor(goods)));
  const tooFast = safeLoads >= JOBS["load-dirt"].targetLoads && safeMs < 7000;
  const success = safeLoads >= JOBS["load-dirt"].targetLoads && !tooFast;
  const skillBonus = safePerfects * 2 + safeGoods;
  const reward = success
    ? power.rewardBase + Math.max(0, 8 - Math.floor(safeMs / 10000)) + skillBonus
    : Math.max(4, Math.floor(power.rewardBase / 3));
  const cap = warehouseCap(yard.warehouseLevel, yard.warehouseBuilt);
  const nextMaterials = Math.min(cap, yard.materials + reward);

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
      data: { materials: nextMaterials },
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
    reward: nextMaterials - yard.materials,
    capped: yard.materials + reward > cap,
    clearedMs: safeMs,
    rivalMs: JOBS["load-dirt"].rivalMs,
    beatRival: success && safeMs <= JOBS["load-dirt"].rivalMs,
    perfects: safePerfects,
    goods: safeGoods,
    state: await getYardState(userId),
  };
}
