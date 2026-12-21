import { BRAND_LINEUP } from "./company";
import type { PartLevels } from "./parts";

export const DEFENSE_WAVES = 5;
export const DEFENSE_MAX_MS = 90000;
export const DEFENSE_MIN_WIN_MS = 12000;
export const OFFICE_BASE_HP = 56;

export type DefenseTap = {
  atMs: number;
  brandId: string;
};

export type DefenseMachine = {
  brandId: string;
  brandKo: string;
  category: string;
  skill: string;
  parts: PartLevels;
  damage: number;
  intervalMs: number;
  range: number;
  skillCooldownMs: number;
  skillPower: number;
};

export type DefenseLoadout = {
  officeHp: number;
  machines: DefenseMachine[];
};

type Enemy = {
  id: number;
  wave: number;
  hp: number;
  progress: number;
  speed: number;
  hit: number;
  slowUntil: number;
};

type Fighter = DefenseMachine & {
  nextShotAt: number;
  skillReadyAt: number;
};

export type DefenseBattle = {
  timeMs: number;
  officeHp: number;
  officeMax: number;
  wave: number;
  wavesCleared: number;
  spawnLeft: number;
  nextSpawnAt: number;
  enemies: Enemy[];
  fighters: Fighter[];
  kills: number;
  nextEnemyId: number;
  done: boolean;
  success: boolean;
};

const ROLE: Record<
  string,
  { skill: string; damage: number; intervalMs: number; range: number; skillPower: number }
> = {
  yanmar: { skill: "근거리 굴착", damage: 18, intervalMs: 700, range: 50, skillPower: 32 },
  hamm: { skill: "다짐 감속", damage: 5, intervalMs: 1100, range: 42, skillPower: 8 },
  manitou: { skill: "긴 팔 타격", damage: 7, intervalMs: 1000, range: 62, skillPower: 18 },
  johndeere: { skill: "밀어내기", damage: 8, intervalMs: 1050, range: 40, skillPower: 16 },
  wirtgen: { skill: "범위 파쇄", damage: 6, intervalMs: 1200, range: 46, skillPower: 14 },
  voegle: { skill: "기지 수리", damage: 4, intervalMs: 1250, range: 36, skillPower: 10 },
  gehl: { skill: "빠른 요격", damage: 6, intervalMs: 700, range: 50, skillPower: 15 },
  kleemann: { skill: "넓은 분쇄", damage: 7, intervalMs: 1150, range: 44, skillPower: 16 },
};

export function buildDefenseMachine(brandId: string, parts: PartLevels): DefenseMachine {
  const brand = BRAND_LINEUP.find((item) => item.id === brandId) ?? BRAND_LINEUP[0];
  const role = ROLE[brand.id] ?? ROLE.yanmar;
  return {
    brandId: brand.id,
    brandKo: brand.brandKo,
    category: brand.category,
    skill: role.skill,
    parts,
    damage: role.damage + parts.engine * 2,
    intervalMs: Math.max(420, role.intervalMs - parts.hydraulics * 45),
    range: role.range + parts.attachment * 3 + parts.drive,
    skillCooldownMs: Math.max(3200, 6200 - parts.drive * 280),
    skillPower: role.skillPower + parts.engine + parts.drive,
  };
}

export function officeMaxHp(officeLevel: number) {
  return OFFICE_BASE_HP + Math.max(0, officeLevel - 1) * 8;
}

function waveSize(wave: number) {
  return 2 + wave;
}

function spawnEnemy(battle: DefenseBattle, wave: number) {
  const elite = wave >= 4 && battle.nextEnemyId % 3 === 0;
  battle.enemies.push({
    id: battle.nextEnemyId++,
    wave,
    hp: elite ? 20 + wave * 4 : 12 + wave * 3,
    progress: 0,
    speed: elite ? 6.2 : 4.6 + wave * 0.25,
    hit: elite ? 5 : 3,
    slowUntil: 0,
  });
}

export function createDefenseBattle(loadout: DefenseLoadout): DefenseBattle {
  const battle: DefenseBattle = {
    timeMs: 0,
    officeHp: loadout.officeHp,
    officeMax: loadout.officeHp,
    wave: 1,
    wavesCleared: 0,
    spawnLeft: waveSize(1),
    nextSpawnAt: 400,
    enemies: [],
    fighters: loadout.machines.map((machine) => ({
      ...machine,
      nextShotAt: 200,
      skillReadyAt: 0,
    })),
    kills: 0,
    nextEnemyId: 1,
    done: false,
    success: false,
  };
  return battle;
}

function nearest(battle: DefenseBattle, range: number) {
  return battle.enemies
    .filter((enemy) => enemy.hp > 0 && enemy.progress >= 100 - range)
    .sort((a, b) => b.progress - a.progress)[0];
}

function hurt(battle: DefenseBattle, enemy: Enemy, amount: number) {
  if (enemy.hp <= 0) return;
  enemy.hp -= amount;
  if (enemy.hp <= 0) battle.kills += 1;
}

