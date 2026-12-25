"use client";

import { Suspense, memo, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { BUILDING_IDS, BUILDING_META, excavatorScale, isWarehouseId, visualTier, type BuildingId } from "@/src/lib/balance";
import type { CollectKind } from "@/src/lib/materials";
import {
  COLLECTOR_PAD,
  EXCAVATOR_PAD,
  GRAVEL_PAD,
  LOTS,
  OUTER_DISPLAY,
  REGION_IDS,
  REGION_META,
  SALVAGE_PAD,
  STEEL_PAD,
  TRUCK_PAD,
  type RegionId,
} from "@/src/lib/layout";
import { preloadYardMaps } from "../look/yardMaps";
import { YardMonthProvider } from "../look/yardMonthView";
import { yardMonthMap, yardMonthNow, type YardMonth } from "../look/yardSeason";
import {
  ExchangeBuilding,
  HangarBuilding,
  OfficeBuilding,
  PlantBuilding,
  WarehouseBuilding,
  WorkshopBuilding,
} from "../models/Buildings";
import { CastHit } from "../models/CastSprite";
import { CuteDumpTruck } from "../models/CuteDumpTruck";
import { CuteMachine } from "../models/CuteMachines";
import {
  DirtPile,
  EmptyLot,
  SalvageCrates,
  Scaffolding,
  SteelRack,
} from "../models/Props";
import { YardRim } from "../models/YardRim";
import { Lights, YardWorld } from "../models/World";
import { CanvasHtml, CanvasOverlay } from "./CanvasHtml";
import { YardCamera, type CameraCue, type CameraLimits } from "./YardCamera";

preloadYardMaps();

export type YardView = {
  officeLevel: number;
  hangarLevel: number;
  workshopLevel: number;
  warehouseLevel: number;
  gravelWarehouseLevel: number;
  steelWarehouseLevel: number;
  goldPlantLevel: number;
  diamondPlantLevel: number;
  exchangeLevel: number;
  excavatorLevel: number;
  officeBuilt: boolean;
  hangarBuilt: boolean;
  workshopBuilt: boolean;
  warehouseBuilt: boolean;
  gravelWarehouseBuilt: boolean;
  steelWarehouseBuilt: boolean;
  goldPlantBuilt: boolean;
  diamondPlantBuilt: boolean;
  exchangeBuilt: boolean;
  unlockedRegions: string[];
  upgrades: {
    office: string | null;
    hangar: string | null;
    workshop: string | null;
    warehouse: string | null;
    gravelWarehouse: string | null;
    steelWarehouse: string | null;
    goldPlant: string | null;
    diamondPlant: string | null;
    exchange: string | null;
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
  pops,
  onHarvest,
  onHarvestPop,
  showEmpty = false,
}: {
  amount: number;
  cap: number;
  label: string;
  height: number;
  offsetX?: number;
  offsetZ?: number;
  kind: CollectKind;
  pops: Array<{ id: number; amount: number }>;
  onHarvest: (kind: CollectKind) => void | Promise<number>;
  onHarvestPop: (kind: CollectKind, amount: number) => number;
  showEmpty?: boolean;
}) {
  const shown = shownHarvest(amount, cap);
  const ratio = shown / Math.max(1, cap);
  const tone = ratio >= 1 ? " is-full" : ratio >= 0.7 ? " is-high" : "";

  const pressRef = useRef<{ id: number; x: number; y: number } | null>(null);
  if (shown <= 0 && pops.length === 0 && !showEmpty) return null;

  async function collect() {
    const preview = shown;
    if (preview > 0) onHarvestPop(kind, preview);
    const gained = Number(await onHarvest(kind)) || 0;
    if (gained <= 0) onHarvestPop(kind, 0);
    else if (gained !== preview) onHarvestPop(kind, gained);
  }

  const icon =
    kind === "gravel"
      ? "/images/ui/icon-gravel.webp"
      : kind === "steel"
        ? "/images/ui/icon-steel.webp"
        : kind === "salvage"
          ? "/images/ui/icon-part.webp"
          : kind === "gold"
            ? "/images/icons/gold.webp"
            : kind === "diamond"
              ? "/images/icons/diamond.webp"
              : "/images/ui/icon-dirt.webp";

  return (
    <CanvasHtml position={[offsetX, height, offsetZ]} center clamp pointerEvents={shown > 0 ? "auto" : "none"}>
      <div className="yk-harvest-anchor">
        {shown > 0 || showEmpty ? (
          shown > 0 ? (
          <button
            type="button"
            className={`yk-harvest${tone}`}
            aria-label={`${label} 수거 ${shown}/${Math.max(1, cap)}`}
            onPointerDown={(event) => {
              event.stopPropagation();
              pressRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            }}
            onPointerUp={(event) => {
              event.stopPropagation();
              const press = pressRef.current;
              pressRef.current = null;
              if (!press || press.id !== event.pointerId) return;
              if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 18) return;
              void collect();
            }}
            onPointerCancel={() => {
              pressRef.current = null;
            }}
            onClick={(event) => {
              event.stopPropagation();
              if (event.detail === 0) void collect();
            }}
          >
            <span className="yk-harvest-bob">
              <img className="yk-harvest-icon" src={icon} alt="" width={36} height={36} />
              <span className="yk-harvest-count">
                {shown}/{Math.max(1, cap)}
              </span>
              <span className="yk-harvest-meter" aria-hidden="true">
                <i style={{ width: `${Math.round(ratio * 100)}%` }} />
              </span>
            </span>
          </button>
          ) : (
          <div className="yk-harvest is-empty" aria-label={`${label} ${shown}/${Math.max(1, cap)}`}>
            <span className="yk-harvest-bob">
              <img className="yk-harvest-icon" src={icon} alt="" width={36} height={36} />
              <span className="yk-harvest-count">
                {shown}/{Math.max(1, cap)}
              </span>
              <span className="yk-harvest-meter" aria-hidden="true">
                <i style={{ width: `${Math.round(ratio * 100)}%` }} />
              </span>
            </span>
          </div>
          )
        ) : null}
        {pops.map((pop) => (
          <span key={pop.id} className="yk-harvest-pop">
            +{pop.amount}
          </span>
        ))}
      </div>
    </CanvasHtml>
  );
}

