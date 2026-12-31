"use client";

import { Suspense, memo, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Box3, type Group } from "three";
import { getFacilityModel } from "../models/facilityModels";
import { BUILDING_IDS, BUILDING_META, excavatorScale, isWarehouseId, warehouseMaterial, type BuildingId } from "@/src/lib/balance";
import {
  extraWarehouseOpen,
  isExtraWarehouseId,
  isWorkplaceId,
  siteWorkOf,
  workplaceOpen,
  type SiteWorks,
} from "@/src/lib/site-buildings";
import type { CollectKind } from "@/src/lib/materials";
import {
  EXCAVATOR_PAD,
  FACILITY_YARD_SCALE,
  LOTS,
  OUTER_DISPLAY,
  REGION_META,
  YARD_ROAD_HALF_WIDTH,
  nearestYardRoad,
  regionIsOpen,
  type RegionId,
} from "@/src/lib/layout";
import { preloadYardMaps } from "../look/yardMaps";
import { YardMonthProvider } from "../look/yardMonthView";
import { yardMonthMap, yardMonthNow, type YardMonth } from "../look/yardSeason";
import {
  CafeBuilding,
  ExchangeBuilding,
  HangarBuilding,
  ParkingBuilding,
  OfficeBuilding,
  PlantBuilding,
  WarehouseBuilding,
  WorkplaceBuilding,
  WorkshopBuilding,
  BUILDING_YAW,
} from "../models/Buildings";
import { CastHit } from "../models/CastSprite";
import { useBuildingYardPreview } from "../models/OfficeBuilding";
import { OFFICE_YARD_SCALE } from "../models/officeModel";
import { CommissionOfficeYard, type TruckMaterials } from "./CommissionOfficeYard";
import { CuteMachine } from "../models/CuteMachines";
import { EmptyLot, FoundationPad } from "../models/Props";
import { BuildingCompletionEffect, ConstructionSite, constructionHeight } from "../models/ConstructionSite";
import { constructionState } from "@/src/lib/construction";
import { Workstation } from "../models/Workstation";
import {
  WORKSTATIONS,
  WORKSTATION_DEPTH,
  WORKSTATION_WIDTH,
  WORKSTATION_YAW,
  workstationLocalToWorld,
  workstationMachineName,
  workstationUnlocked,
  type WorkstationKind,
} from "@/src/lib/workstations";
import { YardRim } from "../models/YardRim";
import { Lights, YardWorld } from "../models/World";
import { CanvasHtml, CanvasOverlay } from "./CanvasHtml";
import { YardCamera, type CameraCue, type CameraLimits } from "./YardCamera";
import {
  angleDiff,
  chooseYardRoam,
  findYardPath,
  pickTarget,
  placementsFor,
  steerStep,
  stationEntrance,
  walkable,
  yardRoamWalkable,
  type Point,
} from "./yardNavigation";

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
  cafeLevel: number;
  parkingLevel: number;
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
  cafeBuilt: boolean;
  parkingBuilt: boolean;
  siteWorks?: SiteWorks;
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
    cafe: string | null;
    parking: string | null;
    excavator: string | null;
    dirtWarehouse2?: string | null;
    dirtWarehouse3?: string | null;
    gravelWarehouse2?: string | null;
    gravelWarehouse3?: string | null;
    steelWarehouse2?: string | null;
    steelWarehouse3?: string | null;
    yanmarYard?: string | null;
    hammYard?: string | null;
    manitouYard?: string | null;
    johndeereYard?: string | null;
    wirtgenYard?: string | null;
    voegleYard?: string | null;
    gehlYard?: string | null;
    kleemannYard?: string | null;
  };
};

export type SelectTarget =
  | BuildingId
  | "excavator"
  | "collector"
  | "truck"
  | "gravel"
  | "steel"
  | `brand:${string}`;

function shownHarvest(amount: number, cap: number) {
  return Math.min(Math.max(0, Math.floor(amount)), Math.max(0, cap));
}

const HARVEST_ICON: Record<CollectKind, string> = {
  dirt: "/images/ui/icon-dirt.webp",
  gravel: "/images/ui/icon-gravel.webp",
  steel: "/images/ui/icon-steel.webp",
  gold: "/images/icons/gold.webp",
  diamond: "/images/icons/diamond.webp",
};

