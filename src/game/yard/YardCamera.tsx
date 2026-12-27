"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import { YARD_MONTH_WORLD, yardMonthBounds } from "../look/yardSeason";

/** 정면 시점. 작업장 사각형이 화면에서 마름모가 아니라 정사각형으로 보이게 한다. */
const ISO = new Vector3(0, 1.72, 0.92).normalize();
/** 화면 1px당 시점 이동. 거리와 곱해 확대 상태에서도 같은 손맛을 유지한다. */
const PAN_PER_PIXEL = 0.00058;

/** 시점 중심이 그림 가장자리에 너무 붙으면 화면 끝이 배경 밖으로 나간다. */
function panInset(distance: number, aspect: number) {
  const vHalf = Math.tan((50 * Math.PI) / 360);
  const hHalf = Math.tan(Math.atan(vHalf) * Math.max(aspect, 0.28));
  return distance * Math.max(hHalf, vHalf) * 0.98;
}

/** 가장 멀리 당겨도 배경 그림 가장자리가 화면 밖으로 잘리지 않게 한다. */
function paintMaxDistance(aspect: number) {
  const map = yardMonthBounds();
  const half = Math.min(map.maxX - map.minX, map.maxZ - map.minZ) * 0.78;
  return half / Math.max(0.2, panInset(1, aspect));
}

/** 월별 배경은 4096px 한 장이다. 이보다 키우면 선명도가 깨진다. */
const MONTH_TEXELS = 4096;
/** 이 카메라에서 거리 1당 땅에 보이는 세로 길이. fov 50, ISO(0, 1.72, 0.92) 기준. */
const GROUND_HEIGHT_PER_DISTANCE = 159.81 / 141.25;

