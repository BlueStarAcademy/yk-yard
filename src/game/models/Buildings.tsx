"use client";

import { useMemo } from "react";
import { YardSprite } from "../look/yardMaps";
import { getFacilityModel, type FacilityId } from "./facilityModels";

export { OfficeBuilding } from "./OfficeBuilding";

export { BUILDING_YAW } from "./buildingKit";

export function FacilityModel({ id, level }: { id: FacilityId; level: number }) {
  const model = useMemo(() => getFacilityModel(id, level).clone(true), [id, level]);
  return <primitive object={model} dispose={null} />;
}

export function HangarBuilding({ level }: { level: number }) {
  return <FacilityModel id="hangar" level={level} />;
}

export function WorkshopBuilding({ level }: { level: number }) {
  return <FacilityModel id="workshop" level={level} />;
}

export function WarehouseBuilding({
  level,
  kind = "dirt",
}: {
  level: number;
  kind?: "dirt" | "gravel" | "steel";
}) {
  const id = kind === "gravel" ? "gravelWarehouse" : kind === "steel" ? "steelWarehouse" : "warehouse";
  return <FacilityModel id={id} level={level} />;
}

export function PlantBuilding({ level, kind }: { level: number; kind: "gold" | "diamond" }) {
  return <FacilityModel id={kind === "gold" ? "goldPlant" : "diamondPlant"} level={level} />;
}

export function CafeBuilding({ level, giftReady = false }: { level: number; giftReady?: boolean }) {
  return (
    <group>
      <FacilityModel id="cafe" level={level} />
      <YardSprite
        src="/images/ui/cafe-gift-elite.webp"
        position={[0.06, giftReady ? 0.78 : 0.62, 1.14]}
        scale={giftReady ? 0.72 : 0.52}
        anchor="bottom"
        color={giftReady ? "#ffffff" : "#d6d3d1"}
      />
    </group>
  );
}

export function ExchangeBuilding() {
  return <FacilityModel id="exchange" level={1} />;
}

export { DumpTruck } from "./Props";
