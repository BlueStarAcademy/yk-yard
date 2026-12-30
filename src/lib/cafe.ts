import {
  GEAR_GRADE_META,
  GEAR_GRADES,
  GEAR_IDS,
  gearDisplayName,
  gearImage,
  type GearGrade,
  type GearId,
} from "./gear";

/** 카페 선물상자는 1시간에 한 번만 받을 수 있다. */
export const CAFE_GIFT_COOLDOWN_MS = 60 * 60 * 1000;

export const CAFE_UNLOCK_OFFICE_LEVEL = 6;

export type CafeGiftDrop = {
  dirt: number;
  gravel: number;
  steel: number;
  gold: number;
  diamonds: number;
  stamina: number;
  gear: { gearId: GearId; grade: GearGrade } | null;
};

export type CafeGiftGrant = CafeGiftDrop & {
  gearName: string | null;
  gearGradeName: string | null;
  gearGradeColor: string | null;
  gearImage: string | null;
  leftoverDirt: number;
  leftoverGravel: number;
  leftoverSteel: number;
  leftoverStamina: number;
};

export type CafeGiftCaps = {
  dirt: number;
  gravel: number;
  steel: number;
};

export type CafeGiftStorage = {
  caps: CafeGiftCaps;
  unlocked?: {
    dirt?: boolean;
    gravel?: boolean;
    steel?: boolean;
  };
};

const CAFE_MATERIAL_IDS = ["dirt", "gravel", "steel"] as const;
type CafeMaterialId = (typeof CAFE_MATERIAL_IDS)[number];

function clampLevel(level: number) {
  return Math.max(1, Math.min(10, Math.floor(level) || 1));
}

function pick<T>(items: readonly T[], random: () => number) {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))] ?? items[0];
}

function chance(probability: number, random: () => number) {
  return random() < probability;
}

function scaledAmount(base: number, level: number, random: () => number) {
  const extra = Math.floor((level - 1) * (0.55 + random() * 0.45));
  const jitter = Math.floor(random() * 3);
  return Math.max(1, base + extra + jitter);
}

/** 카페 1레벨은 창고 한도의 30%, 10레벨은 80%. 사이 레벨은 선형 보간한다. */
export function cafeMaterialStorageShare(level: number) {
  const lv = clampLevel(level);
  return 0.3 + ((lv - 1) * 0.5) / 9;
}

export function cafeMaterialGiftAmount(cap: number, level: number) {
  const max = Math.max(0, Math.floor(cap));
  if (max <= 0) return 0;
  return Math.max(1, Math.round(max * cafeMaterialStorageShare(level)));
}

function cafeGiftMaterials(storage: CafeGiftStorage): CafeMaterialId[] {
  const unlocked = storage.unlocked ?? {};
  return CAFE_MATERIAL_IDS.filter((id) => {
    const cap = Math.max(0, Math.floor(storage.caps[id] ?? 0));
    if (cap <= 0) return false;
    if (id === "gravel") return unlocked.gravel !== false;
    if (id === "steel") return unlocked.steel !== false;
    return unlocked.dirt !== false;
  });
}

export function cafeGiftOdds(level: number) {
  const lv = clampLevel(level);
  return {
    materials: Math.min(0.64, 0.36 + lv * 0.026),
    extraResource: Math.min(0.78, 0.28 + lv * 0.045),
    thirdResource: Math.min(0.55, lv >= 3 ? 0.12 + lv * 0.04 : 0),
    gold: Math.min(0.9, 0.52 + lv * 0.036),
    diamond: Math.min(0.5, 0.12 + lv * 0.034),
    stamina: Math.min(0.74, 0.26 + lv * 0.04),
    gear: Math.min(0.78, 0.2 + lv * 0.05),
  };
}

/** 지금 선물에서 나올 수 있는 보상 중 한도가 가득 찬 것이 있는지. 골드·다이아·부품은 한도가 없다. */
export function cafeGiftMayOverflow(
  level: number,
  storage: CafeGiftStorage,
  held: CafeGiftCaps & { stamina: number; staminaMax: number },
) {
  const odds = cafeGiftOdds(level);
  if (odds.materials > 0 && cafeGiftMaterials(storage).some((id) => held[id] >= Math.floor(storage.caps[id]))) {
    return true;
  }
  // 행동력은 보상이 모자랄 때 채워 주는 몫으로도 항상 나올 수 있다.
  return held.stamina >= held.staminaMax;
}

export function cafeGearWeights(level: number): Array<{ grade: GearGrade; weight: number }> {
  const lv = clampLevel(level);
  const rows: Array<{ grade: GearGrade; weight: number }> = [
    { grade: "normal", weight: Math.max(16, 74 - lv * 5.4) },
    { grade: "advanced", weight: 15 + lv * 1.1 },
    { grade: "rare", weight: 5 + lv * 1.7 },
    { grade: "epic", weight: lv >= 2 ? 0.6 + lv * 0.9 : 0.25 },
    { grade: "legendary", weight: lv >= 4 ? (lv - 3) * 0.85 : 0 },
    { grade: "transcendent", weight: lv >= 7 ? (lv - 6) * 0.55 : 0 },
  ];
  return rows.filter((row) => row.weight > 0);
}

