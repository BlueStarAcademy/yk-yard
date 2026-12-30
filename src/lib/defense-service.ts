import type { Prisma } from "@/src/generated/prisma/client";
import { prisma } from "./prisma";
import {
  TICKET_DEFENSE_COST,
  TICKET_MAX,
  TICKET_REGEN_MS,
  regenMeter,
  spendMeter,
} from "./energy";
import {
  DEFENSE_DIFFICULTIES,
  DEFENSE_MAX_SPEED,
  DEFENSE_MIN_WIN_MS,
  BASE_PART_LEVELS,
  DEFENSE_WAVES,
  SLOT_COUNT,
  START_DIAMONDS,
  START_GOLD,
  buildDefenseMachine,
  defenseReward,
  defenseRewardHint,
  difficultyMeta,
  isDefenseDifficulty,
  isFieldBuffId,
  officeMaxHp,
  pickDefenseMap,
  resolveDefenseMap,
  rollDefenseParts,
  simulateDefense,
  type DefenseAction,
  type DefenseDifficulty,
  type DefenseLoadout,
} from "./defense";
import { BRAND_LINEUP } from "./company";
import { gearLevelsOf, gearRewardLabel } from "./gear";
import { type PartLevels } from "./parts";
import { defenseScore } from "./ranking";
import { bumpMissionProgress } from "./mission-progress";
import { addGearCopies, ensureYard, getYardState } from "./yard-service";
import { cost, formatCost } from "./materials";
import { materialWarehouseCaps } from "./balance";
import { extraWarehouseCaps, readSiteWorks } from "./site-buildings";
import { bonusFromCollection } from "./gear";

function unskew(date: Date | null | undefined, now: Date) {
  if (!date) return date ?? null;
  const delta = date.getTime() - now.getTime();
  if (delta > 2 * 60 * 1000 && delta < 14 * 60 * 60 * 1000) {
    return new Date(date.getTime() - 9 * 60 * 60 * 1000);
  }
  return date;
}

function addCapped(current: number, gain: number, cap: number) {
  const next = Math.min(cap, current + Math.max(0, gain));
  return { next, added: next - current };
}

function asLoadout(value: Prisma.JsonValue): DefenseLoadout {
  const loadout = value as unknown as DefenseLoadout;
  const difficulty =
    loadout.difficulty && isDefenseDifficulty(loadout.difficulty) ? loadout.difficulty : "normal";
  const seed = loadout.seed ?? 1;
  const map = resolveDefenseMap(difficulty, seed, loadout.backgroundId, loadout.roadId);
  return {
    ...loadout,
    startGold: loadout.startGold ?? START_GOLD,
    startDiamonds: loadout.startDiamonds ?? START_DIAMONDS,
    seed,
    machines: loadout.machines ?? [],
    difficulty,
    backgroundId: map.backgroundId,
    roadId: map.roadId,
    gear: loadout.gear ?? {},
  };
}

function rewardLabel(input: {
  dirt: number;
  gravel: number;
  steel: number;
  gold: number;
  diamonds: number;
}) {
  const parts = [
    formatCost(cost(input.dirt, input.gravel, input.steel)),
    input.gold > 0 ? `골드 ${input.gold}` : "",
    input.diamonds > 0 ? `다이아 ${input.diamonds}` : "",
  ].filter((part) => part && part !== "무료");
  return parts.length ? parts.join(" · ") : "없음";
}

async function clearedDifficulties(yardId: string) {
  const runs = await prisma.defenseRun.findMany({
    where: {
      yardId,
      finishedAt: { not: null },
      success: true,
      wavesCleared: { gte: DEFENSE_WAVES },
    },
    select: { difficulty: true },
  });
  const cleared = new Set(
    runs.map((run) => (isDefenseDifficulty(run.difficulty) ? run.difficulty : "normal")),
  );
  return cleared;
}

function unlockedDifficulties(cleared: Set<DefenseDifficulty>) {
  return DEFENSE_DIFFICULTIES.filter((id) => {
    const need = difficultyMeta(id).unlockAfter;
    return !need || cleared.has(need);
  });
}

