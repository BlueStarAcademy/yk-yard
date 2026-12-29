"use client";

import { useMemo } from "react";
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
  id,
}: {
  level: number;
  kind?: "dirt" | "gravel" | "steel";
  id?: FacilityId;
}) {
  const facility = id ?? (kind === "gravel" ? "gravelWarehouse" : kind === "steel" ? "steelWarehouse" : "warehouse");
  return <FacilityModel id={facility} level={level} />;
}

export function PlantBuilding({ level, kind }: { level: number; kind: "gold" | "diamond" }) {
  return <FacilityModel id={kind === "gold" ? "goldPlant" : "diamondPlant"} level={level} />;
}

export function CafeBuilding({ level }: { level: number }) {
  return <FacilityModel id="cafe" level={level} />;
}

export function ParkingBuilding({ level }: { level: number }) {
  return <FacilityModel id="parking" level={level} />;
}

export function ExchangeBuilding() {
  return <FacilityModel id="exchange" level={1} />;
}

export function WorkplaceBuilding({ id, level }: { id: FacilityId; level: number }) {
  return <FacilityModel id={id} level={level} />;
}

export { DumpTruck } from "./Props";
