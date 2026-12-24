import { prisma } from "./prisma";
import { defenseScore, rankPlayers, type RankedPlayer } from "./ranking";
import { isDefenseDifficulty, type DefenseDifficulty } from "./defense";

const RANK_LIMIT = 50;

export async function defenseRanking(userId: string) {
  const runs = await prisma.defenseRun.findMany({
    where: { finishedAt: { not: null } },
    select: {
      success: true,
      wavesCleared: true,
      officeHp: true,
      difficulty: true,
      score: true,
      yard: {
        select: {
          userId: true,
          user: { select: { nickname: true } },
        },
      },
    },
  });

  const byUser = new Map<string, RankedPlayer>();
  for (const run of runs) {
    const difficulty: DefenseDifficulty = isDefenseDifficulty(run.difficulty)
      ? run.difficulty
      : "normal";
    const score =
      run.score > 0
        ? run.score
        : defenseScore({
            success: run.success,
            wavesCleared: run.wavesCleared,
            cleared: 0,
            officeHp: run.officeHp,
            difficulty,
          });
    const current = byUser.get(run.yard.userId) ?? {
      userId: run.yard.userId,
      nickname: run.yard.user.nickname,
      totalScore: 0,
      bestScore: 0,
      bestWaves: 0,
      bestDifficulty: "normal" as DefenseDifficulty,
      runs: 0,
    };
    current.totalScore += score;
    current.runs += 1;
    if (score > current.bestScore) {
      current.bestScore = score;
      current.bestWaves = run.wavesCleared;
      current.bestDifficulty = difficulty;
    }
    byUser.set(run.yard.userId, current);
  }

  const ranked = rankPlayers([...byUser.values()]);
  const rows = ranked.map((player, index) => ({
    rank: index + 1,
    nickname: player.nickname,
    profileImage: player.profileImage ?? null,
    totalScore: player.totalScore,
    bestScore: player.bestScore,
    bestWaves: player.bestWaves,
    bestDifficulty: player.bestDifficulty,
    runs: player.runs,
    me: player.userId === userId,
  }));
  const me = rows.find((row) => row.me) ?? null;
  return {
    me,
    rows: rows.slice(0, RANK_LIMIT),
  };
}
