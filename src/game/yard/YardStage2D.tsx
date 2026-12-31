"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { BUILDING_META, type BuildingId } from "@/src/lib/balance";
import type { CollectKind } from "@/src/lib/materials";
import { PlayMachine } from "@/src/components/play/PlayMachine";
import { YARD_ZOOM } from "@/src/lib/layout";
import type { CameraCue, CameraLimits } from "./YardCamera";
import type { SelectTarget, YardView } from "./YardCanvas";

const YARD_ART = "v4";
const WORLD_W = 1.36;
const WORLD_H = 1.16;
const DRAG_THRESHOLD = 10;

const SPOTS: Record<string, { x: number; y: number }> = {
  office: { x: 28, y: 42 },
  warehouse: { x: 68, y: 58 },
  workshop: { x: 48, y: 28 },
  hangar: { x: 78, y: 46 },
  dirt: { x: 46, y: 62 },
  truck: { x: 60, y: 68 },
  gravel: { x: 62, y: 24 },
  steel: { x: 70, y: 38 },
  cafe: { x: 16, y: 50 },
  parking: { x: 22, y: 62 },
  excavator: { x: 42, y: 52 },
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function clampZoom(zoom: number) {
  return clamp(zoom, YARD_ZOOM.min, YARD_ZOOM.max);
}

function clampPan(pan: { x: number; y: number }, zoom: number, viewW: number, viewH: number) {
  const scaledW = viewW * WORLD_W * zoom;
  const scaledH = viewH * WORLD_H * zoom;
  const maxX = scaledW > viewW ? (scaledW - viewW) / 2 : (viewW - scaledW) / 2;
  const maxY = scaledH > viewH ? (scaledH - viewH) / 2 : (viewH - scaledH) / 2;
  return {
    x: clamp(pan.x, -maxX, maxX),
    y: clamp(pan.y, -maxY, maxY),
  };
}

function zoomFromCue(distanceFactor: number, limits: CameraLimits) {
  const span = Math.max(0.001, limits.maxDistance - limits.minDistance);
  const distance = limits.minDistance + span * clamp(distanceFactor, 0, 1);
  return clampZoom(YARD_ZOOM.default * (limits.defaultDistance / distance));
}

function Harvest({
  amount,
  cap,
  hidden,
  ready = true,
  onClick,
}: {
  amount: number;
  cap: number;
  hidden: boolean;
  ready?: boolean;
  onClick: () => void;
}) {
  const shown = Math.min(Math.max(0, Math.floor(amount)), Math.max(0, cap));
  if (hidden || !ready || shown <= 0) return null;
  return (
    <button type="button" className="yk-harvest-badge yk-harvest-2d" onClick={onClick}>
      <img src="/images/harvest.svg" alt="" width={18} height={18} />
      <span>
        {shown}/{cap}
      </span>
    </button>
  );
}

export function YardStage2D({
  yard,
  harvest,
  ownedBrandIds = ["yanmar"],
  upgradeReady,
  unlockableRegions,
  emphasizeRegion = null,
  worldUiHidden = false,
  cameraLimits,
  cameraCue,
  onSelect,
  onHarvest,
}: {
  yard: YardView;
  idleFill: number;
  truckFill?: number;
  gravelFill?: number;
  steelFill?: number;
  cafeGiftReady?: boolean;
  ownedBrandIds?: string[];
  harvest?: {
    ready?: boolean;
    dirt: { amount: number; cap: number; ready?: boolean };
    truck: { amount: number; cap: number };
    gravel: { amount: number; cap: number; ready?: boolean };
    steel: { amount: number; cap: number; ready?: boolean };
    cafe?: { amount: number; cap: number };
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
  const stageRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number>(YARD_ZOOM.default);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const zoomRef = useRef<number>(YARD_ZOOM.default);
  const panRef = useRef({ x: 0, y: 0 });
  const viewRef = useRef({ w: 1, h: 1 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);
  const pinch = useRef(0);
  const suppressClick = useRef(false);
  const cueActive = useRef(false);

  const applyCamera = useCallback((nextZoom: number, nextPan: { x: number; y: number }) => {
    const z = clampZoom(nextZoom);
    const p = clampPan(nextPan, z, viewRef.current.w, viewRef.current.h);
    zoomRef.current = z;
    panRef.current = p;
    setZoom(z);
    setPan(p);
  }, []);

  const measure = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    viewRef.current = { w: el.clientWidth || 1, h: el.clientHeight || 1 };
    applyCamera(zoomRef.current, panRef.current);
  }, [applyCamera]);

  useEffect(() => {
    measure();
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const zoomAt = (nextZoom: number, clientX: number, clientY: number) => {
      const rect = el.getBoundingClientRect();
      const cx = clientX - rect.left - rect.width / 2;
      const cy = clientY - rect.top - rect.height / 2;
      const z = zoomRef.current;
      const wx = (cx - panRef.current.x) / z;
      const wy = (cy - panRef.current.y) / z;
      const zoomed = clampZoom(nextZoom);
      applyCamera(zoomed, { x: cx - wx * zoomed, y: cy - wy * zoomed });
    };

    const onWheel = (event: WheelEvent) => {
      if (event.target instanceof Element && event.target.closest("[data-modal], .yk-play-menu")) return;
      if (cueActive.current) return;
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0016);
      zoomAt(zoomRef.current * factor, event.clientX, event.clientY);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [applyCamera]);

  useEffect(() => {
    if (cameraCue) {
      cueActive.current = true;
      applyCamera(zoomFromCue(cameraCue.distanceFactor, cameraLimits), panRef.current);
      return;
    }
    if (cueActive.current) {
      cueActive.current = false;
      applyCamera(YARD_ZOOM.default, { x: 0, y: 0 });
    }
  }, [applyCamera, cameraCue, cameraLimits]);

  function building(id: BuildingId, built: boolean) {
    const spot = SPOTS[id];
    return (
      <button
        key={id}
        type="button"
        className={`yk-yard-building${built ? "" : " is-empty"}`}
        style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
        onClick={() => onSelect(id)}
      >
        <img src={`/images/play/${id === "parking" ? "warehouse" : id}.webp?v=${YARD_ART}`} alt="" />
        <span>{built ? BUILDING_META[id].name : "빈 기초"}</span>
        {upgradeReady?.[id] && !worldUiHidden ? (
          <i className="yk-upgrade-mark" aria-hidden>
            <b>^</b>
            <b>^</b>
          </i>
        ) : null}
      </button>
    );
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (cueActive.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) {
      suppressClick.current = false;
      drag.current = {
        x: event.clientX,
        y: event.clientY,
        panX: panRef.current.x,
        panY: panRef.current.y,
        moved: false,
      };
    }
    if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      pinch.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      drag.current = null;
      suppressClick.current = true;
      setDragging(true);
    }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (cueActive.current) return;
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinch.current > 0 && dist > 0) {
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const rect = event.currentTarget.getBoundingClientRect();
        const cx = midX - rect.left - rect.width / 2;
        const cy = midY - rect.top - rect.height / 2;
        const z = zoomRef.current;
        const wx = (cx - panRef.current.x) / z;
        const wy = (cy - panRef.current.y) / z;
        const zoomed = clampZoom(z * (dist / pinch.current));
        applyCamera(zoomed, { x: cx - wx * zoomed, y: cy - wy * zoomed });
      }
      pinch.current = dist;
      suppressClick.current = true;
      return;
    }

    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    if (!drag.current.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    drag.current.moved = true;
    suppressClick.current = true;
    setDragging(true);
    applyCamera(zoomRef.current, {
      x: drag.current.panX + dx,
      y: drag.current.panY + dy,
    });
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = 0;
    if (pointers.current.size === 0) {
      drag.current = null;
      setDragging(false);
    }
  }

  return (
    <div
      ref={stageRef}
      className={`yk-yard-2d${emphasizeRegion || unlockableRegions.length ? " is-unlock" : ""}${dragging ? " is-dragging" : ""}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClickCapture={(event) => {
        if (!suppressClick.current) return;
        event.preventDefault();
        event.stopPropagation();
        suppressClick.current = false;
      }}
    >
      <div
        className="yk-yard-2d-world"
        style={{
          transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${zoom})`,
        }}
      >
        <img className="yk-yard-2d-map" src={`/images/play/yard.webp?v=${YARD_ART}`} alt="" />
        {building("office", yard.officeBuilt)}
        {building("warehouse", yard.warehouseBuilt)}
        {building("parking", true)}
        {yard.unlockedRegions.includes("workshop") ? building("workshop", yard.workshopBuilt) : null}
        {yard.unlockedRegions.includes("hangar") ? building("hangar", yard.hangarBuilt) : null}
        <button type="button" className="yk-yard-unit is-patrol" style={{ left: "42%", top: "52%" }} onClick={() => onSelect("excavator")}>
          <PlayMachine brandId="yanmar" size={92} driving working />
        </button>
        {ownedBrandIds
          .filter((id) => id !== "yanmar")
          .map((id, index) => (
            <button
              key={id}
              type="button"
              className="yk-yard-unit is-roll"
              style={{ left: `${58 + (index % 3) * 10}%`, top: `${40 + Math.floor(index / 3) * 8}%` }}
              onClick={() => onSelect(`brand:${id}`)}
            >
              <PlayMachine brandId={id} size={72} driving working />
            </button>
          ))}
        <div className="yk-yard-pile" style={{ left: "46%", top: "64%" }}>
          <Harvest amount={harvest?.dirt.amount ?? 0} cap={harvest?.dirt.cap ?? 1} hidden={worldUiHidden} ready={harvest?.dirt.ready ?? harvest?.ready !== false} onClick={() => onHarvest?.("dirt")} />
        </div>
        <div className="yk-yard-pile" style={{ left: "62%", top: "70%" }}>
          <PlayMachine brandId="truck" size={78} />
          <button type="button" className="yk-yard-unit" onClick={() => onSelect("truck")}>
            주문
          </button>
        </div>
        {yard.unlockedRegions.includes("workshop") ? (
          <div className="yk-yard-pile" style={{ left: "64%", top: "22%" }}>
            <Harvest amount={harvest?.gravel.amount ?? 0} cap={harvest?.gravel.cap ?? 1} hidden={worldUiHidden} ready={harvest?.gravel.ready ?? harvest?.ready !== false} onClick={() => onHarvest?.("gravel")} />
          </div>
        ) : null}
        {yard.unlockedRegions.includes("hangar") ? (
          <div className="yk-yard-pile" style={{ left: "72%", top: "36%" }}>
            <Harvest amount={harvest?.steel.amount ?? 0} cap={harvest?.steel.cap ?? 1} hidden={worldUiHidden} ready={harvest?.steel.ready ?? harvest?.ready !== false} onClick={() => onHarvest?.("steel")} />
          </div>
        ) : null}
        {yard.unlockedRegions.includes("outer") || yard.unlockedRegions.includes("diamondYard") ? (
          <button
            type="button"
            className="yk-yard-unit"
            style={{ left: "18%", top: "48%" }}
            onClick={() => onSelect("cafe")}
          >
            YK갤러리 Cafe
          </button>
        ) : null}
      </div>
    </div>
  );
}
