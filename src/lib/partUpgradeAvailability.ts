import { GEAR_MAX_LEVEL } from "./gear";

type GearUpgradeState = {
  gearId: string;
  grade: string;
  level: number;
  copies: number;
  needCopies: number;
  needGold: number;
  locked: boolean;
  maxed: boolean;
  canUpgrade: boolean;
};

export function canUpgradeGear(item: GearUpgradeState, gold: number) {
  return (
    item.canUpgrade &&
    !item.locked &&
    item.level > 0 &&
    !item.maxed &&
    item.level < GEAR_MAX_LEVEL &&
    item.copies >= item.needCopies &&
    gold >= item.needGold
  );
}

export function getPartUpgradeAvailability(
  state: { yard: { gold: number }; gear?: GearUpgradeState[] } | null,
) {
  const gear = new Set<string>();
  if (state) {
    for (const item of state.gear ?? []) {
      if (canUpgradeGear(item, state.yard.gold)) {
        gear.add(`${item.gearId}:${item.grade}`);
      }
    }
  }
  return { gear, gearTotal: gear.size };
}
