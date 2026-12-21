import { BRAND_LINEUP } from "./company";
import type { PartLevels } from "./parts";

export const DEFENSE_WAVES = 5;
export const DEFENSE_MAX_MS = 90000;
export const DEFENSE_MIN_WIN_MS = 12000;
export const OFFICE_BASE_HP = 56;
export const START_POINTS = 36;
export const SUMMON_COST = 20;
export const MATCH_LEVEL_MAX = 3;

export const WORK_KINDS = ["dirt", "rock", "steel", "pave", "rubble"] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

export const WORK_META: Record<WorkKind, { name: string; color: string }> = {
  dirt: { name: "흙더미", color: "#b45309" },
  rock: { name: "암석", color: "#6b7280" },
  steel: { name: "철골", color: "#334155" },
  pave: { name: "포장면", color: "#111827" },
  rubble: { name: "잔해", color: "#92400e" },
};

export const DEFENSE_PADS = [
  { id: 0, label: "앞 왼쪽", from: 48, to: 100 },
  { id: 1, label: "앞 오른쪽", from: 48, to: 100 },
  { id: 2, label: "가운데 왼쪽", from: 24, to: 76 },
  { id: 3, label: "가운데 오른쪽", from: 24, to: 76 },
  { id: 4, label: "뒤 왼쪽", from: 0, to: 50 },
  { id: 5, label: "뒤 오른쪽", from: 0, to: 50 },
] as const;

const AFFINITY: Record<string, Record<WorkKind, number>> = {
  yanmar: { dirt: 1.7, rock: 1.15, steel: 0.7, pave: 0.65, rubble: 1.05 },
  hamm: { dirt: 0.7, rock: 0.75, steel: 0.7, pave: 1.8, rubble: 0.85 },
  manitou: { dirt: 0.75, rock: 0.8, steel: 1.8, pave: 0.7, rubble: 1.1 },
  johndeere: { dirt: 1.55, rock: 0.9, steel: 0.75, pave: 0.7, rubble: 1.25 },
  wirtgen: { dirt: 0.8, rock: 1.35, steel: 0.75, pave: 1.45, rubble: 1.0 },
  voegle: { dirt: 0.65, rock: 0.7, steel: 0.7, pave: 1.7, rubble: 0.75 },
  gehl: { dirt: 1.05, rock: 0.8, steel: 0.9, pave: 0.75, rubble: 1.7 },
  kleemann: { dirt: 0.7, rock: 1.85, steel: 0.8, pave: 0.9, rubble: 1.15 },
};

const WAVE_SCRIPT: Array<Array<{ kind: WorkKind; count: number }>> = [
  [{ kind: "dirt", count: 4 }],
  [
    { kind: "dirt", count: 3 },
    { kind: "rubble", count: 2 },
  ],
  [
    { kind: "rock", count: 3 },
    { kind: "dirt", count: 2 },
  ],
  [
    { kind: "pave", count: 3 },
    { kind: "rock", count: 2 },
  ],
  [
    { kind: "steel", count: 2 },
    { kind: "pave", count: 2 },
    { kind: "rock", count: 2 },
  ],
];

export type DefenseAction =
  | { atMs: number; type: "summon"; brandId: string; pad: number }
  | { atMs: number; type: "upgrade"; brandId: string };

export type DefenseMachine = {
  brandId: string;
  brandKo: string;
  category: string;
  strongAt: string;
  parts: PartLevels;
  power: number;
  intervalMs: number;
  reach: number;
};

export type DefenseLoadout = {
  officeHp: number;
  machines: DefenseMachine[];
  startPoints?: number;
};

type WorkItem = {
  id: number;
  wave: number;
  kind: WorkKind;
  hp: number;
  maxHp: number;
  progress: number;
  speed: number;
  hit: number;
};

type PlacedMachine = DefenseMachine & {
  pad: number | null;
  level: number;
  nextWorkAt: number;
};

