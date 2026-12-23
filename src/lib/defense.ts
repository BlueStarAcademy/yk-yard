import { BRAND_LINEUP } from "./company";
import {
  defenseBonusFromCollection,
  stocksFromLevels,
  type GearDefenseBonus,
  type GearId,
} from "./gear";
import type { PartLevels } from "./parts";

export const DEFENSE_DIFFICULTIES = ["normal", "hard", "hell"] as const;
export type DefenseDifficulty = (typeof DEFENSE_DIFFICULTIES)[number];

export const DEFENSE_DIFFICULTY_META: Record<
  DefenseDifficulty,
  {
    id: DefenseDifficulty;
    name: string;
    summary: string;
    hp: number;
    speed: number;
    hit: number;
    extraCount: number;
    reward: number;
    unlockAfter: DefenseDifficulty | null;
  }
> = {
  normal: {
    id: "normal",
    name: "노멀",
    summary: "기본 체력·속도의 일거리로 80웨이브를 막습니다",
    hp: 1,
    speed: 1,
    hit: 1,
    extraCount: 0,
    reward: 1,
    unlockAfter: null,
  },
  hard: {
    id: "hard",
    name: "하드",
    summary: "일거리 체력·속도·피해가 오르고, 웨이브마다 1대가 더 옵니다",
    hp: 1.5,
    speed: 1.1,
    hit: 1.2,
    extraCount: 1,
    reward: 1.65,
    unlockAfter: "normal",
  },
  hell: {
    id: "hell",
    name: "헬",
    summary: "사무소 피해가 가장 크고, 웨이브마다 2대가 더 오며 보상도 최대입니다",
    hp: 2.15,
    speed: 1.2,
    hit: 1.45,
    extraCount: 2,
    reward: 2.4,
    unlockAfter: "hard",
  },
};

export function isDefenseDifficulty(value: string): value is DefenseDifficulty {
  return (DEFENSE_DIFFICULTIES as readonly string[]).includes(value);
}

export function difficultyMeta(id: DefenseDifficulty) {
  return DEFENSE_DIFFICULTY_META[id];
}

export const DEFENSE_WAVES = 80;
/** 이 웨이브 수를 막기 전에 나가면 티켓을 돌려준다. */
export const DEFENSE_REFUND_BEFORE_WAVES = 1;
export const DEFENSE_MAX_MS = 12 * 60 * 1000;
export const DEFENSE_MIN_WIN_MS = 90000;
export const OFFICE_BASE_HP = 80;
export const START_GOLD = 50;
export const START_DIAMONDS = 1;
export const SUMMON_COST = 20;

export const SUMMON_COSTS: Record<string, number> = {
  yanmar: 20,
  hamm: 24,
  manitou: 26,
  johndeere: 28,
  wirtgen: 30,
  voegle: 32,
  gehl: 34,
  kleemann: 36,
};

export function summonCost(brandId: string) {
  return SUMMON_COSTS[brandId] ?? SUMMON_COST;
}

export function sellRefund(brandId: string, level: number) {
  const base = summonCost(brandId);
  return Math.max(1, Math.floor(base * 0.45 * Math.max(1, level)));
}

export const REPLACE_COST = 2;
export const STRENGTHEN_COST = 2;
export const STRENGTHEN_MAX = 5;
export const MATCH_LEVEL_MAX = 5;
export const REPAIR_HP_PER_LEVEL = 6;
export const DEFENSE_MAX_SPEED = 3;

/** 타워디펜스 전역 버프. 강화부품으로 단계 구매. */
export const FIELD_BUFFS = [
  {
    id: "payroll",
    name: "정산특근",
    summary: "일거리 처치·스킬 중장비코인 획득량 증가",
    effect: "중장비코인 +20%/Lv",
    baseCost: 2,
  },
  {
    id: "satisfaction",
    name: "준공만족",
    summary: "보스·호출 보스에게 가하는 피해 증가",
    effect: "보스 피해 +25%/Lv",
    baseCost: 3,
  },
  {
    id: "rushjob",
    name: "돌관공사",
    summary: "전 중장비 일처리(공격) 속도 증가",
    effect: "공속 +1단계/Lv",
    baseCost: 2,
  },
  {
    id: "efficiency",
    name: "현장능률",
    summary: "소환된 모든 중장비 일능률(공격력) 증가",
    effect: "공격력 +18%/Lv",
    baseCost: 3,
  },
  {
    id: "radius",
    name: "작업반경",
    summary: "전 중장비 작업 사거리 확대",
    effect: "사거리 +0.7/Lv",
    baseCost: 2,
  },
  {
    id: "traffic",
    name: "교통통제",
    summary: "들어오는 일거리 이동 속도 둔화",
    effect: "일거리 둔화 +4%/Lv",
    baseCost: 2,
  },
  {
    id: "repair",
    name: "사무소보수",
    summary: "매 웨이브가 끝날 때 사무소를 수리",
    effect: "웨이브 종료 시 HP +6/Lv",
    baseCost: 2,
  },
] as const;

export type FieldBuffId = (typeof FIELD_BUFFS)[number]["id"];

export type FieldBuffLevels = Record<FieldBuffId, number>;

