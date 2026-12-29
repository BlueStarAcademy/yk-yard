import { BRAND_LINEUP } from "./company";
import {
  GEAR_GRADE_META,
  GEAR_GRADES,
  GEAR_IDS,
  defenseBonusFromScaledLevels,
  gearGradeRank,
  type GearDefenseBonus,
  type GearGrade,
  type GearId,
} from "./gear";
import type { PartLevels } from "./parts";
import {
  defenseRoadOf,
  pointOnDefensePath,
  resolveDefenseMap,
  slotsForRoad,
  type DefenseSlotPos,
} from "./defense-maps";

export {
  DEFENSE_BACKGROUNDS,
  DEFENSE_ROADS,
  backgroundsFor,
  defenseBackgroundOf,
  defenseRoadOf,
  pickDefenseMap,
  resolveDefenseMap,
  roadsFor,
  slotsForRoad,
} from "./defense-maps";
export type { DefenseBackground, DefenseRoadLayout, DefenseSlotPos } from "./defense-maps";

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
export const DEFENSE_MIN_WIN_MS = 90000;
export const OFFICE_BASE_HP = 80;
export const START_GOLD = 50;
export const START_DIAMONDS = 1;
export const SUMMON_COST = 20;

export const SUMMON_COSTS: Record<string, number> = {
  yanmar: 22,
  hamm: 23,
  manitou: 24,
  johndeere: 24,
  wirtgen: 25,
  voegle: 25,
  gehl: 24,
  kleemann: 26,
};

export function summonCost(brandId: string) {
  return SUMMON_COSTS[brandId] ?? SUMMON_COST;
}

/** 다음 레벨로 올릴 때 드는 중장비코인. 예: 얀마 1→2는 22, 2→3은 44. 명장→초월은 소환가의 8배. */
export function upgradeCost(brandId: string, currentLevel: number) {
  const level = Math.max(1, Math.trunc(currentLevel) || 1);
  if (level >= MATCH_LEVEL_MAX) return 0;
  if (level >= 5) return summonCost(brandId) * 8;
  return summonCost(brandId) * level;
}

export function sellRefund(brandId: string, level: number) {
  const base = summonCost(brandId);
  return Math.max(1, Math.floor(base * 0.45 * Math.max(1, level)));
}

export const BASE_PART_LEVELS: PartLevels = {
  engine: 1,
  hydraulics: 1,
  attachment: 1,
  drive: 1,
};

export const MANITOU_BOSS_MUL = 1.55;
export const HARD_JOB_ARMOR = 0.62;

export const REPLACE_COST = 2;
export const STRENGTHEN_COST = 2;
export const STRENGTHEN_MAX = 30;
export const MATCH_LEVEL_MAX = 6;
export const TRANSCEND_LEVEL = 6;
/** 현재 등급에서 다음 등급으로 오를 기본 성공률. 명장→초월은 매우 낮다. */
export const GRADE_UP_BASE_CHANCE = [0, 0.92, 0.78, 0.62, 0.46, 0.06] as const;
export const GRADE_UP_CHANCE_CAP = 0.97;
export const TRANSCEND_CHANCE_CAP = 0.16;
export const BUFF_GRADE_SPAN = 5;
export const BUFF_GRADE_NAMES = ["", "일반", "고급", "희귀", "에픽", "전설", "초월"] as const;
export const REPAIR_HP_PER_LEVEL = 1;
export const DEFENSE_MAX_SPEED = 3;

/** 타워디펜스 전역 버프. 강화부품으로 단계 구매. */
export const FIELD_BUFFS = [
  {
    id: "payroll",
    name: "정산특근",
    summary: "일거리 처치·스킬 중장비코인 획득량 증가",
    effect: "중장비코인 +4%/Lv",
    baseCost: 2,
  },
  {
    id: "satisfaction",
    name: "준공만족",
    summary: "보스·호출 보스에게 가하는 피해 증가",
    effect: "보스 피해 +5%/Lv",
    baseCost: 3,
  },
  {
    id: "rushjob",
    name: "돌관공사",
    summary: "전 중장비 작업효율 증가",
    effect: "작업 간격 -6ms/Lv",
    baseCost: 2,
  },
  {
    id: "efficiency",
    name: "현장능률",
    summary: "소환된 모든 중장비 작업능력 증가",
    effect: "작업능력 +4%/Lv",
    baseCost: 3,
  },
  {
    id: "radius",
    name: "작업반경",
    summary: "전 중장비 작업 사거리 확대",
    effect: "사거리 +0.15/Lv",
    baseCost: 2,
  },
  {
    id: "traffic",
    name: "교통통제",
    summary: "들어오는 일거리 이동 속도 둔화",
    effect: "일거리 둔화 +1%/Lv",
    baseCost: 2,
  },
  {
    id: "repair",
    name: "사무소보수",
    summary: "매 웨이브가 끝날 때 사무소를 수리",
    effect: "웨이브 종료 시 HP +1/Lv",
    baseCost: 2,
  },
  {
    id: "precision",
    name: "정밀시공",
    summary: "중장비 등급상승 성공률 증가",
    effect: "강화 성공률 +0.22%/Lv",
    baseCost: 3,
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
    precision: 0,
  };
}

export function isFieldBuffId(value: string): value is FieldBuffId {
  return FIELD_BUFFS.some((buff) => buff.id === value);
}

