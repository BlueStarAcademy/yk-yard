export const RUNNER_LIMIT_MS = 45000;
export const RUNNER_HAY_TOTAL = 47;

export type RunnerItem = {
  id: number;
  atMs: number;
  lane: 0 | 1 | 2;
  kind: "hay" | "rock" | "gate";
};

export function runnerGap(elapsedMs: number) {
  if (elapsedMs >= 30000) return 750;
  if (elapsedMs >= 15000) return 1000;
  return 1250;
}

export function buildRunnerCourse(): RunnerItem[] {
  const items: RunnerItem[] = [];
  let at = 900;
  let hay = 0;
  let id = 0;
  const lanes: Array<0 | 1 | 2> = [1, 1, 2, 0, 1, 2, 0, 2, 1, 0];
  while (hay < RUNNER_HAY_TOTAL && at < RUNNER_LIMIT_MS - 400) {
    const lane = hay < 2 ? 1 : lanes[hay % lanes.length];
    items.push({ id: id++, atMs: at, lane, kind: "hay" });
    hay += 1;
    if (hay > 3 && hay % 4 === 0) {
      const blockLane = ((lane + 1) % 3) as 0 | 1 | 2;
      items.push({
        id: id++,
        atMs: at + Math.floor(runnerGap(at) * 0.45),
        lane: blockLane,
        kind: hay % 8 === 0 ? "gate" : "rock",
      });
    }
    at += runnerGap(at);
  }
  return items;
}

export function trailerSlots(hay: number) {
  return 1 + Math.floor(Math.max(0, hay) / 5);
}
