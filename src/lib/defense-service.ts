import type { Prisma } from "@/src/generated/prisma/client";
import { prisma } from "./prisma";
import {
  TICKET_DEFENSE_COST,
  TICKET_MAX,
  TICKET_REGEN_MS,
  spendMeter,
} from "./energy";
import {
  DEFENSE_MAX_MS,
  DEFENSE_MIN_WIN_MS,
  SLOT_COUNT,
  START_DIAMONDS,
  START_GOLD,
  buildDefenseMachine,
  defenseReward,
  isFieldBuffId,
  officeMaxHp,
  simulateDefense,
  type DefenseAction,
  type DefenseLoadout,
} from "./defense";
import { machineUnlocked, type PartLevels } from "./parts";
import { brandsUnlockedByMissions } from "./missions";
import { ensureYard, getYardState } from "./yard-service";
import { cost, formatCost } from "./materials";
import { warehouseCap } from "./balance";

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
  };
}

export async function startDefense(userId: string) {
  const yard = await ensureYard(userId);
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
  const missionIds = brandsUnlockedByMissions(yard.completedMissions ?? []);
  const loadout: DefenseLoadout = {
    officeHp: officeMaxHp(yard.officeLevel),
    startGold: START_GOLD,
    startDiamonds: START_DIAMONDS,
    seed: Math.floor(Math.random() * 1_000_000_000) + 1,
    machines: machines
      .filter((machine) =>
        machineUnlocked(machine.brandId, yard.hangarBuilt, yard.hangarLevel, missionIds),
      )
      .map((machine) =>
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
) {
  const yard = await ensureYard(userId);
  const run = await prisma.defenseRun.findUnique({ where: { id: sessionId } });
  if (!run || run.yardId !== yard.id) throw new Error("방어 기록을 찾을 수 없습니다.");
  if (run.finishedAt) {
    return {
      alreadyFinished: true,
      success: run.success,
      officeHp: run.officeHp,
      wavesCleared: run.wavesCleared,
      rewardLabel: formatCost(cost(run.rewardDirt, run.rewardGravel, run.rewardSteel)),
      state: await getYardState(userId),
    };
  }

  const wallMs = Math.max(0, Date.now() - run.startedAt.getTime());
  const clientMs = Math.max(0, Math.floor(clearedMs) || wallMs);
  const safeMs = Math.max(0, Math.min(DEFENSE_MAX_MS, wallMs + 2500, clientMs));
  const loadout = asLoadout(run.loadout);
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
      if (action.type === "replace" && slotOk(action.slot)) {
        return [{ atMs, type: "replace", slot: action.slot }];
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
  const success = result.success && result.clearedMs >= DEFENSE_MIN_WIN_MS;
  const wanted = defenseReward(
    success,
    result.officeHp,
    loadout.officeHp,
    result.wavesCleared,
    yard.unlockedRegions.includes("workshop"),
    yard.unlockedRegions.includes("hangar"),
  );
  const cap = warehouseCap(yard.warehouseLevel, yard.warehouseBuilt);
  const dirt = addCapped(yard.materials, wanted.dirt, cap);
  const gravel = addCapped(yard.gravel, wanted.gravel, cap);
  const steel = addCapped(yard.steel, wanted.steel, cap);
  const added = cost(dirt.added, gravel.added, steel.added);

  await prisma.$transaction([
    prisma.defenseRun.update({
      where: { id: run.id },
      data: {
        finishedAt: new Date(),
        success,
        officeHp: result.officeHp,
        wavesCleared: result.wavesCleared,
        clearedMs: result.clearedMs,
        rewardDirt: added.dirt,
        rewardGravel: added.gravel,
        rewardSteel: added.steel,
      },
    }),
    prisma.yard.update({
      where: { id: yard.id },
      data: {
        materials: dirt.next,
        gravel: gravel.next,
        steel: steel.next,
      },
    }),
  ]);

  return {
    alreadyFinished: false,
    success,
    officeHp: result.officeHp,
    officeMax: loadout.officeHp,
    wavesCleared: result.wavesCleared,
    cleared: result.cleared,
    clearedMs: result.clearedMs,
    rewards: added,
    rewardLabel: formatCost(added),
    state: await getYardState(userId),
  };
}