function TruckCueButton({
  label,
  away,
  progress,
  onSelect,
}: {
  label: string;
  away: boolean;
  progress?: number;
  onSelect: () => void;
}) {
  const pressRef = useRef<{ id: number; x: number; y: number } | null>(null);

  return (
    <button
      type="button"
      className={`yk-harvest yk-truck-cue${away ? " is-away" : ""}`}
      aria-label={`트럭 ${label}`}
      onPointerDown={(event) => {
        event.stopPropagation();
        pressRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        event.stopPropagation();
        const press = pressRef.current;
        pressRef.current = null;
        if (!press || press.id !== event.pointerId) return;
        if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 18) return;
        onSelect();
      }}
      onPointerCancel={() => {
        pressRef.current = null;
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.detail === 0) onSelect();
      }}
    >
      <span className="yk-truck-cue-body">
        <img className="yk-harvest-icon" src="/images/ui/icon-truck.webp" alt="" width={28} height={28} />
        <strong>{label}</strong>
      </span>
      {away || progress != null ? (
        <span className="yk-harvest-meter" aria-hidden="true">
          <i style={{ width: `${Math.round(Math.min(1, Math.max(0, progress ?? 0)) * 100)}%` }} />
        </span>
      ) : null}
    </button>
  );
}

const UPGRADE_MARK: Record<BuildingId, { x: number; y: number; z: number }> = {
  office: { x: 0.16, y: 0.04, z: 2.46 },
  warehouse: { x: 0.04, y: 0.08, z: 2.18 },
  gravelWarehouse: { x: 0.04, y: 0.08, z: 2.18 },
  steelWarehouse: { x: 0.04, y: 0.08, z: 2.18 },
  goldPlant: { x: 0.04, y: 0.08, z: 2.05 },
  diamondPlant: { x: 0.04, y: 0.08, z: 2.05 },
  workshop: { x: 0.04, y: 0.08, z: 2.08 },
  hangar: { x: 0.04, y: 0.08, z: 2.28 },
  exchange: { x: 0.04, y: 0.08, z: 1.9 },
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
  if (!visible) return null;
  return (
    <CanvasHtml position={[lot.x + mark.x, mark.y, lot.z + mark.z]} center pointerEvents="auto">
      {visible ? (
        <button
          type="button"
          className="yk-upgrade-badge"
          aria-label={`${BUILDING_META[buildingId].name} 업그레이드 가능`}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            if (draggedRef.current) return;
            onSelect(buildingId);
          }}
        >
          <img src="/images/ui/upgrade-arrows.webp?v=arrows1" alt="" />
        </button>
      ) : null}
    </CanvasHtml>
  );
}

