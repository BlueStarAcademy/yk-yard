"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useTexture } from "@react-three/drei";
import {
  BoxGeometry,
  CanvasTexture,
  DoubleSide,
  LinearFilter,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type InstancedMesh,
} from "three";
import {
  ACTIVE_REGION_IDS,
  REGION_META,
  regionIsOpen,
  type RegionId,
} from "@/src/lib/layout";

const TITLE_SRC = "/images/brand/yk-excavator-mark.webp";
const JOIN_GAP = 0.5;
const PANEL_W = 2.35;
const PANEL_H = 1.72;
const PANEL_Y = 1.02;
const SKIP = () => null;
const DUMMY = new Object3D();
const UP = new Vector3(0, 1, 0);
const RIGHT = new Vector3();
const NORMAL = new Vector3();
const BASIS = new Matrix4();
const QUAT = new Quaternion();

function faceQuaternion(outX: number, outZ: number, flip = false) {
  NORMAL.set(flip ? -outX : outX, 0, flip ? -outZ : outZ);
  RIGHT.crossVectors(UP, NORMAL).normalize();
  BASIS.makeBasis(RIGHT, UP, NORMAL);
  return QUAT.setFromRotationMatrix(BASIS);
}

type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };
type FenceRun = {
  x: number;
  z: number;
  length: number;
  rot: number;
  outX: number;
  outZ: number;
};

function expand(bounds: Rect): Rect {
  const pad = JOIN_GAP / 2;
  return {
    minX: bounds.minX - pad,
    maxX: bounds.maxX + pad,
    minZ: bounds.minZ - pad,
    maxZ: bounds.maxZ + pad,
  };
}

function inside(x: number, z: number, rects: Rect[]) {
  return rects.some((rect) => x >= rect.minX && x <= rect.maxX && z >= rect.minZ && z <= rect.maxZ);
}

function uniqueSorted(values: number[]) {
  return [...new Set(values.map((value) => Math.round(value * 1000) / 1000))].sort((a, b) => a - b);
}

function mergeRuns(runs: FenceRun[]) {
  const groups = new Map<string, FenceRun[]>();
  for (const run of runs) {
    const key = `${run.outX}:${run.outZ}:${run.outX !== 0 ? run.x.toFixed(3) : run.z.toFixed(3)}`;
    const list = groups.get(key) ?? [];
    list.push(run);
    groups.set(key, list);
  }
  const merged: FenceRun[] = [];
  for (const list of groups.values()) {
    const horizontal = list[0].outZ !== 0;
    list.sort((a, b) => (horizontal ? a.x - b.x : a.z - b.z));
    let current = { ...list[0] };
    for (let i = 1; i < list.length; i += 1) {
      const next = list[i];
      const currentEnd = horizontal ? current.x + current.length : current.z + current.length;
      const nextStart = horizontal ? next.x : next.z;
      if (Math.abs(nextStart - currentEnd) < 0.02) current.length += next.length;
      else {
        merged.push(current);
        current = { ...next };
      }
    }
    merged.push(current);
  }
  return merged;
}

function fitToLand(runs: FenceRun[]) {
  const inset = JOIN_GAP / 2;
  return runs
    .map((run) =>
      run.outZ !== 0
        ? { ...run, x: run.x + inset, length: run.length - JOIN_GAP }
        : { ...run, z: run.z + inset, length: run.length - JOIN_GAP },
    )
    .filter((run) => run.length > 0.4);
}

