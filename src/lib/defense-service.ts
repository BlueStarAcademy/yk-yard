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
  DEFENSE_MAX_MS,
  DEFENSE_MAX_SPEED,
  DEFENSE_MIN_WIN_MS,
  DEFENSE_REFUND_BEFORE_WAVES,
  DEFENSE_WAVES,
  SLOT_COUNT,
  START_DIAMONDS,
  START_GOLD,
  buildDefenseMachine,
  defenseGearDrops,
  defenseReward,
  defenseRewardHint,
  difficultyMeta,
  isDefenseDifficulty,
  isFieldBuffId,
  officeMaxHp,
  simulateDefense,
  type DefenseAction,
  type DefenseDifficulty,
  type DefenseLoadout,
} from "./defense";
import { gearLevelsOf, gearRewardLabel } from "./gear";
import { type PartLevels } from "./parts";
import { defenseScore } from "./ranking";
import { addGearBoxes, ensureYard, getYardState } from "./yard-service";
import { cost, formatCost } from "./materials";
import { warehouseCap } from "./balance";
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
  return {
    ...loadout,
    startGold: loadout.startGold ?? START_GOLD,
    startDiamonds: loadout.startDiamonds ?? START_DIAMONDS,
    seed: loadout.seed ?? 1,
    machines: loadout.machines ?? [],
    difficulty:
      loadout.difficulty && isDefenseDifficulty(loadout.difficulty) ? loadout.difficulty : "normal",
    gear: loadout.gear ?? {},
  };
}

function rewardLabel(input: {
  dirt: number;
  gravel: number;
  steel: number;
  gold: number;
  diamonds: number;
  gearNames: string[];
}) {
  const parts = [
    formatCost(cost(input.dirt, input.gravel, input.steel)),
    input.gold > 0 ? `골드 ${input.gold}` : "",
    input.diamonds > 0 ? `다이아 ${input.diamonds}` : "",
    input.gearNames.length ? input.gearNames.join(", ") : "",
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
      };
    }),
  };
}

export async function startDefense(userId: string, difficultyRaw = "normal") {
  if (!isDefenseDifficulty(difficultyRaw)) throw new Error("알 수 없는 난이도입니다.");
  const difficulty = difficultyRaw;
  const yard = await ensureYard(userId);
  const cleared = await clearedDifficulties(yard.id);
  if (!unlockedDifficulties(cleared).includes(difficulty)) {
    const need = difficultyMeta(difficulty).unlockAfter;
    throw new Error(
      need
        ? `${difficultyMeta(need).name} 80웨이브를 클리어해야 합니다.`
        : "아직 열리지 않은 난이도입니다.",
    );
  }

  const now = new Date();
  let spent;
  try {
    spent = spendMeter(
      yard.tickets,
      unskew(yard.ticketsAt, now) ?? now,
      TICKET_MAX,
      TICKET_REGEN_MS,
      TICKET_DEFENSE_COST,
      now,
    );
  } catch {
    throw new Error("출동 티켓이 부족합니다.");
  }

  const machines = await prisma.machine.findMany({ where: { yardId: yard.id } });
  const stocks = await prisma.gearStock.findMany({ where: { yardId: yard.id } });
  const loadout: DefenseLoadout = {
    officeHp: officeMaxHp(yard.officeLevel),
    startGold: START_GOLD,
    startDiamonds: START_DIAMONDS,
    seed: Math.floor(Math.random() * 1_000_000_000) + 1,
    difficulty,
    gear: gearLevelsOf(
      stocks.map((row) => ({
        gearId: row.gearId,
        grade: row.grade,
        copies: row.copies,
        level: row.level,
      })),
    ),
    machines: machines.map((machine) =>
      buildDefenseMachine(machine.brandId, {
        engine: machine.engine,
        hydraulics: machine.hydraulics,
        attachment: machine.attachment,
        drive: machine.drive,
      } satisfies PartLevels),
    ),
  };
  if (loadout.machines.length === 0) {
    throw new Error("출동할 장비가 없습니다.");
  }

  const run = await prisma.$transaction(async (tx) => {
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
    loadout,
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
  if (!run || run.yardId !== yard.id) throw new Error("방어 기록을 찾을 수 없습니다.");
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
        gearNames,
      }),
      refundedTicket: false,
      state: await getYardState(userId),
    };
  }

  const wallMs = Math.max(0, Date.now() - run.startedAt.getTime());
  const clientMs = Math.max(0, Math.floor(clearedMs) || wallMs);
  const safeMs = Math.max(
    0,
    Math.min(DEFENSE_MAX_MS, wallMs * DEFENSE_MAX_SPEED + 2500, clientMs),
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
      if (action.type === "merge" && slotOk(action.from) && slotOk(action.to)) {
        return [{ atMs, type: "merge", from: action.from, to: action.to }];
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
  const refundTicket = abandon && result.wavesCleared < DEFENSE_REFUND_BEFORE_WAVES;
  const success = !refundTicket && result.success && result.clearedMs >= DEFENSE_MIN_WIN_MS;
  const wanted = refundTicket
    ? { dirt: 0, gravel: 0, steel: 0, gold: 0, diamonds: 0 }
    : defenseReward(
    success,
    result.officeHp,
    loadout.officeHp,
    result.wavesCleared,
    yard.unlockedRegions.includes("workshop"),
    yard.unlockedRegions.includes("hangar"),
    difficulty,
  );
  const stocksForCap = await prisma.gearStock.findMany({ where: { yardId: yard.id } });
  const cap = warehouseCap(
    yard.warehouseLevel,
    yard.warehouseBuilt,
    bonusFromCollection(
      stocksForCap.map((row) => ({
        gearId: row.gearId,
        grade: row.grade,
        copies: row.copies,
        level: row.level,
      })),
    ).storage,
  );
  const dirt = addCapped(yard.materials, wanted.dirt, cap);
  const gravel = addCapped(yard.gravel, wanted.gravel, cap);
  const steel = addCapped(yard.steel, wanted.steel, cap);
  const added = cost(dirt.added, gravel.added, steel.added);
  const score = defenseScore({
    success,
    wavesCleared: result.wavesCleared,
    cleared: result.cleared,
    officeHp: result.officeHp,
    difficulty,
  });
  const dropCount = refundTicket ? 0 : defenseGearDrops(success, result.wavesCleared, difficulty);
  const boxDrop = dropCount;
  const gearDrops = boxDrop > 0 ? [`box:${boxDrop}`] : [];
  const settledScore = refundTicket ? 0 : score;
  const refundedTickets = refundTicket ? Math.min(TICKET_MAX, yard.tickets + 1) : yard.tickets;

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
        tickets: refundedTickets,
      },
    }),
  ]);

  if (boxDrop > 0) {
    await addGearBoxes(yard.id, boxDrop, "standard");
  }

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
    refundedTicket: refundTicket,
    rewards: {
      ...added,
      gold: wanted.gold,
      diamonds: wanted.diamonds,
      gear: gearDrops.map((token) => gearRewardLabel(token)).filter(Boolean),
    },
    rewardLabel: refundTicket
      ? "티켓 반환 · 보상 없음"
      : rewardLabel({
          dirt: added.dirt,
          gravel: added.gravel,
          steel: added.steel,
          gold: wanted.gold,
          diamonds: wanted.diamonds,
          gearNames: gearDrops.map((token) => gearRewardLabel(token)).filter(Boolean),
        }),
    state: await getYardState(userId),
  };
}
