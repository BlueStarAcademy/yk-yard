"use client";

import { useMemo, useRef, type MutableRefObject, type PointerEvent } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { CanvasHtml, CanvasOverlay } from "./CanvasHtml";
import type { Group } from "three";
import { BUILDING_META, excavatorScale, type BuildingId } from "@/src/lib/balance";
import type { CollectKind } from "@/src/lib/materials";
import {
  COLLECTOR_PAD,
  EXCAVATOR_PAD,
  GRAVEL_PAD,
  HANGAR_LINEUP_SLOTS,
  LOTS,
  OUTER_DISPLAY,
  OUTER_LINEUP_SLOTS,
  REGION_META,
  SALVAGE_PAD,
  STEEL_PAD,
  TRUCK_PAD,
  type RegionId,
} from "@/src/lib/layout";
import { CastMachine } from "@/src/game/models/cast/CastMachines";
import { GlbBuildingGate } from "@/src/game/models/glb/GlbMachine";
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
  | "salvage"
  | `brand:${string}`;

function shownHarvest(amount: number, cap: number) {
  return Math.min(Math.max(0, Math.floor(amount)), Math.max(0, cap));
}

function HarvestBadge({
  amount,
  cap,
  label,
  height,
  offsetX = 0,
  offsetZ = 0,
  kind,
  draggedRef,
  onHarvest,
}: {
  amount: number;
  cap: number;
  label: string;
  height: number;
  offsetX?: number;
  offsetZ?: number;
  kind: CollectKind;
  draggedRef: MutableRefObject<boolean>;
  onHarvest: (kind: CollectKind) => void;
}) {
  const shown = shownHarvest(amount, cap);
  const ratio = shown / Math.max(1, cap);
  const tone = ratio >= 1 ? " is-full" : ratio >= 0.7 ? " is-high" : "";

  function collect(event: PointerEvent<HTMLButtonElement> | { stopPropagation: () => void }) {
    event.stopPropagation();
    if (draggedRef.current) return;
    onHarvest(kind);
  }

  return (
    <CanvasHtml position={[offsetX, height, offsetZ]} center pointerEvents="none">
      <div className="yk-harvest-anchor">
        {shown > 0 ? (
          <button
            type="button"
            className={`yk-harvest${tone}`}
            aria-label={`${label} 수거 ${shown}/${Math.max(1, cap)}`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => collect(event)}
          >
            <img
              className="yk-harvest-icon"
              src={
                kind === "gravel"
                  ? "/images/icons/gravel.svg"
                  : kind === "steel"
                    ? "/images/icons/steel.svg"
                    : kind === "truck"
                      ? "/images/icons/truck.svg"
                      : kind === "salvage"
                        ? "/images/icons/part.svg"
                        : "/images/icons/dirt.svg"
              }
              alt=""
              width={22}
              height={22}
            />
            <span className="yk-harvest-num">{shown}</span>
            <span className="yk-harvest-cap">/{Math.max(1, cap)}</span>
          </button>
        ) : null}
      </div>
    </CanvasHtml>
  );
}

const UPGRADE_MARK: Record<BuildingId, { x: number; y: number; z: number }> = {
  office: { x: 1.42, y: 1.42, z: 0.18 },
  warehouse: { x: 1.48, y: 1.28, z: 0.12 },
  workshop: { x: 1.42, y: 1.32, z: 0.1 },
  hangar: { x: 1.62, y: 1.38, z: 0.08 },
};

function UpgradeMark({
  buildingId,
  visible,
  draggedRef,
  onSelect,
}: {
  buildingId: BuildingId;
  visible: boolean;
  draggedRef: MutableRefObject<boolean>;
  onSelect: (id: SelectTarget) => void;
}) {
  const lot = LOTS[buildingId];
  const mark = UPGRADE_MARK[buildingId];
  return (
    <CanvasHtml position={[lot.x + mark.x, mark.y, lot.z + mark.z]} center>
      {visible ? (
        <button
          type="button"
          className="yk-upgrade-mark"
          aria-label={`${BUILDING_META[buildingId].name} 업그레이드 가능`}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            if (draggedRef.current) return;
            onSelect(buildingId);
          }}
        >
          <span className="yk-upgrade-mark-rise" aria-hidden="true">
            <span>^</span>
            <span>^</span>
          </span>
        </button>
      ) : null}
    </CanvasHtml>
  );
}

