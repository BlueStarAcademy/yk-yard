"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import type { Group } from "three";
import { excavatorScale, type BuildingId } from "@/src/lib/balance";
import {
  COLLECTOR_PAD,
  EXCAVATOR_PAD,
  GRAVEL_PAD,
  LOTS,
  OUTER_DISPLAY,
  REGION_META,
  SALVAGE_PAD,
  STEEL_PAD,
  TRUCK_PAD,
  type RegionId,
} from "@/src/lib/layout";
import { Excavator } from "../models/Excavator";
import {
  HangarBuilding,
  OfficeBuilding,
  WarehouseBuilding,
  WorkshopBuilding,
} from "../models/Buildings";
import {
  DirtPile,
  DumpTruck,
  EmptyLot,
  SalvageCrates,
  Scaffolding,
  SteelRack,
} from "../models/Props";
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

export type SelectTarget =
  | BuildingId
  | "excavator"
  | "collector"
  | "truck"
  | "gravel"
  | "steel"
  | "salvage";

function patrolPoints(unlocked: string[]) {
  const points = [
    { x: EXCAVATOR_PAD.x, z: EXCAVATOR_PAD.z },
    { x: COLLECTOR_PAD.x - 1.15, z: COLLECTOR_PAD.z + 0.85 },
    { x: -1.8, z: 2.4 },
  ];
  if (unlocked.includes("workshop")) points.push({ x: 1.6, z: 11.4 });
  if (unlocked.includes("hangar")) points.push({ x: 11.6, z: -1.4 });
  if (unlocked.includes("outer")) points.push({ x: -11.4, z: -1.6 });
  return points;
}

function MovingExcavator({
  unlockedRegions,
  scale,
  level,
  working,
  onSelect,
  draggedRef,
}: {
  unlockedRegions: string[];
  scale: number;
  level: number;
  working: boolean;
  onSelect: (id: SelectTarget) => void;
  draggedRef: MutableRefObject<boolean>;
}) {
  const group = useRef<Group>(null);
  const pos = useRef({ x: EXCAVATOR_PAD.x, z: EXCAVATOR_PAD.z });
  const heading = useRef(0);
  const index = useRef(0);
  const wait = useRef(0);
  const points = useMemo(() => patrolPoints(unlockedRegions), [unlockedRegions]);

  useFrame((_, dt) => {
    const node = group.current;
    if (!node) return;
    const target = points[index.current % points.length] ?? points[0];
    const dx = target.x - pos.current.x;
    const dz = target.z - pos.current.z;
    const dist = Math.hypot(dx, dz);
    if (wait.current > 0) {
      wait.current -= dt;
    } else if (dist < 0.12) {
      wait.current = 1.5;
      index.current = (index.current + 1) % points.length;
    } else {
      const step = Math.min(dist, 1.15 * dt);
      pos.current.x += (dx / dist) * step;
      pos.current.z += (dz / dist) * step;
      const want = -Math.atan2(dz, dx);
      let diff = want - heading.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      heading.current += diff * Math.min(1, dt * 4);
    }
    node.position.set(pos.current.x, 0, pos.current.z);
    node.rotation.y = heading.current;
  });

  return (
    <group
      ref={group}
      position={[EXCAVATOR_PAD.x, 0, EXCAVATOR_PAD.z]}
      onClick={(event) => {
        event.stopPropagation();
        if (draggedRef.current) return;
        onSelect("excavator");
      }}
    >
      <Excavator scale={scale} level={level} working={working} moving />
    </group>
  );
}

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
  truckFill = 0,
  gravelFill = 0,
  steelFill = 0,
  salvageReady = false,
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
  truckFill?: number;
  gravelFill?: number;
  steelFill?: number;
  salvageReady?: boolean;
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
      <MovingExcavator
        unlockedRegions={yard.unlockedRegions}
        scale={scale}
        level={yard.excavatorLevel}
        working={Boolean(yard.upgrades.excavator) || idleFill > 0.08}
        onSelect={onSelect}
        draggedRef={draggedRef}
      />
      <group
        position={[COLLECTOR_PAD.x, 0, COLLECTOR_PAD.z]}
        onClick={(event) => {
          event.stopPropagation();
          if (draggedRef.current) return;
          onSelect("collector");
        }}
      >
        <DirtPile fill={idleFill} />
      </group>
      <group
        position={[TRUCK_PAD.x, 0, TRUCK_PAD.z]}
        rotation={[0, -0.5, 0]}
        onClick={(event) => {
          event.stopPropagation();
          if (draggedRef.current) return;
          onSelect("truck");
        }}
      >
        <DumpTruck fill={truckFill} lights={yard.officeLevel >= 2} />
      </group>
      {yard.unlockedRegions.includes("workshop") ? (
        <group
          position={[GRAVEL_PAD.x, 0, GRAVEL_PAD.z]}
          onClick={(event) => {
            event.stopPropagation();
            if (draggedRef.current) return;
            onSelect("gravel");
          }}
        >
          <DirtPile fill={gravelFill} color="#9CA3AF" shade="#6B7280" />
        </group>
      ) : null}
      {yard.unlockedRegions.includes("hangar") ? (
        <group
          position={[STEEL_PAD.x, 0, STEEL_PAD.z]}
          onClick={(event) => {
            event.stopPropagation();
            if (draggedRef.current) return;
            onSelect("steel");
          }}
        >
          <SteelRack fill={steelFill} />
        </group>
      ) : null}
      {yard.unlockedRegions.includes("outer") ? (
        <>
          <group position={[OUTER_DISPLAY.x, 0, OUTER_DISPLAY.z]}>
            <HangarBuilding level={Math.max(2, yard.hangarLevel)} />
          </group>
          <group
            position={[SALVAGE_PAD.x, 0, SALVAGE_PAD.z]}
            onClick={(event) => {
              event.stopPropagation();
              if (draggedRef.current) return;
              onSelect("salvage");
            }}
          >
            <SalvageCrates ready={salvageReady} />
          </group>
        </>
      ) : null}
      <ContactShadows opacity={0.38} scale={48} blur={2.4} far={10} />
      <YardCamera limits={cameraLimits} cue={cameraCue} draggedRef={draggedRef} />
    </Canvas>
  );
}

export function regionCenter(id: RegionId): [number, number] {
  return REGION_META[id].center;
}
