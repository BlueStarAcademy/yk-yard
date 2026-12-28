"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { BuildingId } from "@/src/lib/balance";
import { getOfficeModel, OFFICE_PAD, OFFICE_YARD_SCALE } from "./officeModel";

export type YardBuildingPreview = { id: BuildingId; level: number } | null;

let previewState: YardBuildingPreview = null;
const listeners = new Set<() => void>();

export function setBuildingYardPreview(id: BuildingId, level: number | null) {
  previewState = level === null ? null : { id, level };
  listeners.forEach((listener) => listener());
}

export function setOfficeYardPreview(level: number | null) {
  setBuildingYardPreview("office", level);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useBuildingYardPreview() {
  return useSyncExternalStore(subscribe, () => previewState, () => null);
}

export function useOfficeYardPreview() {
  const preview = useBuildingYardPreview();
  return preview?.id === "office" ? preview.level : null;
}

export function OfficeModel({ level }: { level: number }) {
  const model = useMemo(() => getOfficeModel(level).clone(true), [level]);
  return <primitive object={model} dispose={null} />;
}

export function OfficeBuilding({ level, present = true }: { level: number; present?: boolean }) {
  const preview = useOfficeYardPreview();
  if (!present && preview === null) return null;
  return (
    <group scale={OFFICE_YARD_SCALE}>
      <mesh position={[0, 3.0, 0]}>
        <boxGeometry args={[OFFICE_PAD.w + 0.1, 6.0, OFFICE_PAD.d + 0.1]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <OfficeModel level={preview ?? level} />
    </group>
  );
}