function applySkill(battle: DefenseBattle, fighter: Fighter) {
  const target = nearest(battle, fighter.range + 8);
  if (fighter.brandId === "voegle") {
    battle.officeHp = Math.min(battle.officeMax, battle.officeHp + fighter.skillPower);
    return;
  }
  if (fighter.brandId === "hamm") {
    for (const enemy of battle.enemies) {
      if (enemy.hp > 0 && enemy.progress >= 100 - fighter.range) {
        enemy.slowUntil = battle.timeMs + 2200;
        hurt(battle, enemy, fighter.skillPower);
      }
    }
    return;
  }
  if (fighter.brandId === "wirtgen" || fighter.brandId === "kleemann") {
    const span = fighter.brandId === "kleemann" ? fighter.range + 10 : fighter.range;
    for (const enemy of battle.enemies) {
      if (enemy.hp > 0 && enemy.progress >= 100 - span) hurt(battle, enemy, fighter.skillPower);
    }
    return;
  }
  if (fighter.brandId === "johndeere" && target) {
    target.progress = Math.max(0, target.progress - 16);
    hurt(battle, target, fighter.skillPower);
    return;
  }
  if (fighter.brandId === "gehl") {
    const fast = [...battle.enemies].filter((enemy) => enemy.hp > 0).sort((a, b) => b.speed - a.speed)[0];
    if (fast) hurt(battle, fast, fighter.skillPower + 4);
    return;
  }
  if (target) hurt(battle, target, fighter.skillPower);
}

export function tapDefense(battle: DefenseBattle, brandId: string) {
  if (battle.done) return false;
  const fighter = battle.fighters.find((item) => item.brandId === brandId);
  if (!fighter || battle.timeMs < fighter.skillReadyAt) return false;
  fighter.skillReadyAt = battle.timeMs + fighter.skillCooldownMs;
  applySkill(battle, fighter);
  return true;
}

export function stepDefense(battle: DefenseBattle, dtMs: number) {
  if (battle.done) return battle;
  const step = Math.max(0, Math.min(100, dtMs));
  battle.timeMs += step;

  if (battle.spawnLeft > 0 && battle.timeMs >= battle.nextSpawnAt) {
    spawnEnemy(battle, battle.wave);
    battle.spawnLeft -= 1;
    battle.nextSpawnAt = battle.timeMs + 700;
  }

  for (const enemy of battle.enemies) {
    if (enemy.hp <= 0) continue;
    const slow = battle.timeMs < enemy.slowUntil ? 0.45 : 1;
    enemy.progress += (enemy.speed * slow * step) / 1000;
    if (enemy.progress >= 100) {
      enemy.hp = 0;
      battle.officeHp = Math.max(0, battle.officeHp - enemy.hit);
    }
  }

  for (const fighter of battle.fighters) {
    if (battle.timeMs < fighter.nextShotAt) continue;
    const target = nearest(battle, fighter.range);
    fighter.nextShotAt = battle.timeMs + fighter.intervalMs;
    if (target) hurt(battle, target, fighter.damage);
  }

  battle.enemies = battle.enemies.filter((enemy) => enemy.hp > 0);

  if (battle.officeHp <= 0) {
    battle.done = true;
    battle.success = false;
    return battle;
  }

  if (battle.spawnLeft <= 0 && battle.enemies.length === 0) {
    battle.wavesCleared = battle.wave;
    if (battle.wave >= DEFENSE_WAVES) {
      battle.done = true;
      battle.success = true;
      return battle;
    }
    battle.wave += 1;
    battle.spawnLeft = waveSize(battle.wave);
    battle.nextSpawnAt = battle.timeMs + 900;
  }

  if (battle.timeMs >= DEFENSE_MAX_MS) {
    battle.done = true;
    battle.success = false;
  }
  return battle;
}

export function simulateDefense(loadout: DefenseLoadout, taps: DefenseTap[], clearedMs: number) {
  const battle = createDefenseBattle(loadout);
  const ordered = [...taps]
    .filter((tap) => tap.atMs >= 0 && tap.atMs <= clearedMs)
    .sort((a, b) => a.atMs - b.atMs);
  let tapIndex = 0;
  const limit = Math.max(0, Math.min(DEFENSE_MAX_MS, Math.floor(clearedMs)));
  while (!battle.done && battle.timeMs < limit) {
    while (tapIndex < ordered.length && ordered[tapIndex].atMs <= battle.timeMs) {
      tapDefense(battle, ordered[tapIndex].brandId);
      tapIndex += 1;
    }
    stepDefense(battle, 50);
  }
  while (tapIndex < ordered.length && ordered[tapIndex].atMs <= battle.timeMs) {
    tapDefense(battle, ordered[tapIndex].brandId);
    tapIndex += 1;
  }
  return {
    success: battle.success,
    officeHp: battle.officeHp,
    wavesCleared: battle.wavesCleared,
    kills: battle.kills,
    clearedMs: battle.timeMs,
  };
}

export function defenseReward(success: boolean, officeHp: number, officeMax: number, workshop: boolean, hangar: boolean) {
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
