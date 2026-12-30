import { buildRunnerCourse } from "../game/play/runner";
import { scoopDirtFactor } from "../game/play/scoop";
import { JOB_IDS, JOBS, JOB_MATERIAL_PAYOUT_MUL, jobLevelRewardMul, jobRewardAmounts, type JobId } from "./balance";
import {
  compactStageSpec,
  crushStageSpec,
  haulStageSpec,
  jobStageOf,
  millStageSpec,
  paveStageSpec,
  puzzleStageSpec,
  runnerStageSpec,
  scoopStageSpec,
} from "./job-stages";
import { MATERIAL_IDS, cost, type Cost } from "./materials";
import { TRADE_OFFERS, TRADE_SELL_RATE, tradeGold, tradeWorth } from "./trade";

export type JobRewardInput = { rewardBase: number; loadSize: number; level: number };
export type JobRunOutcome = { success: boolean; score: number; clearedMs: number };

/** 이전 지급량(0.4배) 기준 20 이하는 70%, 200 이상은 50%만 준다. 사이는 선형으로 줄인다. */
const CUT_START = 20;
const CUT_FULL = 200;
const KEEP_EARLY = 0.7;
const KEEP_LATE = 0.5;

export function jobMaterialKeep(previous: number) {
  const t = Math.max(0, Math.min(1, (previous - CUT_START) / (CUT_FULL - CUT_START)));
  return KEEP_EARLY + (KEEP_LATE - KEEP_EARLY) * t;
}

function scaledReward(raw: number) {
  const previous = Math.max(0, raw) * JOB_MATERIAL_PAYOUT_MUL;
  return previous * jobMaterialKeep(previous);
}

function timeBonus(ms: number) {
  return Math.max(0, 8 - Math.floor(ms / 10000));
}

type RunLimits = { minScore: number; maxScore: number; fastestMs: number; slowestMs: number };

const limitCache = new Map<string, RunLimits>();

/** 각 미니게임이 해당 스테이지에서 실제로 낼 수 있는 성공 점수와 소요 시간. */
export function jobRunLimits(jobId: JobId, stage: number): RunLimits {
  const safe = jobStageOf(stage);
  const key = `${jobId}:${safe}`;
  const cached = limitCache.get(key);
  if (cached) return cached;
  const job = JOBS[jobId];
  const fastestMs = Math.max(1000, job.minClearMs);
  let limits: RunLimits;
  switch (job.mode) {
    case "scoop": {
      const spec = scoopStageSpec(safe);
      limits = { minScore: spec.targetKg - spec.slackKg, maxScore: spec.targetKg, fastestMs, slowestMs: spec.limitMs };
      break;
    }
    case "compact": {
      const spec = compactStageSpec(safe);
      limits = { minScore: spec.need, maxScore: spec.need, fastestMs, slowestMs: spec.limitMs };
      break;
    }
    case "puzzle":
      limits = { minScore: 1, maxScore: 1, fastestMs, slowestMs: puzzleStageSpec(safe).limitMs };
      break;
    case "runner": {
      const spec = runnerStageSpec(safe);
      const hay = buildRunnerCourse(spec).filter((item) => item.kind === "hay").length;
      limits = { minScore: spec.need, maxScore: Math.max(spec.need, hay), fastestMs: spec.limitMs, slowestMs: spec.limitMs };
      break;
    }
    case "mill": {
      const spec = millStageSpec(safe);
      limits = { minScore: spec.need, maxScore: spec.passes, fastestMs, slowestMs: spec.limitMs };
      break;
    }
    case "pave": {
      const spec = paveStageSpec(safe);
      limits = { minScore: spec.need, maxScore: 40, fastestMs: spec.limitMs, slowestMs: spec.limitMs };
      break;
    }
    case "haul": {
      const spec = haulStageSpec(safe);
      limits = { minScore: spec.need, maxScore: spec.rounds, fastestMs, slowestMs: spec.limitMs };
      break;
    }
    default:
      // 파쇄는 첫 시도들 안에서 목표를 채우면 성공이고, 이후 실수로 점수가 줄거나 계속 늘 수 있다.
      limits = { minScore: 0, maxScore: 26, fastestMs, slowestMs: crushStageSpec(safe).limitMs };
  }
  limitCache.set(key, limits);
  return limits;
}

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, Number.isFinite(value) ? Math.floor(value) : low));
}

function baseOf(input: JobRewardInput) {
  return input.rewardBase * input.loadSize;
}

/** 서버 지급과 화면 범위가 함께 쓰는 재료 보상 총량. */
export function jobMaterialReward(jobId: JobId, stage: number, input: JobRewardInput, run: JobRunOutcome) {
  const job = JOBS[jobId];
  if (job.payout !== "materials") return 0;
  const base = baseOf(input);
  const limits = jobRunLimits(jobId, stage);
  const bonus = timeBonus(clamp(run.clearedMs, limits.fastestMs, limits.slowestMs));
  const mul = jobLevelRewardMul(input.level);
  if (job.mode === "scoop") {
    const reward = Math.round(scaledReward((base + bonus) * mul * scoopDirtFactor(run.score)));
    return run.success ? Math.max(1, reward) : reward;
  }
  if (!run.success) return Math.max(1, Math.floor(scaledReward(base) / 3));
  const score = clamp(run.score, limits.minScore, limits.maxScore);
  return Math.max(1, Math.round(scaledReward((base + bonus + score * 2) * mul)));
}

