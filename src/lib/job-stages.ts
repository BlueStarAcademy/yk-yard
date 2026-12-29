import { JOBS, type JobId } from "./balance";

/** 자원수집 현장의 최고 스테이지. 사무소 레벨마다 3스테이지씩 열린다. */
export const JOB_STAGE_MAX = 30;
export const JOB_STAGES_PER_OFFICE = 3;

/** 재료 자원수집은 중장비 해금 순서로 하나씩 열린다. */
export const JOB_UNLOCK_ORDER: readonly JobId[] = [
  "load-dirt",
  "roll-grade",
  "stack-steel",
  "crush-gravel",
  "mill-road",
  "pave-asphalt",
  "haul-rubble",
  "crush-rock",
];

export const JOB_PREMIUM_ORDER: readonly JobId[] = ["gold-vein", "diamond-cut"];

/** 골드 현장은 사무소 5레벨, 다이아 현장은 사무소 6레벨부터. */
export const GOLD_JOB_OFFICE_LEVEL = 5;
export const DIAMOND_JOB_OFFICE_LEVEL = 6;

/** @deprecated 예전 체인 해금용. 지금은 장비 해금을 본다. */
export const JOB_UNLOCK_STAGE = 3;

export function previousUnlockJob(jobId: JobId) {
  const index = JOB_UNLOCK_ORDER.indexOf(jobId);
  return index > 0 ? JOB_UNLOCK_ORDER[index - 1] : null;
}

export function jobRequiredBrand(jobId: JobId) {
  return JOBS[jobId].brandId;
}

export function jobOfficeNeed(stage: number) {
  return Math.max(1, Math.ceil(jobStageOf(stage) / JOB_STAGES_PER_OFFICE));
}

export function jobStageCap(officeLevel: number) {
  const office = Math.max(1, Math.floor(officeLevel) || 1);
  return Math.max(JOB_STAGES_PER_OFFICE, Math.min(JOB_STAGE_MAX, office * JOB_STAGES_PER_OFFICE));
}

export function clampJobStageCap(stageCap: number) {
  return Math.max(1, Math.min(JOB_STAGE_MAX, Math.floor(stageCap) || 1));
}

export function jobStageOf(stage: number) {
  return Math.max(1, Math.min(JOB_STAGE_MAX, Math.floor(stage) || 1));
}

export function nextJobStage(clearedStage: number, stageCap = JOB_STAGE_MAX) {
  const cap = clampJobStageCap(stageCap);
  const cleared = Math.max(0, Math.min(JOB_STAGE_MAX, Math.floor(clearedStage) || 0));
  return Math.min(cap, cleared + 1);
}

export function jobStageUnlocked(stage: number, clearedStage: number, stageCap = JOB_STAGE_MAX) {
  const safe = jobStageOf(stage);
  const cap = clampJobStageCap(stageCap);
  return safe <= cap && safe <= nextJobStage(clearedStage, cap);
}

export function resolvedClearedStage(clearedStage: number, alreadyCleared: boolean) {
  const stored = Math.max(0, Math.floor(clearedStage) || 0);
  if (stored > 0) return Math.min(JOB_STAGE_MAX, stored);
  return alreadyCleared ? 1 : 0;
}

export type JobUnlockState = {
  ownedBrandIds: readonly string[];
  officeLevel: number;
  clearedStageOf: (id: JobId) => number;
};

export function jobUnlockOpen(jobId: JobId, state: JobUnlockState) {
  if (state.clearedStageOf(jobId) > 0) return true;
  if (jobId === "gold-vein") {
    return (
      state.officeLevel >= GOLD_JOB_OFFICE_LEVEL &&
      state.ownedBrandIds.includes("kleemann") &&
      state.clearedStageOf("crush-rock") >= 1
    );
  }
  if (jobId === "diamond-cut") {
    return state.officeLevel >= DIAMOND_JOB_OFFICE_LEVEL && state.clearedStageOf("gold-vein") >= 1;
  }
  return state.ownedBrandIds.includes(jobRequiredBrand(jobId));
}

export function jobLockLabel(jobId: JobId, state: JobUnlockState) {
  if (jobUnlockOpen(jobId, state)) return "";
  if (jobId === "gold-vein") {
    if (!state.ownedBrandIds.includes("kleemann") || state.clearedStageOf("crush-rock") < 1) {
      return "암석 파쇄 1스테이지";
    }
    return `사무소 Lv.${GOLD_JOB_OFFICE_LEVEL}`;
  }
  if (jobId === "diamond-cut") {
    if (state.clearedStageOf("gold-vein") < 1) return "금맥 고르기 1스테이지";
    return `사무소 Lv.${DIAMOND_JOB_OFFICE_LEVEL}`;
  }
  const brandId = jobRequiredBrand(jobId);
  if (brandId === "hamm") return "햄 롤러 해금";
  if (brandId === "manitou") return "마니또 해금";
  if (brandId === "johndeere") return "존디어 해금";
  if (brandId === "wirtgen") return "빌트겐 해금";
  if (brandId === "voegle") return "보겔 해금";
  if (brandId === "gehl") return "겔 해금";
  if (brandId === "kleemann") return "클래만 해금";
  return "장비 해금";
}