function HarvestBadge({
  amount,
  cap,
  label,
  height,
  offsetX = 0,
  offsetZ = 0,
  kind,
  ready = true,
  pops,
  onHarvest,
  onHarvestPop,
}: {
  amount: number;
  cap: number;
  label: string;
  height: number;
  offsetX?: number;
  offsetZ?: number;
  kind: CollectKind;
  ready?: boolean;
  pops: Array<{ id: number; amount: number }>;
  onHarvest: (kind: CollectKind) => void | Promise<number>;
  onHarvestPop: (kind: CollectKind, amount: number) => number;
}) {
  const shown = shownHarvest(amount, cap);
  const ratio = shown / Math.max(1, cap);
  const tone = ratio >= 1 ? " is-full" : ratio >= 0.7 ? " is-high" : "";

  const pressRef = useRef<{ id: number; x: number; y: number } | null>(null);

  async function collect() {
    const preview = shown;
    if (preview > 0) onHarvestPop(kind, preview);
    const gained = Number(await onHarvest(kind)) || 0;
    if (gained <= 0) onHarvestPop(kind, 0);
    else if (gained !== preview) onHarvestPop(kind, gained);
  }

  const icon = HARVEST_ICON[kind] ?? "/images/ui/icon-dirt.webp";

  return (
    <CanvasHtml position={[offsetX, height, offsetZ]} center pointerEvents="none">
      <div className="yk-harvest-anchor">
        {ready && shown > 0 ? (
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
              <span className="yk-harvest-meter" aria-hidden="true">
                <i style={{ width: `${Math.round(ratio * 100)}%` }} />
              </span>
            </span>
          </button>
        ) : null}
        {pops.map((pop) => (
          <span key={pop.id} className="yk-harvest-burst">
            <img className="yk-harvest-fly" src={icon} alt="" width={36} height={36} />
            <span className="yk-harvest-pop">+{pop.amount}</span>
          </span>
        ))}
      </div>
    </CanvasHtml>
  );
}

function CafeGiftMarker({
  height,
  ready,
  countdown,
  aboveConstruction,
  onClaim,
}: {
  height: number;
  ready: boolean;
  countdown: string;
  aboveConstruction: boolean;
  onClaim?: () => void;
}) {
  const pressRef = useRef<{ id: number; x: number; y: number } | null>(null);

  return (
    <CanvasHtml position={[0, height, 0]} center pointerEvents="none">
      <div className={`yk-harvest-anchor yk-cafe-marker${aboveConstruction ? " is-above-construction" : ""}`}>
        {ready ? (
          <button
            type="button"
            className="yk-harvest yk-cafe-marker-gift"
            aria-label="YK갤러리 Cafe 선물 수령"
            title="선물 수령"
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
              onClaim?.();
            }}
            onPointerCancel={() => {
              pressRef.current = null;
            }}
            onClick={(event) => {
              event.stopPropagation();
              if (event.detail === 0) onClaim?.();
            }}
          >
            <span className="yk-harvest-bob">
              <img className="yk-harvest-icon" src="/images/ui/cafe-gift-elite.webp?v=5" alt="" width={48} height={48} draggable={false} />
            </span>
          </button>
        ) : (
          <div className="yk-build-timer yk-cafe-marker-timer" role="timer" aria-live="off">
            <strong>{countdown}</strong>
          </div>
        )}
      </div>
    </CanvasHtml>
  );
}

function WorkstationLock({
  kind,
  onSelect,
  draggedRef,
}: {
  kind: WorkstationKind;
  onSelect: (id: SelectTarget) => void;
  draggedRef: MutableRefObject<boolean>;
}) {
  return (
    <CanvasHtml position={[0.65, 0.25, 2.05]} center>
      <button
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          if (draggedRef.current) return;
          onSelect(kind === "dirt" ? "collector" : kind);
        }}
        style={{
          whiteSpace: "nowrap",
          border: "1px solid rgba(255,255,255,.75)",
          borderRadius: 10,
          background: "rgba(23,59,104,.92)",
          color: "#fff",
          padding: "4px 8px",
          fontSize: 11,
          fontWeight: 800,
          lineHeight: 1.3,
          cursor: "pointer",
          pointerEvents: "auto",
        }}
      >
        {workstationMachineName(kind)} 해금 필요
      </button>
    </CanvasHtml>
  );
}

function TruckCueButton({
  label,
  away,
  reward,
  onSelect,
}: {
  label: string;
  away: boolean;
  reward?: { gold: number; diamonds: number } | null;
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
      {reward ? (
        <span className="yk-truck-reward">
          <span className="yk-truck-reward-item">
            <img src="/images/icons/gold.webp" alt="" width={22} height={22} />
            <strong>{reward.gold}</strong>
          </span>
          {reward.diamonds > 0 ? (
            <span className="yk-truck-reward-item">
              <img src="/images/icons/diamond.webp" alt="" width={22} height={22} />
              <strong>{reward.diamonds}</strong>
            </span>
          ) : null}
        </span>
      ) : (
        <>
          <img className="yk-harvest-icon" src="/images/ui/icon-truck.webp" alt="" width={28} height={28} />
          <strong>{label}</strong>
        </>
      )}
    </button>
  );
}