function buildRemainLabel(ms: number) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(sec / 3600);
  const min = Math.floor((sec % 3600) / 60);
  const rest = sec % 60;
  if (hours > 0) return min > 0 ? `${hours}시간 ${min}분` : `${hours}시간`;
  return min > 0 ? `${min}분 ${rest}초` : `${rest}초`;
}

function BuildTimer({
  until,
  constructing,
  durationMs,
}: {
  until: string;
  constructing: boolean;
  durationMs: number;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const remain = Math.max(0, Date.parse(until) - now);
  const progress = durationMs > 0 ? Math.min(1, Math.max(0, 1 - remain / durationMs)) : 0;

  return (
    <div className="yk-build-timer">
      <span>{constructing ? "건설 중" : "레벨업 중"}</span>
      <strong>{buildRemainLabel(remain)}</strong>
      <span className="yk-meter" aria-hidden="true">
        <i style={{ width: `${Math.round(progress * 100)}%` }} />
      </span>
    </div>
  );
}

function buildTimerHeight(id: BuildingId, level: number) {
  const tier = visualTier(level);
  if (id === "office") return tier >= 3 ? 4.9 : tier >= 2 ? 4.3 : 3.6;
  if (id === "hangar") return 3.7;
  if (id === "workshop") return 3.6;
  if (id === "exchange") return 3.4;
  if (id === "goldPlant" || id === "diamondPlant") return 3.5;
  return 3.5;
}

function buildingBuilt(view: YardView, id: BuildingId) {
  if (id === "office") return view.officeBuilt;
  if (id === "hangar") return view.hangarBuilt;
  if (id === "workshop") return view.workshopBuilt;
  if (id === "exchange") return view.exchangeBuilt;
  if (id === "gravelWarehouse") return view.gravelWarehouseBuilt;
  if (id === "steelWarehouse") return view.steelWarehouseBuilt;
  if (id === "goldPlant") return view.goldPlantBuilt;
  if (id === "diamondPlant") return view.diamondPlantBuilt;
  return view.warehouseBuilt;
}

function buildingLevel(view: YardView, id: BuildingId) {
  if (id === "office") return view.officeLevel;
  if (id === "hangar") return view.hangarLevel;
  if (id === "workshop") return view.workshopLevel;
  if (id === "exchange") return view.exchangeLevel;
  if (id === "gravelWarehouse") return view.gravelWarehouseLevel;
  if (id === "steelWarehouse") return view.steelWarehouseLevel;
  if (id === "goldPlant") return view.goldPlantLevel;
  if (id === "diamondPlant") return view.diamondPlantLevel;
  return view.warehouseLevel;
}

const BLOCKS = [
  { x: LOTS.office.x, z: LOTS.office.z, r: 2.02 },
  { x: LOTS.warehouse.x, z: LOTS.warehouse.z, r: 1.86 },
  { x: LOTS.gravelWarehouse.x, z: LOTS.gravelWarehouse.z, r: 1.86 },
  { x: LOTS.steelWarehouse.x, z: LOTS.steelWarehouse.z, r: 1.86 },
  { x: LOTS.goldPlant.x, z: LOTS.goldPlant.z, r: 1.8 },
  { x: LOTS.diamondPlant.x, z: LOTS.diamondPlant.z, r: 1.8 },
  { x: LOTS.workshop.x, z: LOTS.workshop.z, r: 1.96 },
  { x: LOTS.hangar.x, z: LOTS.hangar.z, r: 2.06 },
  { x: LOTS.exchange.x, z: LOTS.exchange.z, r: 1.7 },
  { x: COLLECTOR_PAD.x, z: COLLECTOR_PAD.z, r: 1.15 },
  { x: TRUCK_PAD.x, z: TRUCK_PAD.z, r: 1.2 },
];

function inRegion(x: number, z: number, region: RegionId, inset = 1.15) {
  const bounds = REGION_META[region].bounds;
  return x > bounds.minX + inset && x < bounds.maxX - inset && z > bounds.minZ + inset && z < bounds.maxZ - inset;
}

function regionsTouch(a: RegionId, b: RegionId) {
  const A = REGION_META[a].bounds;
  const B = REGION_META[b].bounds;
  const gap = 0.5;
  const overlapX = Math.min(A.maxX, B.maxX) - Math.max(A.minX, B.minX);
  const overlapZ = Math.min(A.maxZ, B.maxZ) - Math.max(A.minZ, B.minZ);
  const adjacentX = Math.abs(A.maxX - B.minX) <= gap || Math.abs(B.maxX - A.minX) <= gap;
  const adjacentZ = Math.abs(A.maxZ - B.minZ) <= gap || Math.abs(B.maxZ - A.minZ) <= gap;
  return (adjacentX && overlapZ > 2) || (adjacentZ && overlapX > 2);
}

function inCorridor(x: number, z: number, unlocked: string[]) {
  for (let i = 0; i < REGION_IDS.length; i += 1) {
    const a = REGION_IDS[i];
    if (!unlocked.includes(a)) continue;
    for (let j = i + 1; j < REGION_IDS.length; j += 1) {
      const b = REGION_IDS[j];
      if (!unlocked.includes(b) || !regionsTouch(a, b)) continue;
      const A = REGION_META[a].bounds;
      const B = REGION_META[b].bounds;
      const overlapX = Math.min(A.maxX, B.maxX) - Math.max(A.minX, B.minX);
      const overlapZ = Math.min(A.maxZ, B.maxZ) - Math.max(A.minZ, B.minZ);
      if (overlapX > 2) {
        const z0 = Math.min(A.maxZ, B.maxZ) - 1.5;
        const z1 = Math.max(A.minZ, B.minZ) + 1.5;
        const x0 = Math.max(A.minX, B.minX) + 1.1;
        const x1 = Math.min(A.maxX, B.maxX) - 1.1;
        if (x > x0 && x < x1 && z > z0 && z < z1) return true;
      }
      if (overlapZ > 2) {
        const x0 = Math.min(A.maxX, B.maxX) - 1.5;
        const x1 = Math.max(A.minX, B.minX) + 1.5;
        const z0 = Math.max(A.minZ, B.minZ) + 1.1;
        const z1 = Math.min(A.maxZ, B.maxZ) - 1.1;
        if (x > x0 && x < x1 && z > z0 && z < z1) return true;
      }
    }
  }
  return false;
}

function walkable(x: number, z: number, unlocked: string[]) {
  const open = REGION_IDS.some((region) => unlocked.includes(region) && inRegion(x, z, region));
  if (!open && !inCorridor(x, z, unlocked)) return false;
  return BLOCKS.every((block) => Math.hypot(x - block.x, z - block.z) > block.r);
}

function pathClear(ax: number, az: number, bx: number, bz: number, unlocked: string[]) {
  for (let i = 0; i <= 10; i += 1) {
    const t = i / 10;
    if (!walkable(ax + (bx - ax) * t, az + (bz - az) * t, unlocked)) return false;
  }
  return true;
}

function pickTarget(unlocked: string[], from: { x: number; z: number }, lane: number) {
  const regions = REGION_IDS.filter((region) => unlocked.includes(region));
  let fallback: { x: number; z: number } | null = null;
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const region = regions[(lane + attempt) % Math.max(1, regions.length)] ?? "starter";
    const bounds = REGION_META[region].bounds;
    const x = bounds.minX + 1.4 + Math.random() * Math.max(0.4, bounds.maxX - bounds.minX - 2.8);
    const z = bounds.minZ + 1.4 + Math.random() * Math.max(0.4, bounds.maxZ - bounds.minZ - 2.8);
    if (!walkable(x, z, unlocked)) continue;
    if (Math.hypot(x - from.x, z - from.z) < 1.6) continue;
    if (pathClear(from.x, from.z, x, z, unlocked)) return { x, z };
    fallback ??= { x, z };
  }
  return fallback ?? { x: from.x, z: from.z };
}

