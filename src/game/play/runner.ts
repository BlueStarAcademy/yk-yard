export const RUNNER_LIMIT_MS = 45000;
export const RUNNER_HAY_TOTAL = 47;

export type RunnerItem = {
  id: number;
  atMs: number;
  lane: 0 | 1 | 2;
  kind: "hay" | "rock" | "gate";
};

export function runnerGap(elapsedMs: number, baseGap = 1250) {
  if (elapsedMs >= 30000) return Math.round(baseGap * 0.62);
  if (elapsedMs >= 15000) return Math.round(baseGap * 0.8);
  return baseGap;
}

export function buildRunnerCourse(opts?: { limitMs?: number; gapMs?: number; obstacleEvery?: number }): RunnerItem[] {
  const limitMs = opts?.limitMs ?? RUNNER_LIMIT_MS;
  const gapMs = opts?.gapMs ?? 1250;
  const obstacleEvery = Math.max(2, opts?.obstacleEvery ?? 4);
  const items: RunnerItem[] = [];
  let at = 900;
  let hay = 0;
  let id = 0;
  const lanes: Array<0 | 1 | 2> = [1, 1, 2, 0, 1, 2, 0, 2, 1, 0];
  while (hay < RUNNER_HAY_TOTAL && at < limitMs - 400) {
    const lane = hay < 2 ? 1 : lanes[hay % lanes.length];
    items.push({ id: id++, atMs: at, lane, kind: "hay" });
    hay += 1;
    if (hay > 3 && hay % obstacleEvery === 0) {
      const blockLane = ((lane + 1) % 3) as 0 | 1 | 2;
      items.push({
        id: id++,
        atMs: at + Math.floor(runnerGap(at, gapMs) * 0.45),
        lane: blockLane,
        kind: hay % (obstacleEvery * 2) === 0 ? "gate" : "rock",
      });
    }
    at += runnerGap(at, gapMs);
  }
  return items;
}

export function trailerSlots(hay: number) {
  return 1 + Math.floor(Math.max(0, hay) / 5);
}