const MARK_S = FACILITY_YARD_SCALE;
const UPGRADE_MARK: Record<BuildingId, { x: number; y: number; z: number }> = {
  office: { x: 0.16 * OFFICE_YARD_SCALE, y: 0.04, z: 2.46 * OFFICE_YARD_SCALE },
  warehouse: { x: 0.04, y: 0.08, z: 2.18 * MARK_S },
  gravelWarehouse: { x: 0.04, y: 0.08, z: 2.18 * MARK_S },
  steelWarehouse: { x: 0.04, y: 0.08, z: 2.18 * MARK_S },
  goldPlant: { x: 0.04, y: 0.08, z: 2.05 * MARK_S },
  diamondPlant: { x: 0.04, y: 0.08, z: 2.05 * MARK_S },
  workshop: { x: 0.04, y: 0.08, z: 2.08 * MARK_S },
  hangar: { x: 0.04, y: 0.08, z: 2.28 * MARK_S },
  exchange: { x: 0.04, y: 0.08, z: 1.9 * MARK_S },
  cafe: { x: 0.04, y: 0.08, z: 1.95 * MARK_S },
  parking: { x: 0.04, y: 0.08, z: 1.7 * MARK_S },
  dirtWarehouse2: { x: 0.04, y: 0.08, z: 2.18 * MARK_S },
  dirtWarehouse3: { x: 0.04, y: 0.08, z: 2.18 * MARK_S },
  gravelWarehouse2: { x: 0.04, y: 0.08, z: 2.18 * MARK_S },
  gravelWarehouse3: { x: 0.04, y: 0.08, z: 2.18 * MARK_S },
  steelWarehouse2: { x: 0.04, y: 0.08, z: 2.18 * MARK_S },
  steelWarehouse3: { x: 0.04, y: 0.08, z: 2.18 * MARK_S },
  yanmarYard: { x: 0.04, y: 0.08, z: 2.05 * MARK_S },
  hammYard: { x: 0.04, y: 0.08, z: 2.05 * MARK_S },
  manitouYard: { x: 0.04, y: 0.08, z: 2.05 * MARK_S },
  johndeereYard: { x: 0.04, y: 0.08, z: 2.05 * MARK_S },
  wirtgenYard: { x: 0.04, y: 0.08, z: 2.05 * MARK_S },
  voegleYard: { x: 0.04, y: 0.08, z: 2.05 * MARK_S },
  gehlYard: { x: 0.04, y: 0.08, z: 2.05 * MARK_S },
  kleemannYard: { x: 0.04, y: 0.08, z: 2.05 * MARK_S },
};

function lotPadSize(id: BuildingId) {
  if (id === "office") return { w: 6.4, d: 5.5 };
  if (id === "hangar") return { w: 6.1, d: 5.3 };
  if (id === "parking") return { w: 5.7, d: 4.9 };
  if (id === "cafe") return { w: 5.5, d: 4.9 };
  return { w: 5.2, d: 4.6 };
}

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
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const min = Math.floor((sec % 3600) / 60);
  const rest = sec % 60;
  if (days > 0) return hours > 0 ? `${days}일 ${hours}시간` : `${days}일`;
  if (hours > 0) return min > 0 ? `${hours}시간 ${min}분` : `${hours}시간`;
  return min > 0 ? `${min}분 ${rest}초` : `${rest}초`;
}

function useConstruction(id: BuildingId, built: boolean, level: number, until: string | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!until) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= Date.parse(until)) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [until]);

  return until ? constructionState(id, built, level, until, now) : null;
}

function buildingBuilt(view: YardView, id: BuildingId) {
  if (isExtraWarehouseId(id) || isWorkplaceId(id)) {
    return siteWorkOf(view.siteWorks ?? {}, id).built;
  }
  if (id === "office") return view.officeBuilt;
  if (id === "hangar") return view.hangarBuilt;
  if (id === "workshop") return view.workshopBuilt;
  if (id === "exchange") return view.exchangeBuilt;
  if (id === "gravelWarehouse") return view.gravelWarehouseBuilt;
  if (id === "steelWarehouse") return view.steelWarehouseBuilt;
  if (id === "goldPlant") return view.goldPlantBuilt;
  if (id === "diamondPlant") return view.diamondPlantBuilt;
  if (id === "cafe") return view.cafeBuilt;
  if (id === "parking") return view.parkingBuilt;
  return view.warehouseBuilt;
}

function buildingLevel(view: YardView, id: BuildingId) {
  if (isExtraWarehouseId(id) || isWorkplaceId(id)) {
    return siteWorkOf(view.siteWorks ?? {}, id).level;
  }
  if (id === "office") return view.officeLevel;
  if (id === "hangar") return view.hangarLevel;
  if (id === "workshop") return view.workshopLevel;
  if (id === "exchange") return view.exchangeLevel;
  if (id === "gravelWarehouse") return view.gravelWarehouseLevel;
  if (id === "steelWarehouse") return view.steelWarehouseLevel;
  if (id === "goldPlant") return view.goldPlantLevel;
  if (id === "diamondPlant") return view.diamondPlantLevel;
  if (id === "cafe") return view.cafeLevel;
  if (id === "parking") return view.parkingLevel;
  return view.warehouseLevel;
}


type StationPhase = "work" | "leave" | "roam" | "return" | "enter";

const machineTraffic = new Map<string, { x: number; z: number; destination: Point | null }>();