function rollGearGrade(level: number, random: () => number): GearGrade {
  const rows = cafeGearWeights(level);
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

/** 서버에서만 호출한다. 클라이언트가 결과를 만들지 않는다. */
export function rollCafeGift(
  level: number,
  random = Math.random,
  storage: CafeGiftStorage = { caps: { dirt: 0, gravel: 0, steel: 0 } },
): CafeGiftDrop {
  const lv = clampLevel(level);
  const odds = cafeGiftOdds(lv);
  const drop: CafeGiftDrop = {
    dirt: 0,
    gravel: 0,
    steel: 0,
    gold: 0,
    diamonds: 0,
    stamina: 0,
    gear: null,
  };

  const materials = cafeGiftMaterials(storage);
  if (materials.length > 0 && chance(odds.materials, random)) {
    const first = pick(materials, random);
    drop[first] = cafeMaterialGiftAmount(storage.caps[first], lv);

    if (chance(odds.extraResource, random)) {
      const rest = materials.filter((id) => id !== first);
      if (rest.length > 0) {
        const second = pick(rest, random);
        drop[second] = cafeMaterialGiftAmount(storage.caps[second], lv);
        if (chance(odds.thirdResource, random)) {
          const third = rest.find((id) => id !== second);
          if (third) drop[third] = cafeMaterialGiftAmount(storage.caps[third], lv);
        }
      }
    }
  }

  if (chance(odds.gold, random)) drop.gold = scaledAmount(3, lv, random);
  if (chance(odds.diamond, random)) {
    drop.diamonds = lv >= 6 && chance(0.28 + lv * 0.02, random) ? 2 : 1;
  }
  if (chance(odds.stamina, random)) {
    drop.stamina = 1 + (lv >= 4 && chance(0.35, random) ? 1 : 0) + (lv >= 8 && chance(0.28, random) ? 1 : 0);
  }
  if (chance(odds.gear, random)) {
    drop.gear = {
      gearId: pick(GEAR_IDS, random),
      grade: rollGearGrade(lv, random),
    };
  }

  const giftKinds = () =>
    Number(drop.dirt > 0) +
    Number(drop.gravel > 0) +
    Number(drop.steel > 0) +
    Number(drop.gold > 0) +
    Number(drop.diamonds > 0) +
    Number(drop.stamina > 0) +
    Number(Boolean(drop.gear));
  if (giftKinds() < 2) {
    if (drop.gold <= 0) drop.gold = scaledAmount(2, lv, random);
    else if (drop.stamina <= 0) drop.stamina = 1;
  }
  if (giftKinds() < 2 && drop.stamina <= 0) drop.stamina = 1;

  return drop;
}

export function cafeGiftHint(level: number) {
  const lv = clampLevel(level);
  const odds = cafeGiftOdds(lv);
  const top = cafeGearWeights(lv).at(-1);
  const topName = top ? GEAR_GRADE_META[top.grade].name : "일반";
  const materialShare = Math.round(cafeMaterialStorageShare(lv) * 100);
  return `레벨이 오를수록 보상이 커지고, ${topName} 등급 부품이 섞일 확률이 올라갑니다. 재료가 나오면 현재 창고 한도의 ${materialShare}%를 줍니다. 골드 ${Math.round(odds.gold * 100)}% · 재료 ${Math.round(odds.materials * 100)}% · 부품 ${Math.round(odds.gear * 100)}%.`;
}

export function decorateCafeGrant(
  drop: CafeGiftDrop,
  granted: Omit<CafeGiftGrant, keyof CafeGiftDrop | "gearName" | "gearGradeName" | "gearGradeColor" | "gearImage"> &
    Pick<CafeGiftDrop, "dirt" | "gravel" | "steel" | "gold" | "diamonds" | "stamina">,
): CafeGiftGrant {
  const gear = drop.gear;
  return {
    dirt: granted.dirt,
    gravel: granted.gravel,
    steel: granted.steel,
    gold: granted.gold,
    diamonds: granted.diamonds,
    stamina: granted.stamina,
    gear,
    gearName: gear ? gearDisplayName(gear.gearId, gear.grade) : null,
    gearGradeName: gear ? GEAR_GRADE_META[gear.grade].name : null,
    gearGradeColor: gear ? GEAR_GRADE_META[gear.grade].color : null,
    gearImage: gear ? gearImage(gear.gearId, gear.grade) : null,
    leftoverDirt: granted.leftoverDirt,
    leftoverGravel: granted.leftoverGravel,
    leftoverSteel: granted.leftoverSteel,
    leftoverStamina: granted.leftoverStamina,
  };
}

export function cafeGiftHasLoot(grant: Pick<CafeGiftGrant, "dirt" | "gravel" | "steel" | "gold" | "diamonds" | "stamina" | "gear">) {
  return (
    grant.dirt + grant.gravel + grant.steel + grant.gold + grant.diamonds + grant.stamina > 0 || Boolean(grant.gear)
  );
}

export function isGearGradeName(value: string): value is GearGrade {
  return (GEAR_GRADES as readonly string[]).includes(value);
}
