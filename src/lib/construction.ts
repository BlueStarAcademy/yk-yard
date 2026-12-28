import { buildDurationMs, upgradeDurationMs, type BuildingId } from "./balance";

export type ConstructionStage = 1 | 2 | 3;

export function constructionState(
  id: BuildingId,
  built: boolean,
  level: number,
  until: string,
  now: number,
) {
  const duration = built ? upgradeDurationMs(id, level) : buildDurationMs(id);
  const remaining = Math.max(0, Date.parse(until) - now);
  const progress = Math.min(1, Math.max(0, 1 - remaining / duration));
  const stage: ConstructionStage = progress < 1 / 3 ? 1 : progress < 2 / 3 ? 2 : 3;
  return { stage, progress, remaining, ready: remaining <= 0 };
}
