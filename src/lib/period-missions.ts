import type { PeriodBucket, PeriodCounter } from "./mission-board";

export const DAILY_MISSION_IDS = [
  "daily-gacha",
  "daily-gear",
  "daily-machine",
  "daily-resource",
  "daily-gold",
] as const;

export const WEEKLY_MISSION_IDS = [
  "weekly-gacha",
  "weekly-gear",
  "weekly-machine",
  "weekly-resource",
  "weekly-gold",
] as const;

export type DailyMissionId = (typeof DAILY_MISSION_IDS)[number];
export type WeeklyMissionId = (typeof WEEKLY_MISSION_IDS)[number];
export type PeriodMissionId = DailyMissionId | WeeklyMissionId;

export type PeriodMissionJump =
  | { kind: "market" }
  | { kind: "shop" }
  | { kind: "machine"; brandId: string }
  | { kind: "jobs" }
  | { kind: "building"; buildingId: "goldPlant" | "exchange" };

export type PeriodMissionDef = {
  id: PeriodMissionId;
  tab: "daily" | "weekly";
  title: string;
  summary: string;
  counter: PeriodCounter;
  target: number;
  gold: number;
  diamonds: number;
  jump: PeriodMissionJump;
};

export const DAILY_MISSIONS: PeriodMissionDef[] = [
  {
    id: "daily-gacha",
    tab: "daily",
    title: "부품 뽑기",
    summary: "부품상자 1회",
    counter: "gacha",
    target: 1,
    gold: 12,
    diamonds: 1,
    jump: { kind: "market" },
  },
  {
    id: "daily-gear",
    tab: "daily",
    title: "부품 강화",
    summary: "부품 강화 1회",
    counter: "gearUpgrade",
    target: 1,
    gold: 12,
    diamonds: 1,
    jump: { kind: "shop" },
  },
  {
    id: "daily-machine",
    tab: "daily",
    title: "중장비 강화",
    summary: "중장비 부품 강화 1회",
    counter: "machineUpgrade",
    target: 1,
    gold: 10,
    diamonds: 1,
    jump: { kind: "machine", brandId: "yanmar" },
  },
  {
    id: "daily-resource",
    tab: "daily",
    title: "자원 수집",
    summary: "흙·골재·철근 40",
    counter: "resources",
    target: 40,
    gold: 14,
    diamonds: 1,
    jump: { kind: "jobs" },
  },
  {
    id: "daily-gold",
    tab: "daily",
    title: "골드 수집",
    summary: "골드 8",
    counter: "gold",
    target: 8,
    gold: 10,
    diamonds: 1,
    jump: { kind: "building", buildingId: "goldPlant" },
  },
];

export const WEEKLY_MISSIONS: PeriodMissionDef[] = [
  {
    id: "weekly-gacha",
    tab: "weekly",
    title: "부품 뽑기",
    summary: "부품상자 8회",
    counter: "gacha",
    target: 8,
    gold: 40,
    diamonds: 1,
    jump: { kind: "market" },
  },
  {
    id: "weekly-gear",
    tab: "weekly",
    title: "부품 강화",
    summary: "부품 강화 3회",
    counter: "gearUpgrade",
    target: 3,
    gold: 36,
    diamonds: 1,
    jump: { kind: "shop" },
  },
  {
    id: "weekly-machine",
    tab: "weekly",
    title: "중장비 강화",
    summary: "중장비 부품 강화 5회",
    counter: "machineUpgrade",
    target: 5,
    gold: 36,
    diamonds: 1,
    jump: { kind: "machine", brandId: "yanmar" },
  },
  {
    id: "weekly-resource",
    tab: "weekly",
    title: "자원 수집",
    summary: "흙·골재·철근 280",
    counter: "resources",
    target: 280,
    gold: 44,
    diamonds: 1,
    jump: { kind: "jobs" },
  },
  {
    id: "weekly-gold",
    tab: "weekly",
    title: "골드 수집",
    summary: "골드 40",
    counter: "gold",
    target: 40,
    gold: 30,
    diamonds: 1,
    jump: { kind: "building", buildingId: "exchange" },
  },
];

export const PERIOD_MISSIONS = [...DAILY_MISSIONS, ...WEEKLY_MISSIONS];

export function isDailyMissionId(value: string): value is DailyMissionId {
  return (DAILY_MISSION_IDS as readonly string[]).includes(value);
}

export function isWeeklyMissionId(value: string): value is WeeklyMissionId {
  return (WEEKLY_MISSION_IDS as readonly string[]).includes(value);
}

export function isPeriodMissionId(value: string): value is PeriodMissionId {
  return isDailyMissionId(value) || isWeeklyMissionId(value);
}

export function periodMissionOf(id: string) {
  return PERIOD_MISSIONS.find((mission) => mission.id === id) ?? null;
}

export type PeriodMissionRow = {
  id: PeriodMissionId;
  title: string;
  summary: string;
  current: number;
  target: number;
  ready: boolean;
  claimed: boolean;
  gold: number;
  diamonds: number;
  jump: PeriodMissionJump;
};

export function buildPeriodMissionRows(
  defs: PeriodMissionDef[],
  bucket: PeriodBucket,
): PeriodMissionRow[] {
  return defs.map((mission) => {
    const current = Math.min(mission.target, bucket[mission.counter]);
    const claimed = bucket.claimed.includes(mission.id);
    return {
      id: mission.id,
      title: mission.title,
      summary: mission.summary,
      current,
      target: mission.target,
      ready: !claimed && bucket[mission.counter] >= mission.target,
      claimed,
      gold: mission.gold,
      diamonds: mission.diamonds,
      jump: mission.jump,
    };
  });
}