export function emptyFieldBuffs(): FieldBuffLevels {
  return {
    payroll: 0,
    satisfaction: 0,
    rushjob: 0,
    efficiency: 0,
    radius: 0,
    traffic: 0,
    repair: 0,
  };
}

export function isFieldBuffId(value: string): value is FieldBuffId {
  return FIELD_BUFFS.some((buff) => buff.id === value);
}

export function fieldBuffOf(id: FieldBuffId) {
  return FIELD_BUFFS.find((buff) => buff.id === id) ?? FIELD_BUFFS[0];
}

/** 버프별 강화부품 비용 (현재 단계 기준 다음 구매가). */
export function strengthenCost(buffId: FieldBuffId, level: number) {
  const buff = fieldBuffOf(buffId);
  return buff.baseCost + Math.max(0, level);
}

export function buffLevel(battle: { buffs: FieldBuffLevels }, id: FieldBuffId) {
  return Math.max(0, battle.buffs[id] ?? 0);
}

export function fieldGoldMul(battle: { buffs: FieldBuffLevels }) {
  return 1 + buffLevel(battle, "payroll") * 0.2;
}

export function fieldBossMul(battle: { buffs: FieldBuffLevels }) {
  return 1 + buffLevel(battle, "satisfaction") * 0.25;
}

export function fieldPowerMul(battle: { buffs: FieldBuffLevels }) {
  return 1 + buffLevel(battle, "efficiency") * 0.18;
}

export function fieldBuffReach(battle: { buffs: FieldBuffLevels }) {
  return buffLevel(battle, "radius") * 0.7;
}

export function fieldBuffIntervalCut(battle: { buffs: FieldBuffLevels }) {
  return buffLevel(battle, "rushjob") * 32;
}

export function fieldBuffSlow(battle: { buffs: FieldBuffLevels }) {
  return Math.max(0, Math.min(0.28, buffLevel(battle, "traffic") * 0.04));
}

export function fieldRepairAmount(battle: { buffs: FieldBuffLevels }) {
  return buffLevel(battle, "repair") * REPAIR_HP_PER_LEVEL;
}

function repairOfficeAfterWave(battle: DefenseBattle) {
  const heal = fieldRepairAmount(battle);
  if (heal <= 0) return;
  battle.officeHp = Math.min(battle.officeMax, battle.officeHp + heal);
}

export function activeFieldBuffSummary(buffs: FieldBuffLevels) {
  return FIELD_BUFFS.filter((buff) => (buffs[buff.id] ?? 0) > 0).map((buff) => ({
    id: buff.id,
    name: buff.name,
    level: buffs[buff.id] ?? 0,
  }));
}
export const SLOT_COUNT = 12;
export const BOSS_WAVES = [20, 40, 60, 80] as const;
export const BOSS_CALL_COOLDOWN_MS = 180000;
export const WAVE_COUNTDOWN_MS = 10000;
export const WAVE_ANNOUNCE_MS = 2800;

export const WAVE_THEME_IDS = [
  "dirt",
  "rock",
  "steel",
  "pave",
  "rubble",
  "swarm",
  "dual",
  "rush",
  "mixed",
  "boss",
] as const;
export type WaveThemeId = (typeof WAVE_THEME_IDS)[number];

export const WORK_KINDS = ["dirt", "rock", "steel", "pave", "rubble"] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

export const WORK_META: Record<WorkKind, { name: string; color: string }> = {
  dirt: { name: "흙", color: "#b45309" },
  rock: { name: "석재", color: "#6b7280" },
  steel: { name: "철재", color: "#334155" },
  pave: { name: "포장", color: "#111827" },
  rubble: { name: "잔해", color: "#92400e" },
};

export const LEVEL_NAMES = ["", "일반", "숙련", "전문", "특급", "명장"] as const;

export function defenseGradeClass(level: number) {
  const safe = Math.min(MATCH_LEVEL_MAX, Math.max(1, Math.trunc(level) || 1));
  return `is-grade-${safe}`;
}

/** 짧은 직교 S자. 일거리는 이 중심선을 따라 이동한다. */
export const DEFENSE_PATH = [
  { x: 14, y: 16 },
  { x: 86, y: 16 },
  { x: 86, y: 38 },
  { x: 14, y: 38 },
  { x: 14, y: 60 },
  { x: 86, y: 60 },
  { x: 86, y: 76 },
  { x: 50, y: 76 },
  { x: 50, y: 84 },
] as const;

/** 길 반폭(맵 좌표 %). 일거리 차선도 이 안쪽에 둔다. */
export const DEFENSE_ROAD_HALF = 3.8;

export const DEFENSE_SLOTS = [
  { id: 0, x: 28, y: 27 },
  { id: 1, x: 44, y: 27 },
  { id: 2, x: 60, y: 27 },
  { id: 3, x: 74, y: 27 },
  { id: 4, x: 26, y: 49 },
  { id: 5, x: 42, y: 49 },
  { id: 6, x: 58, y: 49 },
  { id: 7, x: 74, y: 49 },
  { id: 8, x: 24, y: 70 },
  { id: 9, x: 40, y: 70 },
  { id: 10, x: 60, y: 70 },
  { id: 11, x: 74, y: 70 },
] as const;