export type DefenseBattle = {
  timeMs: number;
  officeHp: number;
  officeMax: number;
  points: number;
  wave: number;
  wavesCleared: number;
  queue: WorkKind[];
  nextSpawnAt: number;
  works: WorkItem[];
  machines: PlacedMachine[];
  cleared: number;
  nextWorkId: number;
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

export function upgradeCost(level: number) {
  return 12 * level;
}

export function buildDefenseMachine(brandId: string, parts: PartLevels): DefenseMachine {
  const brand = BRAND_LINEUP.find((item) => item.id === brandId) ?? BRAND_LINEUP[0];
  return {
    brandId: brand.id,
    brandKo: brand.brandKo,
    category: brand.category,
    strongAt: strongWorkName(brand.id),
    parts,
    power: 13 + parts.engine * 2,
    intervalMs: Math.max(420, 980 - parts.hydraulics * 40 - parts.drive * 15),
    reach: 6 + parts.attachment * 2,
  };
}

export function officeMaxHp(officeLevel: number) {
  return OFFICE_BASE_HP + Math.max(0, officeLevel - 1) * 8;
}

function waveQueue(wave: number) {
  const script = WAVE_SCRIPT[wave - 1] ?? WAVE_SCRIPT[0];
  return script.flatMap((entry) => Array.from({ length: entry.count }, () => entry.kind));
}

export function createDefenseBattle(loadout: DefenseLoadout): DefenseBattle {
  return {
    timeMs: 0,
    officeHp: loadout.officeHp,
    officeMax: loadout.officeHp,
    points: loadout.startPoints ?? START_POINTS,
    wave: 1,
    wavesCleared: 0,
    queue: waveQueue(1),
    nextSpawnAt: 1600,
    works: [],
    machines: loadout.machines.map((machine) => ({
      ...machine,
      pad: null,
      level: 1,
      nextWorkAt: 0,
    })),
    cleared: 0,
    nextWorkId: 1,
    done: false,
    success: false,
  };
}

function spawnWork(battle: DefenseBattle, kind: WorkKind) {
  const wave = battle.wave;
  const maxHp = 16 + wave * 5 + (kind === "rock" || kind === "steel" ? 6 : 0);
  battle.works.push({
    id: battle.nextWorkId++,
    wave,
    kind,
    hp: maxHp,
    maxHp,
    progress: 0,
    speed: 6.6 + wave * 0.28,
    hit: kind === "steel" ? 6 : 4,
  });
}

function padCovers(machine: PlacedMachine, progress: number) {
  if (machine.pad == null) return false;
  const pad = DEFENSE_PADS[machine.pad];
  if (!pad) return false;
  return progress >= pad.from - machine.reach && progress <= pad.to + machine.reach;
}

function chooseWork(battle: DefenseBattle, machine: PlacedMachine) {
  return battle.works
    .filter((work) => work.hp > 0 && padCovers(machine, work.progress))
    .sort((a, b) => {
      const affinity = affinityOf(machine.brandId, b.kind) - affinityOf(machine.brandId, a.kind);
      if (Math.abs(affinity) > 0.05) return affinity;
      return b.progress - a.progress;
    })[0];
}

export function applyDefenseAction(battle: DefenseBattle, action: DefenseAction) {
  if (battle.done) return false;
  const machine = battle.machines.find((item) => item.brandId === action.brandId);
  if (!machine) return false;
  if (action.type === "summon") {
    if (machine.pad != null) return false;
    if (!DEFENSE_PADS.some((pad) => pad.id === action.pad)) return false;
    if (battle.machines.some((item) => item.pad === action.pad)) return false;
    if (battle.points < SUMMON_COST) return false;
    battle.points -= SUMMON_COST;
    machine.pad = action.pad;
    machine.nextWorkAt = battle.timeMs + 200;
    return true;
  }
  if (machine.pad == null || machine.level >= MATCH_LEVEL_MAX) return false;
  const cost = upgradeCost(machine.level);
  if (battle.points < cost) return false;
  battle.points -= cost;
  machine.level += 1;
  return true;
}

export function stepDefense(battle: DefenseBattle, dtMs: number) {
  if (battle.done) return battle;
  const step = Math.max(0, Math.min(100, dtMs));
  battle.timeMs += step;

  if (battle.queue.length > 0 && battle.timeMs >= battle.nextSpawnAt) {
    const kind = battle.queue.shift();
    if (kind) spawnWork(battle, kind);
    battle.nextSpawnAt = battle.timeMs + 780;
  }

  for (const work of battle.works) {
    if (work.hp <= 0) continue;
    work.progress += (work.speed * step) / 1000;
    if (work.progress >= 100) {
      work.hp = 0;
      battle.officeHp = Math.max(0, battle.officeHp - work.hit);
    }
  }

  for (const machine of battle.machines) {
    if (machine.pad == null || battle.timeMs < machine.nextWorkAt) continue;
    const target = chooseWork(battle, machine);
    machine.nextWorkAt = battle.timeMs + machine.intervalMs;
    if (!target) continue;
    const amount = machine.power * (1 + (machine.level - 1) * 0.35) * affinityOf(machine.brandId, target.kind);
    target.hp -= amount;
    if (target.hp <= 0) {
      battle.cleared += 1;
      battle.points += 6;
    }
  }

  battle.works = battle.works.filter((work) => work.hp > 0);

  if (battle.officeHp <= 0) {
    battle.done = true;
    battle.success = false;
    return battle;
  }

  if (battle.queue.length === 0 && battle.works.length === 0) {
    battle.wavesCleared = battle.wave;
    if (battle.wave >= DEFENSE_WAVES) {
      battle.done = true;
      battle.success = true;
      return battle;
    }
    battle.wave += 1;
    battle.queue = waveQueue(battle.wave);
    battle.nextSpawnAt = battle.timeMs + 1200;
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
    points: battle.points,
    clearedMs: battle.timeMs,
  };
}

export function defenseReward(
  success: boolean,
  officeHp: number,
  officeMax: number,
  workshop: boolean,
  hangar: boolean,
) {
  if (!success) {
    return { dirt: 6, gravel: workshop ? 2 : 0, steel: hangar ? 1 : 0 };
  }
  const ratio = officeMax > 0 ? officeHp / officeMax : 0;
  return {
    dirt: 16 + Math.round(ratio * 10),
    gravel: workshop ? 8 + Math.round(ratio * 4) : 0,
    steel: hangar ? 6 + Math.round(ratio * 3) : 0,
  };
}