export async function defenseLobby(userId: string) {
  const yard = await ensureYard(userId);
  const now = new Date();
  const tickets = regenMeter(
    yard.tickets,
    unskew(yard.ticketsAt, now) ?? now,
    TICKET_MAX,
    TICKET_REGEN_MS,
    now,
  );
  const cleared = await clearedDifficulties(yard.id);
  const unlocked = new Set(unlockedDifficulties(cleared));
  return {
    tickets: tickets.value,
    ticketMax: TICKET_MAX,
    difficulties: DEFENSE_DIFFICULTIES.map((id) => {
      const meta = difficultyMeta(id);
      return {
        id,
        name: meta.name,
        summary: meta.summary,
        rewardMul: meta.reward,
        rewardHint: defenseRewardHint(id),
        unlocked: unlocked.has(id),
        cleared: cleared.has(id),
        lockHint: meta.unlockAfter
          ? `${difficultyMeta(meta.unlockAfter).name} 80웨이브를 클리어하면 열립니다`
          : "",
        lockLabel: meta.unlockAfter
          ? `${difficultyMeta(meta.unlockAfter).name} 80웨이브 클리어`
          : "",
      };
    }),
  };
}

export async function startDefense(
  userId: string,
  difficultyRaw = "normal",
  resumeSessionId?: string,
) {
  if (!isDefenseDifficulty(difficultyRaw)) throw new Error("알 수 없는 난이도입니다.");
  const difficulty = difficultyRaw;
  const yard = await ensureYard(userId);

  if (resumeSessionId) {
    const resumed = await prisma.defenseRun.findUnique({ where: { id: resumeSessionId } });
    if (resumed && resumed.yardId === yard.id && !resumed.finishedAt) {
      return {
        sessionId: resumed.id,
        startedAt: resumed.startedAt.toISOString(),
        loadout: asLoadout(resumed.loadout),
      };
    }
  }

  const cleared = await clearedDifficulties(yard.id);
  if (!unlockedDifficulties(cleared).includes(difficulty)) {
    const need = difficultyMeta(difficulty).unlockAfter;
    throw new Error(
      need
        ? `${difficultyMeta(need).name} 80웨이브를 클리어해야 합니다.`
        : "아직 열리지 않은 난이도입니다.",
    );
  }

  const machines = await prisma.machine.findMany({ where: { yardId: yard.id } });
  const stocks = await prisma.gearStock.findMany({ where: { yardId: yard.id } });
  const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
  const map = pickDefenseMap(difficulty, seed);
  const loadout: DefenseLoadout = {
    officeHp: officeMaxHp(yard.officeLevel),
    startGold: START_GOLD,
    startDiamonds: START_DIAMONDS,
    seed,
    difficulty,
    backgroundId: map.backgroundId,
    roadId: map.roadId,
    gear: gearLevelsOf(
      stocks.map((row) => ({
        gearId: row.gearId,
        grade: row.grade,
        copies: row.copies,
        level: row.level,
      })),
    ),
    machines: BRAND_LINEUP.map((brand) => {
      const owned = machines.find((machine) => machine.brandId === brand.id);
      const parts: PartLevels = owned
        ? {
            engine: owned.engine,
            hydraulics: owned.hydraulics,
            attachment: owned.attachment,
            drive: owned.drive,
          }
        : BASE_PART_LEVELS;
      return buildDefenseMachine(brand.id, parts, Boolean(owned));
    }),
  };
  if (loadout.machines.length === 0) {
    throw new Error("출동할 장비가 없습니다.");
  }

  const run = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM yk_base."Yard" WHERE id = ${yard.id} FOR UPDATE`;
    if (resumeSessionId) {
      const resumed = await tx.defenseRun.findUnique({ where: { id: resumeSessionId } });
      if (resumed && resumed.yardId === yard.id && !resumed.finishedAt) return resumed;
    }
    const recent = await tx.defenseRun.findFirst({
      where: {
        yardId: yard.id,
        finishedAt: null,
        startedAt: { gte: new Date(Date.now() - 8000) },
      },
      orderBy: { startedAt: "desc" },
    });
    if (recent) return recent;

    const fresh = await tx.yard.findUnique({ where: { id: yard.id } });
    if (!fresh) throw new Error("기지를 찾을 수 없습니다.");
    const now = new Date();
    let spent;
    try {
      spent = spendMeter(
        fresh.tickets,
        unskew(fresh.ticketsAt, now) ?? now,
        TICKET_MAX,
        TICKET_REGEN_MS,
        TICKET_DEFENSE_COST,
        now,
      );
    } catch {
      throw new Error("출동 티켓이 부족합니다.");
    }

    await tx.yard.update({
      where: { id: yard.id },
      data: { tickets: spent.value, ticketsAt: spent.at },
    });
    return tx.defenseRun.create({
      data: {
        yardId: yard.id,
        difficulty,
        loadout: loadout as unknown as Prisma.InputJsonValue,
      },
    });
  });

  return {
    sessionId: run.id,
    startedAt: run.startedAt.toISOString(),
    loadout: asLoadout(run.loadout),
  };
}

export async function finishDefense(
  userId: string,
  sessionId: string,
  actions: DefenseAction[],
  clearedMs: number,
  abandon = false,
) {
  const yard = await ensureYard(userId);
  const run = await prisma.defenseRun.findUnique({ where: { id: sessionId } });
  if (!run || run.yardId !== yard.id) throw new Error("최후의 현장 기록을 찾을 수 없습니다.");
  if (run.finishedAt) {
    const gearNames = run.rewardGear
      .split(",")
      .map((token) => gearRewardLabel(token.trim()))
      .filter(Boolean);
    return {
      alreadyFinished: true,
      success: run.success,
      officeHp: run.officeHp,
      wavesCleared: run.wavesCleared,
      difficulty: isDefenseDifficulty(run.difficulty) ? run.difficulty : "normal",
      score: run.score,
      rewardLabel: rewardLabel({
        dirt: run.rewardDirt,
        gravel: run.rewardGravel,
        steel: run.rewardSteel,
        gold: run.rewardGold,
        diamonds: run.rewardDiamonds,
      }),
      refundedTicket: false,
      gearNames,
      gearDrops: run.rewardGear.split(",").map((token) => token.trim()).filter(Boolean),
      rewards: {
        dirt: run.rewardDirt,
        gravel: run.rewardGravel,
        steel: run.rewardSteel,
        gold: run.rewardGold,
        diamonds: run.rewardDiamonds,
        gear: gearNames,
      },
      state: await getYardState(userId),
    };
  }

  const wallMs = Math.max(0, Date.now() - run.startedAt.getTime());
  const clientMs = Math.max(0, Math.floor(clearedMs) || wallMs);
  const safeMs = Math.max(
    0,
    Math.min(wallMs * DEFENSE_MAX_SPEED + 2500, clientMs),
  );
  const loadout = asLoadout(run.loadout);
  const difficulty = loadout.difficulty ?? "normal";
  const slotOk = (slot: number) => Number.isInteger(slot) && slot >= 0 && slot < SLOT_COUNT;
  const safeActions = actions
    .filter((action) => action && Number.isFinite(action.atMs))
    .slice(0, 800)
    .flatMap((action): DefenseAction[] => {
      const atMs = Math.max(0, Math.floor(action.atMs));
      if (action.type === "summon" && typeof action.brandId === "string" && slotOk(action.slot)) {
        return [{ atMs, type: "summon", brandId: action.brandId, slot: action.slot }];
      }
      if (action.type === "upgrade" && slotOk(action.slot)) {
        return [{ atMs, type: "upgrade", slot: action.slot }];
      }
      if (action.type === "move" && slotOk(action.from) && slotOk(action.to)) {
        return [{ atMs, type: "move", from: action.from, to: action.to }];
      }
      if (action.type === "replace" && slotOk(action.slot)) {
        return [{ atMs, type: "replace", slot: action.slot }];
      }
      if (action.type === "sell" && slotOk(action.slot)) {
        return [{ atMs, type: "sell", slot: action.slot }];
      }
      if (action.type === "strengthen" && typeof action.buffId === "string" && isFieldBuffId(action.buffId)) {
        return [{ atMs, type: "strengthen", buffId: action.buffId }];
      }
      if (action.type === "callBoss") {
        return [{ atMs, type: "callBoss" }];
      }
      return [];
    });
  const result = simulateDefense(loadout, safeActions, safeMs);
  const success = !abandon && result.success && result.clearedMs >= DEFENSE_MIN_WIN_MS;
  const wanted = defenseReward(
    success,
    result.officeHp,
    loadout.officeHp,
    result.wavesCleared,
    yard.unlockedRegions.includes("workshop"),
    yard.unlockedRegions.includes("hangar"),
    difficulty,
  );
  const stocksForCap = await prisma.gearStock.findMany({ where: { yardId: yard.id } });
  const siteWorks = readSiteWorks(yard.siteWorks);
  const caps = materialWarehouseCaps({
    warehouseLevel: yard.warehouseLevel,
    warehouseBuilt: yard.warehouseBuilt,
    gravelWarehouseLevel: yard.gravelWarehouseLevel,
    gravelWarehouseBuilt: yard.gravelWarehouseBuilt,
    steelWarehouseLevel: yard.steelWarehouseLevel,
    steelWarehouseBuilt: yard.steelWarehouseBuilt,
    dirtExtraWarehouses: extraWarehouseCaps(siteWorks, "dirt"),
    gravelExtraWarehouses: extraWarehouseCaps(siteWorks, "gravel"),
    steelExtraWarehouses: extraWarehouseCaps(siteWorks, "steel"),
    gearStorage: bonusFromCollection(
      stocksForCap.map((row) => ({
        gearId: row.gearId,
        grade: row.grade,
        copies: row.copies,
        level: row.level,
      })),
    ).storage,
  });
  const dirt = addCapped(yard.materials, wanted.dirt, caps.dirt);
  const gravel = addCapped(yard.gravel, wanted.gravel, caps.gravel);
  const steel = addCapped(yard.steel, wanted.steel, caps.steel);
  const added = cost(dirt.added, gravel.added, steel.added);
  const score = defenseScore({
    success,
    wavesCleared: result.wavesCleared,
    cleared: result.cleared,
    officeHp: result.officeHp,
    difficulty,
  });
  const partDrops = rollDefenseParts(result.wavesCleared, success, difficulty);
  const gearDrops = partDrops.map((drop) => `${drop.gearId}:${drop.grade}`);
  const settledScore = score;

  await prisma.$transaction([
    prisma.defenseRun.update({
      where: { id: run.id },
      data: {
        finishedAt: new Date(),
        success,
        officeHp: result.officeHp,
        wavesCleared: result.wavesCleared,
        clearedMs: result.clearedMs,
        difficulty,
        rewardDirt: added.dirt,
        rewardGravel: added.gravel,
        rewardSteel: added.steel,
        rewardGold: wanted.gold,
        rewardDiamonds: wanted.diamonds,
        rewardGear: gearDrops.join(","),
        score: settledScore,
      },
    }),
    prisma.yard.update({
      where: { id: yard.id },
      data: {
        materials: dirt.next,
        gravel: gravel.next,
        steel: steel.next,
        gold: yard.gold + wanted.gold,
        diamonds: yard.diamonds + wanted.diamonds,
      },
    }),
  ]);

  for (const drop of partDrops) {
    await addGearCopies(yard.id, drop.gearId, 1, drop.grade);
  }
  await bumpMissionProgress(yard.id, {
    resources: added.dirt + added.gravel + added.steel,
    gold: wanted.gold,
  });

  const unlockedNext =
    success && result.wavesCleared >= DEFENSE_WAVES
      ? DEFENSE_DIFFICULTIES.find((id) => difficultyMeta(id).unlockAfter === difficulty) ?? null
      : null;

  return {
    alreadyFinished: false,
    success,
    officeHp: result.officeHp,
    officeMax: loadout.officeHp,
    wavesCleared: result.wavesCleared,
    cleared: result.cleared,
    clearedMs: result.clearedMs,
    difficulty,
    score: settledScore,
    unlockedNext,
    refundedTicket: false,
    gearNames: gearDrops.map((token) => gearRewardLabel(token)).filter(Boolean),
    gearDrops,
    rewards: {
      ...added,
      gold: wanted.gold,
      diamonds: wanted.diamonds,
      gear: gearDrops.map((token) => gearRewardLabel(token)).filter(Boolean),
    },
    rewardLabel: rewardLabel({
      dirt: added.dirt,
      gravel: added.gravel,
      steel: added.steel,
      gold: wanted.gold,
      diamonds: wanted.diamonds,
    }),
    state: await getYardState(userId),
  };
}
