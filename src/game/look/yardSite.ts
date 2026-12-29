/** 공사현장 작업 바닥. 사각 경계 밖은 월별 배경이 이어진다. */
export const YARD_SITE_MAP = "/images/yard/site-construction.webp?v=dirt9";

export const YARD_SITE_WORLD = {
  minX: -28.2,
  maxX: 28.2,
  minZ: -28.2,
  maxZ: 28.2,
} as const;

/** 공사현장 흙 마당 휀스. 맵 가장자리 안쪽에 맞춰 둥근 모서리를 따른다. */
export const YARD_SITE_FENCE = {
  inset: 0.72,
  radius: 1.55,
} as const;
