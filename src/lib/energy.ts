export const STAMINA_MAX = 24;
export const STAMINA_REGEN_MS = 3 * 60 * 1000;
export const STAMINA_COLLECT_COST = 1;
export const STAMINA_JOB_COST = 3;

export const TICKET_MAX = 5;
export const TICKET_REGEN_MS = 15 * 60 * 1000;
export const TICKET_DEFENSE_COST = 1;

export type Meter = {
  value: number;
  at: Date;
  nextMs: number;
};

export function regenMeter(
  value: number,
  lastAt: Date,
  max: number,
  intervalMs: number,
  now: Date,
): Meter {
  const current = Math.max(0, Math.min(max, Math.floor(value)));
  if (current >= max) {
    return { value: max, at: now, nextMs: 0 };
  }
  const elapsed = Math.max(0, now.getTime() - lastAt.getTime());
  const gained = Math.floor(elapsed / intervalMs);
  const next = Math.min(max, current + gained);
  const at =
    next >= max ? now : new Date(lastAt.getTime() + gained * intervalMs);
  const nextMs = next >= max ? 0 : Math.max(0, intervalMs - (now.getTime() - at.getTime()));
  return { value: next, at, nextMs };
}

export function spendMeter(
  value: number,
  lastAt: Date,
  max: number,
  intervalMs: number,
  cost: number,
  now: Date,
): Meter {
  const regen = regenMeter(value, lastAt, max, intervalMs, now);
  if (regen.value < cost) {
    throw new Error("충전될 때까지 기다려 주세요.");
  }
  const next = regen.value - cost;
  const at = regen.value >= max ? now : regen.at;
  const nextMs = next >= max ? 0 : Math.max(0, intervalMs - (now.getTime() - at.getTime()));
  return { value: next, at, nextMs };
}
