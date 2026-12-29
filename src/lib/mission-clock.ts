/** 일일·주간 미션 리셋 기준 시간대. 기지 시즌과 같다. */
export const MISSION_TIMEZONE = "Asia/Seoul";

function seoulParts(now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: MISSION_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(now);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return {
    year: Number(read("year")),
    month: Number(read("month")),
    day: Number(read("day")),
    weekday: read("weekday"),
  };
}

function ymd(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function addUtcDays(year: number, month: number, day: number, delta: number) {
  const date = new Date(Date.UTC(year, month - 1, day + delta));
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/** Asia/Seoul 달력의 오늘 날짜 키. 매일 00:00에 바뀐다. */
export function missionDailyKey(now = new Date()) {
  const { year, month, day } = seoulParts(now);
  return ymd(year, month, day);
}

/** Asia/Seoul 기준 이번 주 월요일 날짜 키. 월요일 00:00에 바뀐다. */
export function missionWeeklyKey(now = new Date()) {
  const { year, month, day, weekday } = seoulParts(now);
  const index = WEEKDAY_INDEX[weekday] ?? 1;
  const mondayOffset = index === 0 ? -6 : 1 - index;
  const monday = addUtcDays(year, month, day, mondayOffset);
  return ymd(monday.year, monday.month, monday.day);
}