/** 열린 구역의 바깥 윤곽만 잇는다. 맞닿은 내부 경계는 막지 않는다. */
export function yardOuterFence(unlockedRegions: readonly string[]): FenceRun[] {
  const openIds = ACTIVE_REGION_IDS.filter((id) => regionIsOpen(unlockedRegions, id as RegionId));
  const rects = openIds.map((id) => expand(REGION_META[id].bounds));
  if (rects.length === 0) return [];
  const xs = uniqueSorted(rects.flatMap((rect) => [rect.minX, rect.maxX]));
  const zs = uniqueSorted(rects.flatMap((rect) => [rect.minZ, rect.maxZ]));
  const raw: FenceRun[] = [];
  const inset = JOIN_GAP / 2;

  for (let ix = 0; ix < xs.length - 1; ix += 1) {
    for (let iz = 0; iz < zs.length - 1; iz += 1) {
      const x0 = xs[ix];
      const x1 = xs[ix + 1];
      const z0 = zs[iz];
      const z1 = zs[iz + 1];
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      if (!inside(cx, cz, rects)) continue;
      const width = x1 - x0;
      const depth = z1 - z0;
      if (!inside(cx, z0 - 0.01, rects)) {
        raw.push({ x: x0, z: z0 + inset, length: width, rot: Math.PI, outX: 0, outZ: -1 });
      }
      if (!inside(cx, z1 + 0.01, rects)) {
        raw.push({ x: x0, z: z1 - inset, length: width, rot: 0, outX: 0, outZ: 1 });
      }
      if (!inside(x0 - 0.01, cz, rects)) {
        raw.push({ x: x0 + inset, z: z0, length: depth, rot: -Math.PI / 2, outX: -1, outZ: 0 });
      }
      if (!inside(x1 + 0.01, cz, rects)) {
        raw.push({ x: x1 - inset, z: z0, length: depth, rot: Math.PI / 2, outX: 1, outZ: 0 });
      }
    }
  }
  return fitToLand(mergeRuns(raw));
}