function buildingBuilt(view: YardView, id: BuildingId) {
  if (id === "office") return view.officeBuilt;
  if (id === "hangar") return view.hangarBuilt;
  if (id === "workshop") return view.workshopBuilt;
  return view.warehouseBuilt;
}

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
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[1.5, 1.1, 1.4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <group scale={0.86 * scale} position={[0, 0.02, 0]}>
        <CastMachine brandId="yanmar" animate driving={working || true} />
      </group>
      <CanvasHtml position={[0, 1.35, 0]} center pointerEvents="none">
        <span className="yk-cast-label">{`얀마 Lv${level}`}</span>
      </CanvasHtml>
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
  const built = buildingBuilt(view, id);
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
      {built ? (
        <>
          <mesh position={[0, 0.7, 0]}>
            <boxGeometry args={[2.2, 1.4, 2]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <group scale={0.92 + Math.min(level, 6) * 0.012}>
            <GlbBuildingGate
              kind={id}
              fallback={
                id === "office" ? (
                  <OfficeBuilding level={level} />
                ) : id === "hangar" ? (
                  <HangarBuilding level={level} />
                ) : id === "workshop" ? (
                  <WorkshopBuilding level={level} />
                ) : (
                  <WarehouseBuilding level={level} />
                )
              }
            />
          </group>
        </>
      ) : null}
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
  harvest,
  ownedBrandIds = ["yanmar"],
  upgradeReady,
  nextBuild,
  cameraLimits,
  cameraCue,
  unlockableRegions,
  revealRegion,
  emphasizeRegion = null,
  highlightLot,
  worldUiHidden = false,
  onSelect,
  onHarvest,
}: {
  yard: YardView;
  idleFill: number;
  truckFill?: number;
  gravelFill?: number;
  steelFill?: number;
  salvageReady?: boolean;
  ownedBrandIds?: string[];
  harvest?: {
    dirt: { amount: number; cap: number };
    truck: { amount: number; cap: number };
    gravel: { amount: number; cap: number };
    steel: { amount: number; cap: number };
    salvage: { amount: number; cap: number };
  };
  upgradeReady?: Partial<Record<BuildingId, boolean>>;
  nextBuild: BuildingId | null;
  cameraLimits: CameraLimits;
  cameraCue: CameraCue | null;
  unlockableRegions: string[];
  revealRegion: string | null;
  emphasizeRegion?: string | null;
  highlightLot: BuildingId | null;
  worldUiHidden?: boolean;
  onSelect: (id: SelectTarget) => void;
  onHarvest?: (kind: CollectKind) => void;
}) {
  const draggedRef = useRef(false);
  const hangarOk = yard.hangarBuilt;
  const scale = excavatorScale(yard.hangarLevel, yard.excavatorLevel, hangarOk);

  return (
    <CanvasOverlay>
      <Canvas
        shadows
        camera={{ position: [30, 35, 30], fov: 34, near: 0.1, far: 400 }}
        style={{ width: "100%", height: "100%", touchAction: "none" }}
      >
      <Lights />
      <YardWorld
        officeLevel={yard.officeLevel}
        unlockedRegions={yard.unlockedRegions}
        unlockableRegions={unlockableRegions}
        revealRegion={revealRegion}
        emphasizeRegion={emphasizeRegion}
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
      {(["office", "warehouse", "workshop", "hangar"] as BuildingId[]).map((id) => {
        const built = buildingBuilt(yard, id);
        const upgrading = Boolean(yard.upgrades[id]) && built;
        return (
          <UpgradeMark
            key={`upgrade-${id}`}
            buildingId={id}
            visible={!worldUiHidden && built && Boolean(upgradeReady?.[id]) && !upgrading}
            draggedRef={draggedRef}
            onSelect={onSelect}
          />
        );
      })}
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
        {!worldUiHidden && harvest && onHarvest ? (
          <HarvestBadge
            amount={harvest.dirt.amount}
            cap={harvest.dirt.cap}
            label="흙"
            height={1.32}
            offsetX={-0.72}
            offsetZ={0.22}
            kind="dirt"
            draggedRef={draggedRef}
            onHarvest={onHarvest}
          />
        ) : null}
      </group>
      <group
        position={[TRUCK_PAD.x, 0, TRUCK_PAD.z]}
        onClick={(event) => {
          event.stopPropagation();
          if (draggedRef.current) return;
          onSelect("truck");
        }}
      >
        <group rotation={[0, -0.42, 0]} scale={1.08}>
          <DumpTruck fill={truckFill} lights />
        </group>
        {!worldUiHidden && harvest && onHarvest ? (
          <HarvestBadge
            amount={harvest.truck.amount}
            cap={harvest.truck.cap}
            label="트럭"
            height={1.34}
            offsetX={0.88}
            offsetZ={0.12}
            kind="truck"
            draggedRef={draggedRef}
            onHarvest={onHarvest}
          />
        ) : null}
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
          <DirtPile fill={gravelFill} color="#c4b5a0" shade="#8a8175" />
          {!worldUiHidden && harvest && onHarvest ? (
            <HarvestBadge
              amount={harvest.gravel.amount}
              cap={harvest.gravel.cap}
              label="골재"
              height={1.85}
              kind="gravel"
              draggedRef={draggedRef}
              onHarvest={onHarvest}
            />
          ) : null}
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
          {!worldUiHidden && harvest && onHarvest ? (
            <HarvestBadge
              amount={harvest.steel.amount}
              cap={harvest.steel.cap}
              label="철근"
              height={1.7}
              kind="steel"
              draggedRef={draggedRef}
              onHarvest={onHarvest}
            />
          ) : null}
        </group>
      ) : null}
      {!yard.unlockedRegions.includes("hangar")
        ? ownedBrandIds
            .filter((brandId) => brandId !== "yanmar")
            .map((brandId, index) => {
              const slot = { x: -1.6 + index * 1.7, z: 4.4 };
              return (
                <group
                  key={`starter-${brandId}`}
                  position={[slot.x, 0, slot.z]}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (draggedRef.current) return;
                    onSelect(`brand:${brandId}`);
                  }}
                >
                  <mesh position={[0, 0.5, 0]}>
                    <boxGeometry args={[1.4, 1, 1.3]} />
                    <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                  </mesh>
                  <group scale={0.62} position={[0, 0.02, 0]}>
                    <CastMachine brandId={brandId} animate driving />
                  </group>
                </group>
              );
            })
        : null}
      {yard.unlockedRegions.includes("hangar")
        ? ownedBrandIds
            .filter((brandId) => brandId !== "yanmar")
            .map((brandId, index) => {
              const slot = HANGAR_LINEUP_SLOTS[index];
              if (!slot) return null;
              return (
                <group
                  key={`hangar-${brandId}`}
                  position={[slot.x, 0, slot.z]}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (draggedRef.current) return;
                    onSelect(`brand:${brandId}`);
                  }}
                >
                  <mesh position={[0, 0.5, 0]}>
                    <boxGeometry args={[1.4, 1, 1.3]} />
                    <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                  </mesh>
                  <group scale={0.64} position={[0, 0.02, 0]}>
                    <CastMachine brandId={brandId} animate driving />
                  </group>
                </group>
              );
            })
        : null}
      {yard.unlockedRegions.includes("outer") ? (
        <>
          <group position={[OUTER_DISPLAY.x, 0, OUTER_DISPLAY.z]} scale={0.88}>
            <GlbBuildingGate kind="hangar" fallback={<HangarBuilding level={1} />} />
          </group>
          {ownedBrandIds.map((brandId, index) => {
            const slot = OUTER_LINEUP_SLOTS[index];
            if (!slot) return null;
            return (
              <group
                key={`outer-${brandId}`}
                position={[slot.x, 0, slot.z]}
                onClick={(event) => {
                  event.stopPropagation();
                  if (draggedRef.current) return;
                  onSelect(`brand:${brandId}`);
                }}
              >
                <mesh position={[0, 0.5, 0]}>
                  <boxGeometry args={[1.4, 1, 1.3]} />
                  <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                </mesh>
                <group scale={0.64} position={[0, 0.02, 0]}>
                  <CastMachine brandId={brandId} animate driving />
                </group>
              </group>
            );
          })}
          <group
            position={[SALVAGE_PAD.x, 0, SALVAGE_PAD.z]}
            onClick={(event) => {
              event.stopPropagation();
              if (draggedRef.current) return;
              onSelect("salvage");
            }}
          >
            <SalvageCrates ready={salvageReady} />
            {!worldUiHidden && harvest && onHarvest ? (
              <HarvestBadge
                amount={salvageReady ? harvest.salvage.amount : 0}
                cap={harvest.salvage.cap}
                label="부품"
                height={1.65}
                kind="salvage"
                draggedRef={draggedRef}
                onHarvest={onHarvest}
              />
            ) : null}
          </group>
        </>
      ) : null}
      <ContactShadows opacity={0.38} scale={48} blur={2.4} far={10} />
      <YardCamera limits={cameraLimits} cue={cameraCue} draggedRef={draggedRef} />
    </Canvas>
    </CanvasOverlay>
  );
}

export function regionCenter(id: RegionId): [number, number] {
  return REGION_META[id].center;
}
