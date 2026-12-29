export const COMPANY = {
  name: "YK건기",
  nameEn: "YK GEONGI",
  homepage: "https://www.sunnyyk.co.kr/",
  tagline: "전세계 명품 중장비, 최고의 가치를 전합니다",
  intro:
    "YK건기는 전 세계의 우수한 장비를 선별해 고객에게 최고의 가치를 제공하는 전문 건설기계·농기계 수입업체입니다. 25년간 대한민국 건설시장을 선도해 온 당사는 일본 YANMAR, 프랑스 MANITOU, 독일 WIRTGEN, 미국 JOHN DEERE의 국내 공식 파트너로 활동하고 있습니다.",
  subIntro:
    "전국 16개 직영 원스톱 센터에서 장비 구매·정비·부품·렌탈까지 한곳에서 지원합니다.",
  stats: [
    { value: "25+", label: "년 업력" },
    { value: "8", label: "글로벌 브랜드" },
    { value: "16", label: "전국 직영센터" },
    { value: "1시간", label: "서비스 네트워크" },
  ],
  services: [
    { title: "장비 구매·렌탈", desc: "견적부터 계약, 카탈로그까지 한곳에서" },
    { title: "정비·서비스", desc: "예방정비와 ON-TIME 서비스로 장비를 지킵니다" },
    { title: "순정 부품", desc: "YK건기 순정 부품으로 현장 가동률을 유지합니다" },
  ],
} as const;

export const BRAND_LINEUP = [
  {
    id: "yanmar",
    brandKo: "얀마",
    brandEn: "YANMAR",
    category: "굴착기",
    highlight: "미니 굴착기 시장 25년 1위",
    blurb: "좁은 현장에서도 힘 있게 파는 YK건기 대표 굴착기.",
    unlockMission: null,
  },
  {
    id: "hamm",
    brandKo: "햄",
    brandEn: "HAMM",
    category: "롤러",
    highlight: "도로 다짐의 글로벌 브랜드",
    blurb: "포장 면을 고르게 다져 현장을 마무리합니다.",
    unlockMission: "build-hangar",
  },
  {
    id: "manitou",
    brandKo: "마니또",
    brandEn: "MANITOU",
    category: "텔레핸들러",
    highlight: "프랑스 MANITOU 공식",
    blurb: "높은 곳까지 자재를 올리는 현장 만능 장비.",
    unlockMission: "hangar-2",
  },
  {
    id: "johndeere",
    brandKo: "존디어",
    brandEn: "JOHN DEERE",
    category: "트랙터",
    highlight: "국내 공식 파트너",
    blurb: "토공과 부지 정리에 강한 대형 동력 장비.",
    unlockMission: "office-3-gravel",
  },
  {
    id: "wirtgen",
    brandKo: "빌트겐",
    brandEn: "WIRTGEN",
    category: "도로 재생",
    highlight: "WIRTGEN GROUP",
    blurb: "낡은 도로를 걷어 새 포장의 바탕을 만듭니다.",
    unlockMission: "unlock-wirtgen",
  },
  {
    id: "voegle",
    brandKo: "보겔",
    brandEn: "VÖGELE",
    category: "아스팔트 포장",
    highlight: "포설기 글로벌 리더",
    blurb: "균일한 포장으로 신도시 도로를 완성합니다.",
    unlockMission: "office-4-steel",
  },
  {
    id: "gehl",
    brandKo: "겔",
    brandEn: "GEHL",
    category: "스키드 로더",
    highlight: "다목적 소형 장비",
    blurb: "좁은 기지 안에서도 자재를 빠르게 옮깁니다.",
    unlockMission: "stage-haul-1",
  },
  {
    id: "kleemann",
    brandKo: "클래만",
    brandEn: "KLEEMANN",
    category: "크러셔",
    highlight: "골재·채석 솔루션",
    blurb: "암석을 부수고 골라 현장 골재를 만듭니다.",
    unlockMission: "stage-rock-1",
  },
] as const;

export const LOGOS = {
  ykBlack: "/images/brand/yk-geongi-black.webp",
  ykWhite: "/images/brand/yk-geongi-white.webp",
  yanmar: "/images/brand/yanmar-mark.webp",
} as const;
