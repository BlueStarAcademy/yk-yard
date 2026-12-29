import type { Prisma, Yard } from "@/src/generated/prisma/client";
import { prisma } from "./prisma";
import {
  applyPeriodDelta,
  boardNeedsWrite,
  parseMissionBoard,
  type MissionBoard,
  type PeriodDelta,
} from "./mission-board";

function asJson(board: MissionBoard): Prisma.InputJsonValue {
  return board as unknown as Prisma.InputJsonValue;
}

export async function bumpMissionProgress(yardId: string, delta: PeriodDelta) {
  const hasDelta = Object.values(delta).some((value) => Math.floor(value ?? 0) > 0);
  if (!hasDelta) return;
  await prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<Array<{ missionBoard: Prisma.JsonValue }>>`
      SELECT "missionBoard" FROM yk_base."Yard" WHERE id = ${yardId} FOR UPDATE
    `;
    const raw = rows[0]?.missionBoard ?? {};
    const next = applyPeriodDelta(parseMissionBoard(raw), delta);
    await tx.yard.update({
      where: { id: yardId },
      data: { missionBoard: asJson(next) },
    });
  });
}

export async function syncMissionBoard(yard: Yard): Promise<Yard> {
  const parsed = parseMissionBoard(yard.missionBoard);
  if (!boardNeedsWrite(yard.missionBoard, parsed) && yard.missionBoard && typeof yard.missionBoard === "object") {
    const row = yard.missionBoard as Record<string, unknown>;
    if (row.dailyKey === parsed.dailyKey && row.weeklyKey === parsed.weeklyKey) return yard;
  }
  return prisma.yard.update({
    where: { id: yard.id },
    data: { missionBoard: asJson(parsed) },
  });
}

export async function withLockedYard<T>(
  yardId: string,
  fn: (tx: Prisma.TransactionClient, yard: Yard, board: MissionBoard) => Promise<T>,
) {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<Yard[]>`
      SELECT * FROM yk_base."Yard" WHERE id = ${yardId} FOR UPDATE
    `;
    const yard = rows[0];
    if (!yard) throw new Error("기지를 찾을 수 없습니다.");
    const board = parseMissionBoard(yard.missionBoard);
    return fn(tx, yard, board);
  });
}

export { asJson as missionBoardJson };