export const WAVE_BOSSES: Record<number, string> = {
  20: "야근의 김부장",
  40: "잔업의 이본부장",
  60: "마감의 박이사",
  80: "준공왕 최사장",
};

export const CALL_BOSSES = [
  "무단침입 최순찰",
  "민원폭탄 정주무관",
  "돌관공사 강현장소장",
  "안전점검 윤감사관",
  "설계변경 송팀장",
  "준공반려 배수석",
] as const;

const AFFINITY: Record<string, Record<WorkKind, number>> = {
  yanmar: { dirt: 2.05, rock: 1.15, steel: 0.52, pave: 0.62, rubble: 1.05 },
  hamm: { dirt: 0.48, rock: 0.55, steel: 0.5, pave: 2.2, rubble: 0.68 },
  manitou: { dirt: 0.52, rock: 0.58, steel: 2.2, pave: 0.48, rubble: 1.12 },
  johndeere: { dirt: 1.9, rock: 0.82, steel: 0.52, pave: 0.5, rubble: 1.38 },
  wirtgen: { dirt: 0.68, rock: 1.5, steel: 0.52, pave: 1.75, rubble: 0.92 },
  voegle: { dirt: 0.42, rock: 0.48, steel: 0.48, pave: 2.1, rubble: 0.5 },
  gehl: { dirt: 1.18, rock: 0.55, steel: 0.82, pave: 0.52, rubble: 2.15 },
  kleemann: { dirt: 0.48, rock: 2.25, steel: 0.68, pave: 0.82, rubble: 1.22 },
};

const SKILLS: Record<string, { name: string; kind: "bonus" | "slow" | "splash" | "gold" }> = {
  yanmar: { name: "굴착", kind: "bonus" },
  hamm: { name: "다짐", kind: "slow" },
  manitou: { name: "인양", kind: "bonus" },
  johndeere: { name: "정지", kind: "splash" },
  wirtgen: { name: "절삭", kind: "splash" },
  voegle: { name: "포설", kind: "slow" },
  gehl: { name: "정리", kind: "gold" },
  kleemann: { name: "파쇄", kind: "bonus" },
};

const KIND_CYCLE: WorkKind[] = ["dirt", "rubble", "rock", "pave", "steel"];

const PATH_LENGTHS = (() => {
  const lengths = [0];
  for (let i = 1; i < DEFENSE_PATH.length; i += 1) {
    const prev = DEFENSE_PATH[i - 1];
    const next = DEFENSE_PATH[i];
    lengths.push(lengths[i - 1] + Math.hypot(next.x - prev.x, next.y - prev.y));
  }
  return lengths;
})();

const PATH_TOTAL = PATH_LENGTHS[PATH_LENGTHS.length - 1];

export type DefenseAction =
  | { atMs: number; type: "summon"; brandId: string; slot: number }
  | { atMs: number; type: "merge"; from: number; to: number }
  | { atMs: number; type: "move"; from: number; to: number }
  | { atMs: number; type: "sell"; slot: number }
  | { atMs: number; type: "replace"; slot: number }
  | { atMs: number; type: "strengthen"; buffId: FieldBuffId }
  | { atMs: number; type: "callBoss" };

export type DefenseMachine = {
  brandId: string;
  brandKo: string;
  category: string;
  strongAt: string;
  skill: string;
  cost: number;
  parts: PartLevels;
  power: number;
  intervalMs: number;
  reach: number;
  skillPower: number;
};

export type DefenseLoadout = {
  officeHp: number;
  machines: DefenseMachine[];
  startGold?: number;
  startDiamonds?: number;
  seed?: number;
  difficulty?: DefenseDifficulty;
  gear?: Partial<Record<GearId, number>>;
};

export type WorkItem = {
  id: number;
  wave: number;
  kind: WorkKind;
  name: string;
  boss: boolean;
  called: boolean;
  hp: number;
  maxHp: number;
  progress: number;
  speed: number;
  hit: number;
  slowUntil: number;
};

export type DefenseUnit = {
  id: number;
  brandId: string;
  brandKo: string;
  skill: string;
  level: number;
  slot: number;
  nextWorkAt: number;
  hits: number;
};

export type DefenseBattle = {
  timeMs: number;
  officeHp: number;
  officeMax: number;
  gold: number;
  diamonds: number;
  /** 이름 있는 전역 버프 단계. 소환 장비·중장비코인·보스 피해·일거리에 적용. */
  buffs: FieldBuffLevels;
  difficulty: DefenseDifficulty;
  gear: GearDefenseBonus;
  wave: number;
  wavesCleared: number;
  wavePhase: "countdown" | "active";
  waveStartsAt: number;
  waveAnnounceUntil: number;
  waveTheme: WaveThemeId;
  waveThemeLabel: string;
  queue: Array<{ kind: WorkKind; boss: boolean; name: string }>;
  nextCallAt: number;
  calledCount: number;
  callName: string;
  nextSpawnAt: number;
  works: WorkItem[];
  catalog: DefenseMachine[];
  units: DefenseUnit[];
  cleared: number;
  nextWorkId: number;
  nextUnitId: number;
  rng: number;
  done: boolean;
  success: boolean;
};

