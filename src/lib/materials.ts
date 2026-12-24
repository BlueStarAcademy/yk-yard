export const MATERIAL_IDS = ["dirt", "gravel", "steel"] as const;
export type MaterialId = (typeof MATERIAL_IDS)[number];

/** 흙·골재·철근 수량. 비용과 보유량에 같이 쓴다. */
export type Cost = {
  dirt: number;
  gravel: number;
  steel: number;
};

export const MATERIAL_META: Record<MaterialId, { name: string; lack: string }> = {
  dirt: { name: "흙", lack: "흙이 부족합니다." },
  gravel: { name: "골재", lack: "골재가 부족합니다." },
  steel: { name: "철근", lack: "철근이 부족합니다." },
};

export const COLLECT_KINDS = ["dirt", "gravel", "steel", "salvage", "gold", "diamond"] as const;
export type CollectKind = (typeof COLLECT_KINDS)[number];

export function cost(dirt = 0, gravel = 0, steel = 0): Cost {
  return { dirt, gravel, steel };
}

export function addCost(a: Cost, b: Cost): Cost {
  return {
    dirt: a.dirt + b.dirt,
    gravel: a.gravel + b.gravel,
    steel: a.steel + b.steel,
  };
}

export function scaleCost(value: Cost, factor: number): Cost {
  return {
    dirt: Math.max(0, Math.round(value.dirt * factor)),
    gravel: Math.max(0, Math.round(value.gravel * factor)),
    steel: Math.max(0, Math.round(value.steel * factor)),
  };
}

export function formatCost(value: Cost): string {
  const parts = MATERIAL_IDS.filter((id) => value[id] > 0).map(
    (id) => `${MATERIAL_META[id].name} ${value[id]}`,
  );
  return parts.length ? parts.join(" · ") : "무료";
}

export function canAfford(stock: Cost, need: Cost): boolean {
  return MATERIAL_IDS.every((id) => stock[id] >= need[id]);
}

export function lackMessage(stock: Cost, need: Cost): string | null {
  for (const id of MATERIAL_IDS) {
    if (stock[id] < need[id]) return MATERIAL_META[id].lack;
  }
  return null;
}

export function isCollectKind(value: string): value is CollectKind {
  return (COLLECT_KINDS as readonly string[]).includes(value);
}

/** 자동 생산 더미·생산소 수거는 행동력을 쓰지 않는다. 외곽 정리만 쓴다. */
export function collectUsesStamina(kind: CollectKind) {
  return kind === "salvage";
}

export function isMaterialId(value: string): value is MaterialId {
  return (MATERIAL_IDS as readonly string[]).includes(value);
}
