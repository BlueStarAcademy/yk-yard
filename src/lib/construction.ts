import { buildDurationMs, upgradeDurationMs, type BuildingId } from "./balance";

export type ConstructionStage = 1 | 2 | 3;

/** 동시에 진행할 수 있는 건물 건설·업그레이드 수. 완료 대기 중인 건물도 한 칸을 차지한다. */
export const CONSTRUCTION_SLOTS = 3;
export const CONSTRUCTION_FULL_MESSAGE = `건물 작업은 동시에 ${CONSTRUCTION_SLOTS}개까지 가능합니다.`;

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