export function affinityOf(brandId: string, kind: WorkKind) {
  return AFFINITY[brandId]?.[kind] ?? 0.8;
}

export function strongWorkName(brandId: string) {
  const row = AFFINITY[brandId] ?? AFFINITY.yanmar;
  const best = WORK_KINDS.reduce((winner, kind) => (row[kind] > row[winner] ? kind : winner), WORK_KINDS[0]);
  return WORK_META[best].name;
}

export function waveKinds(wave: number): WorkKind[] {
  const theme = waveThemeOf(wave);
  if (theme === "dirt" || theme === "rock" || theme === "steel" || theme === "pave" || theme === "rubble") {
    return [theme];
  }
  if (theme === "swarm") return ["rubble"];
  if (theme === "dual") {
    if (wave === 10) return ["dirt", "rubble"];
    return [KIND_CYCLE[wave % KIND_CYCLE.length], KIND_CYCLE[(wave + 2) % KIND_CYCLE.length]];
  }
  if (theme === "boss") {
    return [KIND_CYCLE[(wave / 20 - 1) % KIND_CYCLE.length]];
  }
  return [...WORK_KINDS];
}

export function waveMatchupHint(wave: number) {
  const kinds = waveKinds(wave);
  const names = kinds.map((kind) => WORK_META[kind].name).join("·");
  const strong = BRAND_LINEUP.filter((brand) =>
    kinds.some((kind) => affinityOf(brand.id, kind) >= 1.6),
  ).map((brand) => brand.brandKo);
  const weak = BRAND_LINEUP.filter((brand) =>
    kinds.every((kind) => affinityOf(brand.id, kind) <= 0.7),
  ).map((brand) => brand.brandKo);
  const strongText = strong.length ? `${strong.join("·")}에 유리` : "혼합 대응";
  const weakText = weak.length ? ` · 불리 ${weak.slice(0, 3).join("·")}` : "";
  return `${names} 일거리 · ${strongText}${weakText}`;
}

export function skillOf(brandId: string) {
  return SKILLS[brandId] ?? SKILLS.yanmar;
}

export function buildDefenseMachine(brandId: string, parts: PartLevels): DefenseMachine {
  const brand = BRAND_LINEUP.find((item) => item.id === brandId) ?? BRAND_LINEUP[0];
  const skill = skillOf(brand.id);
  return {
    brandId: brand.id,
    brandKo: brand.brandKo,
    category: brand.category,
    strongAt: strongWorkName(brand.id),
    skill: skill.name,
    cost: summonCost(brand.id),
    parts,
    power: 15 + parts.engine * 2,
    intervalMs: Math.max(380, 920 - parts.hydraulics * 35 - parts.drive * 12),
    reach: 15 + parts.attachment * 1.4,
    skillPower: 1 + parts.attachment * 0.12 + parts.engine * 0.06,
  };
}

export function officeMaxHp(officeLevel: number) {
  return OFFICE_BASE_HP + Math.max(0, officeLevel - 1) * 10;
}

export function pointOnPath(progress: number, lane = 0) {
  const distance = (Math.max(0, Math.min(100, progress)) / 100) * PATH_TOTAL;
  let index = 1;
  while (index < PATH_LENGTHS.length - 1 && PATH_LENGTHS[index] < distance) index += 1;
  const start = DEFENSE_PATH[index - 1];
  const end = DEFENSE_PATH[index];
  const span = PATH_LENGTHS[index] - PATH_LENGTHS[index - 1] || 1;
  const t = (distance - PATH_LENGTHS[index - 1]) / span;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy) || 1;
  const offset = Math.max(-DEFENSE_ROAD_HALF + 0.8, Math.min(DEFENSE_ROAD_HALF - 0.8, lane));
  return {
    x: start.x + dx * t + (-dy / len) * offset,
    y: start.y + dy * t + (dx / len) * offset,
  };
}

export function defenseRoadSegments() {
  return DEFENSE_PATH.slice(0, -1).map((start, index) => {
    const end = DEFENSE_PATH[index + 1];
    const horizontal = Math.abs(end.y - start.y) < 0.01;
    return {
      horizontal,
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      span: horizontal ? Math.abs(end.x - start.x) : Math.abs(end.y - start.y),
      axis: horizontal ? start.y : start.x,
    };
  });
}

export function isBossWave(wave: number) {
  return (BOSS_WAVES as readonly number[]).includes(wave);
}

function materialName(kind: WorkKind) {
  return WORK_META[kind].name;
}

export function wavePressure(wave: number) {
  const safe = Math.max(1, Math.floor(wave) || 1);
  if (safe <= 10) {
    return {
      hpMul: 1.08 + safe * 0.042,
      speedMul: 0.9 + safe * 0.012,
      extra: safe >= 8 ? 1 : 0,
    };
  }
  const over = safe - 10;
  return {
    hpMul: 2.28 + over * 0.26,
    speedMul: 1.16 + over * 0.018,
    extra: 4 + Math.floor(over / 2),
  };
}

