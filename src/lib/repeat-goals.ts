export const REPEAT_GOAL_IDS = ["collect", "jobs", "waves"] as const;
export type RepeatGoalId = (typeof REPEAT_GOAL_IDS)[number];

export type RepeatGoalProgress = {
  collectCount: number;
  jobClearCount: number;
  defenseWaves: number;
  collectClaimed: number;
  jobClaimed: number;
  waveClaimed: number;
};

export type RepeatGoalRow = {
  id: RepeatGoalId;
  title: string;
  summary: string;
  current: number;
  target: number;
  ready: boolean;
  rewardLabel: string;
  gold: number;
  boxes: number;
};

function targetOf(id: RepeatGoalId, claimed: number) {
  const step = claimed + 1;
  if (id === "collect") return 12 * step;
  if (id === "jobs") return 2 * step;
  return 8 * step;
}

function rewardOf(id: RepeatGoalId, claimed: number) {
  const step = claimed + 1;
  if (id === "collect") return { gold: 18 + step * 4, boxes: 0 };
  if (id === "jobs") return { gold: 22 + step * 4, boxes: 1 };
  return { gold: 26 + step * 6, boxes: 0 };
}

export function isRepeatGoalId(value: string): value is RepeatGoalId {
  return (REPEAT_GOAL_IDS as readonly string[]).includes(value);
}

export function repeatGoalsOpen(completedMissions: readonly string[], totalMissions: number) {
  return completedMissions.length >= totalMissions;
}

export function buildRepeatGoals(progress: RepeatGoalProgress): RepeatGoalRow[] {
  const rows: Array<{ id: RepeatGoalId; title: string; current: number; claimed: number }> = [
    {
      id: "collect",
      title: "누적 수거",
      current: progress.collectCount,
      claimed: progress.collectClaimed,
    },
    {
      id: "jobs",
      title: "누적 현장 성공",
      current: progress.jobClearCount,
      claimed: progress.jobClaimed,
    },
    {
      id: "waves",
      title: "누적 최후의 현장 웨이브",
      current: progress.defenseWaves,
      claimed: progress.waveClaimed,
    },
  ];
  return rows.map((row) => {
    const target = targetOf(row.id, row.claimed);
    const reward = rewardOf(row.id, row.claimed);
    return {
      id: row.id,
      title: row.title,
      summary: `${row.title} ${target}회를 채우면 받습니다. 날짜가 바뀌어도 그대로 기다립니다.`,
      current: Math.min(row.current, target),
      target,
      ready: row.current >= target,
      gold: reward.gold,
      boxes: reward.boxes,
      rewardLabel: reward.boxes > 0 ? `골드 ${reward.gold} · 일반 부품상자 ${reward.boxes}` : `골드 ${reward.gold}`,
    };
  });
}

export function claimedField(id: RepeatGoalId) {
  if (id === "collect") return "repeatCollectClaimed" as const;
  if (id === "jobs") return "repeatJobClaimed" as const;
  return "repeatWaveClaimed" as const;
}