function WalkingCast({
  brandId,
  lane,
  unlockedRegions,
  scale,
  working,
  selectId,
  onSelect,
  draggedRef,
  stationKind,
  stationWorkingRef,
}: {
  brandId: string;
  lane: number;
  unlockedRegions: string[];
  scale: number;
  working: boolean;
  selectId: SelectTarget;
  onSelect: (id: SelectTarget) => void;
  draggedRef: MutableRefObject<boolean>;
  stationKind?: WorkstationKind;
  stationWorkingRef?: MutableRefObject<boolean>;
}) {
  const group = useRef<Group>(null);
  const start = useMemo(() => {
    const homes = [
      { x: 0.2, z: 0.4 },
      { x: -1.2, z: -2.4 },
      { x: 1.4, z: -2.2 },
      { x: -1.3, z: 2.6 },
      { x: 1.3, z: 2.8 },
      { x: 0.1, z: -4.6 },
      { x: 2.6, z: 0.6 },
      { x: -2.5, z: 0.8 },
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
  const body = useRef<Group>(null);
  const station = stationKind ? placementsFor(unlockedRegions)[stationKind] : null;
  const stationX = station?.x ?? 0;
  const stationZ = station?.z ?? 0;
  const cycle = useRef({
    phase: "work" as StationPhase,
    time: 0,
    path: [] as Point[],
    trips: 0,
    tripLimit: 2,
    pause: 0,
    blocked: 0,
    retry: 0,
    recent: [] as Point[],
    elapsed: 0,
    initialized: false,
    key: "",
  });

  useEffect(() => {
    if (!stationKind) return;
    const traffic = { x: stationX, z: stationZ, destination: null as Point | null };
    machineTraffic.set(brandId, traffic);
    return () => {
      if (machineTraffic.get(brandId) === traffic) machineTraffic.delete(brandId);
    };
  }, [brandId, stationKind, stationX, stationZ]);

  useFrame((_, rawDt) => {
    const node = group.current;
    if (!node) return;
    const dt = station ? Math.min(rawDt, 0.1) : rawDt;

    if (station) {
      const state = cycle.current;
      const work = workstationLocalToWorld(station, 0, 0.32);
      const inner = workstationLocalToWorld(station, 0, 0.95);
      const workHeading = Math.PI / 2 + WORKSTATION_YAW;
      const key = `${stationX},${stationZ}`;
      if (!state.initialized || state.key !== key) {
        state.initialized = true;
        state.key = key;
        state.phase = "work";
        state.time = 0;
        state.path = [];
        state.trips = 0;
        pos.current = { ...work };
        heading.current = workHeading;
      }
      state.time += dt;
      state.elapsed += dt;

      const beginReturn = () => {
        const entrance = stationEntrance(station, unlockedRegions);
        const path = findYardPath(pos.current, entrance.point, unlockedRegions);
        state.phase = "return";
        state.time = 0;
        state.pause = 0;
        state.blocked = 0;
        state.retry = path ? 0 : 1;
        state.path = path ?? [];
      };

      const beginRoam = () => {
        state.phase = "roam";
        state.time = 0;
        state.path = [];
        state.trips = 0;
        state.tripLimit = 2 + (Math.random() < 0.55 ? 1 : 0);
        state.pause = 0;
        state.blocked = 0;
      };

      const chooseRoam = () => {
        const others: Point[] = [];
        machineTraffic.forEach((other, id) => {
          if (id === brandId) return;
          others.push({ x: other.x, z: other.z });
          if (other.destination) others.push(other.destination);
        });
        const plan = chooseYardRoam(pos.current, station, unlockedRegions, state.recent, others);
        if (!plan) return false;
        state.path = plan.path;
        state.recent.push(plan.path[plan.path.length - 1]);
        if (state.recent.length > 4) state.recent.shift();
        state.blocked = 0;
        return true;
      };

      if (state.phase === "work") {
        moving.current = false;
        turning.current = false;
        turnAmt.current = 0;
        heading.current += angleDiff(workHeading, heading.current) * Math.min(1, dt * 5);
        if (state.time >= 7 + lane * 0.4) {
          const entrance = stationEntrance(station, unlockedRegions);
          state.phase = "leave";
          state.time = 0;
          state.path = [inner, entrance.point];
        }
      } else if (state.pause > 0) {
        state.pause -= dt;
        moving.current = false;
        turning.current = false;
        turnAmt.current = 0;
      } else {
        if (!state.path.length) {
          if (state.phase === "leave") {
            beginRoam();
            if (!chooseRoam()) beginReturn();
          } else if (state.phase === "roam") {
            if (state.trips >= state.tripLimit || (state.trips >= 1 && state.time > 16) || !chooseRoam()) {
              beginReturn();
            }
          } else if (state.phase === "return") {
            const entrance = stationEntrance(station, unlockedRegions).point;
            if (Math.hypot(pos.current.x - entrance.x, pos.current.z - entrance.z) < 0.2) {
              state.phase = "enter";
              state.time = 0;
              state.path = [inner, work];
            } else {
              state.retry -= dt;
              moving.current = false;
              if (state.retry <= 0) beginReturn();
            }
          } else if (state.phase === "enter") {
            state.phase = "work";
            state.time = 0;
          }
        }

        const next = state.path[0];
        if (next) {
          const dx = next.x - pos.current.x;
          const dz = next.z - pos.current.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.08) {
            pos.current = { ...next };
            state.path.shift();
            if (state.phase === "roam" && !state.path.length) {
              state.trips++;
              state.pause = 0.6 + Math.random() * 0.9;
              moving.current = false;
              turning.current = false;
              turnAmt.current = 0;
            }
          } else {
            const want = -Math.atan2(dz, dx);
            const diff = angleDiff(want, heading.current);
            heading.current += diff * Math.min(1, dt * 5);
            turning.current = Math.abs(diff) > 0.2;
            turnAmt.current = Math.max(-1, Math.min(1, diff / 0.95));
            if (Math.abs(diff) < 1.05 || dist < 0.3) {
              const outside = state.phase === "roam" || state.phase === "return";
              const baseSpeed = brandId === "yanmar" ? 2.2 : 2.05;
              const homeDistance = Math.hypot(pos.current.x - station.x, pos.current.z - station.z);
              const speed = outside
                ? baseSpeed + (state.phase === "return" ? Math.min(0.65, Math.max(0, homeDistance - 10) * 0.04) : 0)
                : (brandId === "yanmar" ? 1.35 : 1.2);
              const step = Math.min(dist, speed * dt);
              const nx = pos.current.x + (dx / dist) * step;
              const nz = pos.current.z + (dz / dist) * step;
              if (!outside || yardRoamWalkable(nx, nz, unlockedRegions)) {
                pos.current.x = nx;
                pos.current.z = nz;
                moving.current = true;
                state.blocked = 0;
              } else {
                moving.current = false;
                state.blocked += dt;
                if (state.blocked > 0.4) {
                  state.blocked = 0;
                  beginReturn();
                }
              }
            } else {
              moving.current = false;
            }
          }
        }

        if (state.phase === "roam" && state.time > 45) beginReturn();
      }

      const traffic = machineTraffic.get(brandId);
      if (traffic) {
        traffic.x = pos.current.x;
        traffic.z = pos.current.z;
        traffic.destination = state.phase === "roam" && state.path.length
          ? state.path[state.path.length - 1]
          : null;
      }

      const isWorking = state.phase === "work";
      busy.current = isWorking;
      if (stationWorkingRef) stationWorkingRef.current = isWorking;

      const dx = pos.current.x - station.x;
      const dz = pos.current.z - station.z;
      const c = Math.cos(WORKSTATION_YAW);
      const s = Math.sin(WORKSTATION_YAW);
      const lz = s * dx + c * dz;
      const lx = c * dx - s * dz;
      const inside = Math.abs(lx) < WORKSTATION_WIDTH / 2 + 0.2
        ? Math.max(0, Math.min(1, (WORKSTATION_DEPTH / 2 + 0.35 - lz) / 0.7))
        : 0;
      node.position.set(pos.current.x, 0.22 * inside, pos.current.z);
      node.rotation.y = heading.current;
      node.userData.yardPhase = state.phase;
      if (body.current) {
        // Fit the machine into the work bay while it is inside.
        const desired = 1 - 0.30 * inside;
        body.current.scale.setScalar(body.current.scale.x + (desired - body.current.scale.x) * Math.min(1, dt * 8));
      }
      return;
    }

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
      name={`yard-machine-${brandId}`}
      position={station ? [station.x, 0.22, station.z] : [start.x, 0, start.z]}
      onClick={(event) => {
        event.stopPropagation();
        if (draggedRef.current) return;
        onSelect(selectId);
      }}
    >
      <group ref={body} scale={station ? 0.7 : 1}>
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
    </group>
  );
}

function LotDrive({
  x,
  z,
  unlocked,
  reach = 3.15,
}: {
  x: number;
  z: number;
  unlocked: readonly string[];
  reach?: number;
}) {
  const road = nearestYardRoad(x, z, unlocked);
  if (!road || road.dist < 2.15 || road.dist > 9.2) return null;
  const start = Math.min(reach, road.dist - YARD_ROAD_HALF_WIDTH - 0.35);
  const end = road.dist - YARD_ROAD_HALF_WIDTH;
  const length = end - start;
  if (length < 0.35) return null;
  const dx = (road.x - x) / road.dist;
  const dz = (road.z - z) / road.dist;
  const mid = (start + end) / 2;
  const yaw = Math.atan2(road.x - x, road.z - z);
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, yaw]}
      position={[dx * mid, 0.05, dz * mid]}
      receiveShadow
    >
      <planeGeometry args={[1.55, length]} />
      <meshStandardMaterial color="#6d655b" roughness={0.92} metalness={0.02} />
    </mesh>
  );
}