/** 성공하면 그 현장이 주는 재료는 종류마다 최소 1개. */
export function jobMaterialAmounts(jobId: JobId, reward: number, success: boolean): Cost {
  const amounts = jobRewardAmounts(jobId, reward);
  if (!success) return amounts;
  const weights = JOBS[jobId].rewards;
  for (const id of MATERIAL_IDS) {
    if (weights[id] > 0) amounts[id] = Math.max(1, amounts[id]);
  }
  return amounts;
}

/** 시간·점수·현장 레벨 보너스를 뺀 기본분. 결과 화면의 보너스 표시에만 쓴다. */
export function jobCoreReward(jobId: JobId, input: JobRewardInput, run: JobRunOutcome, reward: number) {
  const base = baseOf(input);
  if (JOBS[jobId].mode === "scoop") return Math.min(reward, Math.round(scaledReward(base * scoopDirtFactor(run.score))));
  return run.success ? Math.min(reward, Math.round(scaledReward(base))) : reward;
}

export function jobRewardBounds(jobId: JobId, stage: number, input: JobRewardInput) {
  if (JOBS[jobId].payout !== "materials") return { min: cost(), max: cost() };
  const limits = jobRunLimits(jobId, stage);
  const low = jobMaterialReward(jobId, stage, input, { success: true, score: limits.minScore, clearedMs: limits.slowestMs });
  const high = jobMaterialReward(jobId, stage, input, { success: true, score: limits.maxScore, clearedMs: limits.fastestMs });
  return { min: jobMaterialAmounts(jobId, low, true), max: jobMaterialAmounts(jobId, high, true) };
}

/** 교환소 판매가. 여러 판을 모아 팔 때 버려지지 않는 소수분까지 올림해 잡는다. */
export function jobSellValue(amounts: Cost) {
  let sold = 0;
  let worth = 0;
  for (const offer of TRADE_OFFERS) {
    sold += tradeGold("sell", offer, amounts[offer.material]);
    worth += tradeWorth(offer, amounts[offer.material]);
  }
  return Math.max(sold, Math.ceil(worth * TRADE_SELL_RATE - 1e-9));
}

export function bestMaterialSellValue(stage: number, inputOf: (jobId: JobId) => JobRewardInput) {
  let best = 0;
  for (const id of JOB_IDS) {
    if (JOBS[id].payout !== "materials") continue;
    best = Math.max(best, jobSellValue(jobRewardBounds(id, stage, inputOf(id)).max));
  }
  return best;
}

/** 금맥 고르기: 가장 비싼 재료 한 판 최대 판매가의 2배 + 20, 성적이 좋으면 최대 25% 추가. */
export const GOLD_JOB_MARGIN = 2;
export const GOLD_JOB_FLAT = 20;
export const GOLD_JOB_SKILL_BONUS = 0.25;

export function goldJobBounds(bestSell: number) {
  const min = Math.ceil(bestSell * GOLD_JOB_MARGIN) + GOLD_JOB_FLAT;
  return { min, max: Math.round(min * (1 + GOLD_JOB_SKILL_BONUS)) };
}

export function goldJobReward(bestSell: number, stage: number, run: JobRunOutcome) {
  if (!run.success) return 0;
  const { min, max } = goldJobBounds(bestSell);
  const limits = jobRunLimits("gold-vein", stage);
  const score = clamp(run.score, limits.minScore, limits.maxScore);
  const ms = clamp(run.clearedMs, limits.fastestMs, limits.slowestMs);
  const accuracy = (score - limits.minScore) / Math.max(1, limits.maxScore - limits.minScore);
  const speed = 1 - (ms - limits.fastestMs) / Math.max(1, limits.slowestMs - limits.fastestMs);
  return Math.round(min + (max - min) * ((accuracy + speed) / 2));
}

/** 원석 고르기 첫 클리어 확정 다이아. */
export const DIAMOND_FIRST_CLEAR: Readonly<Record<number, number>> = {
  5: 1,
  10: 2,
  15: 2,
  20: 3,
  25: 3,
  30: 5,
};

/** 그 밖의 성공에서 다이아 1개가 나올 확률. */
export function diamondJobChance(stage: number) {
  const safe = jobStageOf(stage);
  if (safe > 20) return 0.2;
  if (safe > 10) return 0.15;
  return 0.1;
}

export function diamondFirstClear(stage: number, clearedStage: number) {
  const safe = jobStageOf(stage);
  return safe > clearedStage ? (DIAMOND_FIRST_CLEAR[safe] ?? 0) : 0;
}

export function diamondJobBounds(stage: number, clearedStage: number) {
  const fixed = diamondFirstClear(stage, clearedStage);
  return fixed > 0
    ? { min: fixed, max: fixed, chance: 1 }
    : { min: 0, max: 1, chance: diamondJobChance(stage) };
}

export function diamondJobReward(stage: number, success: boolean, clearedStage: number, roll: number) {
  if (!success) return 0;
  const bounds = diamondJobBounds(stage, clearedStage);
  return roll < bounds.chance ? bounds.max : bounds.min;
}
