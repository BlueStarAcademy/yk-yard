import type { Prisma } from "@/src/generated/prisma/client";
import { BRAND_LINEUP } from "./company";
import { regionIsOpen, type RegionId } from "./layout";

/** 재료마다 두는 추가 창고. 1호 창고는 기존 warehouse / gravelWarehouse / steelWarehouse. */
export const EXTRA_WAREHOUSE_IDS = [
  "dirtWarehouse2",
  "dirtWarehouse3",
  "gravelWarehouse2",
  "gravelWarehouse3",
  "steelWarehouse2",
  "steelWarehouse3",
] as const;
export type ExtraWarehouseId = (typeof EXTRA_WAREHOUSE_IDS)[number];

/** 중장비 8대의 일터. 해당 장비가 해금되면 나타난다. */
export const WORKPLACE_IDS = [
  "yanmarYard",
  "hammYard",
  "manitouYard",
  "johndeereYard",
  "wirtgenYard",
  "voegleYard",
  "gehlYard",
  "kleemannYard",
] as const;
export type WorkplaceId = (typeof WORKPLACE_IDS)[number];

export const SITE_BUILDING_IDS = [...EXTRA_WAREHOUSE_IDS, ...WORKPLACE_IDS] as const;
export type SiteBuildingId = (typeof SITE_BUILDING_IDS)[number];

export type SiteWorkRecord = {
  built: boolean;
  level: number;
  upgradeAt: string | null;
};

export type SiteWorks = Partial<Record<SiteBuildingId, SiteWorkRecord>>;

export const EXTRA_WAREHOUSE_UNLOCK: Record<
  ExtraWarehouseId,
  { office: number; region: RegionId; primary: "warehouse" | "gravelWarehouse" | "steelWarehouse" }
> = {
  dirtWarehouse2: { office: 2, region: "workshop", primary: "warehouse" },
  dirtWarehouse3: { office: 7, region: "north", primary: "warehouse" },
  gravelWarehouse2: { office: 5, region: "goldYard", primary: "gravelWarehouse" },
  gravelWarehouse3: { office: 8, region: "west", primary: "gravelWarehouse" },
  steelWarehouse2: { office: 6, region: "diamondYard", primary: "steelWarehouse" },
  steelWarehouse3: { office: 9, region: "east", primary: "steelWarehouse" },
};

export const WORKPLACE_BRAND: Record<WorkplaceId, string> = {
  yanmarYard: "yanmar",
  hammYard: "hamm",
  manitouYard: "manitou",
  johndeereYard: "johndeere",
  wirtgenYard: "wirtgen",
  voegleYard: "voegle",
  gehlYard: "gehl",
  kleemannYard: "kleemann",
};

export const WORKPLACE_REGION: Record<WorkplaceId, RegionId> = {
  yanmarYard: "starter",
  hammYard: "hangar",
  manitouYard: "hangar",
  johndeereYard: "hangar",
  wirtgenYard: "workshop",
  voegleYard: "hangar",
  gehlYard: "steelYard",
  kleemannYard: "steelYard",
};

export function isSiteBuildingId(value: string): value is SiteBuildingId {
  return (SITE_BUILDING_IDS as readonly string[]).includes(value);
}

export function isExtraWarehouseId(value: string): value is ExtraWarehouseId {
  return (EXTRA_WAREHOUSE_IDS as readonly string[]).includes(value);
}

export function isWorkplaceId(value: string): value is WorkplaceId {
  return (WORKPLACE_IDS as readonly string[]).includes(value);
}

export function extraWarehouseMaterial(id: ExtraWarehouseId): "dirt" | "gravel" | "steel" {
  if (id.startsWith("gravel")) return "gravel";
  if (id.startsWith("steel")) return "steel";
  return "dirt";
}

export function workplaceName(id: WorkplaceId) {
  const brand = BRAND_LINEUP.find((item) => item.id === WORKPLACE_BRAND[id]);
  return brand ? `${brand.brandKo} ${brand.category} 일터` : "일터";
}

function asRecord(value: unknown): SiteWorkRecord | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  return {
    built: Boolean(row.built),
    level: Math.max(1, Math.floor(Number(row.level) || 1)),
    upgradeAt: typeof row.upgradeAt === "string" && row.upgradeAt ? row.upgradeAt : null,
  };
}

export function readSiteWorks(raw: Prisma.JsonValue | null | undefined): SiteWorks {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const source = raw as Record<string, unknown>;
  const next: SiteWorks = {};
  for (const id of SITE_BUILDING_IDS) {
    const row = asRecord(source[id]);
    if (row) next[id] = row;
  }
  return next;
}

export function siteWorkOf(works: SiteWorks, id: SiteBuildingId): SiteWorkRecord {
  return works[id] ?? { built: false, level: 1, upgradeAt: null };
}

export function writeSiteWorks(works: SiteWorks): Prisma.InputJsonValue {
  return works as Prisma.InputJsonValue;
}

export function extraWarehouseOpen(
  id: ExtraWarehouseId,
  yard: {
    officeBuilt: boolean;
    officeLevel: number;
    warehouseBuilt: boolean;
    gravelWarehouseBuilt: boolean;
    steelWarehouseBuilt: boolean;
    unlockedRegions: readonly string[];
  },
) {
  const rule = EXTRA_WAREHOUSE_UNLOCK[id];
  if (!yard.officeBuilt || yard.officeLevel < rule.office) return false;
  if (rule.primary === "warehouse" && !yard.warehouseBuilt) return false;
  if (rule.primary === "gravelWarehouse" && !yard.gravelWarehouseBuilt) return false;
  if (rule.primary === "steelWarehouse" && !yard.steelWarehouseBuilt) return false;
  return regionIsOpen(yard.unlockedRegions, rule.region);
}

export function workplaceOpen(
  id: WorkplaceId,
  ownedBrandIds: readonly string[],
  unlockedRegions: readonly string[],
) {
  if (!ownedBrandIds.includes(WORKPLACE_BRAND[id])) return false;
  return regionIsOpen(unlockedRegions, WORKPLACE_REGION[id]);
}

export function extraWarehouseCount(
  works: SiteWorks,
  material: "dirt" | "gravel" | "steel",
) {
  return EXTRA_WAREHOUSE_IDS.filter(
    (id) => extraWarehouseMaterial(id) === material && siteWorkOf(works, id).built,
  ).length;
}

export function extraWarehouseCaps(works: SiteWorks, material: "dirt" | "gravel" | "steel") {
  return EXTRA_WAREHOUSE_IDS.filter((id) => extraWarehouseMaterial(id) === material).map((id) => {
    const row = siteWorkOf(works, id);
    return { built: row.built, level: row.level };
  });
}

/** 기존 세이브: 해금된 장비의 일터만 세우고, 추가 창고는 빈 기초로 둔다. */
export function migrateSiteWorks(
  raw: Prisma.JsonValue | null | undefined,
  ownedBrandIds: readonly string[],
): SiteWorks | null {
  const works = readSiteWorks(raw);
  let changed = false;
  for (const id of WORKPLACE_IDS) {
    if (!ownedBrandIds.includes(WORKPLACE_BRAND[id])) continue;
    const row = siteWorkOf(works, id);
    if (row.built) continue;
    works[id] = { built: true, level: Math.max(1, row.level), upgradeAt: row.upgradeAt };
    changed = true;
  }
  return changed ? works : Object.keys(works).length ? null : works;
}
