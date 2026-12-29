"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  Box3,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from "three";
import type { BuildingId } from "@/src/lib/balance";
import type { ConstructionStage } from "@/src/lib/construction";
import { Builder, BUILDING_YAW, C, CHAR, GRANITE, SILVER, WOOD, finishModel } from "./buildingKit";
import { getFacilityModel } from "./facilityModels";
import { getOfficeModel, OFFICE_YARD_SCALE } from "./officeModel";
import { FACILITY_YARD_SCALE } from "@/src/lib/layout";

function yardBuildingScale(id: BuildingId) {
  return id === "office" ? OFFICE_YARD_SCALE : FACILITY_YARD_SCALE;
}

function buildingModel(id: BuildingId, level: number) {
  return id === "office" ? getOfficeModel(level) : getFacilityModel(id, level);
}

type Vertex = { p: number[]; n: number[]; c: number[] };

function clipGeometry(source: BufferGeometry, cut: number, tint: number) {
  const pos = source.getAttribute("position");
  const nor = source.getAttribute("normal");
  const col = source.getAttribute("color");
  const index = source.getIndex();
  const count = index ? index.count : pos.count;
  const out = { p: [] as number[], n: [] as number[], c: [] as number[] };
  const concrete = new Color("#BDB8AA");

  const vertex = (i: number): Vertex => {
    const k = index ? index.getX(i) : i;
    return {
      p: [pos.getX(k), pos.getY(k), pos.getZ(k)],
      n: nor ? [nor.getX(k), nor.getY(k), nor.getZ(k)] : [0, 1, 0],
      c: col ? [col.getX(k), col.getY(k), col.getZ(k)] : [1, 1, 1],
    };
  };
  const mix = (a: Vertex, b: Vertex): Vertex => {
    const t = (cut - a.p[1]) / (b.p[1] - a.p[1]);
    const lerp = (x: number[], y: number[]) => x.map((v, i) => v + (y[i] - v) * t);
    return { p: lerp(a.p, b.p), n: lerp(a.n, b.n), c: lerp(a.c, b.c) };
  };

  for (let i = 0; i < count; i += 3) {
    const tri = [vertex(i), vertex(i + 1), vertex(i + 2)];
    const poly: Vertex[] = [];
    for (let j = 0; j < 3; j++) {
      const a = tri[j];
      const b = tri[(j + 1) % 3];
      const aIn = a.p[1] <= cut;
      const bIn = b.p[1] <= cut;
      if (aIn) poly.push(a);
      if (aIn !== bIn) poly.push(mix(a, b));
    }
    for (let j = 1; j + 1 < poly.length; j++) {
      for (const v of [poly[0], poly[j], poly[j + 1]]) {
        out.p.push(v.p[0], v.p[1], v.p[2]);
        out.n.push(v.n[0], v.n[1], v.n[2]);
        const t = v.p[1] > 0.25 ? tint : 0;
        out.c.push(
          v.c[0] + (concrete.r - v.c[0]) * t,
          v.c[1] + (concrete.g - v.c[1]) * t,
          v.c[2] + (concrete.b - v.c[2]) * t,
        );
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(out.p, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(out.n, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(out.c, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function worker(b: Builder, x: number, y: number, z: number) {
  b.box(x - 0.045, y + 0.07, z, 0.06, 0.14, 0.08, C.navy);
  b.box(x + 0.045, y + 0.07, z, 0.06, 0.14, 0.08, C.navy);
  b.box(x, y + 0.22, z, 0.17, 0.18, 0.11, "#F08A24");
  b.box(x, y + 0.22, z + 0.058, 0.17, 0.035, 0.012, "#FFF3C4");
  b.box(x - 0.115, y + 0.22, z, 0.055, 0.16, 0.07, C.blue);
  b.box(x + 0.115, y + 0.24, z, 0.055, 0.16, 0.07, C.blue);
  b.ball(x, y + 0.37, z, 0.075, "#F0C49C");
  b.cyl(x, y + 0.425, z, 0.11, 0.11, 0.025, C.gold, 12);
  b.ball(x, y + 0.44, z, 0.08, C.gold, [1, 0.65, 1]);
}

const siteCache = new Map<string, { site: Group; crane: Group; height: number }>();

function getSite(id: BuildingId, level: number, built: boolean, stage: ConstructionStage) {
  const key = `${id}:${level}:${built}:${stage}`;
  const hit = siteCache.get(key);
  if (hit) return hit;

  const targetLevel = built ? level + 1 : 1;
  const target = buildingModel(id, targetLevel);
  const current = built ? buildingModel(id, level) : target;
  const targetHeight = Math.max(1.2, new Box3().setFromObject(target).max.y);
  const currentHeight = Math.max(1.2, new Box3().setFromObject(current).max.y);
  const b = new Builder();
  const site = new Group();
  site.name = `construction-${id}-${stage}`;

  // Dirt pad and perimeter safety barriers.
  b.box(0, 0.035, 0, 3.34, 0.07, 2.88, "#A98259");
  for (let i = 0; i < 8; i++) {
    const x = -1.43 + i * 0.41;
    if (i === 3 || i === 4) continue;
    b.box(x, 0.24, 1.43, 0.39, 0.13, 0.07, i % 2 ? "#F5F1E6" : C.red);
  }
  for (const x of [-1.6, -0.78, 0.78, 1.6]) {
    b.box(x, 0.19, 1.43, 0.07, 0.36, 0.08, CHAR);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      b.box(side * 1.65, 0.24, -1.15 + i * 0.46, 0.06, 0.12, 0.44, i % 2 ? "#F5F1E6" : C.gold);
    }
  }
  for (const [x, z] of [[-0.52, 1.32], [0.52, 1.32]]) {
    b.box(x, 0.085, z, 0.22, 0.035, 0.22, "#E97825");
    b.cyl(x, 0.20, z, 0.025, 0.09, 0.22, "#F28C28", 10);
    b.cyl(x, 0.20, z, 0.052, 0.066, 0.055, "#FFF8E8", 10);
  }

  let cut = 0;
  if (stage === 1 && !built) {
    // Foundation: concrete slab, rebar grid and starter columns.
    b.box(0, 0.12, 0, 2.85, 0.16, 2.35, "#C9C5B8");
    b.box(0, 0.21, 0, 2.55, 0.04, 2.05, "#B5B1A5");
    for (let i = 0; i < 9; i++) {
      b.box(-1.2 + i * 0.3, 0.255, 0, 0.025, 0.025, 1.95, "#76533D");
    }
    for (let i = 0; i < 7; i++) {
      b.box(0, 0.28, -0.9 + i * 0.3, 2.45, 0.025, 0.025, "#76533D");
    }
    for (const x of [-1.15, 0, 1.15]) {
      for (const z of [-0.9, 0.9]) {
        b.box(x, 0.34, z, 0.30, 0.28, 0.30, "#D8D3C5");
        for (const dx of [-0.07, 0.07]) {
          b.box(x + dx, 0.60, z, 0.025, 0.36, 0.025, "#6D4B38");
        }
      }
    }
    b.leaf(-1.25, 0.12, 1.13, 0.30, "#8D6745", [1.2, 0.55, 0.75]);
  } else if (stage === 1 && built) {
    site.add(current.clone(true));
    cut = currentHeight;
  } else {
    const ratio = stage === 2 ? 0.38 : 0.76;
    cut = Math.max(0.55, targetHeight * ratio);
    if (built) {
      // Keep upgrades recognizable as an extension of the existing building.
      const lower = Math.min(currentHeight, targetHeight);
      cut = stage === 2
        ? Math.max(cut, Math.min(targetHeight * 0.62, lower * 0.72))
        : Math.max(cut, Math.min(targetHeight * 0.88, lower + (targetHeight - lower) * 0.65));
    }
    target.updateMatrixWorld(true);
    target.traverse((obj) => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material as MeshStandardMaterial;
      if (material.map) {
        const box = new Box3().setFromObject(mesh);
        if (box.max.y <= cut) site.add(mesh.clone());
        return;
      }
      const geometry = clipGeometry(mesh.geometry, cut, stage === 2 ? 0.55 : 0.18);
      const clippedMaterial = material.clone();
      clippedMaterial.side = DoubleSide;
      const clipped = new Mesh(geometry, clippedMaterial);
      clipped.castShadow = true;
      clipped.receiveShadow = true;
      site.add(clipped);
    });
  }

  const frameTop = stage === 1
    ? (built ? currentHeight + 0.25 : 0.65)
    : stage === 2
      ? Math.max(cut + 0.45, targetHeight * 0.78)
      : targetHeight + 0.12;

  if (stage >= 2) {
    const xs = [-1.18, 0, 1.18];
    const zs = [-0.94, 0.94];
    for (const x of xs) {
      for (const z of zs) {
        b.box(x, 0.2 + (frameTop - 0.2) / 2, z, 0.11, frameTop - 0.2, 0.11, "#D97932");
      }
    }
    const levels = Math.max(1, Math.ceil((frameTop - 0.2) / 1.05));
    for (let l = 1; l <= levels; l++) {
      const y = 0.2 + ((frameTop - 0.2) * l) / levels;
      for (const z of zs) b.box(0, y, z, 2.48, 0.10, 0.11, "#C9682C");
      for (const x of xs) b.box(x, y, 0, 0.10, 0.10, 1.98, "#C9682C");
    }
    // Unfinished roof deck.
    b.box(-0.58, frameTop + 0.055, -0.48, 1.15, 0.06, 0.88, "#B9B5A9");
    if (stage === 3) {
      b.box(0.55, frameTop + 0.055, -0.48, 1.05, 0.06, 0.88, "#D5D0C3");
      b.box(-0.58, frameTop + 0.055, 0.45, 1.15, 0.06, 0.85, "#D5D0C3");
    }
  }

  // Scaffolding grows with each stage.
  if (stage >= 2 || built) {
    const scaffoldTop = stage === 1 ? Math.min(1.1, currentHeight) : frameTop;
    const z = 1.25;
    for (const x of [-1.42, -0.48, 0.48, 1.42]) {
      b.box(x, scaffoldTop / 2, z, 0.045, scaffoldTop, 0.045, SILVER);
    }
    const tiers = Math.max(1, Math.ceil(scaffoldTop / 0.85));
    for (let t = 1; t <= tiers; t++) {
      const y0 = ((t - 1) * scaffoldTop) / tiers;
      const y1 = (t * scaffoldTop) / tiers;
      b.box(0, y1, z, 2.94, 0.045, 0.045, "#3D83CC");
      b.box(0, y1 - 0.04, z - 0.12, 2.85, 0.045, 0.25, WOOD);
      b.beam([-1.42, y0 + 0.08, z], [-0.48, y1, z], 0.035, SILVER);
      b.beam([0.48, y0 + 0.08, z], [1.42, y1, z], 0.035, SILVER);
    }
    // Rear scaffolding.
    for (const x of [-1.42, 1.42]) {
      b.box(x, scaffoldTop / 2, -1.25, 0.045, scaffoldTop, 0.045, SILVER);
      b.beam([x, 0.1, -1.25], [x, scaffoldTop, 1.25], 0.035, SILVER);
    }
  }

  // Stacked construction materials.
  b.box(-1.08, 0.11, 1.12, 0.72, 0.08, 0.38, C.woodDark);
  for (let row = 0; row < (stage === 3 ? 1 : 2); row++) {
    for (let i = 0; i < 3; i++) {
      b.box(-1.31 + i * 0.23, 0.21 + row * 0.13, 1.12, 0.20, 0.12, 0.30, stage === 2 ? "#B96545" : "#D2CBBA");
    }
  }
  for (let i = 0; i < 3; i++) {
    b.box(1.08, 0.12 + (i === 2 ? 0.10 : 0), 1.05 + (i === 2 ? 0.07 : i * 0.14), 0.78, 0.09, 0.10, i === 2 ? C.woodLight : WOOD);
  }

  worker(b, -0.25, 0.08, 1.28);
  if (stage >= 2) worker(b, 0.85, 0.08, 1.30);
  if (stage === 3) worker(b, 0.15, frameTop + 0.09, -0.35);

  site.add(finishModel(b, `construction-site-${id}-${stage}`));

  // Tower crane at the rear corner.
  const craneX = -1.43;
  const craneZ = -1.12;
  const craneH = Math.max(1.65, targetHeight + (stage === 1 ? -0.15 : 0.55));
  const tower = new Builder();
  tower.box(craneX, 0.13, craneZ, 0.43, 0.22, 0.43, GRANITE);
  for (const dx of [-0.10, 0.10]) {
    for (const dz of [-0.10, 0.10]) {
      tower.box(craneX + dx, craneH / 2, craneZ + dz, 0.045, craneH, 0.045, C.gold);
    }
  }
  const segments = Math.max(2, Math.ceil(craneH / 0.4));
  for (let i = 0; i < segments; i++) {
    const y0 = (i * craneH) / segments;
    const y1 = ((i + 1) * craneH) / segments;
    tower.beam([craneX - 0.1, y0, craneZ + 0.1], [craneX + 0.1, y1, craneZ + 0.1], 0.03, C.goldDark);
    tower.beam([craneX + 0.1, y0, craneZ - 0.1], [craneX + 0.1, y1, craneZ + 0.1], 0.03, C.goldDark);
  }
  site.add(finishModel(tower, "construction-crane-tower"));

  const arm = new Builder();
  arm.box(0, 0.02, 0, 0.30, 0.26, 0.30, C.gold);
  arm.box(0.02, 0.03, 0.155, 0.19, 0.13, 0.015, C.glassDark);
  arm.box(0.75, 0.20, 0, 2.65, 0.09, 0.16, C.gold);
  arm.box(0.75, 0.43, 0, 2.65, 0.045, 0.06, C.gold);
  for (let i = 0; i < 6; i++) {
    const x = -0.55 + i * 0.43;
    arm.beam([x, 0.22, 0], [x + 0.43, 0.43, 0], 0.035, C.goldDark);
  }
  arm.box(-0.43, 0.10, 0, 0.35, 0.30, 0.32, CHAR);
  arm.box(0, 0.62, 0, 0.07, 0.55, 0.07, C.gold);
  arm.beam([0, 0.88, 0], [1.95, 0.44, 0], 0.025, CHAR);
  arm.beam([0, 0.88, 0], [-0.55, 0.44, 0], 0.025, CHAR);
  const drop = stage === 1 ? 0.85 : stage === 2 ? 0.65 : 0.45;
  arm.box(1.55, 0.18 - drop / 2, 0, 0.018, drop, 0.018, CHAR);
  arm.box(1.55, 0.14 - drop, 0, 0.10, 0.10, 0.08, C.red);
  arm.box(1.55, 0.03 - drop, 0, 0.72, 0.09, 0.13, "#D97932");
  const crane = finishModel(arm, "construction-crane-arm");
  crane.position.set(craneX, craneH, craneZ);

  const result = { site, crane, height: Math.max(craneH + 0.9, frameTop, targetHeight) };
  siteCache.set(key, result);
  return result;
}

export function constructionHeight(id: BuildingId, level: number, built: boolean, stage: ConstructionStage) {
  return getSite(id, level, built, stage).height * yardBuildingScale(id);
}

export function ConstructionSite({
  id,
  level,
  built,
  stage,
  ready,
}: {
  id: BuildingId;
  level: number;
  built: boolean;
  stage: ConstructionStage;
  ready: boolean;
}) {
  const model = useMemo(() => {
    const cached = getSite(id, level, built, stage);
    return { site: cached.site.clone(true), crane: cached.crane.clone(true) };
  }, [id, level, built, stage]);

  const craneRef = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ready || !craneRef.current) return;
    craneRef.current.rotation.y = -0.38 + Math.sin(clock.getElapsedTime() * 0.65) * 0.32;
  });

  return (
    <group rotation={[0, BUILDING_YAW, 0]} scale={yardBuildingScale(id)} name={`yard-construction-${id}`}>
      <primitive object={model.site} dispose={null} />
      <group
        ref={craneRef}
        position={[model.crane.position.x, model.crane.position.y, model.crane.position.z]}
        rotation={[0, -0.38, 0]}
      >
        <group position={[-model.crane.position.x, -model.crane.position.y, -model.crane.position.z]}>
          <primitive object={model.crane} dispose={null} />
        </group>
      </group>
    </group>
  );
}

let sparkleTexture: CanvasTexture | null = null;

function getSparkleTexture() {
  if (sparkleTexture) return sparkleTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
    glow.addColorStop(0, "rgba(255,255,255,0.95)");
    glow.addColorStop(0.18, "rgba(255,244,190,0.55)");
    glow.addColorStop(1, "rgba(255,220,100,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(32, 2);
    ctx.quadraticCurveTo(36, 28, 62, 32);
    ctx.quadraticCurveTo(36, 36, 32, 62);
    ctx.quadraticCurveTo(28, 36, 2, 32);
    ctx.quadraticCurveTo(28, 28, 32, 2);
    ctx.fill();
  }
  sparkleTexture = new CanvasTexture(canvas);
  sparkleTexture.colorSpace = SRGBColorSpace;
  return sparkleTexture;
}

const SPARKLES = Array.from({ length: 22 }, (_, i) => {
  const angle = i * 2.39996;
  return {
    angle,
    radius: 1.25 + (i % 5) * 0.17,
    height: ((i * 7) % 22) / 21,
    delay: (i % 6) * 0.09,
    size: 0.32 + (i % 4) * 0.11,
    color: i % 3 === 0 ? "#FFFFFF" : i % 3 === 1 ? "#FFE17A" : "#BDEBFF",
  };
});

type GlowEntry = { mesh: Mesh; original: Mesh["material"]; clone: MeshStandardMaterial };
type EffectState = {
  elapsed: number;
  height: number;
  group: Group;
  sprites: Sprite[];
  ring: Mesh<RingGeometry, MeshBasicMaterial>;
  glow: GlowEntry[];
};

function restoreGlow(current: EffectState) {
  for (const entry of current.glow) {
    entry.mesh.material = entry.original;
    entry.clone.dispose();
  }
  current.glow = [];
}

export function BuildingCompletionEffect({
  id,
  level,
  active,
  children,
}: {
  id: BuildingId;
  level: number;
  active: number;
  children: ReactNode;
}) {
  const content = useRef<Group>(null);
  const effect = useRef<Group>(null);
  const state = useRef<EffectState | null>(null);

  useEffect(() => {
    const building = content.current;
    const host = effect.current;
    if (!active || !building || !host) return;

    const group = new Group();
    group.name = "building-completion-sparkles";
    const sprites = SPARKLES.map((item) => {
      const sprite = new Sprite(new SpriteMaterial({
        map: getSparkleTexture(),
        color: item.color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
        blending: AdditiveBlending,
      }));
      sprite.renderOrder = 10;
      sprite.raycast = () => {};
      group.add(sprite);
      return sprite;
    });
    const ring = new Mesh(
      new RingGeometry(1.45 * yardBuildingScale(id), 1.72 * yardBuildingScale(id), 64),
      new MeshBasicMaterial({
        color: "#FFE58A",
        transparent: true,
        opacity: 0.85,
        side: DoubleSide,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.12;
    ring.raycast = () => {};
    group.add(ring);
    host.add(group);

    const glow: GlowEntry[] = [];
    building.traverse((obj) => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
      const original = mesh.material;
      if (!(original instanceof MeshStandardMaterial)) return;
      const clone = original.clone();
      clone.emissiveIntensity = 1;
      mesh.material = clone;
      glow.push({ mesh, original, clone });
    });

    const current: EffectState = {
      elapsed: 0,
      height: Math.max(1.2, new Box3().setFromObject(buildingModel(id, Math.max(1, level))).max.y) * yardBuildingScale(id),
      group,
      sprites,
      ring,
      glow,
    };
    state.current = current;

    return () => {
      for (const entry of current.glow) {
        entry.mesh.material = entry.original;
        entry.clone.dispose();
      }
      current.glow = [];
      host.remove(group);
      sprites.forEach((sprite) => sprite.material.dispose());
      ring.geometry.dispose();
      ring.material.dispose();
      building.scale.setScalar(1);
      state.current = null;
    };
  }, [active, id, level]);

  useFrame((_, dt) => {
    const current = state.current;
    if (!current || !current.group.visible) return;
    current.elapsed += Math.min(dt, 0.1);
    const t = current.elapsed;
    const duration = 2.1;

    if (content.current) {
      const p = Math.min(1, t / 0.65);
      content.current.scale.setScalar(p < 1 ? 0.88 + 0.12 * p + Math.sin(p * Math.PI) * 0.10 : 1);
    }

    const pulse = Math.max(0, Math.sin(Math.min(1, t / duration) * Math.PI)) * (0.65 + 0.35 * Math.cos(t * 9));
    for (const entry of current.glow) {
      entry.clone.emissive.setRGB(1, 0.82, 0.38);
      entry.clone.emissive.multiplyScalar(Math.max(0, pulse) * 0.48);
    }

    current.sprites.forEach((sprite, i) => {
      const item = SPARKLES[i];
      const local = (t - item.delay) / 1.5;
      sprite.visible = local > 0 && local < 1;
      if (!sprite.visible) return;
      const angle = item.angle + local * 0.65;
      const radius = item.radius * yardBuildingScale(id) * (0.75 + local * 0.45);
      sprite.position.set(
        Math.cos(angle) * radius,
        0.35 + item.height * current.height + local * 0.65,
        Math.sin(angle) * radius * 0.85,
      );
      const twinkle = Math.sin(local * Math.PI);
      sprite.material.opacity = Math.min(1, twinkle * 1.4);
      sprite.material.rotation = local * 1.2;
      sprite.scale.setScalar(item.size * (0.45 + twinkle * 0.85));
    });

    const ringProgress = Math.min(1, t / 1.1);
    current.ring.scale.setScalar(0.65 + ringProgress * 1.05);
    current.ring.material.opacity = (1 - ringProgress) * 0.85;

    if (t >= duration) {
      current.group.visible = false;
      restoreGlow(current);
      if (content.current) content.current.scale.setScalar(1);
    }
  });

  return (
    <group>
      <group ref={content}>{children}</group>
      <group ref={effect} />
    </group>
  );
}
