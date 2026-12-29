import { missionDailyKey, missionWeeklyKey } from "./mission-clock";

export const PERIOD_COUNTERS = [
  "gacha",
  "gearUpgrade",
  "machineUpgrade",
  "resources",
  "gold",
] as const;

export type PeriodCounter = (typeof PERIOD_COUNTERS)[number];

export type PeriodBucket = {
  gacha: number;
  gearUpgrade: number;
  machineUpgrade: number;
  resources: number;
  gold: number;
  claimed: string[];
};

export type MissionBoard = {
  dailyKey: string;
  weeklyKey: string;
  daily: PeriodBucket;
  weekly: PeriodBucket;
};

export type PeriodDelta = Partial<Record<PeriodCounter, number>>;

function emptyBucket(): PeriodBucket {
  return {
    gacha: 0,
    gearUpgrade: 0,
    machineUpgrade: 0,
    resources: 0,
    gold: 0,
    claimed: [],
  };
}

function asCount(value: unknown) {
  const n = Math.floor(Number(value) || 0);
  return n > 0 ? n : 0;
}

function asClaimed(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.length > 0);
}

function readBucket(value: unknown): PeriodBucket {
  if (!value || typeof value !== "object") return emptyBucket();
  const row = value as Record<string, unknown>;
  return {
    gacha: asCount(row.gacha),
    gearUpgrade: asCount(row.gearUpgrade),
    machineUpgrade: asCount(row.machineUpgrade),
    resources: asCount(row.resources),
    gold: asCount(row.gold),
    claimed: asClaimed(row.claimed),
  };
}

export function emptyMissionBoard(now = new Date()): MissionBoard {
  return {
    dailyKey: missionDailyKey(now),
    weeklyKey: missionWeeklyKey(now),
    daily: emptyBucket(),
    weekly: emptyBucket(),
  };
}

export function parseMissionBoard(raw: unknown, now = new Date()): MissionBoard {
  const dailyKey = missionDailyKey(now);
  const weeklyKey = missionWeeklyKey(now);
  if (!raw || typeof raw !== "object") return emptyMissionBoard(now);
  const row = raw as Record<string, unknown>;
  const dailyFresh = row.dailyKey === dailyKey;
  const weeklyFresh = row.weeklyKey === weeklyKey;
  return {
    dailyKey,
    weeklyKey,
    daily: dailyFresh ? readBucket(row.daily) : emptyBucket(),
    weekly: weeklyFresh ? readBucket(row.weekly) : emptyBucket(),
  };
}

export function applyPeriodDelta(board: MissionBoard, delta: PeriodDelta): MissionBoard {
  const nextDaily = { ...board.daily, claimed: [...board.daily.claimed] };
  const nextWeekly = { ...board.weekly, claimed: [...board.weekly.claimed] };
  for (const key of PERIOD_COUNTERS) {
    const add = Math.max(0, Math.floor(delta[key] ?? 0));
    if (!add) continue;
    nextDaily[key] += add;
    nextWeekly[key] += add;
  }
  return { ...board, daily: nextDaily, weekly: nextWeekly };
}

export function boardNeedsWrite(raw: unknown, board: MissionBoard) {
  if (!raw || typeof raw !== "object") return true;
  const row = raw as Record<string, unknown>;
  return row.dailyKey !== board.dailyKey || row.weeklyKey !== board.weeklyKey;
}