export function waveThemeOf(wave: number): WaveThemeId {
  if (isBossWave(wave)) return "boss";
  if (wave <= 10) {
    const early: WaveThemeId[] = [
      "dirt",
      "rock",
      "steel",
      "pave",
      "rubble",
      "dirt",
      "rock",
      "steel",
      "pave",
      "dual",
    ];
    return early[Math.max(0, wave - 1)] ?? "dirt";
  }
  const late: WaveThemeId[] = [
    "rubble",
    "swarm",
    "dual",
    "rush",
    "mixed",
    "dirt",
    "rock",
    "steel",
    "pave",
  ];
  return late[(wave - 11) % late.length] ?? "mixed";
}

export function waveThemeLabel(wave: number): string {
  const theme = waveThemeOf(wave);
  switch (theme) {
    case "dirt":
      return "흙더미 웨이브";
    case "rock":
      return "석재 웨이브";
    case "steel":
      return "철재 웨이브";
    case "pave":
      return "포장 웨이브";
    case "rubble":
      return "잔해 웨이브";
    case "swarm":
      return "잔해 대량 쇄도";
    case "dual":
      return "이중 재료 웨이브";
    case "rush":
      return "고속 쇄도";
    case "mixed":
      return "혼합 일거리";
    case "boss":
      return WAVE_BOSSES[wave] ? `보스만 · ${WAVE_BOSSES[wave]}` : "보스만 웨이브";
    default:
      return "일거리 웨이브";
  }
}

function entry(kind: WorkKind, boss = false, name?: string) {
  return { kind, boss, name: name ?? materialName(kind) };
}

function waveQueue(wave: number, extraCount = 0) {
  const theme = waveThemeOf(wave);
  const pressure = wavePressure(wave);
  const baseCount =
    (wave <= 10 ? 4 + Math.floor((wave - 1) / 3) : 6 + Math.floor((wave - 11) / 4)) +
    pressure.extra +
    Math.max(0, extraCount);

  if (theme === "boss") {
    const kind = KIND_CYCLE[(wave / 20 - 1) % KIND_CYCLE.length];
    return [
      entry(kind, true, WAVE_BOSSES[wave] ?? "현장 보스"),
      entry(kind, true, `${materialName(kind)} 돌관반장`),
    ];
  }

  if (theme === "dirt" || theme === "rock" || theme === "steel" || theme === "pave" || theme === "rubble") {
    return Array.from({ length: baseCount }, () => entry(theme));
  }

  if (theme === "swarm") {
    return Array.from({ length: baseCount + 6 }, () => entry("rubble"));
  }

  if (theme === "dual") {
    const pair =
      wave === 10
        ? (["dirt", "rubble"] as const)
        : ([KIND_CYCLE[wave % KIND_CYCLE.length], KIND_CYCLE[(wave + 2) % KIND_CYCLE.length]] as const);
    return Array.from({ length: baseCount + 1 }, (_, index) => entry(index % 2 === 0 ? pair[0] : pair[1]));
  }

  if (theme === "rush") {
    return Array.from({ length: baseCount + 4 }, (_, index) =>
      entry(KIND_CYCLE[(wave + index) % KIND_CYCLE.length]),
    );
  }

  return Array.from({ length: baseCount }, (_, index) =>
    entry(KIND_CYCLE[(wave + index) % KIND_CYCLE.length]),
  );
}

export function nextCallBossName(calledCount: number) {
  return CALL_BOSSES[Math.min(calledCount, CALL_BOSSES.length - 1)];
}

function nextRand(battle: DefenseBattle) {
  battle.rng = (Math.imul(battle.rng, 1664525) + 1013904223) >>> 0;
  return battle.rng / 0x100000000;
}

function catalogOf(battle: DefenseBattle, brandId: string) {
  return battle.catalog.find((item) => item.brandId === brandId) ?? battle.catalog[0];
}

function unitAt(battle: DefenseBattle, slot: number) {
  return battle.units.find((unit) => unit.slot === slot);
}

function randomBrand(battle: DefenseBattle) {
  const index = Math.floor(nextRand(battle) * battle.catalog.length);
  return battle.catalog[Math.max(0, Math.min(battle.catalog.length - 1, index))];
}

export function createDefenseBattle(loadout: DefenseLoadout): DefenseBattle {
  return {
    timeMs: 0,
    officeHp: loadout.officeHp,
    officeMax: loadout.officeHp,
    gold: loadout.startGold ?? START_GOLD,
    diamonds: loadout.startDiamonds ?? START_DIAMONDS,
    buffs: emptyFieldBuffs(),
    difficulty: loadout.difficulty && isDefenseDifficulty(loadout.difficulty) ? loadout.difficulty : "normal",
    gear: defenseBonusFromCollection(stocksFromLevels(loadout.gear)),
    wave: 1,
    wavesCleared: 0,
    wavePhase: "countdown",
    waveStartsAt: WAVE_COUNTDOWN_MS,
    waveAnnounceUntil: 0,
    waveTheme: waveThemeOf(1),
    waveThemeLabel: waveThemeLabel(1),
    queue: [],
    nextCallAt: 0,
    calledCount: 0,
    callName: nextCallBossName(0),
    nextSpawnAt: WAVE_COUNTDOWN_MS,
    works: [],
    catalog: loadout.machines,
    units: [],
    cleared: 0,
    nextWorkId: 1,
    nextUnitId: 1,
    rng: (loadout.seed ?? 1) >>> 0,
    done: false,
    success: false,
  };
}

