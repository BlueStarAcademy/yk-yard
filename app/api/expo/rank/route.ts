import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { currentExpoPlayer } from "@/src/lib/expo-player";

export async function GET() {
  const scores = await prisma.expoScore.findMany({
    orderBy: [{ points: "desc" }, { clearedMs: "asc" }, { createdAt: "asc" }],
    include: { player: { select: { loginId: true } } },
  });

  const best = new Map<string, (typeof scores)[number]>();
  const cumulative = new Map<string, number>();
  for (const row of scores) {
    cumulative.set(row.playerId, (cumulative.get(row.playerId) ?? 0) + row.points);
    if (!best.has(row.playerId)) best.set(row.playerId, row);
  }

  const entries = [...best.values()]
    .sort((a, b) => b.points - a.points || a.clearedMs - b.clearedMs || a.createdAt.getTime() - b.createdAt.getTime())
    .slice(0, 10)
    .map((row) => ({
      loginId: row.player.loginId,
      kg: row.kg,
      points: row.points,
      clearedMs: row.clearedMs,
      cumulative: cumulative.get(row.playerId) ?? row.points,
    }));

  const me = await currentExpoPlayer();
  const mine = me
    ? {
        loginId: me.loginId,
        cumulative: cumulative.get(me.id) ?? 0,
        best: best.get(me.id)?.points ?? 0,
      }
    : null;

  return NextResponse.json({ entries, me: mine });
}