/** 배경이 원본보다 커지지 않는 가장 가까운 거리. */
function paintMinDistance(bufferHeight: number, fov: number) {
  const span = YARD_MONTH_WORLD.span;
  const heightPerDistance =
    GROUND_HEIGHT_PER_DISTANCE * (Math.tan((fov * Math.PI) / 360) / Math.tan((50 * Math.PI) / 360));
  const minWorldHeight = (Math.max(bufferHeight, 1) / 1.02) * (span / MONTH_TEXELS);
  return minWorldHeight / Math.max(heightPerDistance, 0.2);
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
  const { camera, gl, size } = useThree();
  const target = useRef(new Vector3(0, 0, 0.4));
  const desired = useRef(new Vector3(0, 0, 0.4));
  const span = Math.max(limits.pan.maxX - limits.pan.minX, limits.pan.maxZ - limits.pan.minZ);
  const aspect = size.width / Math.max(size.height, 1);
  const vHalf = ((("fov" in camera ? camera.fov : 50) as number) * Math.PI) / 360;
  const hHalf = Math.atan(Math.tan(vHalf) * Math.max(aspect, 0.28));
  const fitDistance = (span * 0.5) / Math.max(Math.tan(hHalf), 0.08);
  const fov = ("fov" in camera ? camera.fov : 50) as number;
  const sharpDistance = paintMinDistance(gl.domElement.height, fov);
  const nearDistance = Math.max(limits.minDistance, sharpDistance);
  const framedDistance = Math.min(
    limits.maxDistance,
    paintMaxDistance(aspect),
    Math.max(nearDistance, limits.defaultDistance, fitDistance),
  );
  const distance = useRef(framedDistance);
  const desiredDist = useRef(framedDistance);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef(0);
  const lastCue = useRef(0);
  const cinematic = useRef(false);

  useEffect(() => {
    if (!cue || cue.token === lastCue.current) {
      if (!cue) {
        cinematic.current = false;
        desiredDist.current = framedDistance;
      }
      return;
    }
    lastCue.current = cue.token;
    cinematic.current = true;
    desired.current.set(cue.lookAt[0], 0, cue.lookAt[1]);
    const span = limits.maxDistance - limits.minDistance;
    desiredDist.current = Math.min(
      limits.maxDistance,
      paintMaxDistance(aspect),
      limits.minDistance + span * Math.min(1, Math.max(0, cue.distanceFactor)),
    );
  }, [aspect, cue, framedDistance, limits.defaultDistance, limits.maxDistance, limits.minDistance]);

  useEffect(() => {
    if (cue) {
      desired.current.set(cue.lookAt[0], 0, cue.lookAt[1]);
      const span = limits.maxDistance - limits.minDistance;
      desiredDist.current = Math.min(
        limits.maxDistance,
        paintMaxDistance(aspect),
        limits.minDistance + span * Math.min(1, Math.max(0, cue.distanceFactor)),
      );
    }
  }, [aspect, cue?.lookAt, cue?.distanceFactor, cue, limits.maxDistance, limits.minDistance]);

  useEffect(() => {
    const el = gl.domElement;
    const clampTarget = () => {
      if (cinematic.current && cue?.freePan) return;
      const map = yardMonthBounds();
      const inset = panInset(desiredDist.current, size.width / Math.max(size.height, 1));
      const minX = Math.min(map.minX + inset, (map.minX + map.maxX) / 2);
      const maxX = Math.max(map.maxX - inset, (map.minX + map.maxX) / 2);
      const minZ = Math.min(map.minZ + inset, (map.minZ + map.maxZ) / 2);
      const maxZ = Math.max(map.maxZ - inset, (map.minZ + map.maxZ) / 2);
      desired.current.x = Math.min(maxX, Math.max(minX, desired.current.x));
      desired.current.z = Math.min(maxZ, Math.max(minZ, desired.current.z));
    };

    const onWheel = (event: WheelEvent) => {
      if (cinematic.current) return;
      event.preventDefault();
      desiredDist.current = Math.min(
        limits.maxDistance,
        paintMaxDistance(size.width / Math.max(size.height, 1)),
        Math.max(
          limits.minDistance,
          paintMinDistance(gl.domElement.height, ("fov" in camera ? camera.fov : 50) as number),
          desiredDist.current + event.deltaY * 0.018,
        ),
      );
      clampTarget();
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
            paintMaxDistance(size.width / Math.max(size.height, 1)),
            Math.max(
              limits.minDistance,
              paintMinDistance(gl.domElement.height, ("fov" in camera ? camera.fov : 50) as number),
              desiredDist.current * (pinch.current / dist),
            ),
          );
        }
        pinch.current = dist;
        draggedRef.current = true;
        clampTarget();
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
  }, [camera, gl, limits, draggedRef, cue?.freePan, cue, size.height, size.width]);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-16 * dt);
    if (!cinematic.current) {
      const floor = Math.max(
        limits.minDistance,
        paintMinDistance(gl.domElement.height, ("fov" in camera ? camera.fov : 50) as number),
      );
      desiredDist.current = Math.min(
        limits.maxDistance,
        paintMaxDistance(size.width / Math.max(size.height, 1)),
        Math.max(floor, desiredDist.current),
      );
    }
    if (!(cinematic.current && cue?.freePan)) {
      const map = yardMonthBounds();
      const inset = panInset(desiredDist.current, size.width / Math.max(size.height, 1));
      const minX = Math.min(map.minX + inset, (map.minX + map.maxX) / 2);
      const maxX = Math.max(map.maxX - inset, (map.minX + map.maxX) / 2);
      const minZ = Math.min(map.minZ + inset, (map.minZ + map.maxZ) / 2);
      const maxZ = Math.max(map.maxZ - inset, (map.minZ + map.maxZ) / 2);
      desired.current.x = Math.min(maxX, Math.max(minX, desired.current.x));
      desired.current.z = Math.min(maxZ, Math.max(minZ, desired.current.z));
    }
    target.current.lerp(desired.current, k);
    distance.current += (desiredDist.current - distance.current) * k;
    camera.position.copy(target.current).addScaledVector(ISO, distance.current);
    camera.lookAt(target.current.x, 0.4, target.current.z);
  });

  return null;
}
