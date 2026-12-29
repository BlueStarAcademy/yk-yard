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
import { YARD_SITE_FENCE, YARD_SITE_WORLD } from "../look/yardSite";

const TITLE_SRC = "/images/brand/yk-excavator-mark.webp";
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

type FenceRun = {
  x: number;
  z: number;
  length: number;
  rot: number;
  outX: number;
  outZ: number;
};

function pushPoint(pts: { x: number; z: number }[], x: number, z: number) {
  const last = pts[pts.length - 1];
  if (last && Math.hypot(last.x - x, last.z - z) < 0.04) return;
  pts.push({ x, z });
}

function siteOutline(): { x: number; z: number }[] {
  const inset = YARD_SITE_FENCE.inset;
  const radius = YARD_SITE_FENCE.radius;
  const minX = YARD_SITE_WORLD.minX + inset;
  const maxX = YARD_SITE_WORLD.maxX - inset;
  const minZ = YARD_SITE_WORLD.minZ + inset;
  const maxZ = YARD_SITE_WORLD.maxZ - inset;
  const pts: { x: number; z: number }[] = [];
  const arc = (cx: number, cz: number, a0: number, a1: number) => {
    const steps = Math.max(3, Math.ceil((Math.abs(a1 - a0) * radius) / 0.85));
    for (let i = 0; i <= steps; i += 1) {
      const a = a0 + ((a1 - a0) * i) / steps;
      pushPoint(pts, cx + Math.cos(a) * radius, cz + Math.sin(a) * radius);
    }
  };
  pushPoint(pts, minX + radius, minZ);
  pushPoint(pts, maxX - radius, minZ);
  arc(maxX - radius, minZ + radius, -Math.PI / 2, 0);
  pushPoint(pts, maxX, maxZ - radius);
  arc(maxX - radius, maxZ - radius, 0, Math.PI / 2);
  pushPoint(pts, minX + radius, maxZ);
  arc(minX + radius, maxZ - radius, Math.PI / 2, Math.PI);
  pushPoint(pts, minX, minZ + radius);
  arc(minX + radius, minZ + radius, Math.PI, (Math.PI * 3) / 2);
  return pts;
}

/** 공사현장 맵의 흙 마당 윤곽을 따라 휀스를 친다. */
export function yardOuterFence(_unlockedRegions: readonly string[] = []): FenceRun[] {
  const pts = siteOutline();
  const runs: FenceRun[] = [];
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    if (length < 0.18) continue;
    runs.push({
      x: a.x,
      z: a.z,
      length,
      rot: Math.atan2(dx, dz),
      outX: dz / length,
      outZ: -dx / length,
    });
  }
  return runs;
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
      const ux = -run.outZ;
      const uz = run.outX;
      panels.push({
        x: run.x + ux * along,
        z: run.z + uz * along,
        rot: run.rot,
        width,
        outX: run.outX,
        outZ: run.outZ,
      });
      posts.push({
        x: run.x + ux * i * width,
        z: run.z + uz * i * width,
      });
    }
    posts.push({
      x: run.x + (-run.outZ) * run.length,
      z: run.z + run.outX * run.length,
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
