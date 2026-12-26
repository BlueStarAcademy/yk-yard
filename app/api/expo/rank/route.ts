import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { currentExpoPlayer } from "@/src/lib/expo-player";

export async function GET() {
  const players = await prisma.expoPlayer.findMany({
    where: { scores: { some: {} } },
    select: {
      id: true,
      loginId: true,
      scores: { select: { points: true, createdAt: true }, orderBy: { createdAt: "asc" } },
    },
  });

  const ranked = players
    .map((player) => {
      const cumulative = player.scores.reduce((sum, row) => sum + row.points, 0);
      const reachedAt = player.scores[player.scores.length - 1]?.createdAt.getTime() ?? 0;
      return { id: player.id, loginId: player.loginId, cumulative, reachedAt };
    })
    .sort((a, b) => b.cumulative - a.cumulative || a.reachedAt - b.reachedAt || a.loginId.localeCompare(b.loginId));

  const entries = ranked.slice(0, 10).map((row) => ({
    loginId: row.loginId,
    cumulative: row.cumulative,
  }));

  const mePlayer = await currentExpoPlayer();
  const mineIndex = mePlayer ? ranked.findIndex((row) => row.id === mePlayer.id) : -1;
  const mine = mineIndex >= 0 ? ranked[mineIndex] : null;
  const me = mePlayer
    ? {
        loginId: mePlayer.loginId,
        cumulative: mine?.cumulative ?? 0,
        rank: mineIndex >= 0 ? mineIndex + 1 : null,
      }
    : null;

  return NextResponse.json({ entries, me });
}
