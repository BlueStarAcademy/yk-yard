export const SCOOP_TARGET_KG = 1000;
export const SCOOP_MAX_KG = 500;
export const SCOOP_COUNT = 3;
export const SCOOP_LIMIT_MS = 30000;
export const SCOOP_DUMP_MS = 800;
export const SCOOP_MAX_POINTS = 1000;
export const SCOOP_PENALTY_PER_KG = 5;

/** 1,000kg이면 1,000점. 1kg 차이마다 5점 감점. 음수는 0점으로 바닥. */
export function scoopPoints(totalKg: number) {
  const kg = Number.isFinite(totalKg) ? totalKg : 0;
  return Math.max(0, SCOOP_MAX_POINTS - SCOOP_PENALTY_PER_KG * Math.abs(kg - SCOOP_TARGET_KG));
}

export function scoopHalfMs(index: number, halfMs = 2000, lastHalfMs = 3000) {
  return index >= 2 ? lastHalfMs : halfMs;
}

export function scoopRatio(elapsedMs: number, index: number, halfMs = 2000, lastHalfMs = 3000) {
  const half = scoopHalfMs(index, halfMs, lastHalfMs);
  const cycle = half * 2;
  const t = Math.max(0, elapsedMs) % cycle;
  const rising = t <= half;
  return rising ? t / half : 1 - (t - half) / half;
}

export function scoopWeight(elapsedMs: number, index: number, halfMs = 2000, lastHalfMs = 3000) {
  return Math.max(0, Math.min(SCOOP_MAX_KG, Math.round(scoopRatio(elapsedMs, index, halfMs, lastHalfMs) * SCOOP_MAX_KG)));
}

export function scoopRemainLabel(totalKg: number) {
  const left = SCOOP_TARGET_KG - totalKg;
  if (left > 0) return `남은 ${left}kg`;
  if (left < 0) return `초과 ${-left}kg`;
  return "목표 도착";
}

export function scoopError(totalKg: number) {
  return Math.abs(totalKg - SCOOP_TARGET_KG);
}

export function scoopLabel(totalKg: number) {
  const diff = totalKg - SCOOP_TARGET_KG;
  if (diff === 0) return "퍼펙트 로드";
  if (diff > 0) return `초과 ${diff}kg`;
  return `${Math.abs(diff)}kg 부족`;
}

/** 1,000kg에 가까울수록 1에 가깝고, 200kg 이상 빗나가면 0. */
export function scoopDirtFactor(totalKg: number) {
  return scoopPoints(totalKg) / SCOOP_MAX_POINTS;
}