function spawnWork(battle: DefenseBattle, entry: { kind: WorkKind; boss: boolean; name: string; called?: boolean }) {
  const wave = battle.wave;
  const diff = difficultyMeta(battle.difficulty);
  const pressure = wavePressure(wave);
  const base =
    (wave <= 10 ? 15 + wave * 1.55 : 38 + (wave - 10) * 3.1) +
    (entry.kind === "rock" || entry.kind === "steel" ? 3 : 0);
  const called = Boolean(entry.called);
  const rawHp = entry.boss
    ? base * (called ? 3.4 + battle.calledCount * 0.45 : 6 + wave / 25)
    : base;
  const maxHp = Math.max(1, Math.round(rawHp * pressure.hpMul * diff.hp));
  const rawSpeed = called
    ? 3.1 + wave * 0.01
    : entry.boss
      ? 3.4 + wave * 0.012
      : wave <= 10
        ? 4.7 + wave * 0.05
        : 5.3 + wave * 0.02;
  const rawHit = entry.boss ? (called ? 12 : 16) : entry.kind === "steel" ? 5 : wave > 10 ? 5 : 3;
  battle.works.push({
    id: battle.nextWorkId++,
    wave,
    kind: entry.kind,
    name: entry.name,
    boss: entry.boss,
    called,
    hp: maxHp,
    maxHp,
    progress: 0,
    speed: rawSpeed * pressure.speedMul * diff.speed,
    hit: Math.max(1, Math.round(rawHit * diff.hit)),
    slowUntil: 0,
  });
}

function slotCovers(battle: DefenseBattle, unit: DefenseUnit, work: WorkItem) {
  const slot = DEFENSE_SLOTS[unit.slot];
  const spec = catalogOf(battle, unit.brandId);
  if (!slot || !spec) return false;
  const point = pointOnPath(work.progress);
  const reach = spec.reach + (unit.level - 1) * 0.8 + fieldBuffReach(battle) + battle.gear.reachAdd;
  return Math.hypot(point.x - slot.x, point.y - slot.y) <= reach;
}

function chooseWork(battle: DefenseBattle, unit: DefenseUnit) {
  return battle.works
    .filter((work) => work.hp > 0 && slotCovers(battle, unit, work))
    .sort((a, b) => {
      if (a.boss !== b.boss) return a.boss ? -1 : 1;
      const affinity = affinityOf(unit.brandId, b.kind) - affinityOf(unit.brandId, a.kind);
      if (Math.abs(affinity) > 0.05) return affinity;
      return b.progress - a.progress;
    })[0];
}

function grantClear(battle: DefenseBattle, work: WorkItem) {
  battle.cleared += 1;
  const base = work.called
    ? 36 + battle.calledCount * 8
    : work.boss
      ? 28 + battle.wave
      : 3 + Math.floor(battle.wave / 12);
  battle.gold += Math.max(1, Math.round(base * fieldGoldMul(battle)));
  if (work.boss) battle.diamonds += 2;
}

export function canMerge(a: DefenseUnit | undefined, b: DefenseUnit | undefined) {
  return Boolean(a && b && a.id !== b.id && a.brandId === b.brandId && a.level === b.level && a.level < MATCH_LEVEL_MAX);
}

export function applyDefenseAction(battle: DefenseBattle, action: DefenseAction) {
  if (battle.done) return false;
  if (action.type === "summon") {
    if (!battle.catalog.some((item) => item.brandId === action.brandId)) return false;
    if (!DEFENSE_SLOTS.some((slot) => slot.id === action.slot)) return false;
    if (unitAt(battle, action.slot)) return false;
    if (battle.units.length >= SLOT_COUNT) return false;
    const spec = catalogOf(battle, action.brandId);
    const price = spec.cost ?? summonCost(spec.brandId);
    if (battle.gold < price) return false;
    battle.gold -= price;
    battle.units.push({
      id: battle.nextUnitId++,
      brandId: spec.brandId,
      brandKo: spec.brandKo,
      skill: spec.skill,
      level: 1,
      slot: action.slot,
      nextWorkAt: battle.timeMs + 180,
      hits: 0,
    });
    return true;
  }
  if (action.type === "move") {
    return false;
  }
  if (action.type === "merge") {
    const from = unitAt(battle, action.from);
    const to = unitAt(battle, action.to);
    if (!canMerge(from, to) || !from || !to) return false;
    const nextLevel = to.level + 1;
    const rolled = randomBrand(battle);
    battle.units = battle.units.filter((unit) => unit.id !== from.id && unit.id !== to.id);
    battle.units.push({
      id: battle.nextUnitId++,
      brandId: rolled.brandId,
      brandKo: rolled.brandKo,
      skill: rolled.skill,
      level: nextLevel,
      slot: action.to,
      nextWorkAt: battle.timeMs + 180,
      hits: 0,
    });
    return true;
  }
  if (action.type === "sell") {
    const unit = unitAt(battle, action.slot);
    if (!unit) return false;
    battle.gold += sellRefund(unit.brandId, unit.level);
    battle.units = battle.units.filter((item) => item.id !== unit.id);
    return true;
  }
  if (action.type === "replace") {
    const unit = unitAt(battle, action.slot);
    if (!unit || battle.diamonds < REPLACE_COST) return false;
    const rolled = randomBrand(battle);
    battle.diamonds -= REPLACE_COST;
    unit.brandId = rolled.brandId;
    unit.brandKo = rolled.brandKo;
    unit.skill = rolled.skill;
    return true;
  }
  if (action.type === "callBoss") {
    if (battle.timeMs < battle.nextCallAt) return false;
    if (battle.works.some((work) => work.called && work.hp > 0)) return false;
    const name = nextCallBossName(battle.calledCount);
    battle.calledCount += 1;
    battle.callName = nextCallBossName(battle.calledCount);
    battle.nextCallAt = battle.timeMs + BOSS_CALL_COOLDOWN_MS;
    spawnWork(battle, {
      kind: KIND_CYCLE[battle.calledCount % KIND_CYCLE.length],
      boss: true,
      called: true,
      name,
    });
    return true;
  }
  if (action.type === "strengthen") {
    if (!isFieldBuffId(action.buffId)) return false;
    const level = buffLevel(battle, action.buffId);
    const price = strengthenCost(action.buffId, level);
    if (level >= STRENGTHEN_MAX || battle.diamonds < price) return false;
    battle.diamonds -= price;
    battle.buffs[action.buffId] = level + 1;
    return true;
  }
  return false;
}