export function fieldBuffOf(id: FieldBuffId) {
  return FIELD_BUFFS.find((buff) => buff.id === id) ?? FIELD_BUFFS[0];
}

/** 버프별 강화부품 비용 (현재 단계 기준 다음 구매가). 예전 비용은 baseCost+level. */
export function strengthenCost(buffId: FieldBuffId, level: number) {
  const buff = fieldBuffOf(buffId);
  const safe = Math.max(0, Math.floor(level) || 0);
  return buff.baseCost + 2 + safe + Math.floor(safe / 4);
}

/** 웨이브를 실제로 클리어했을 때만 강화부품을 준다. 5웨이브마다 +1, 보스 웨이브 +2. */
export function waveClearPartDrop(wave: number) {
  const safe = Math.max(1, Math.floor(wave) || 1);
  return 1 + (safe % 5 === 0 ? 1 : 0) + (isBossWave(safe) ? 2 : 0);
}

export function fieldBuffCurrentText(buffId: FieldBuffId, level: number) {
  const safe = Math.max(0, Math.floor(level) || 0);
  switch (buffId) {
    case "payroll":
      return `현재 중장비코인 +${Math.round(fieldBuffPower(safe) * 4)}%`;
    case "satisfaction":
      return `현재 보스 피해 +${Math.round(fieldBuffPower(safe) * 5)}%`;
    case "rushjob":
      return `현재 작업 간격 -${Math.round(fieldBuffPower(safe) * 6)}ms`;
    case "efficiency":
      return `현재 작업능력 +${Math.round(fieldBuffPower(safe) * 4)}%`;
    case "radius":
      return `현재 사거리 +${(fieldBuffPower(safe) * 0.15).toFixed(2)}`;
    case "traffic":
      return `현재 둔화 +${Math.min(30, Math.round(fieldBuffPower(safe)))}%`;
    case "repair":
      return `현재 웨이브 수리 +${Math.round(fieldBuffPower(safe))}`;
    default:
      if (buffId === "precision") {
        return `현재 강화 성공률 +${(fieldBuffPower(safe) * 0.22).toFixed(1)}%`;
      }
      return "";
  }
}

export function buffLevel(battle: { buffs: FieldBuffLevels }, id: FieldBuffId) {
  return Math.max(0, battle.buffs?.[id] ?? 0);
}

export function fieldGoldMul(battle: { buffs: FieldBuffLevels }) {
  return 1 + fieldBuffPower(buffLevel(battle, "payroll")) * 0.04;
}

export function fieldBossMul(battle: { buffs: FieldBuffLevels }) {
  return 1 + fieldBuffPower(buffLevel(battle, "satisfaction")) * 0.05;
}

export function fieldPowerMul(battle: { buffs: FieldBuffLevels }) {
  return 1 + fieldBuffPower(buffLevel(battle, "efficiency")) * 0.04;
}

export function fieldBuffReach(battle: { buffs: FieldBuffLevels }) {
  return fieldBuffPower(buffLevel(battle, "radius")) * 0.15;
}

export function fieldBuffIntervalCut(battle: { buffs: FieldBuffLevels }) {
  return fieldBuffPower(buffLevel(battle, "rushjob")) * 6;
}

export function fieldBuffSlow(battle: { buffs: FieldBuffLevels }) {
  return Math.max(0, Math.min(0.3, fieldBuffPower(buffLevel(battle, "traffic")) * 0.01));
}

export function fieldRepairAmount(battle: { buffs: FieldBuffLevels }) {
  return Math.round(fieldBuffPower(buffLevel(battle, "repair")) * REPAIR_HP_PER_LEVEL);
}

export function fieldPrecisionAdd(battle: { buffs: FieldBuffLevels }) {
  return fieldBuffPower(buffLevel(battle, "precision")) * 0.0022;
}

export type GradeUpPreview = {
  chance: number;
  base: number;
  gearAdd: number;
  buffAdd: number;
  nextName: string;
};

export function gradeUpPreview(
  battle: { buffs: FieldBuffLevels; gear: GearDefenseBonus },
  currentLevel: number,
): GradeUpPreview | null {
  const level = Math.max(1, Math.trunc(currentLevel) || 1);
  if (level >= MATCH_LEVEL_MAX) return null;
  const base = GRADE_UP_BASE_CHANCE[level] ?? 0;
  const gearAdd = Math.max(0, battle.gear?.upgradeChanceAdd ?? 0);
  const buffAdd = fieldPrecisionAdd(battle);
  const cap = level >= 5 ? TRANSCEND_CHANCE_CAP : GRADE_UP_CHANCE_CAP;
  return {
    chance: Math.max(0, Math.min(cap, base + gearAdd + buffAdd)),
    base,
    gearAdd,
    buffAdd,
    nextName: LEVEL_NAMES[level + 1] ?? "다음",
  };
}

