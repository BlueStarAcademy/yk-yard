export const SCOOP_TARGET_KG = 1000;
export const SCOOP_MAX_KG = 500;
export const SCOOP_COUNT = 3;
export const SCOOP_LIMIT_MS = 30000;
export const SCOOP_DUMP_MS = 800;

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
  if (diff === 0) return "신의 한 삽";
  if (diff > 0) return `초과 ${diff}kg`;
  return `${Math.abs(diff)}kg 부족`;
}