function paintBanner(image: CanvasImageSource & { width: number; height: number }) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#1a4f9c";
  ctx.fillRect(0, 0, 1024, 320);
  ctx.fillStyle = "#143e7c";
  ctx.fillRect(0, 0, 1024, 22);
  ctx.fillRect(0, 298, 1024, 22);
  ctx.fillStyle = "#f7f9fc";
  ctx.fillRect(28, 40, 968, 240);
  const width = 860;
  const height = width * (image.height / Math.max(1, image.width));
  ctx.drawImage(image, (1024 - width) / 2, 40 + (240 - height) / 2, width, height);
  for (const x of [0, 988]) {
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "#f8fafc" : "#1d4ed8";
      ctx.beginPath();
      ctx.moveTo(x, i * 40);
      ctx.lineTo(x + 36, i * 40);
      ctx.lineTo(x + 18, i * 40 + 40);
      ctx.lineTo(x - 18, i * 40 + 40);
      ctx.closePath();
      ctx.fill();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function paintPost() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = (y / 16) % 2 === 0 ? "#f8fafc" : "#1d4ed8";
    ctx.fillRect(0, y, 64, 16);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function panelsFor(runs: FenceRun[]) {
  const panels: { x: number; z: number; rot: number; width: number; outX: number; outZ: number }[] = [];
  const posts: { x: number; z: number }[] = [];
  for (const run of runs) {
    const count = Math.max(1, Math.round(run.length / PANEL_W));
    const width = run.length / count;
    for (let i = 0; i < count; i += 1) {
      const along = (i + 0.5) * width;
      panels.push({
        x: run.outZ !== 0 ? run.x + along : run.x,
        z: run.outX !== 0 ? run.z + along : run.z,
        rot: run.rot,
        width,
        outX: run.outX,
        outZ: run.outZ,
      });
      posts.push({
        x: run.outZ !== 0 ? run.x + i * width : run.x,
        z: run.outX !== 0 ? run.z + i * width : run.z,
      });
    }
    posts.push({
      x: run.outZ !== 0 ? run.x + run.length : run.x,
      z: run.outX !== 0 ? run.z + run.length : run.z,
    });
  }
  const uniquePosts = new Map<string, { x: number; z: number }>();
  for (const post of posts) uniquePosts.set(`${post.x.toFixed(2)}:${post.z.toFixed(2)}`, post);
  return { panels, posts: [...uniquePosts.values()] };
}

const PANEL_GEO = new BoxGeometry(PANEL_W - 0.08, PANEL_H, 0.05);
const LOGO_GEO = new PlaneGeometry(PANEL_W - 0.1, PANEL_H - 0.04);
const RAIL_GEO = new BoxGeometry(PANEL_W, 0.06, 0.08);
const POST_GEO = new BoxGeometry(0.14, 1.92, 0.14);
const FOOT_GEO = new BoxGeometry(0.28, 0.12, 0.28);
const PANEL_MAT = new MeshStandardMaterial({ color: "#1a4f9c", roughness: 0.62, metalness: 0.04 });
const RAIL_MAT = new MeshStandardMaterial({ color: "#e8eef6", roughness: 0.45, metalness: 0.08 });
const FOOT_MAT = new MeshStandardMaterial({ color: "#3f9a45", roughness: 0.7 });

export function YardFence({ unlockedRegions }: { unlockedRegions: string[] }) {
  const runs = useMemo(() => yardOuterFence(unlockedRegions), [unlockedRegions]);
  const placed = useMemo(() => panelsFor(runs), [runs]);
  const mark = useTexture(TITLE_SRC);
  const banner = useMemo(() => {
    const image = mark.image as (CanvasImageSource & { width: number; height: number }) | undefined;
    return image ? paintBanner(image) : null;
  }, [mark]);
  const postMap = useMemo(() => paintPost(), []);
  const logoMat = useMemo(
    () => (banner ? new MeshBasicMaterial({ map: banner, toneMapped: false, side: DoubleSide }) : null),
    [banner],
  );
  const postMat = useMemo(
    () => (postMap ? new MeshStandardMaterial({ map: postMap, roughness: 0.48, metalness: 0.06 }) : null),
    [postMap],
  );
  const panels = useRef<InstancedMesh>(null);
  const logos = useRef<InstancedMesh>(null);
  const backs = useRef<InstancedMesh>(null);
  const posts = useRef<InstancedMesh>(null);
  const feet = useRef<InstancedMesh>(null);
  const rails = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    placed.panels.forEach((panel, index) => {
      const scaleX = panel.width / PANEL_W;
      DUMMY.quaternion.copy(faceQuaternion(panel.outX, panel.outZ));
      DUMMY.scale.set(scaleX, 1, 1);
      DUMMY.position.set(panel.x, PANEL_Y, panel.z);
      DUMMY.updateMatrix();
      panels.current?.setMatrixAt(index, DUMMY.matrix);

      DUMMY.position.set(panel.x + panel.outX * 0.04, PANEL_Y, panel.z + panel.outZ * 0.04);
      DUMMY.updateMatrix();
      logos.current?.setMatrixAt(index, DUMMY.matrix);

      DUMMY.quaternion.copy(faceQuaternion(panel.outX, panel.outZ, true));
      DUMMY.position.set(panel.x - panel.outX * 0.04, PANEL_Y, panel.z - panel.outZ * 0.04);
      DUMMY.updateMatrix();
      backs.current?.setMatrixAt(index, DUMMY.matrix);

      DUMMY.quaternion.copy(faceQuaternion(panel.outX, panel.outZ));
      DUMMY.position.set(panel.x, PANEL_Y + PANEL_H / 2 + 0.04, panel.z);
      DUMMY.updateMatrix();
      rails.current?.setMatrixAt(index, DUMMY.matrix);
    });
    placed.posts.forEach((post, index) => {
      DUMMY.position.set(post.x, 1.02, post.z);
      DUMMY.quaternion.identity();
      DUMMY.scale.set(1, 1, 1);
      DUMMY.updateMatrix();
      posts.current?.setMatrixAt(index, DUMMY.matrix);
      DUMMY.position.set(post.x, 0.07, post.z);
      DUMMY.updateMatrix();
      feet.current?.setMatrixAt(index, DUMMY.matrix);
    });
    for (const mesh of [panels.current, logos.current, backs.current, posts.current, feet.current, rails.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [placed]);

  useLayoutEffect(
    () => () => {
      banner?.dispose();
      postMap?.dispose();
      logoMat?.dispose();
      postMat?.dispose();
    },
    [banner, logoMat, postMap, postMat],
  );

  if (!logoMat || !postMat || placed.panels.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={panels}
        args={[PANEL_GEO, PANEL_MAT, placed.panels.length]}
        castShadow
        receiveShadow
        raycast={SKIP}
      />
      <instancedMesh ref={logos} args={[LOGO_GEO, logoMat, placed.panels.length]} raycast={SKIP} />
      <instancedMesh ref={backs} args={[LOGO_GEO, logoMat, placed.panels.length]} raycast={SKIP} />
      <instancedMesh ref={rails} args={[RAIL_GEO, RAIL_MAT, placed.panels.length]} castShadow raycast={SKIP} />
      <instancedMesh ref={posts} args={[POST_GEO, postMat, placed.posts.length]} castShadow raycast={SKIP} />
      <instancedMesh ref={feet} args={[FOOT_GEO, FOOT_MAT, placed.posts.length]} receiveShadow raycast={SKIP} />
    </group>
  );
}

useTexture.preload(TITLE_SRC);