function applyHit(battle: DefenseBattle, unit: DefenseUnit, target: WorkItem, amount: number) {
  target.hp -= amount;
  if (target.hp <= 0) grantClear(battle, target);
}

export function stepDefense(battle: DefenseBattle, dtMs: number) {
  if (battle.done) return battle;
  const step = Math.max(0, Math.min(100, dtMs));
  battle.timeMs += step;

  if (battle.wavePhase === "countdown" && battle.timeMs >= battle.waveStartsAt) {
    battle.wavePhase = "active";
    battle.queue = waveQueue(battle.wave, difficultyMeta(battle.difficulty).extraCount);
    battle.nextSpawnAt = battle.timeMs;
    battle.waveAnnounceUntil = battle.timeMs + WAVE_ANNOUNCE_MS;
    battle.waveTheme = waveThemeOf(battle.wave);
    battle.waveThemeLabel = waveThemeLabel(battle.wave);
  }

  if (
    battle.wavePhase === "active" &&
    battle.queue.length > 0 &&
    battle.timeMs >= battle.nextSpawnAt
  ) {
    const next = battle.queue.shift();
    if (next) spawnWork(battle, next);
    const gap =
      battle.waveTheme === "rush"
        ? 320
        : battle.waveTheme === "swarm"
          ? 360
          : isBossWave(battle.wave)
            ? 900
            : 480;
    battle.nextSpawnAt = battle.timeMs + gap;
  }

  for (const work of battle.works) {
    if (work.hp <= 0) continue;
    const slowed = battle.timeMs < work.slowUntil ? 0.55 : 1;
    const fieldSlow = 1 - Math.min(0.42, fieldBuffSlow(battle) + battle.gear.slowAdd);
    work.progress += (work.speed * slowed * fieldSlow * step) / 1000;
    if (work.progress >= 100) {
      work.hp = 0;
      battle.officeHp = Math.max(0, battle.officeHp - work.hit);
    }
  }

  for (const unit of battle.units) {
    if (battle.timeMs < unit.nextWorkAt) continue;
    const spec = catalogOf(battle, unit.brandId);
    const target = chooseWork(battle, unit);
    unit.nextWorkAt =
      battle.timeMs +
      Math.max(
        240,
        Math.round(
          (spec.intervalMs - (unit.level - 1) * 35 - fieldBuffIntervalCut(battle)) * battle.gear.intervalMul,
        ),
      );
    if (!target) continue;
    unit.hits += 1;
    const levelMul = 1 + (unit.level - 1) * 0.45;
    let amount =
      spec.power *
      levelMul *
      fieldPowerMul(battle) *
      battle.gear.powerMul *
      affinityOf(unit.brandId, target.kind);
    if (target.boss) amount *= fieldBossMul(battle) * battle.gear.bossMul;
    const skill = skillOf(unit.brandId);
    const skillReady = unit.hits % 4 === 0;
    if (skillReady && skill.kind === "bonus") amount *= 1.35 + spec.skillPower * 0.15 * unit.level;
    if (skillReady && skill.kind === "slow") target.slowUntil = battle.timeMs + 900 + unit.level * 120;
    if (skillReady && skill.kind === "gold") {
      battle.gold += Math.max(1, Math.round((2 + unit.level) * fieldGoldMul(battle)));
    }
    applyHit(battle, unit, target, amount);
    if (skillReady && skill.kind === "splash") {
      const splash = amount * (0.35 + spec.skillPower * 0.08);
      for (const other of battle.works) {
        if (other.id === target.id || other.hp <= 0) continue;
        if (Math.abs(other.progress - target.progress) <= 8) applyHit(battle, unit, other, splash);
      }
    }
  }

  battle.works = battle.works.filter((work) => work.hp > 0);

  if (battle.officeHp <= 0) {
    battle.done = true;
    battle.success = false;
    return battle;
  }

  if (
    battle.wavePhase === "active" &&
    battle.queue.length === 0 &&
    battle.works.every((work) => work.called)
  ) {
    if (battle.wave >= DEFENSE_WAVES) {
      if (battle.works.length > 0) {
        if (battle.timeMs >= DEFENSE_MAX_MS) {
          battle.done = true;
          battle.success = false;
        }
        return battle;
      }
      battle.wavesCleared = battle.wave;
      battle.gold += 8 + Math.floor(battle.wave / 4);
      if (battle.wave % 10 === 0) battle.diamonds += 1;
      repairOfficeAfterWave(battle);
      battle.done = true;
      battle.success = true;
      return battle;
    }
    battle.wavesCleared = battle.wave;
    battle.gold += 8 + Math.floor(battle.wave / 4);
    if (battle.wave % 10 === 0) battle.diamonds += 1;
    repairOfficeAfterWave(battle);
    battle.wave += 1;
    battle.wavePhase = "countdown";
    battle.waveStartsAt = battle.timeMs + WAVE_COUNTDOWN_MS;
    battle.waveAnnounceUntil = 0;
    battle.waveTheme = waveThemeOf(battle.wave);
    battle.waveThemeLabel = waveThemeLabel(battle.wave);
    battle.queue = [];
    battle.nextSpawnAt = battle.waveStartsAt;
  }

  if (battle.timeMs >= DEFENSE_MAX_MS) {
    battle.done = true;
    battle.success = false;
  }
  return battle;
}

