import { BRAND_LINEUP } from "./company";
import { FACILITY_YARD_SCALE, GRAVEL_PAD, LOTS, STEEL_PAD, regionIsOpen, type RegionId } from "./layout";
import { WORKPLACE_BRAND, type WorkplaceId } from "./site-buildings";

export type WorkstationKind = "dirt" | "gravel" | "steel";
export const WORKSTATION_KINDS: WorkstationKind[] = ["dirt", "gravel", "steel"];

export const WORKSTATION_YAW = -Math.PI / 7;
export const WORKSTATION_WIDTH = 3.0 * FACILITY_YARD_SCALE;
export const WORKSTATION_DEPTH = 2.84 * FACILITY_YARD_SCALE;

export const WORKSTATIONS = {
  dirt: {
    name: "흙 굴착 작업장",
    warehouse: "warehouse",
    workplace: "yanmarYard" as WorkplaceId,
    brandId: "yanmar",
    accent: "#C95B40",
  },
  gravel: {
    name: "골재 작업장",
    warehouse: "gravelWarehouse",
    workplace: "hammYard" as WorkplaceId,
    brandId: "hamm",
    accent: "#4D8B78",
  },
  steel: {
    name: "철재 작업장",
    warehouse: "steelWarehouse",
    workplace: "manitouYard" as WorkplaceId,
    brandId: "manitou",
    accent: "#365F86",
  },
} as const;

export { WORKPLACE_BRAND };

export function workstationMachineName(kind: WorkstationKind) {
  const brand = BRAND_LINEUP.find((item) => item.id === WORKSTATIONS[kind].brandId);
  return brand ? `${brand.brandKo} ${brand.category}` : WORKSTATIONS[kind].brandId;
}

export function workstationUnlocked(kind: WorkstationKind, owned: readonly string[]) {
  return kind === "dirt" || owned.includes(WORKSTATIONS[kind].brandId);
}

export function workstationLocalToWorld(
  origin: { x: number; z: number },
  x: number,
  z: number,
) {
  const c = Math.cos(WORKSTATION_YAW);
  const s = Math.sin(WORKSTATION_YAW);
  return {
    x: origin.x + c * x + s * z,
    z: origin.z - s * x + c * z,
  };
}

export function workstationPlacement(kind: WorkstationKind, unlocked: readonly string[]) {
  const def = WORKSTATIONS[kind];
  const lot = LOTS[def.workplace];
  const attached = kind === "dirt" || regionIsOpen(unlocked, lot.region);
  const visible =
    kind === "dirt" ||
    (kind === "gravel"
      ? regionIsOpen(unlocked, "workshop") || attached
      : regionIsOpen(unlocked, "hangar") || attached);
  const fallback = kind === "gravel" ? GRAVEL_PAD : STEEL_PAD;
  const position = attached ? { x: lot.x, z: lot.z } : { x: fallback.x, z: fallback.z };
  const region: RegionId = attached ? lot.region : kind === "gravel" ? "workshop" : "hangar";
  return { ...position, attached, visible, region };
}
