import { JOBS, type JobId } from "./balance";

export const JOB_STAGE_MAX = 30;

/** 자원수집 미니게임은 이 순서로 하나씩 열린다. 마당 진행과 같다. */
export const JOB_UNLOCK_ORDER: readonly JobId[] = [
  "load-dirt",
  "roll-grade",
  "crush-gravel",
  "mill-road",
  "haul-rubble",
  "crush-rock",
  "stack-steel",
  "pave-asphalt",
];

/** 앞 게임에서 이 스테이지까지 클리어해야 다음 게임이 열린다. */
export const JOB_UNLOCK_STAGE = 3;

export function previousUnlockJob(jobId: JobId) {
  const index = JOB_UNLOCK_ORDER.indexOf(jobId);
  return index > 0 ? JOB_UNLOCK_ORDER[index - 1] : null;
}

export function jobChainOpen(
  jobId: JobId,
  regionOpen: boolean,
  clearedStageOf: (id: JobId) => number,
) {
  if (clearedStageOf(jobId) > 0) return true;
  if (!regionOpen) return false;
  const previous = previousUnlockJob(jobId);
  if (!previous) return true;
  return clearedStageOf(previous) >= JOB_UNLOCK_STAGE;
}

export function jobStageOf(stage: number) {
  return Math.max(1, Math.min(JOB_STAGE_MAX, Math.floor(stage) || 1));
}

export function nextJobStage(clearedStage: number) {
  return Math.min(JOB_STAGE_MAX, Math.max(1, Math.floor(clearedStage) || 0) + 1);
}

export function jobStageUnlocked(stage: number, clearedStage: number) {
  const safe = jobStageOf(stage);
  return safe <= nextJobStage(clearedStage);
}

export function resolvedClearedStage(clearedStage: number, alreadyCleared: boolean) {
  const stored = Math.max(0, Math.floor(clearedStage) || 0);
  if (stored > 0) return Math.min(JOB_STAGE_MAX, stored);
  return alreadyCleared ? 1 : 0;
}

function t(stage: number) {
  return (jobStageOf(stage) - 1) / (JOB_STAGE_MAX - 1);
}

export type JobStageGoal = {
  stage: number;
  label: string;
  need: number;
};

export function jobStageGoal(jobId: JobId, stage: number): JobStageGoal {
  const safe = jobStageOf(stage);
  const mode = JOBS[jobId].mode;
  if (mode === "scoop") {
    const count = safe >= 21 ? 5 : safe >= 11 ? 4 : 3;
    const slack = Math.round(140 - t(safe) * 100);
    return { stage: safe, label: `${count}삽 · ±${slack}kg`, need: slack };
  }
  if (mode === "compact") {
    const need = 6 + Math.floor((safe - 1) / 3);
    return { stage: safe, label: `다짐 ${need}회`, need };
  }
  if (mode === "puzzle") {
    return { stage: safe, label: "텔레핸들러 출동", need: 1 };
  }
  if (mode === "runner") {
    const need = 10 + Math.floor((safe - 1) * 0.7);
    return { stage: safe, label: `건초 ${need}개`, need };
  }
  if (mode === "mill") {
    const passes = 3 + Math.floor((safe - 1) / 6);
    const need = Math.max(2, passes - 1);
    return { stage: safe, label: `절삭 ${need}켜`, need };
  }
  if (mode === "pave") {
    const need = 14 + Math.floor((safe - 1) / 2);
    return { stage: safe, label: `포설 ${need}점`, need };
  }
  if (mode === "haul") {
    const rounds = 8 + Math.floor((safe - 1) / 3);
    const need = Math.max(6, rounds - 2);
    return { stage: safe, label: `운반 ${need}회`, need };
  }
  const need = 7 + Math.floor((safe - 1) / 3);
  return { stage: safe, label: `파쇄 ${need}개`, need };
}

export function scoopStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  const count = safe >= 21 ? 5 : safe >= 11 ? 4 : 3;
  return {
    count,
    targetKg: 1000,
    slackKg: jobStageGoal("load-dirt", safe).need,
    limitMs: Math.round(30000 - t(safe) * 8000),
    halfMs: Math.round(2000 - t(safe) * 700),
    lastHalfMs: Math.round(3000 - t(safe) * 900),
  };
}

export function compactStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  return {
    need: jobStageGoal("roll-grade", safe).need,
    limitMs: Math.round(24000 - t(safe) * 4000),
    hitWindow: Math.max(8, Math.round(18 - t(safe) * 9)),
    cycleMs: Math.round(1900 - t(safe) * 700),
  };
}

export function puzzleStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  return {
    limitMs: Math.round(50000 - t(safe) * 18000),
  };
}

export function runnerStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  return {
    need: jobStageGoal("crush-gravel", safe).need,
    limitMs: 45000,
    gapMs: Math.round(1250 - t(safe) * 450),
    obstacleEvery: Math.max(2, 5 - Math.floor((safe - 1) / 8)),
  };
}

export function millStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  const passes = 3 + Math.floor((safe - 1) / 6);
  return {
    passes,
    need: jobStageGoal("mill-road", safe).need,
    limitMs: Math.round(28000 - t(safe) * 6000),
    band: Math.max(4, Math.round(12 - t(safe) * 7)),
    fillMs: Math.round(1700 - t(safe) * 500),
  };
}

export function paveStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  return {
    need: jobStageGoal("pave-asphalt", safe).need,
    limitMs: Math.round(20000 + t(safe) * 4000),
    band: Math.max(8, Math.round(18 - t(safe) * 9)),
    drift: 0.04 + t(safe) * 0.05,
  };
}

export function haulStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  const rounds = 8 + Math.floor((safe - 1) / 3);
  return {
    rounds,
    need: jobStageGoal("haul-rubble", safe).need,
    limitMs: Math.round(22000 - t(safe) * 4000),
  };
}

export function crushStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  return {
    need: jobStageGoal("crush-rock", safe).need,
    tries: 10 + Math.floor((safe - 1) / 4),
    limitMs: Math.round(24000 - t(safe) * 5000),
  };
}

export function jobStageCleared(
  jobId: JobId,
  stage: number,
  loads: number,
  score: number,
  successes: number,
) {
  const goal = jobStageGoal(jobId, stage);
  const mode = JOBS[jobId].mode;
  if (mode === "scoop") {
    const spec = scoopStageSpec(stage);
    return loads >= spec.count && Math.abs(score - spec.targetKg) <= spec.slackKg;
  }
  if (mode === "mill" || mode === "crush") return successes >= goal.need;
  return loads >= goal.need;
}
