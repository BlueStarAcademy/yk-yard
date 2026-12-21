"use client";

import { useRef, type MutableRefObject } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { excavatorScale, type BuildingId } from "@/src/lib/balance";
import {
  COLLECTOR_PAD,
  EXCAVATOR_PAD,
  LOTS,
  OUTER_DISPLAY,
  REGION_META,
  type RegionId,
} from "@/src/lib/layout";
import { Excavator } from "../models/Excavator";
import {
  HangarBuilding,
  OfficeBuilding,
  WarehouseBuilding,
  WorkshopBuilding,
} from "../models/Buildings";
import { DirtPile, DumpTruck, EmptyLot, Scaffolding } from "../models/Props";
import { Lights, YardWorld } from "../models/World";
import { YardCamera, type CameraCue, type CameraLimits } from "./YardCamera";

export type YardView = {
  officeLevel: number;
  hangarLevel: number;
  workshopLevel: number;
  warehouseLevel: number;
  excavatorLevel: number;
  officeBuilt: boolean;
  hangarBuilt: boolean;
  workshopBuilt: boolean;
  warehouseBuilt: boolean;
  unlockedRegions: string[];
  upgrades: {
    office: string | null;
    hangar: string | null;
    workshop: string | null;
    warehouse: string | null;
    excavator: string | null;
  };
};

export type SelectTarget = BuildingId | "excavator" | "collector";

function LotBuilding({
  id,
  view,
  nextBuild,
  highlightLot,
  onSelect,
  draggedRef,
}: {
  id: BuildingId;
  view: YardView;
  nextBuild: BuildingId | null;
  highlightLot: BuildingId | null;
  onSelect: (id: SelectTarget) => void;
  draggedRef: MutableRefObject<boolean>;
}) {
  const lot = LOTS[id];
  const unlocked = view.unlockedRegions.includes(lot.region);
  const built =
    id === "office"
      ? view.officeBuilt
      : id === "hangar"
        ? view.hangarBuilt
        : id === "workshop"
          ? view.workshopBuilt
          : view.warehouseBuilt;
  const until = view.upgrades[id];
  const constructing = Boolean(until) && !built;
  const upgrading = Boolean(until) && built;
  const level =
    id === "office"
      ? view.officeLevel
      : id === "hangar"
        ? view.hangarLevel
        : id === "workshop"
          ? view.workshopLevel
          : view.warehouseLevel;

  if (!unlocked && id !== "office") return null;

  return (
    <group
      position={[lot.x, 0, lot.z]}
      onClick={(event) => {
        event.stopPropagation();
        if (draggedRef.current) return;
        onSelect(id);
      }}
    >
      {!built && !constructing ? (
        <EmptyLot highlight={nextBuild === id || highlightLot === id} />
      ) : null}
      {constructing || upgrading ? <Scaffolding /> : null}
      {built && id === "office" ? <OfficeBuilding level={level} /> : null}
      {built && id === "hangar" ? <HangarBuilding level={level} /> : null}
      {built && id === "workshop" ? <WorkshopBuilding level={level} /> : null}
      {built && id === "warehouse" ? <WarehouseBuilding level={level} /> : null}
    </group>
  );
}

export function YardCanvas({
  yard,
  idleFill,
  nextBuild,
  cameraLimits,
  cameraCue,
  unlockableRegions,
  revealRegion,
  highlightLot,
  onSelect,
}: {
  yard: YardView;
  idleFill: number;
  nextBuild: BuildingId | null;
  cameraLimits: CameraLimits;
  cameraCue: CameraCue | null;
  unlockableRegions: string[];
  revealRegion: string | null;
  highlightLot: BuildingId | null;
  onSelect: (id: SelectTarget) => void;
}) {
  const draggedRef = useRef(false);
  const hangarOk = yard.hangarBuilt;
  const scale = excavatorScale(yard.hangarLevel, yard.excavatorLevel, hangarOk);

  return (
    <Canvas
      shadows
      camera={{ position: [14, 16, 14], fov: 34, near: 0.1, far: 120 }}
      style={{ width: "100%", height: "100%", touchAction: "none" }}
    >
      <Lights />
      <YardWorld
        officeLevel={yard.officeLevel}
        unlockedRegions={yard.unlockedRegions}
        unlockableRegions={unlockableRegions}
        revealRegion={revealRegion}
      />
      {(["office", "warehouse", "workshop", "hangar"] as BuildingId[]).map((id) => (
        <LotBuilding
          key={id}
          id={id}
          view={yard}
          nextBuild={nextBuild}
          highlightLot={highlightLot}
          onSelect={onSelect}
          draggedRef={draggedRef}
        />
      ))}
      <group
        position={[EXCAVATOR_PAD.x, 0, EXCAVATOR_PAD.z]}
        onClick={(event) => {
          event.stopPropagation();
          if (draggedRef.current) return;
          onSelect("excavator");
        }}
      >
        <Excavator
          scale={scale}
          level={yard.excavatorLevel}
          working={Boolean(yard.upgrades.excavator) || idleFill > 0.08}
        />
      </group>
      <group
        position={[COLLECTOR_PAD.x, 0, COLLECTOR_PAD.z]}
        onClick={(event) => {
          event.stopPropagation();
          if (draggedRef.current) return;
          onSelect("collector");
        }}
      >
        <DirtPile fill={idleFill} />
        <group position={[1.15, 0, 0.15]} rotation={[0, -0.5, 0]}>
          <DumpTruck fill={idleFill} lights={yard.officeLevel >= 2} />
        </group>
      </group>
      {yard.unlockedRegions.includes("outer") ? (
        <group position={[OUTER_DISPLAY.x, 0, OUTER_DISPLAY.z]}>
          <HangarBuilding level={Math.max(2, yard.hangarLevel)} />
        </group>
      ) : null}
      <ContactShadows opacity={0.38} scale={48} blur={2.4} far={10} />
      <YardCamera limits={cameraLimits} cue={cameraCue} draggedRef={draggedRef} />
    </Canvas>
  );
}

export function regionCenter(id: RegionId): [number, number] {
  return REGION_META[id].center;
}