function steerStep(x: number, z: number, dx: number, dz: number, step: number, unlocked: string[]) {
  const len = Math.hypot(dx, dz) || 1;
  const fx = dx / len;
  const fz = dz / len;
  const dirs = [
    [fx, fz],
    [fx * 0.72 - fz * 0.7, fz * 0.72 + fx * 0.7],
    [fx * 0.72 + fz * 0.7, fz * 0.72 - fx * 0.7],
    [-fz, fx],
    [fz, -fx],
  ] as const;
  for (const [sx, sz] of dirs) {
    const nx = x + sx * step;
    const nz = z + sz * step;
    if (walkable(nx, nz, unlocked)) return { x: nx, z: nz, hx: sx, hz: sz };
  }
  return null;
}

function WalkingCast({
  brandId,
  lane,
  unlockedRegions,
  scale,
  working,
  selectId,
  onSelect,
  draggedRef,
}: {
  brandId: string;
  lane: number;
  unlockedRegions: string[];
  scale: number;
  working: boolean;
  selectId: SelectTarget;
  onSelect: (id: SelectTarget) => void;
  draggedRef: MutableRefObject<boolean>;
}) {
  const group = useRef<Group>(null);
  const start = useMemo(() => {
    const homes = [
      { x: 0.2, z: 0.3 },
      { x: -1.1, z: -4.8 },
      { x: 5.8, z: -3.4 },
      { x: -6.4, z: 1.6 },
      { x: 1.2, z: 5.6 },
      { x: -6.6, z: -5.2 },
      { x: 6.6, z: 0.8 },
      { x: -1.8, z: 6.1 },
    ];
    const home = homes[lane % homes.length] ?? EXCAVATOR_PAD;
    return walkable(home.x, home.z, unlockedRegions) ? home : EXCAVATOR_PAD;
  }, [unlockedRegions, lane]);
  const pos = useRef({ x: start.x, z: start.z });
  const target = useRef(pickTarget(unlockedRegions, start, lane));
  const heading = useRef(lane * 0.7);
  const wait = useRef(lane * 0.25);
  const moving = useRef(false);
  const turning = useRef(false);
  const turnAmt = useRef(0);
  const busy = useRef(working);
  busy.current = working;

  useFrame((_, dt) => {
    const node = group.current;
    if (!node) return;
    const dx = target.current.x - pos.current.x;
    const dz = target.current.z - pos.current.z;
    const dist = Math.hypot(dx, dz);
    turning.current = false;
    turnAmt.current = 0;
    if (wait.current > 0) {
      wait.current -= dt;
      moving.current = false;
    } else if (dist < 0.16) {
      wait.current = 0.7 + (lane % 3) * 0.2;
      target.current = pickTarget(unlockedRegions, pos.current, lane + Math.floor(Math.random() * 4));
      moving.current = false;
    } else {
      const want = -Math.atan2(dz, dx);
      let diff = want - heading.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      heading.current += diff * Math.min(1, dt * 3.6);
      const aligned = Math.abs(diff) < 0.95;
      turnAmt.current = Math.max(-1, Math.min(1, diff / 0.95));
      if (aligned) {
        const speed = (brandId === "yanmar" ? 1.22 : 1.05) * (working ? 1.12 : 1);
        const step = Math.min(dist, speed * dt);
        const next = steerStep(pos.current.x, pos.current.z, dx, dz, step, unlockedRegions);
        if (next) {
          pos.current.x = next.x;
          pos.current.z = next.z;
          const travel = -Math.atan2(next.hz, next.hx);
          let turn = travel - heading.current;
          while (turn > Math.PI) turn -= Math.PI * 2;
          while (turn < -Math.PI) turn += Math.PI * 2;
          heading.current += turn * Math.min(1, dt * 4.2);
          moving.current = true;
          turning.current = Math.abs(turn) > 0.12;
          if (turning.current) turnAmt.current = Math.max(-1, Math.min(1, turn / 0.6));
        } else {
          wait.current = 0.35;
          target.current = pickTarget(unlockedRegions, pos.current, lane + 1);
          moving.current = false;
        }
      } else {
        moving.current = false;
        turning.current = true;
      }
    }
    node.position.set(pos.current.x, 0, pos.current.z);
    node.rotation.y = heading.current;
  });

  return (
    <group
      ref={group}
      position={[start.x, 0, start.z]}
      onClick={(event) => {
        event.stopPropagation();
        if (draggedRef.current) return;
        onSelect(selectId);
      }}
    >
      <group scale={(brandId === "yanmar" ? 1.72 : 1.58) * scale}>
        <CastHit height={brandId === "manitou" || brandId === "yanmar" ? 2.3 : 1.9} />
      </group>
      <CuteMachine
        brandId={brandId}
        drivingRef={moving}
        turningRef={turning}
        turnRef={turnAmt}
        workingRef={busy}
        scale={(brandId === "yanmar" ? 1.72 : 1.58) * scale}
      />
    </group>
  );
}

