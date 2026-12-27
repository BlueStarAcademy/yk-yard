export const YARD_SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type YardSeason = (typeof YARD_SEASONS)[number];

export const YARD_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type YardMonth = (typeof YARD_MONTHS)[number];

/** 비우면 서울 달력의 이번 달 맵을 쓴다. 고정하려면 1~12를 넣는다. */
export const YARD_MONTH_OVERRIDE: YardMonth | null = null;

export type YardMonthInfo = {
  month: YardMonth;
  title: string;
  season: string;
  note: string;
  src: string;
};

const MONTH_COPY: Record<YardMonth, Omit<YardMonthInfo, "month" | "src">> = {
  1: { title: "1월", season: "한겨울", note: "눈 덮인 들판과 언 시냇가" },
  2: { title: "2월", season: "늦겨울", note: "눈이 녹으며 드러나는 마른 땅" },
  3: { title: "3월", season: "초봄", note: "해빙 뒤 올라오는 연둣빛 새싹" },
  4: { title: "4월", season: "봄", note: "벚꽃과 연둣빛 초원" },
  5: { title: "5월", season: "늦봄", note: "짙어지는 녹음과 들꽃" },
  6: { title: "6월", season: "초여름", note: "키가 큰 풀과 짙은 여름 잎" },
  7: { title: "7월", season: "한여름", note: "가장 짙은 녹음과 맑은 시내" },
  8: { title: "8월", season: "늦여름", note: "볕에 마른 누런빛 풀" },
  9: { title: "9월", season: "초가을", note: "가장자리부터 물드는 첫 단풍" },
  10: { title: "10월", season: "가을", note: "붉고 노란 절정 단풍" },
  11: { title: "11월", season: "늦가을", note: "잎이 지고 남은 갈색 들판" },
  12: { title: "12월", season: "초겨울", note: "서리와 첫눈이 앉은 언덕" },
};

export function yardMonthSrc(month: YardMonth) {
  return `/images/yard/seasons/month-${String(month).padStart(2, "0")}.webp`;
}

export const YARD_MONTH_MAPS: Record<YardMonth, string> = {
  1: yardMonthSrc(1),
  2: yardMonthSrc(2),
  3: yardMonthSrc(3),
  4: yardMonthSrc(4),
  5: yardMonthSrc(5),
  6: yardMonthSrc(6),
  7: yardMonthSrc(7),
  8: yardMonthSrc(8),
  9: yardMonthSrc(9),
  10: yardMonthSrc(10),
  11: yardMonthSrc(11),
  12: yardMonthSrc(12),
};

export const YARD_MONTH_INFO: YardMonthInfo[] = YARD_MONTHS.map((month) => ({
  month,
  src: YARD_MONTH_MAPS[month],
  ...MONTH_COPY[month],
}));

/** 기지 배경 맵이 덮는 월드 범위. 카메라가 멀어져도 한 장의 땅이 이어진다. */
export const YARD_MAP_WORLD = {
  minX: -340,
  maxX: 340,
  minZ: -340,
  maxZ: 340,
} as const;

/**
 * 월별 그림은 화면에서 바로 선 채로 한 장만 깐다.
 * 작업장보다 넓게 두어, 드래그하면 그림 끝까지 볼 수 있게 한다.
 * right/up은 아이소 카메라의 화면 오른쪽·위쪽을 땅 위에 투영한 방향이다.
 */
export const YARD_MONTH_WORLD = {
  centerX: 0,
  centerZ: 0,
  span: 204,
  rightX: 1,
  rightZ: 0,
  upX: 0,
  upZ: -1,
} as const;

export function yardMonthBounds() {
  const half = YARD_MONTH_WORLD.span / 2;
  return {
    minX: YARD_MONTH_WORLD.centerX - half,
    maxX: YARD_MONTH_WORLD.centerX + half,
    minZ: YARD_MONTH_WORLD.centerZ - half,
    maxZ: YARD_MONTH_WORLD.centerZ + half,
  };
}

/** 새 월별 맵은 화면 전체를 쓰도록 맞춰 두었다. */
export const YARD_MONTH_FRAME = { u0: 0, u1: 1, top: 0, bottom: 1 } as const;

export function isYardMonth(value: unknown): value is YardMonth {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 12;
}

export function parseYardMonth(value: string | string[] | null | undefined): YardMonth | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;
  const month = Number(raw);
  return isYardMonth(month) ? month : null;
}

export function yardMonthNow(now = new Date()): YardMonth {
  if (YARD_MONTH_OVERRIDE) return YARD_MONTH_OVERRIDE;
  const month = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", month: "numeric" }).format(now),
  );
  return isYardMonth(month) ? month : 1;
}

export function yardMonthInfo(month: YardMonth): YardMonthInfo {
  return YARD_MONTH_INFO[month - 1] ?? YARD_MONTH_INFO[0];
}

export function yardMonthMap(month = yardMonthNow()) {
  return YARD_MONTH_MAPS[month];
}

export function yardSeasonFromMonth(month: YardMonth): YardSeason {
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

export type YardFoliage =
  | "snow"
  | "thaw"
  | "bud"
  | "blossom"
  | "leaf"
  | "dry"
  | "turn"
  | "autumn"
  | "bare";

/** 월별 배경의 나무·덤불 상태에 맞춘다. */
export function yardFoliage(month: YardMonth): YardFoliage {
  if (month === 12 || month === 1) return "snow";
  if (month === 2) return "thaw";
  if (month === 3) return "bud";
  if (month === 4) return "blossom";
  if (month >= 5 && month <= 7) return "leaf";
  if (month === 8) return "dry";
  if (month === 9) return "turn";
  if (month === 10) return "autumn";
  return "bare";
}

export function yardShowsFlowers(month: YardMonth) {
  return month >= 4 && month <= 6;
}

export function yardSeasonNow(now = new Date()): YardSeason {
  return yardSeasonFromMonth(yardMonthNow(now));
}

export function yardSeasonMap(season = yardSeasonNow()) {
  const month = yardMonthNow();
  if (yardSeasonFromMonth(month) === season) return yardMonthMap(month);
  const fallback: Record<YardSeason, YardMonth> = {
    spring: 4,
    summer: 7,
    autumn: 10,
    winter: 1,
  };
  return yardMonthMap(fallback[season]);
}