export function formatGradeChance(chance: number) {
  const pct = Math.round(chance * 1000) / 10;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

function grantWaveClear(battle: DefenseBattle) {
  battle.wavesCleared = battle.wave;
  battle.gold += 8 + Math.floor(battle.wave / 4);
  const parts = waveClearPartDrop(battle.wave);
  battle.diamonds += parts;
  battle.lastWaveParts = parts;
  repairOfficeAfterWave(battle);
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

export const LEVEL_NAMES = ["", "일반", "숙련", "전문", "특급", "명장", "초월"] as const;

export const TRANSCEND_ABILITIES: Record<string, { name: string; detail: string }> = {
  yanmar: { name: "대지관통", detail: "흙·잔해를 치면 근처 같은 일거리에도 관통 피해를 줍니다" },
  hamm: { name: "전면다짐", detail: "둔화 대상이 늘고 둔화 시간이 크게 길어집니다" },
  manitou: { name: "보스인양", detail: "보스 피해가 커지고 보스를 잠시 붙잡습니다" },
  johndeere: { name: "광역정지", detail: "주변 타격 범위와 피해가 함께 넓어집니다" },
  wirtgen: { name: "연속절삭", detail: "포장 피해가 커지고 작업 간격이 더 짧아집니다" },
  voegle: { name: "경화장", detail: "둔화된 일거리에 추가 피해를 주고 둔화 범위가 넓어집니다" },
  gehl: { name: "현장순환", detail: "연속 타격이 붙고 정리 스킬 중장비코인이 늘어납니다" },
  kleemann: { name: "완전파쇄", detail: "석재·철재 방어를 완전히 무시합니다" },
};

export function transcendAbilityOf(brandId: string) {
  return TRANSCEND_ABILITIES[brandId] ?? TRANSCEND_ABILITIES.yanmar;
}

export function isTranscendentUnit(level: number) {
  return Math.trunc(level) >= TRANSCEND_LEVEL;
}

export function fieldBuffGrade(level: number) {
  const safe = Math.max(0, Math.floor(level) || 0);
  if (safe <= 0) return { rank: 0, name: "미강화", inGrade: 0, gradeMax: BUFF_GRADE_SPAN };
  const rank = Math.min(BUFF_GRADE_NAMES.length - 1, Math.ceil(safe / BUFF_GRADE_SPAN));
  return {
    rank,
    name: BUFF_GRADE_NAMES[rank] ?? "일반",
    inGrade: ((safe - 1) % BUFF_GRADE_SPAN) + 1,
    gradeMax: BUFF_GRADE_SPAN,
  };
}

export function fieldBuffGradeMul(level: number) {
  const rank = fieldBuffGrade(level).rank;
  return 1 + Math.max(0, rank - 1) * 0.05;
}

export function fieldBuffPower(level: number) {
  const safe = Math.max(0, Math.floor(level) || 0);
  return safe * fieldBuffGradeMul(safe);
}

export function fieldBuffGradeLabel(level: number) {
  const grade = fieldBuffGrade(level);
  const safe = Math.max(0, Math.floor(level) || 0);
  if (safe <= 0) return `미강화 · 0/${STRENGTHEN_MAX}`;
  return `${grade.name} ${grade.inGrade}/${grade.gradeMax} · ${safe}/${STRENGTHEN_MAX}`;
}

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

export const CALL_BOSS_REWARDS = [
  { gold: 50, diamonds: 0 },
  { gold: 0, diamonds: 50 },
  { gold: 100, diamonds: 0 },
  { gold: 0, diamonds: 75 },
  { gold: 200, diamonds: 0 },
  { gold: 0, diamonds: 100 },
] as const;

export function callBossReward(index: number) {
  return CALL_BOSS_REWARDS[Math.max(0, Math.min(CALL_BOSS_REWARDS.length - 1, index))] ?? CALL_BOSS_REWARDS[0];
}

export function callBossRewardLabel(index: number) {
  const reward = callBossReward(index);
  if (reward.gold > 0) return `중장비코인 ${reward.gold}`;
  if (reward.diamonds > 0) return `강화부품 ${reward.diamonds}`;
  return "보상 없음";
}

const AFFINITY: Record<string, Record<WorkKind, number>> = {
  yanmar: { dirt: 2.15, rock: 0.95, steel: 0.52, pave: 0.62, rubble: 1.05 },
  hamm: { dirt: 0.72, rock: 0.62, steel: 0.58, pave: 1.18, rubble: 0.78 },
  manitou: { dirt: 0.72, rock: 0.68, steel: 2.25, pave: 0.62, rubble: 1.05 },
  johndeere: { dirt: 1.95, rock: 0.82, steel: 0.52, pave: 0.5, rubble: 1.28 },
  wirtgen: { dirt: 0.68, rock: 1.55, steel: 0.52, pave: 1.8, rubble: 0.92 },
  voegle: { dirt: 0.42, rock: 0.48, steel: 0.48, pave: 2.2, rubble: 0.5 },
  gehl: { dirt: 1.08, rock: 0.72, steel: 0.78, pave: 0.72, rubble: 1.12 },
  kleemann: { dirt: 0.55, rock: 2.3, steel: 1.22, pave: 0.78, rubble: 1.18 },
};

export type MachineRole = {
  short: string;
  title: string;
  detail: string;
  strongJob: string;
  trait: string;
};

export const MACHINE_ROLES: Record<string, MachineRole> = {
  yanmar: {
    short: "흙 강타",
    title: "흙 전문",
    detail: "흙 일거리를 한 대씩 강하게 칩니다",
    strongJob: "흙",
    trait: "단일 대상 강타",
  },
  hamm: {
    short: "둔화",
    title: "둔화",
    detail: "주변 일거리 4개를 늦추고 약간 피해를 줍니다",
    strongJob: "둔화",
    trait: "범위 둔화",
  },
  manitou: {
    short: "철재·보스",
    title: "철재·보스 전문",
    detail: "철재와 보스에게 추가 피해를 줍니다",
    strongJob: "철재",
    trait: "보스 피해 증가",
  },
  johndeere: {
    short: "흙 범위",
    title: "흙 전문",
    detail: "흙 일거리와 주변 일거리를 함께 칩니다",
    strongJob: "흙",
    trait: "주변 범위 타격",
  },
  wirtgen: {
    short: "포장 범위",
    title: "포장 전문",
    detail: "포장을 주로 치고 석재도 보조하며 주변을 함께 칩니다",
    strongJob: "포장",
    trait: "주변 범위 · 석재 보조",
  },
  voegle: {
    short: "포장 둔화",
    title: "포장 전문",
    detail: "포장에 강하고 주변 일거리 4개를 늦추며 약간 피해를 줍니다",
    strongJob: "포장",
    trait: "포장 · 범위 둔화",
  },
  gehl: {
    short: "고속",
    title: "고속 작업",
    detail: "한 방은 약하지만 빠르게 연속으로 칩니다",
    strongJob: "빠른 처리",
    trait: "빠른 작업 · 코인 보조",
  },
  kleemann: {
    short: "석재",
    title: "석재 전문",
    detail: "단단한 석재 방어를 뚫고 빠르게 처리합니다",
    strongJob: "석재",
    trait: "석재 방어 무시",
  },
};

export function roleOf(brandId: string): MachineRole {
  return MACHINE_ROLES[brandId] ?? MACHINE_ROLES.yanmar;
}

/** 석재·철재는 방어가 있어 일반 장비 피해가 줄어든다. 해당 전문 장비는 방어를 대부분 무시한다. */
export function armorIgnoreOf(brandId: string, kind: WorkKind, level = 1) {
  if (isTranscendentUnit(level) && brandId === "kleemann" && (kind === "rock" || kind === "steel")) return 1;
  if (kind === "rock") {
    if (brandId === "kleemann") return 0.92;
    if (brandId === "wirtgen") return 0.42;
    return 0;
  }
  if (kind === "steel") {
    if (brandId === "manitou") return 0.92;
    if (brandId === "kleemann") return 0.38;
    return 0;
  }
  return 1;
}

export function armorMul(brandId: string, kind: WorkKind, level = 1) {
  if (kind !== "rock" && kind !== "steel") return 1;
  const remaining = HARD_JOB_ARMOR * (1 - armorIgnoreOf(brandId, kind, level));
  return Math.max(0.32, 1 - remaining);
}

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

export function defenseSlotsOf(roadId?: string | null): readonly DefenseSlotPos[] {
  return slotsForRoad(roadId ?? DEFENSE_ROADS_DEFAULT, DEFENSE_ROAD_HALF);
}

const DEFENSE_ROADS_DEFAULT = "normal-zigzag";

export type DefenseAction =
  | { atMs: number; type: "summon"; brandId: string; slot: number }
  | { atMs: number; type: "upgrade"; slot: number }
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
  role: string;
  roleShort: string;
  roleDetail: string;
  cost: number;
  parts: PartLevels;
  owned: boolean;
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
  backgroundId?: string;
  roadId?: string;
  gear?: Partial<Record<GearId, number>>;
};

export type WorkItem = {
  id: number;
  wave: number;
  kind: WorkKind;
  name: string;
  boss: boolean;
  called: boolean;
  callIndex: number;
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

export const DEFENSE_SHOT_MS = 320;

export type DefenseShot = {
  id: number;
  brandId: string;
  slot: number;
  workId: number;
  progress: number;
  boss: boolean;
  atMs: number;
  slow: boolean;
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
  backgroundId: string;
  roadId: string;
  gear: GearDefenseBonus;
  wave: number;
  wavesCleared: number;
  lastWaveParts: number;
  lastUpgrade: { slot: number; from: number; success: boolean; chance: number } | null;
  wavePhase: "countdown" | "active";
  waveStartsAt: number;
  waveAnnounceUntil: number;
  waveTheme: WaveThemeId;
  waveThemeLabel: string;
  queue: Array<{ kind: WorkKind; boss: boolean; name: string }>;
  nextCallAt: number;
  calledCount: number;
  calledCleared: number;
  callName: string;
  nextSpawnAt: number;
  works: WorkItem[];
  catalog: DefenseMachine[];
  units: DefenseUnit[];
  shots: DefenseShot[];
  cleared: number;
  nextWorkId: number;
  nextUnitId: number;
  nextShotId: number;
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
  const kinds: WorkKind[] = [];
  for (let index = 0; index < KIND_CYCLE.length; index += 1) {
    const kind = KIND_CYCLE[(wave + index) % KIND_CYCLE.length];
    if (!kinds.includes(kind)) kinds.push(kind);
  }
  return kinds;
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

export function buildDefenseMachine(
  brandId: string,
  parts: PartLevels,
  owned = true,
): DefenseMachine {
  const brand = BRAND_LINEUP.find((item) => item.id === brandId) ?? BRAND_LINEUP[0];
  const skill = skillOf(brand.id);
  const role = roleOf(brand.id);
  const fast = brand.id === "gehl";
  return {
    brandId: brand.id,
    brandKo: brand.brandKo,
    category: brand.category,
    strongAt: role.strongJob === "둔화" || role.strongJob === "빠른 처리" ? role.strongJob : strongWorkName(brand.id),
    skill: skill.name,
    role: role.title,
    roleShort: role.short,
    roleDetail: role.detail,
    cost: summonCost(brand.id),
    parts,
    owned,
    power: fast ? 10 + parts.engine * 1.35 : 15 + parts.engine * 2,
    intervalMs: fast
      ? Math.max(240, 540 - parts.hydraulics * 22 - parts.drive * 10)
      : Math.max(380, 920 - parts.hydraulics * 35 - parts.drive * 12),
    reach: 15 + parts.attachment * 1.4,
    skillPower: 1 + parts.attachment * 0.12 + parts.engine * 0.06,
  };
}

export function officeMaxHp(officeLevel: number) {
  return OFFICE_BASE_HP + Math.max(0, officeLevel - 1) * 10;
}

export function pointOnPath(progress: number, lane = 0, roadId?: string | null) {
  return pointOnDefensePath(defenseRoadOf(roadId).path, progress, lane, DEFENSE_ROAD_HALF);
}

export function defenseRoadPolyline(roadId?: string | null) {
  return defenseRoadOf(roadId)
    .path.map((point) => `${point.x},${point.y}`)
    .join(" ");
}

export function defenseRoadSegments(roadId?: string | null) {
  const path = defenseRoadOf(roadId).path;
  return path.slice(0, -1).map((start, index) => {
    const end = path[index + 1];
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

export function nextCallBossName(calledCleared: number) {
  if (calledCleared >= CALL_BOSSES.length) return "호출 보스 완료";
  return CALL_BOSSES[calledCleared];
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
  const difficulty = loadout.difficulty && isDefenseDifficulty(loadout.difficulty) ? loadout.difficulty : "normal";
  const map = resolveDefenseMap(difficulty, loadout.seed ?? 1, loadout.backgroundId, loadout.roadId);
  return {
    timeMs: 0,
    officeHp: loadout.officeHp,
    officeMax: loadout.officeHp,
    gold: loadout.startGold ?? START_GOLD,
    diamonds: loadout.startDiamonds ?? START_DIAMONDS,
    buffs: emptyFieldBuffs(),
    difficulty,
    backgroundId: map.backgroundId,
    roadId: map.roadId,
    gear: (() => {
      const bonus = defenseBonusFromScaledLevels(loadout.gear);
      return { ...bonus, upgradeChanceAdd: bonus.upgradeChanceAdd ?? 0 };
    })(),
    wave: 1,
    wavesCleared: 0,
    lastWaveParts: 0,
    lastUpgrade: null,
    wavePhase: "countdown",
    waveStartsAt: WAVE_COUNTDOWN_MS,
    waveAnnounceUntil: 0,
    waveTheme: waveThemeOf(1),
    waveThemeLabel: waveThemeLabel(1),
    queue: [],
    nextCallAt: 0,
    calledCount: 0,
    calledCleared: 0,
    callName: nextCallBossName(0),
    nextSpawnAt: WAVE_COUNTDOWN_MS,
    works: [],
    catalog: loadout.machines,
    units: [],
    shots: [],
    cleared: 0,
    nextWorkId: 1,
    nextUnitId: 1,
    nextShotId: 1,
    rng: (loadout.seed ?? 1) >>> 0,
    done: false,
    success: false,
  };
}

function spawnWork(
  battle: DefenseBattle,
  entry: { kind: WorkKind; boss: boolean; name: string; called?: boolean; callIndex?: number },
) {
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
    callIndex: entry.callIndex ?? -1,
    hp: maxHp,
    maxHp,
    progress: 0,
    speed: rawSpeed * pressure.speedMul * diff.speed,
    hit: Math.max(1, Math.round(rawHit * diff.hit)),
    slowUntil: 0,
  });
}

function slotCovers(battle: DefenseBattle, unit: DefenseUnit, work: WorkItem) {
  const slot = defenseSlotsOf(battle.roadId)[unit.slot];
  const spec = catalogOf(battle, unit.brandId);
  if (!slot || !spec) return false;
  const point = pointOnPath(work.progress, 0, battle.roadId);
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
  if (work.called) {
    const reward = callBossReward(work.callIndex);
    battle.gold += reward.gold;
    battle.diamonds += reward.diamonds;
    battle.calledCleared = Math.max(battle.calledCleared, work.callIndex + 1);
    battle.callName = nextCallBossName(battle.calledCleared);
    return;
  }
  const base = work.boss ? 28 + battle.wave : 3 + Math.floor(battle.wave / 12);
  battle.gold += Math.max(1, Math.round(base * fieldGoldMul(battle)));
  if (work.boss) battle.diamonds += 2;
}

export function applyDefenseAction(battle: DefenseBattle, action: DefenseAction) {
  if (battle.done) return false;
  if (action.type === "summon") {
    if (!battle.catalog.some((item) => item.brandId === action.brandId)) return false;
    if (!defenseSlotsOf(battle.roadId).some((slot) => slot.id === action.slot)) return false;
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
  if (action.type === "upgrade") {
    const unit = unitAt(battle, action.slot);
    if (!unit || unit.level >= MATCH_LEVEL_MAX) return false;
    const price = upgradeCost(unit.brandId, unit.level);
    if (price <= 0 || battle.gold < price) return false;
    const preview = gradeUpPreview(battle, unit.level);
    const chance = preview?.chance ?? 0;
    const from = unit.level;
    battle.gold -= price;
    const success = nextRand(battle) < chance;
    if (success) unit.level += 1;
    battle.lastUpgrade = { slot: action.slot, from, success, chance };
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
    if (battle.calledCleared >= CALL_BOSSES.length) return false;
    if (battle.timeMs < battle.nextCallAt) return false;
    if (battle.works.some((work) => work.called && work.hp > 0)) return false;
    const callIndex = battle.calledCleared;
    const name = CALL_BOSSES[callIndex];
    battle.calledCount = callIndex + 1;
    battle.callName = name;
    battle.nextCallAt = battle.timeMs + BOSS_CALL_COOLDOWN_MS;
    spawnWork(battle, {
      kind: KIND_CYCLE[callIndex % KIND_CYCLE.length],
      boss: true,
      called: true,
      callIndex,
      name,
    });
    return true;
  }
  if (action.type === "strengthen") {
    if (!isFieldBuffId(action.buffId)) return false;
    battle.buffs = { ...emptyFieldBuffs(), ...battle.buffs };
    const level = buffLevel(battle, action.buffId);
    const price = strengthenCost(action.buffId, level);
    if (level >= STRENGTHEN_MAX || battle.diamonds < price) return false;
    battle.diamonds -= price;
    battle.buffs[action.buffId] = level + 1;
    return true;
  }
  return false;
}

function recordShot(battle: DefenseBattle, unit: DefenseUnit, target: WorkItem, slow: boolean) {
  battle.shots.push({
    id: battle.nextShotId++,
    brandId: unit.brandId,
    slot: unit.slot,
    workId: target.id,
    progress: target.progress,
    boss: target.boss,
    atMs: battle.timeMs,
    slow,
  });
}

function applyHit(
  battle: DefenseBattle,
  unit: DefenseUnit,
  target: WorkItem,
  amount: number,
  shot: { slow?: boolean; record?: boolean } = {},
) {
  target.hp -= amount;
  if (shot.record !== false) recordShot(battle, unit, target, Boolean(shot.slow));
  if (target.hp <= 0) grantClear(battle, target);
}

function slowArea(battle: DefenseBattle, unit: DefenseUnit, primary: WorkItem) {
  const others = battle.works
    .filter((work) => work.hp > 0 && work.id !== primary.id && slotCovers(battle, unit, work))
    .sort((a, b) => Math.abs(a.progress - primary.progress) - Math.abs(b.progress - primary.progress));
  let cap = 4;
  if (isTranscendentUnit(unit.level) && unit.brandId === "hamm") cap = 8;
  if (isTranscendentUnit(unit.level) && unit.brandId === "voegle") cap = 6;
  return [primary, ...others].slice(0, cap);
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
    const transcend = isTranscendentUnit(unit.level);
    const intervalCut = transcend && unit.brandId === "wirtgen" ? 90 : 0;
    unit.nextWorkAt =
      battle.timeMs +
      Math.max(
        240,
        Math.round(
          (spec.intervalMs - (unit.level - 1) * 35 - fieldBuffIntervalCut(battle) - intervalCut) *
            battle.gear.intervalMul,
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
    if (unit.brandId === "manitou" && target.boss) amount *= MANITOU_BOSS_MUL;
    if (transcend && unit.brandId === "manitou" && target.boss) {
      amount *= 1.38;
      target.slowUntil = Math.max(target.slowUntil, battle.timeMs + 1400);
    }
    if (transcend && unit.brandId === "wirtgen" && target.kind === "pave") amount *= 1.22;
    if (transcend && unit.brandId === "voegle" && battle.timeMs < target.slowUntil) amount *= 1.28;
    const skill = skillOf(unit.brandId);
    const skillReady = unit.hits % 4 === 0;
    if (skillReady && skill.kind === "bonus") amount *= 1.35 + spec.skillPower * 0.15 * unit.level;
    if (skillReady && skill.kind === "gold") {
      const goldGain = (2 + unit.level) * (transcend && unit.brandId === "gehl" ? 1.8 : 1);
      battle.gold += Math.max(1, Math.round(goldGain * fieldGoldMul(battle)));
    }
    const slowReady = skillReady && skill.kind === "slow";
    const chip = slowReady ? Math.max(1, amount * 0.22) : 0;
    applyHit(
      battle,
      unit,
      target,
      (amount + chip) * armorMul(unit.brandId, target.kind, unit.level),
      { slow: slowReady },
    );
    if (slowReady) {
      const extraSlow = transcend && (unit.brandId === "hamm" || unit.brandId === "voegle") ? 500 : 0;
      const slowUntil = battle.timeMs + 900 + unit.level * 120 + extraSlow;
      for (const victim of slowArea(battle, unit, target)) {
        victim.slowUntil = Math.max(victim.slowUntil, slowUntil);
        if (victim.id === target.id || victim.hp <= 0) continue;
        applyHit(battle, unit, victim, chip * armorMul(unit.brandId, victim.kind, unit.level), { slow: true });
      }
    }
    if (skillReady && skill.kind === "splash") {
      const splashMul = transcend && unit.brandId === "johndeere" ? 0.52 : 0.35;
      const splashRange = transcend && unit.brandId === "johndeere" ? 13 : 8;
      const splash = amount * (splashMul + spec.skillPower * 0.08);
      for (const other of battle.works) {
        if (other.id === target.id || other.hp <= 0) continue;
        if (Math.abs(other.progress - target.progress) <= splashRange) {
          applyHit(battle, unit, other, splash * armorMul(unit.brandId, other.kind, unit.level));
        }
      }
    }
    if (transcend && unit.brandId === "yanmar" && (target.kind === "dirt" || target.kind === "rubble")) {
      const extra = battle.works
        .filter(
          (work) =>
            work.hp > 0 &&
            work.id !== target.id &&
            (work.kind === "dirt" || work.kind === "rubble") &&
            slotCovers(battle, unit, work),
        )
        .sort((a, b) => Math.abs(a.progress - target.progress) - Math.abs(b.progress - target.progress))[0];
      if (extra) applyHit(battle, unit, extra, amount * 0.42 * armorMul(unit.brandId, extra.kind, unit.level));
    }
    if (transcend && unit.brandId === "gehl" && unit.hits % 3 === 0 && target.hp > 0) {
      applyHit(battle, unit, target, amount * 0.5 * armorMul(unit.brandId, target.kind, unit.level));
    }
  }

  battle.shots = battle.shots.filter((shot) => battle.timeMs - shot.atMs < DEFENSE_SHOT_MS + 80);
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
        return battle;
      }
      grantWaveClear(battle);
      battle.done = true;
      battle.success = true;
      return battle;
    }
    grantWaveClear(battle);
    battle.wave += 1;
    battle.wavePhase = "countdown";
    battle.waveStartsAt = battle.timeMs + WAVE_COUNTDOWN_MS;
    battle.waveAnnounceUntil = 0;
    battle.waveTheme = waveThemeOf(battle.wave);
    battle.waveThemeLabel = waveThemeLabel(battle.wave);
    battle.queue = [];
    battle.nextSpawnAt = battle.waveStartsAt;
  }

  return battle;
}

export function simulateDefense(loadout: DefenseLoadout, actions: DefenseAction[], clearedMs: number) {
  const battle = createDefenseBattle(loadout);
  const ordered = [...actions]
    .filter((action) => action.atMs >= 0 && action.atMs <= clearedMs)
    .sort((a, b) => a.atMs - b.atMs);
  let index = 0;
  const limit = Math.max(0, Math.floor(clearedMs));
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

/** 80웨이브 클리어, 사무소 만점, 정비소·격납고 개방 시 최대 지급량. */
export function defenseMaxClearReward(difficulty: DefenseDifficulty) {
  return defenseReward(true, 80, 80, DEFENSE_WAVES, true, true, difficulty);
}

export function defenseRewardHint(difficulty: DefenseDifficulty) {
  const clear = defenseMaxClearReward(difficulty);
  return `클리어 시 골드 ${clear.gold} · 다이아 ${clear.diamonds}`;
}

/** 10웨이브마다 부품 1개. 80웨이브 클리어 시 1개 추가. */
export const DEFENSE_PART_WAVE_STEP = 10;

export function defensePartDropCount(wavesCleared: number, success: boolean) {
  const waves = Math.max(0, Math.min(DEFENSE_WAVES, Math.floor(wavesCleared)));
  return Math.floor(waves / DEFENSE_PART_WAVE_STEP) + (success && waves >= DEFENSE_WAVES ? 1 : 0);
}

/** 난이도가 오를수록 더 높은 등급까지 열리고, 같은 난이도에서도 웨이브가 쌓여야 상한이 올라간다. */
export function defensePartGradeCap(difficulty: DefenseDifficulty, wavesCleared: number): GearGrade {
  const waves = Math.max(0, Math.floor(wavesCleared));
  if (difficulty === "hell") {
    if (waves >= 60) return "transcendent";
    if (waves >= 30) return "legendary";
    if (waves >= 10) return "epic";
    return "rare";
  }
  if (difficulty === "hard") {
    if (waves >= 50) return "legendary";
    if (waves >= 20) return "epic";
    if (waves >= 10) return "rare";
    return "advanced";
  }
  if (waves >= 40) return "rare";
  if (waves >= 10) return "advanced";
  return "normal";
}

export function defensePartDropHint(difficulty: DefenseDifficulty) {
  const cap = defensePartGradeCap(difficulty, DEFENSE_WAVES);
  return `부품 ${GEAR_GRADE_META[cap].name}까지`;
}

function defensePartGradeWeights(cap: GearGrade, wavesCleared: number) {
  const capRank = gearGradeRank(cap);
  const progress = Math.min(1, Math.max(0, wavesCleared) / DEFENSE_WAVES);
  return GEAR_GRADES.filter((grade) => gearGradeRank(grade) <= capRank).map((grade) => {
    const rank = gearGradeRank(grade);
    const weight = 10 + (capRank - rank) * 12 + (rank === capRank ? Math.round(progress * 8) : 0);
    return { grade, weight };
  });
}

function pickWeightedGrade(
  rows: Array<{ grade: GearGrade; weight: number }>,
  random: () => number,
): GearGrade {
  const total = rows.reduce((sum, row) => sum + row.weight, 0);
  let ticket = random() * total;
  let grade: GearGrade = rows[0]?.grade ?? "normal";
  for (const row of rows) {
    ticket -= row.weight;
    if (ticket <= 0) {
      grade = row.grade;
      break;
    }
  }
  return grade;
}

export function rollDefenseParts(
  wavesCleared: number,
  success: boolean,
  difficulty: DefenseDifficulty,
  random: () => number = Math.random,
): Array<{ gearId: GearId; grade: GearGrade }> {
  const waves = Math.max(0, Math.floor(wavesCleared));
  const count = defensePartDropCount(waves, success);
  const cap = defensePartGradeCap(difficulty, waves);
  const weights = defensePartGradeWeights(cap, waves);
  const drops: Array<{ gearId: GearId; grade: GearGrade }> = [];
  for (let index = 0; index < count; index += 1) {
    const gearId = GEAR_IDS[Math.floor(random() * GEAR_IDS.length)] ?? "boom";
    drops.push({ gearId, grade: pickWeightedGrade(weights, random) });
  }
  return drops;
}

export type DefenseFailGuide = {
  wave: number;
  themeLabel: string;
  cause: string;
  grow: string[];
  clear: string[];
};

/** 웨이브를 끝내지 못하고 사무소가 무너졌을 때의 강화·클리어 안내. */
export function defenseFailGuide(battle: DefenseBattle): DefenseFailGuide {
  const wave = Math.max(1, Math.floor(battle.wave) || 1);
  const theme = waveThemeOf(wave);
  const kinds = waveKinds(wave);
  const themeLabel = waveThemeLabel(wave);
  const kindNames = kinds.map((kind) => WORK_META[kind].name).join("·");
  const units = battle.units;
  const avgLevel = units.length ? units.reduce((sum, unit) => sum + unit.level, 0) / units.length : 0;
  const specialists = BRAND_LINEUP.filter((brand) =>
    kinds.some((kind) => affinityOf(brand.id, kind) >= 1.6),
  );
  const hasSpecialist = units.some((unit) => specialists.some((brand) => brand.id === unit.brandId));
  const hasSlow = units.some((unit) => unit.brandId === "hamm" || unit.brandId === "voegle");
  const hasSplash = units.some((unit) => unit.brandId === "johndeere" || unit.brandId === "wirtgen");
  const bossFight = isBossWave(wave) || battle.works.some((work) => work.boss);
  const hasManitou = units.some((unit) => unit.brandId === "manitou");

  let cause = `${wave}웨이브 ${themeLabel}에서 일거리가 사무소에 닿아 방어가 무너졌습니다.`;
  if (units.length === 0) {
    cause = `${wave}웨이브 ${themeLabel}에서 배치된 중장비가 없어 일거리가 사무소까지 들어왔습니다.`;
  } else if (bossFight && !hasManitou) {
    cause = `${wave}웨이브 보스를 마니또 없이 막아 사무소 체력이 먼저 바닥났습니다.`;
  } else if (!hasSpecialist && specialists.length > 0) {
    cause = `${wave}웨이브는 ${kindNames} 일거리인데, 유리한 중장비가 배치되지 않았습니다.`;
  } else if ((theme === "swarm" || theme === "rush") && !hasSlow && !hasSplash) {
    cause = `${wave}웨이브는 수가 많거나 빠른 일거리인데, 범위 타격과 둔화가 부족했습니다.`;
  } else if (units.length < 4 && wave >= 6) {
    cause = `${wave}웨이브에서 배치된 중장비가 ${units.length}대뿐이라 사무소를 지키지 못했습니다.`;
  } else if (avgLevel < 2 && wave >= 8) {
    cause = `${wave}웨이브의 일거리 체력이 올라갔는데, 배치 중장비 강화가 부족했습니다.`;
  }

  const grow = [
    "기지에서 중장비 부품을 강화하면 소환 작업능력·사거리·작업효율이 올라갑니다.",
    "최후의 현장 부품과 부품상자로 더 높은 등급을 모으면 현장 능력치가 함께 오릅니다.",
    "사무소 레벨을 올리면 버틸 수 있는 체력이 늘어납니다.",
  ];
  if (battle.difficulty !== "normal") {
    grow.push(
      `${difficultyMeta(battle.difficulty).name} 난이도는 일거리 체력과 속도가 더 높습니다. 이전 난이도를 안정적으로 막은 뒤 도전하세요.`,
    );
  }

  const clear: string[] = [];
  if (specialists.length) {
    const names = specialists.map((brand) => brand.brandKo).join("·");
    const last = names.charCodeAt(names.length - 1);
    const particle = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 === 0 ? "를" : "을";
    clear.push(`이 웨이브는 ${names}${particle} 중심으로 배치하세요.`);
  } else {
    clear.push("여러 재료가 섞이므로 흙·석재·철재·포장 전문 중장비를 나눠 배치하세요.");
  }
  clear.push("웨이브 시작 전 준비 시간에 빈 칸을 채우고, 이미 있는 중장비는 강화하세요.");
  if (theme === "swarm" || theme === "rush" || theme === "mixed") {
    clear.push("존디어·빌트겐의 범위 타격과 햄·보겔의 둔화로 몰려오는 일거리를 늦추세요.");
  }
  if (bossFight) {
    clear.push("보스 웨이브는 마니또를 배치하고, 하단 강화에서 준공만족으로 보스 피해를 올리세요.");
  }
  if (kinds.includes("rock")) clear.push("석재는 방어가 있어 클래만이 가장 잘 뚫습니다.");
  if (kinds.includes("steel")) clear.push("철재는 방어가 있어 마니또가 가장 잘 뚫습니다.");

  return { wave, themeLabel, cause, grow, clear };
}