function LotBuilding({
  id,
  view,
  nextBuild,
  highlightLot,
  durationMs,
  onSelect,
  draggedRef,
}: {
  id: BuildingId;
  view: YardView;
  nextBuild: BuildingId | null;
  highlightLot: BuildingId | null;
  durationMs: number;
  onSelect: (id: SelectTarget) => void;
  draggedRef: MutableRefObject<boolean>;
}) {
  const lot = LOTS[id];
  const unlocked = view.unlockedRegions.includes(lot.region);
  const built = buildingBuilt(view, id);
  const until = view.upgrades[id];
  const constructing = Boolean(until) && !built;
  const upgrading = Boolean(until) && built;
  const present = built || constructing;
  const level = buildingLevel(view, id);

  if (!unlocked && id !== "office") return null;
  if (id === "exchange" && view.officeLevel < 5 && !built && !constructing) return null;
  if (id === "goldPlant" && view.officeLevel < 5 && !built && !constructing) return null;
  if (id === "diamondPlant" && view.officeLevel < 6 && !built && !constructing) return null;

  return (
    <group
      position={[lot.x, 0, lot.z]}
      onClick={(event) => {
        event.stopPropagation();
        if (draggedRef.current) return;
        onSelect(id);
      }}
    >
      <mesh position={[0, 1.15, 0]}>
        <boxGeometry args={[2.9, 2.5, 2.7]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {!present ? (
        <EmptyLot highlight={nextBuild === id || highlightLot === id} />
      ) : null}
      {constructing || upgrading ? <Scaffolding /> : null}
      {until ? (
        <CanvasHtml position={[0, buildTimerHeight(id, level), 0]} center clamp pointerEvents="none">
          <BuildTimer until={until} constructing={constructing} durationMs={durationMs} />
        </CanvasHtml>
      ) : null}
      {present && id === "office" ? <OfficeBuilding level={level} /> : null}
      {present && id === "hangar" ? <HangarBuilding level={level} /> : null}
      {present && id === "workshop" ? <WorkshopBuilding level={level} /> : null}
      {present && isWarehouseId(id) ? (
        <WarehouseBuilding
          level={level}
          kind={id === "gravelWarehouse" ? "gravel" : id === "steelWarehouse" ? "steel" : "dirt"}
        />
      ) : null}
      {present && id === "goldPlant" ? <PlantBuilding level={level} kind="gold" /> : null}
      {present && id === "diamondPlant" ? <PlantBuilding level={level} kind="diamond" /> : null}
      {present && id === "exchange" ? <ExchangeBuilding /> : null}
    </group>
  );
}

export const YardCanvas = memo(function YardCanvas({
  yard,
  idleFill,
  truckFill = 0,
  truckAway = false,
  truckOpen = false,
  truckDeparting = false,
  onTruckDeparted,
  truckCue = "",
  truckProgress,
  upgradeDurations,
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
  bgMonth = null,
  onSelect,
  onSelectRegion,
  onHarvest,
  harvestPops: harvestPopsProp,
  onHarvestPop,
}: {
  yard: YardView;
  idleFill: number;
  truckFill?: number;
  truckAway?: boolean;
  truckOpen?: boolean;
  truckDeparting?: boolean;
  onTruckDeparted?: () => void;
  truckCue?: string;
  truckProgress?: number;
  upgradeDurations?: Partial<Record<BuildingId, number>>;
  gravelFill?: number;
  steelFill?: number;
  salvageReady?: boolean;
  ownedBrandIds?: string[];
  harvest?: {
    dirt: { amount: number; cap: number };
    gravel: { amount: number; cap: number };
    steel: { amount: number; cap: number };
    salvage: { amount: number; cap: number };
    gold: { amount: number; cap: number };
    diamond: { amount: number; cap: number };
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
  bgMonth?: YardMonth | null;
  onSelect: (id: SelectTarget) => void;
  onSelectRegion?: (id: RegionId) => void;
  onHarvest?: (kind: CollectKind) => void | Promise<number>;
  harvestPops?: Array<{ id: number; kind: CollectKind; amount: number }>;
  onHarvestPop?: (kind: CollectKind, amount: number) => number;
}) {
  const draggedRef = useRef(false);
  const harvestPops = harvestPopsProp ?? [];
  const showHarvestPop = onHarvestPop ?? (() => 0);
  useEffect(() => {
    preloadYardMaps(yardMonthMap(bgMonth ?? yardMonthNow()));
  }, [bgMonth]);
  const hangarOk = yard.hangarBuilt;
  const scale = excavatorScale(yard.hangarLevel, yard.excavatorLevel, hangarOk);
  const walkers = useMemo(() => {
    const ids = ownedBrandIds.includes("yanmar") ? ownedBrandIds : ["yanmar", ...ownedBrandIds];
    return [...ids].sort((a, b) => (a === "yanmar" ? -1 : b === "yanmar" ? 1 : 0));
  }, [ownedBrandIds]);

  return (
    <CanvasOverlay>
      <Canvas
        shadows
        dpr={[1, 1.25]}
        gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
        camera={{ position: [30, 35, 30], fov: 34, near: 0.1, far: 560 }}
        style={{ width: "100%", height: "100%", touchAction: "none" }}
      >
      <YardMonthProvider month={bgMonth}>
      <Suspense fallback={null}>
      <Lights />
        <YardRim />
        <YardWorld
          officeLevel={yard.officeLevel}
          unlockedRegions={yard.unlockedRegions}
          unlockableRegions={unlockableRegions}
          revealRegion={revealRegion}
          emphasizeRegion={emphasizeRegion}
          onSelectRegion={onSelectRegion}
        />
      {BUILDING_IDS.map((id) => (
        <LotBuilding
          key={id}
          id={id}
          view={yard}
          nextBuild={nextBuild}
          highlightLot={highlightLot}
          durationMs={upgradeDurations?.[id] ?? 0}
          onSelect={onSelect}
          draggedRef={draggedRef}
        />
      ))}
      {BUILDING_IDS.map((id) => {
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
      <>
        {walkers.map((brandId, lane) => (
          <WalkingCast
            key={brandId}
            brandId={brandId}
            lane={lane}
            unlockedRegions={yard.unlockedRegions}
            scale={brandId === "yanmar" ? scale : 1}
            working={
              brandId === "yanmar"
                ? Boolean(yard.upgrades.excavator) || idleFill > 0.02
                : true
            }
            selectId={brandId === "yanmar" ? "excavator" : `brand:${brandId}`}
            onSelect={onSelect}
            draggedRef={draggedRef}
          />
        ))}
      </>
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
            height={6.35}
            offsetX={0}
            offsetZ={0.1}
            kind="dirt"
            pops={harvestPops.filter((pop) => pop.kind === "dirt")}
            onHarvest={onHarvest}
            onHarvestPop={showHarvestPop}
          />
        ) : null}
      </group>
      {truckOpen ? (
        <group
          position={[TRUCK_PAD.x, 0, TRUCK_PAD.z]}
          onClick={(event) => {
            event.stopPropagation();
            if (draggedRef.current || truckDeparting) return;
            onSelect("truck");
          }}
        >
          {truckAway ? null : (
            <group rotation={[0, -0.42, 0]}>
              <CuteDumpTruck fill={truckFill} departing={truckDeparting} onDeparted={onTruckDeparted} />
            </group>
          )}
          {!worldUiHidden && truckCue ? (
            <CanvasHtml position={[0.15, 3.55, 0.2]} center clamp pointerEvents="auto">
              <div className="yk-harvest-anchor">
                <TruckCueButton
                  label={truckCue}
                  away={truckAway}
                  progress={truckAway ? truckProgress : undefined}
                  onSelect={() => onSelect("truck")}
                />
              </div>
            </CanvasHtml>
          ) : null}
        </group>
      ) : null}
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
              height={3.85}
              offsetX={0}
              offsetZ={0.2}
              kind="gravel"
              pops={harvestPops.filter((pop) => pop.kind === "gravel")}
              onHarvest={onHarvest}
              onHarvestPop={showHarvestPop}
              showEmpty={yard.workshopBuilt}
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
              height={3.35}
              offsetX={0}
              offsetZ={0.2}
              kind="steel"
              pops={harvestPops.filter((pop) => pop.kind === "steel")}
              onHarvest={onHarvest}
              onHarvestPop={showHarvestPop}
              showEmpty={yard.hangarBuilt}
            />
          ) : null}
        </group>
      ) : null}
      {yard.diamondPlantBuilt ? (
        <group position={[LOTS.diamondPlant.x, 0, LOTS.diamondPlant.z]}>
          {!worldUiHidden && harvest && onHarvest ? (
            <HarvestBadge
              amount={harvest.diamond.amount}
              cap={Math.max(1, harvest.diamond.cap)}
              label="다이아"
              height={4.4}
              offsetX={0}
              offsetZ={0.15}
              kind="diamond"
              pops={harvestPops.filter((pop) => pop.kind === "diamond")}
              onHarvest={onHarvest}
              onHarvestPop={showHarvestPop}
              showEmpty
            />
          ) : null}
        </group>
      ) : null}
      {yard.unlockedRegions.includes("outer") ? (
        <>
          <group
            position={[OUTER_DISPLAY.x, 0, OUTER_DISPLAY.z]}
            onClick={(event) => {
              event.stopPropagation();
              if (draggedRef.current) return;
              onSelect("hangar");
            }}
          >
            <mesh position={[0, 1.15, 0]}>
              <boxGeometry args={[3.1, 2.6, 2.8]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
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
            {!worldUiHidden && harvest && onHarvest ? (
              <HarvestBadge
                amount={salvageReady ? harvest.salvage.amount : 0}
                cap={harvest.salvage.cap}
                label="부품"
                height={3.15}
                offsetX={0}
                kind="salvage"
                pops={harvestPops.filter((pop) => pop.kind === "salvage")}
                onHarvest={onHarvest}
                onHarvestPop={showHarvestPop}
              />
            ) : null}
          </group>
        </>
      ) : null}
      <YardCamera limits={cameraLimits} cue={cameraCue} draggedRef={draggedRef} />
      </Suspense>
      </YardMonthProvider>
    </Canvas>
    </CanvasOverlay>
  );
});

export function regionCenter(id: RegionId): [number, number] {
  return REGION_META[id].center;
}