/** 예전 체인 API. 장비 해금이 없을 때는 닫힌 것으로 본다. */
export function jobChainOpen(
  jobId: JobId,
  regionOpen: boolean,
  clearedStageOf: (id: JobId) => number,
) {
  if (clearedStageOf(jobId) > 0) return true;
  if (!regionOpen) return false;
  return jobId === "load-dirt";
}

function t(stage: number) {
  return (jobStageOf(stage) - 1) / (JOB_STAGE_MAX - 1);
}

function lerp(stage: number, from: number, to: number) {
  return from + (to - from) * t(stage);
}

function scoopCountOf(stage: number) {
  const safe = jobStageOf(stage);
  if (safe >= 25) return 6;
  if (safe >= 16) return 5;
  if (safe >= 7) return 4;
  return 3;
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
    const count = scoopCountOf(safe);
    const slack = Math.round(lerp(safe, 130, 32));
    return { stage: safe, label: `${count}삽 · ±${slack}kg`, need: slack };
  }
  if (mode === "compact") {
    const need = 6 + Math.floor((safe - 1) * 0.55);
    return { stage: safe, label: `다짐 ${need}회`, need };
  }
  if (mode === "puzzle") {
    return { stage: safe, label: "텔레핸들러 출동", need: 1 };
  }
  if (mode === "runner") {
    const need = Math.round(lerp(safe, 12, 34));
    return { stage: safe, label: `건초 ${need}개`, need };
  }
  if (mode === "mill") {
    const passes = 3 + Math.round(t(safe) * 6);
    const need = Math.max(2, passes - 1);
    return {
      stage: safe,
      label: jobId === "gold-vein" ? `고르기 ${need}켜` : `절삭 ${need}켜`,
      need,
    };
  }
  if (mode === "pave") {
    const need = Math.round(lerp(safe, 16, 38));
    return {
      stage: safe,
      label: jobId === "diamond-cut" ? `고르기 ${need}점` : `포설 ${need}점`,
      need,
    };
  }
  if (mode === "haul") {
    const need = 8 + Math.floor((safe - 1) * 0.58);
    return { stage: safe, label: `운반 ${need}회`, need };
  }
  const need = 8 + Math.floor((safe - 1) * 0.48);
  return { stage: safe, label: `파쇄 ${need}개`, need };
}

export function scoopStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  const count = scoopCountOf(safe);
  return {
    count,
    targetKg: 1000,
    slackKg: jobStageGoal("load-dirt", safe).need,
    limitMs: Math.round(lerp(safe, 34000, 52000)),
    halfMs: Math.round(lerp(safe, 2100, 1450)),
    lastHalfMs: Math.round(lerp(safe, 3100, 2200)),
  };
}

export function compactStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  return {
    need: jobStageGoal("roll-grade", safe).need,
    limitMs: Math.round(lerp(safe, 28000, 44000)),
    hitWindow: Math.max(9, Math.round(lerp(safe, 18, 10))),
    cycleMs: Math.round(lerp(safe, 1900, 1280)),
  };
}

export function puzzleStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  return {
    limitMs: Math.round(lerp(safe, 54000, 82000)),
  };
}

export function runnerStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  return {
    need: jobStageGoal("crush-gravel", safe).need,
    limitMs: Math.round(lerp(safe, 52000, 74000)),
    gapMs: Math.round(lerp(safe, 1220, 760)),
    obstacleEvery: Math.max(2, 5 - Math.floor((safe - 1) / 7)),
  };
}

export function millStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  const passes = 3 + Math.round(t(safe) * 6);
  return {
    passes,
    need: jobStageGoal("mill-road", safe).need,
    limitMs: Math.round(lerp(safe, 32000, 50000)),
    band: Math.max(4, Math.round(lerp(safe, 12, 5))),
    fillMs: Math.round(lerp(safe, 1750, 1250)),
  };
}

export function paveStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  return {
    need: jobStageGoal("pave-asphalt", safe).need,
    limitMs: Math.round(lerp(safe, 24000, 42000)),
    band: Math.max(8, Math.round(lerp(safe, 18, 9))),
    drift: lerp(safe, 0.04, 0.1),
  };
}

export function haulStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  const need = jobStageGoal("haul-rubble", safe).need;
  return {
    rounds: need + 2,
    need,
    limitMs: Math.round(lerp(safe, 26000, 42000)),
  };
}

export function crushStageSpec(stage: number) {
  const safe = jobStageOf(stage);
  const need = jobStageGoal("crush-rock", safe).need;
  return {
    need,
    tries: need + 4,
    limitMs: Math.round(lerp(safe, 28000, 44000)),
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

export function jobPremiumPayout(
  jobId: JobId,
  success: boolean,
  stage: number,
  firstClear: boolean,
) {
  if (!success) return { gold: 0, diamonds: 0 };
  if (jobId === "gold-vein") return { gold: 1, diamonds: 0 };
  if (jobId === "diamond-cut") {
    const mark = jobStageOf(stage);
    const pays = firstClear && (mark === 10 || mark === 20 || mark === 30);
    return { gold: 0, diamonds: pays ? 1 : 0 };
  }
  return { gold: 0, diamonds: 0 };
}
