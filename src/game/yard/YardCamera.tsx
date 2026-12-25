"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";

const ISO = new Vector3(1, 1.18, 1).normalize();
/** 화면 1px당 시점 이동. 거리와 곱해 확대 상태에서도 같은 손맛을 유지한다. */
const PAN_PER_PIXEL = 0.00058;

/** 연출 거리는 전체 맵 최대치가 아니라 플레이 기본 거리를 기준으로 잡는다. */
function cueDistance(limits: CameraLimits, factor: number) {
  const clamped = Math.min(1, Math.max(0, factor));
  const close = Math.max(limits.minDistance, limits.defaultDistance * 0.58);
  const far = Math.min(limits.maxDistance, limits.defaultDistance * 1.32);
  return close + (far - close) * clamped;
}

export type CameraLimits = {
  minDistance: number;
  maxDistance: number;
  defaultDistance: number;
  pan: { minX: number; maxX: number; minZ: number; maxZ: number };
};

/** 구역 해금 시네마틱. distanceFactor 1=멀리, 0=가까이. */
export type CameraCue = {
  token: number;
  lookAt: [number, number];
  distanceFactor: number;
  /** true면 플레이어 pan clamp를 잠시 넓힌다 */
  freePan?: boolean;
};

export function YardCamera({
  limits,
  cue,
  draggedRef,
}: {
  limits: CameraLimits;
  cue: CameraCue | null;
  draggedRef: MutableRefObject<boolean>;
}) {
  const { camera, gl } = useThree();
  const target = useRef(new Vector3(0, 0, 0.4));
  const desired = useRef(new Vector3(0, 0, 0.4));
  const distance = useRef(limits.defaultDistance);
  const desiredDist = useRef(limits.defaultDistance);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef(0);
  const lastCue = useRef(0);
  const cinematic = useRef(false);

  useEffect(() => {
    if (!cue || cue.token === lastCue.current) {
      if (!cue) {
        cinematic.current = false;
        desiredDist.current = Math.min(
          limits.maxDistance,
          Math.max(limits.minDistance, limits.defaultDistance),
        );
      }
      return;
    }
    lastCue.current = cue.token;
    cinematic.current = true;
    desired.current.set(cue.lookAt[0], 0, cue.lookAt[1]);
    desiredDist.current = cueDistance(limits, cue.distanceFactor);
  }, [cue, limits.defaultDistance, limits.maxDistance, limits.minDistance]);

  useEffect(() => {
    if (cue) {
      desired.current.set(cue.lookAt[0], 0, cue.lookAt[1]);
      desiredDist.current = cueDistance(limits, cue.distanceFactor);
    }
  }, [cue?.lookAt, cue?.distanceFactor, cue, limits.defaultDistance, limits.maxDistance, limits.minDistance]);

  useEffect(() => {
    const el = gl.domElement;
    const clampTarget = () => {
      if (cinematic.current && cue?.freePan) return;
      desired.current.x = Math.min(limits.pan.maxX, Math.max(limits.pan.minX, desired.current.x));
      desired.current.z = Math.min(limits.pan.maxZ, Math.max(limits.pan.minZ, desired.current.z));
    };

    const onWheel = (event: WheelEvent) => {
      if (cinematic.current) return;
      event.preventDefault();
      desiredDist.current = Math.min(
        limits.maxDistance,
        Math.max(limits.minDistance, desiredDist.current + event.deltaY * 0.018),
      );
    };

    const onDown = (event: PointerEvent) => {
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        // 캡처가 거절돼도 시점 이동은 이어간다.
      }
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      draggedRef.current = false;
      if (pointers.current.size === 2) {
        const pts = [...pointers.current.values()];
        pinch.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    };

    const onMove = (event: PointerEvent) => {
      if (cinematic.current) return;
      const prev = pointers.current.get(event.pointerId);
      if (!prev) return;
      const dx = event.clientX - prev.x;
      const dy = event.clientY - prev.y;
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.current.size === 2) {
        const pts = [...pointers.current.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinch.current > 0) {
          desiredDist.current = Math.min(
            limits.maxDistance,
            Math.max(limits.minDistance, desiredDist.current * (pinch.current / dist)),
          );
        }
        pinch.current = dist;
        draggedRef.current = true;
        return;
      }
      if (Math.hypot(dx, dy) > 14) draggedRef.current = true;
      const panScale = desiredDist.current * PAN_PER_PIXEL;
      desired.current.x -= dx * panScale;
      desired.current.z -= dy * panScale;
      clampTarget();
    };

    const onUp = (event: PointerEvent) => {
      pointers.current.delete(event.pointerId);
      pinch.current = 0;
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, [gl, limits, draggedRef, cue?.freePan, cue]);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-16 * dt);
    target.current.lerp(desired.current, k);
    distance.current += (desiredDist.current - distance.current) * k;
    camera.position.copy(target.current).addScaledVector(ISO, distance.current);
    camera.lookAt(target.current.x, 0.4, target.current.z);
  });

  return null;
}