function LotBuilding({
  id,
  view,
  nextBuild,
  highlightLot,
  cafeGiftOpen = false,
  cafeGiftReady = false,
  cafeGiftCountdown = "",
  onClaimCafeGift,
  onSelect,
  onComplete,
  worldUiHidden = false,
  draggedRef,
  ownedBrandIds = ["yanmar"],
}: {
  id: BuildingId;
  view: YardView;
  nextBuild: BuildingId | null;
  highlightLot: BuildingId | null;
  cafeGiftOpen?: boolean;
  cafeGiftReady?: boolean;
  cafeGiftCountdown?: string;
  onClaimCafeGift?: () => void;
  onSelect: (id: SelectTarget) => void;
  onComplete?: (id: BuildingId) => Promise<boolean>;
  worldUiHidden?: boolean;
  draggedRef: MutableRefObject<boolean>;
  ownedBrandIds?: string[];
}) {
  const lot = LOTS[id];
  const unlocked = regionIsOpen(view.unlockedRegions, lot.region);
  const built = buildingBuilt(view, id);
  const until = view.upgrades[id as keyof typeof view.upgrades] ?? null;
  const constructing = Boolean(until) && !built;
  const upgrading = Boolean(until) && built;
  const present = built || constructing;
  const level = buildingLevel(view, id);
  const buildingPreview = useBuildingYardPreview();
  const previewing = buildingPreview?.id === id;
  const shown = present || previewing;
  const shownLevel = previewing && buildingPreview ? buildingPreview.level : level;
  const construction = useConstruction(id, built, level, until ?? null);
  const cafeHeight = useMemo(() => {
    if (id !== "cafe" || !built) return 0;
    return new Box3().setFromObject(getFacilityModel(id, shownLevel)).max.y * FACILITY_YARD_SCALE;
  }, [id, built, shownLevel]);
  const [completing, setCompleting] = useState(false);
  const completePressRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const previous = useRef({ built, level, until });
  const [completionEffect, setCompletionEffect] = useState(0);

  async function finishConstruction() {
    if (completing || !onComplete) return;
    setCompleting(true);
    try {
      await onComplete(id);
    } finally {
      setCompleting(false);
    }
  }

  useEffect(() => {
    const prev = previous.current;
    previous.current = { built, level, until };
    if (prev.until && !until && built && (!prev.built || level > prev.level)) {
      setCompletionEffect((value) => value + 1);
    }
  }, [built, level, until]);

  if (!previewing) {
    if (!unlocked && id !== "office") return null;
    if (id === "exchange" && view.officeLevel < 5 && !built && !constructing) return null;
    if (id === "goldPlant" && view.officeLevel < 5 && !built && !constructing) return null;
    if (id === "diamondPlant" && view.officeLevel < 6 && !built && !constructing) return null;
    if (id === "cafe" && !view.unlockedRegions.includes("diamondYard") && !view.unlockedRegions.includes("outer")) {
      return null;
    }
    if (isExtraWarehouseId(id) && !extraWarehouseOpen(id, view)) return null;
    if (isWorkplaceId(id) && !workplaceOpen(id, ownedBrandIds, view.unlockedRegions)) return null;
  }

  return (
    <group
      position={[lot.x, 0, lot.z]}
      onClick={(event) => {
        event.stopPropagation();
        if (draggedRef.current) return;
        onSelect(id);
      }}
    >
      <LotDrive
        x={lot.x}
        z={lot.z}
        unlocked={view.unlockedRegions}
        reach={id === "office" || id === "hangar" ? 3.7 : 3.15}
      />
      <FoundationPad w={lotPadSize(id).w} d={lotPadSize(id).d} />
      {!present && !previewing ? (
        <EmptyLot highlight={nextBuild === id || highlightLot === id} />
      ) : null}
      {id === "cafe" ? (
        <mesh position={[0, 0.72, 0.12]} rotation={[0, BUILDING_YAW, 0]}>
          <boxGeometry args={[2.55, 1.35, 2.35]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ) : null}
      {construction && !previewing && !worldUiHidden ? (
        <CanvasHtml position={[0, constructionHeight(id, level, built, construction.stage) + 0.1, 0]} center pointerEvents="none">
          {construction.ready ? (
            <button
              type="button"
              className="yk-build-complete"
              aria-label={`${BUILDING_META[id].name} ${constructing ? "건설 완료" : "업그레이드 완료"}`}
              disabled={completing}
              onPointerDown={(event) => {
                event.stopPropagation();
                completePressRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
              }}
              onPointerUp={(event) => {
                event.stopPropagation();
                const press = completePressRef.current;
                completePressRef.current = null;
                if (!press || press.id !== event.pointerId) return;
                if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 18) return;
                void finishConstruction();
              }}
              onPointerCancel={() => {
                completePressRef.current = null;
              }}
              onClick={(event) => {
                event.stopPropagation();
                if (event.detail === 0) void finishConstruction();
              }}
            >
              <span aria-hidden="true">✓</span>
              {completing ? "완료 중..." : constructing ? "건설 완료" : "업그레이드 완료"}
            </button>
          ) : (
            <div className="yk-build-timer">
              <strong>{buildRemainLabel(construction.remaining)}</strong>
              <div className="yk-build-stages" aria-hidden="true">
                {[1, 2, 3].map((stage) => (
                  <i
                    key={stage}
                    style={{
                      background: `linear-gradient(90deg, #e5a923 ${Math.round(
                        Math.min(1, Math.max(0, construction.progress * 3 - (stage - 1))) * 100,
                      )}%, #e5dcc8 0%)`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </CanvasHtml>
      ) : null}
      {id === "cafe" && built && cafeGiftOpen && !worldUiHidden ? (
        <CafeGiftMarker
          height={
            upgrading && construction && !previewing
              ? constructionHeight(id, level, built, construction.stage) + 0.1
              : cafeHeight + 0.1
          }
          ready={cafeGiftReady}
          countdown={cafeGiftCountdown}
          aboveConstruction={Boolean(upgrading && construction && !previewing)}
          onClaim={onClaimCafeGift}
        />
      ) : null}
      {(constructing || upgrading) && construction && !previewing ? (
        <ConstructionSite
          id={id}
          level={level}
          built={built}
          stage={construction.stage}
          ready={construction.ready}
        />
      ) : (
        <BuildingCompletionEffect id={id} level={level} active={completionEffect}>
          <group rotation={[0, BUILDING_YAW, 0]} scale={id === "office" ? 1 : FACILITY_YARD_SCALE}>
            {id === "office" ? <OfficeBuilding level={level} present={present} /> : null}
            {shown && id === "hangar" ? <HangarBuilding level={shownLevel} /> : null}
            {shown && id === "workshop" ? <WorkshopBuilding level={shownLevel} /> : null}
            {shown && isWarehouseId(id) ? (
              <WarehouseBuilding
                id={id}
                level={shownLevel}
                kind={warehouseMaterial(id)}
              />
            ) : null}
            {shown && id === "goldPlant" ? <PlantBuilding level={shownLevel} kind="gold" /> : null}
            {shown && id === "diamondPlant" ? <PlantBuilding level={shownLevel} kind="diamond" /> : null}
            {shown && id === "exchange" ? <ExchangeBuilding /> : null}
            {shown && id === "cafe" ? <CafeBuilding level={shownLevel} /> : null}
            {shown && id === "parking" ? <ParkingBuilding level={shownLevel} /> : null}
            {shown && isWorkplaceId(id) ? <WorkplaceBuilding id={id} level={shownLevel} /> : null}
          </group>
        </BuildingCompletionEffect>
      )}
    </group>
  );
}

export const YardCanvas = memo(function YardCanvas({
  yard,
  idleFill,
  truckAway = false,
  truckOpen = false,
  truckDeparting = false,
  onTruckDeparted,
  truckLoaded = false,
  truckMaterials,
  truckCue = "",
  truckReward = null,
  gravelFill = 0,
  steelFill = 0,
  cafeGiftOpen = false,
  cafeGiftReady = false,
  cafeGiftCountdown = "",
  onClaimCafeGift,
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
  onCompleteConstruction,
  onHarvest,
  harvestPops: harvestPopsProp,
  onHarvestPop,
}: {
  yard: YardView;
  idleFill: number;
  truckAway?: boolean;
  truckOpen?: boolean;
  truckDeparting?: boolean;
  onTruckDeparted?: () => void;
  truckLoaded?: boolean;
  truckMaterials?: TruckMaterials;
  truckCue?: string;
  truckReward?: { gold: number; diamonds: number } | null;
  gravelFill?: number;
  steelFill?: number;
  cafeGiftOpen?: boolean;
  cafeGiftReady?: boolean;
  cafeGiftCountdown?: string;
  onClaimCafeGift?: () => void;
  ownedBrandIds?: string[];
  harvest?: {
    ready?: boolean;
    dirt: { amount: number; cap: number; ready?: boolean };
    gravel: { amount: number; cap: number; ready?: boolean };
    steel: { amount: number; cap: number; ready?: boolean };
    gold: { amount: number; cap: number; ready?: boolean };
    diamond: { amount: number; cap: number; ready?: boolean };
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
  onCompleteConstruction?: (id: BuildingId) => Promise<boolean>;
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
  const dirtWorking = useRef(false);
  const gravelWorking = useRef(false);
  const steelWorking = useRef(false);
  const stationRefs = { dirt: dirtWorking, gravel: gravelWorking, steel: steelWorking };
  const places = placementsFor(yard.unlockedRegions);
  const walkers = useMemo(() => {
    const ids = ownedBrandIds.includes("yanmar") ? ownedBrandIds : ["yanmar", ...ownedBrandIds];
    return [...ids].sort((a, b) => (a === "yanmar" ? -1 : b === "yanmar" ? 1 : 0));
  }, [ownedBrandIds]);

  return (
    <CanvasOverlay>
      <Canvas
        shadows
        dpr={[2, 3]}
        gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
        camera={{ position: [0, 128, 68], fov: 50, near: 0.6, far: 980 }}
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
        />
      {BUILDING_IDS.map((id) => (
        <LotBuilding
          key={id}
          id={id}
          view={yard}
          nextBuild={nextBuild}
          highlightLot={highlightLot}
          cafeGiftOpen={id === "cafe" && cafeGiftOpen}
          cafeGiftReady={id === "cafe" && cafeGiftReady}
          cafeGiftCountdown={id === "cafe" ? cafeGiftCountdown : ""}
          onClaimCafeGift={id === "cafe" ? onClaimCafeGift : undefined}
          onSelect={onSelect}
          onComplete={onCompleteConstruction}
          worldUiHidden={worldUiHidden}
          draggedRef={draggedRef}
          ownedBrandIds={ownedBrandIds}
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
        {walkers.map((brandId, lane) => {
          const stationKind = (Object.keys(WORKSTATIONS) as WorkstationKind[]).find(
            (kind) =>
              WORKSTATIONS[kind].brandId === brandId &&
              places[kind].visible &&
              workstationUnlocked(kind, ownedBrandIds),
          );
          return (
          <WalkingCast
            key={brandId}
            stationKind={stationKind}
            stationWorkingRef={stationKind ? stationRefs[stationKind] : undefined}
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
          );
        })}
      </>
      <group
        position={[places.dirt.x, 0, places.dirt.z]}
        onClick={(event) => {
          event.stopPropagation();
          if (draggedRef.current) return;
          onSelect("collector");
        }}
      >
        <group rotation={[0, WORKSTATION_YAW, 0]} scale={0.01} visible={false}>
          <Workstation kind="dirt" fill={idleFill} attached={places.dirt.attached} workingRef={dirtWorking} />
        </group>
        {!worldUiHidden && harvest && onHarvest ? (
          <HarvestBadge
            amount={harvest.dirt.amount}
            cap={harvest.dirt.cap}
            label="흙"
            height={2.85}
            offsetX={0}
            offsetZ={0.9}
            kind="dirt"
            ready={harvest.dirt.ready ?? harvest.ready !== false}
            pops={harvestPops.filter((pop) => pop.kind === "dirt")}
            onHarvest={onHarvest}
            onHarvestPop={showHarvestPop}
          />
        ) : null}
      </group>
      {truckOpen ? (
        <CommissionOfficeYard
          away={truckAway}
          departing={truckDeparting}
          loaded={truckLoaded}
          materials={truckMaterials}
          onDeparted={onTruckDeparted}
          onSelect={() => onSelect("truck")}
          draggedRef={draggedRef}
        >
          {!worldUiHidden && truckCue ? (
            <CanvasHtml position={[-0.85, 2.65, -0.55]} center pointerEvents="none">
              <div className="yk-harvest-anchor">
                <TruckCueButton
                  label={truckCue}
                  away={truckAway}
                  reward={truckReward}
                  onSelect={() => onSelect("truck")}
                />
              </div>
            </CanvasHtml>
          ) : null}
        </CommissionOfficeYard>
      ) : null}
      {places.gravel.visible ? (
        <group
          position={[places.gravel.x, 0, places.gravel.z]}
          onClick={(event) => {
            event.stopPropagation();
            if (draggedRef.current) return;
            onSelect("gravel");
          }}
        >
          <group rotation={[0, WORKSTATION_YAW, 0]} scale={0.01} visible={false}>
            <Workstation kind="gravel" fill={gravelFill} attached={places.gravel.attached} workingRef={gravelWorking} />
          </group>
          {!worldUiHidden && !workstationUnlocked("gravel", ownedBrandIds) ? (
            <WorkstationLock kind="gravel" onSelect={onSelect} draggedRef={draggedRef} />
          ) : null}
          {!worldUiHidden && harvest && onHarvest ? (
            <HarvestBadge
              amount={harvest.gravel.amount}
              cap={harvest.gravel.cap}
              label="골재"
              height={3.85}
              offsetX={0}
              offsetZ={0}
              kind="gravel"
              ready={harvest.gravel.ready ?? harvest.ready !== false}
              pops={harvestPops.filter((pop) => pop.kind === "gravel")}
              onHarvest={onHarvest}
              onHarvestPop={showHarvestPop}
            />
          ) : null}
        </group>
      ) : null}
      {places.steel.visible ? (
        <group
          position={[places.steel.x, 0, places.steel.z]}
          onClick={(event) => {
            event.stopPropagation();
            if (draggedRef.current) return;
            onSelect("steel");
          }}
        >
          <group rotation={[0, WORKSTATION_YAW, 0]} scale={0.01} visible={false}>
            <Workstation kind="steel" fill={steelFill} attached={places.steel.attached} workingRef={steelWorking} />
          </group>
          {!worldUiHidden && !workstationUnlocked("steel", ownedBrandIds) ? (
            <WorkstationLock kind="steel" onSelect={onSelect} draggedRef={draggedRef} />
          ) : null}
          {!worldUiHidden && harvest && onHarvest ? (
            <HarvestBadge
              amount={harvest.steel.amount}
              cap={harvest.steel.cap}
              label="철근"
              height={3.35}
              offsetX={0}
              offsetZ={0}
              kind="steel"
              ready={harvest.steel.ready ?? harvest.ready !== false}
              pops={harvestPops.filter((pop) => pop.kind === "steel")}
              onHarvest={onHarvest}
              onHarvestPop={showHarvestPop}
            />
          ) : null}
        </group>
      ) : null}
      {yard.goldPlantBuilt ? (
        <group position={[LOTS.goldPlant.x, 0, LOTS.goldPlant.z]}>
          {!worldUiHidden && harvest && onHarvest ? (
            <HarvestBadge
              amount={harvest.gold.amount}
              cap={Math.max(1, harvest.gold.cap)}
              label="골드"
              height={4.4}
              offsetX={0}
              offsetZ={0}
              kind="gold"
              ready={harvest.gold.ready ?? harvest.ready !== false}
              pops={harvestPops.filter((pop) => pop.kind === "gold")}
              onHarvest={onHarvest}
              onHarvestPop={showHarvestPop}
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
              offsetZ={0}
              kind="diamond"
              ready={harvest.diamond.ready ?? harvest.ready !== false}
              pops={harvestPops.filter((pop) => pop.kind === "diamond")}
              onHarvest={onHarvest}
              onHarvestPop={showHarvestPop}
            />
          ) : null}
        </group>
      ) : null}
      {yard.unlockedRegions.includes("outer") || yard.unlockedRegions.includes("diamondYard") ? (
        <>
          <group
            position={[OUTER_DISPLAY.x, 0, OUTER_DISPLAY.z]}
            onClick={(event) => {
              event.stopPropagation();
              if (draggedRef.current) return;
              onSelect("hangar");
            }}
          >
            <mesh position={[0, 0.82, 0.18]}>
              <boxGeometry args={[3.15, 1.55, 2.15]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <group rotation={[0, BUILDING_YAW, 0]}>
              <HangarBuilding level={Math.max(2, yard.hangarLevel)} />
            </group>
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