export function simulateDefense(loadout: DefenseLoadout, actions: DefenseAction[], clearedMs: number) {
  const battle = createDefenseBattle(loadout);
  const ordered = [...actions]
    .filter((action) => action.atMs >= 0 && action.atMs <= clearedMs)
    .sort((a, b) => a.atMs - b.atMs);
  let index = 0;
  const limit = Math.max(0, Math.min(DEFENSE_MAX_MS, Math.floor(clearedMs)));
  while (!battle.done && battle.timeMs < limit) {
    while (index < ordered.length && ordered[index].atMs <= battle.timeMs) {
      applyDefenseAction(battle, ordered[index]);
      index += 1;
    }
    stepDefense(battle, 50);
  }
  while (index < ordered.length && ordered[index].atMs <= battle.timeMs) {
    applyDefenseAction(battle, ordered[index]);
    index += 1;
  }
  return {
    success: battle.success,
    officeHp: battle.officeHp,
    wavesCleared: battle.wavesCleared,
    cleared: battle.cleared,
    gold: battle.gold,
    diamonds: battle.diamonds,
    clearedMs: battle.timeMs,
  };
}

function scaleReward(value: number, mul: number) {
  return Math.max(0, Math.round(value * mul));
}

export function defenseReward(
  success: boolean,
  officeHp: number,
  officeMax: number,
  wavesCleared: number,
  workshop: boolean,
  hangar: boolean,
  difficulty: DefenseDifficulty = "normal",
) {
  const meta = difficultyMeta(difficulty);
  const waveBonus = Math.floor(wavesCleared / 8);
  const materials = !success
    ? {
        dirt: 4 + waveBonus,
        gravel: workshop ? 1 + Math.floor(waveBonus / 2) : 0,
        steel: hangar ? Math.floor(waveBonus / 3) : 0,
      }
    : (() => {
        const ratio = officeMax > 0 ? officeHp / officeMax : 0;
        return {
          dirt: 18 + waveBonus + Math.round(ratio * 10),
          gravel: workshop ? 8 + Math.floor(waveBonus / 2) + Math.round(ratio * 4) : 0,
          steel: hangar ? 6 + Math.floor(waveBonus / 2) + Math.round(ratio * 3) : 0,
        };
      })();
  const waves = Math.max(0, Math.floor(wavesCleared));
  const ratio = officeMax > 0 ? Math.max(0, officeHp) / officeMax : 0;
  const goldBase = waves * 2 + (success ? 24 + Math.round(ratio * 16) : waves > 0 ? 2 : 0);
  const diamondStep = difficulty === "hell" ? 8 : difficulty === "hard" ? 12 : 16;
  const diamondBase =
    Math.floor(waves / diamondStep) +
    (success ? (difficulty === "hell" ? 3 : difficulty === "hard" ? 2 : 1) : 0);
  return {
    dirt: scaleReward(materials.dirt, meta.reward),
    gravel: scaleReward(materials.gravel, meta.reward),
    steel: scaleReward(materials.steel, meta.reward),
    gold: scaleReward(goldBase, meta.reward),
    diamonds: diamondBase,
  };
}

export function defenseRewardHint(difficulty: DefenseDifficulty) {
  const clear = defenseReward(true, 80, 80, DEFENSE_WAVES, true, true, difficulty);
  return `클리어 시 골드 ${clear.gold} · 다이아 ${clear.diamonds}`;
}

export function defenseGearDrops(success: boolean, wavesCleared: number, difficulty: DefenseDifficulty) {
  const drops = Math.floor(wavesCleared / 20) + (success ? 1 : 0);
  if (difficulty === "hard" && success) return drops + 1;
  if (difficulty === "hell") return drops + (success ? 2 : wavesCleared >= 20 ? 1 : 0);
  return drops;
}
