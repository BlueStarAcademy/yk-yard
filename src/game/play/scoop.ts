export const SCOOP_TARGET_KG = 1000;
export const SCOOP_MAX_KG = 500;
export const SCOOP_COUNT = 3;
export const SCOOP_LIMIT_MS = 30000;
export const SCOOP_DUMP_MS = 800;

export function scoopHalfMs(index: number) {
  return index >= 2 ? 3000 : 2000;
}

export function scoopWeight(elapsedMs: number, index: number) {
  const half = scoopHalfMs(index);
  const cycle = half * 2;
  const t = Math.max(0, elapsedMs) % cycle;
  const rising = t <= half;
  const ratio = rising ? t / half : 1 - (t - half) / half;
  return Math.max(0, Math.min(SCOOP_MAX_KG, Math.round(ratio * SCOOP_MAX_KG)));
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
