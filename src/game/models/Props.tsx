"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  MeshStandardMaterial,
  Object3D,
  type Group,
  type InstancedMesh,
} from "three";
import { PALETTE } from "../look/palette";
import { SurfaceMat, YardSprite, YARD_MAPS, yardBushSrc, yardBushTint } from "../look/yardMaps";
import { useYardMonth } from "../look/yardMonthView";
import { CanvasHtml } from "../yard/CanvasHtml";
import { Gloss, Lamp as CastLamp, Rubber, Steel } from "./cast/CastMaterials";
import { Tire } from "./cast/CastParts";
import { SoftBox } from "./CuteBits";
import { BUILDING_YAW } from "./buildingKit";
import { ToonMat } from "./ToonMat";
import { DECOR_YARD_SCALE } from "@/src/lib/layout";

const SKIP = () => null;

export function Flag({ color, tall = 1.4 }: { color: string; tall?: number }) {
  const cloth = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (cloth.current) cloth.current.rotation.y = Math.sin(clock.getElapsedTime() * 2.2) * 0.18;
  });
  return (
    <group>
      <mesh position={[0, tall / 2, 0]} raycast={SKIP}>
        <cylinderGeometry args={[0.035, 0.04, tall, 10]} />
        <ToonMat color="#E5E7EB" />
      </mesh>
      <mesh position={[0, tall + 0.04, 0]} raycast={SKIP}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
      <group ref={cloth} position={[0.24, tall - 0.2, 0]}>
        <SoftBox args={[0.46, 0.26, 0.05]} radius={0.04} color={color} raycastSkip />
      </group>
    </group>
  );
}

export function Cone({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <YardSprite src={YARD_MAPS.cone} position={[0, 0.02, 0]} scale={0.62 * DECOR_YARD_SCALE} aspect={240 / 180} anchor="bottom" />
    </group>
  );
}

export function Barrier({ position, rot = 0 }: { position: [number, number, number]; rot?: number }) {
  return (
    <group position={position} rotation={[0, rot, 0]}>
      <YardSprite src={YARD_MAPS.barrier} position={[0, 0.02, 0]} scale={1.35 * DECOR_YARD_SCALE} aspect={200 / 320} anchor="bottom" />
    </group>
  );
}

export function Lamp({ position, on = true }: { position: [number, number, number]; on?: boolean }) {
  return (
    <group position={position}>
      <YardSprite
        src={on ? YARD_MAPS.lampOn : YARD_MAPS.lampOff}
        position={[0, 0.02, 0]}
        scale={0.72 * DECOR_YARD_SCALE}
        aspect={320 / 180}
        anchor="bottom"
      />
    </group>
  );
}

export function Flower({
  position,
  color = "#F472B6",
}: {
  position: [number, number, number];
  color?: string;
}) {
  const src =
    color === "#FDE68A" ? YARD_MAPS.flowerYellow : color === "#F9A8D4" ? YARD_MAPS.flowerRose : YARD_MAPS.flowerPink;
  return (
    <group position={position}>
      <YardSprite src={src} position={[0, 0.02, 0]} scale={0.55 * DECOR_YARD_SCALE} aspect={1} anchor="bottom" />
    </group>
  );
}

export function Cloud({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh>
        <sphereGeometry args={[0.72, 12, 12]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </mesh>
      <mesh position={[-0.55, 0.12, 0.04]}>
        <sphereGeometry args={[0.48, 10, 10]} />
        <meshStandardMaterial color="#F8FBFF" roughness={0.9} />
      </mesh>
      <mesh position={[0.48, 0.1, -0.02]}>
        <sphereGeometry args={[0.5, 10, 10]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </mesh>
    </group>
  );
}

export function Tree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.08, 0]} receiveShadow raycast={SKIP}>
        <cylinderGeometry args={[0.24, 0.3, 0.12, 10]} />
        <ToonMat color="#6B4423" />
      </mesh>
      <mesh position={[0, 0.58, 0]} castShadow raycast={SKIP}>
        <cylinderGeometry args={[0.1, 0.16, 1.02, 10]} />
        <ToonMat color="#8B5A2B" />
      </mesh>
      <mesh position={[0.06, 1.28, 0.04]} castShadow raycast={SKIP}>
        <sphereGeometry args={[0.62, 12, 10]} />
        <ToonMat color="#2F8A34" />
      </mesh>
      <mesh position={[-0.32, 1.16, -0.1]} castShadow raycast={SKIP}>
        <sphereGeometry args={[0.42, 10, 8]} />
        <ToonMat color="#3E9A38" />
      </mesh>
      <mesh position={[0.3, 1.38, -0.14]} castShadow raycast={SKIP}>
        <sphereGeometry args={[0.38, 10, 8]} />
        <ToonMat color="#4EAE3A" />
      </mesh>
      <mesh position={[-0.04, 1.62, 0.08]} castShadow raycast={SKIP}>
        <sphereGeometry args={[0.34, 10, 8]} />
        <ToonMat color="#6BC84A" />
      </mesh>
    </group>
  );
}

export function Bush({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const month = useYardMonth();
  return (
    <group position={position}>
      <YardSprite
        src={yardBushSrc(month)}
        position={[0, 0.02, 0]}
        scale={1.15 * scale * DECOR_YARD_SCALE}
        aspect={200 / 280}
        anchor="bottom"
        color={yardBushTint(month)}
      />
    </group>
  );
}

export function Rock({
  position,
  scale = 1,
  rot = 0,
}: {
  position: [number, number, number];
  scale?: number;
  rot?: number;
}) {
  return (
    <group position={[position[0], 0, position[2]]}>
      <YardSprite
        src={YARD_MAPS.rock}
        position={[0, 0.02, 0]}
        scale={0.7 * scale * DECOR_YARD_SCALE}
        aspect={180 / 240}
        flip={rot > 1}
        anchor="bottom"
      />
    </group>
  );
}

export function Drum({
  position,
  color = PALETTE.safety,
}: {
  position: [number, number, number];
  color?: string;
}) {
  const src =
    color === PALETTE.ykBlue ? YARD_MAPS.drumBlue : color === PALETTE.ykRed ? YARD_MAPS.drumRed : YARD_MAPS.drumYellow;
  return (
    <group position={position}>
      <YardSprite src={src} position={[0, 0.02, 0]} scale={0.58 * DECOR_YARD_SCALE} aspect={220 / 180} anchor="bottom" />
    </group>
  );
}

export function Pallet({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <YardSprite src={YARD_MAPS.pallet} position={[0, 0.02, 0]} scale={0.95 * DECOR_YARD_SCALE} aspect={160 / 260} anchor="bottom" />
    </group>
  );
}

export type FenceSpec = {
  from: [number, number];
  to: [number, number];
  locked?: boolean;
};

const FENCE_POST_GEO = new BoxGeometry(0.1, 0.84, 0.1);
const FENCE_CAP_GEO = new BoxGeometry(0.14, 0.08, 0.14);
const FENCE_RAIL_GEO = new BoxGeometry(0.07, 0.08, 1);
const FENCE_CURB_GEO = new BoxGeometry(0.16, 0.1, 1);
const FENCE_DUMMY = new Object3D();

function fenceMaterial(color: string) {
  return new MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.16 });
}

const OPEN_POST = fenceMaterial("#8B5A2B");
const OPEN_CAP = fenceMaterial(PALETTE.safety);
const OPEN_RAIL = fenceMaterial("#C4A574");
const OPEN_CURB = fenceMaterial("#6B4423");
const LOCKED_POST = fenceMaterial("#57534E");
const LOCKED_CAP = fenceMaterial("#44403C");
const LOCKED_RAIL = fenceMaterial("#44403C");
const LOCKED_CURB = fenceMaterial("#44403C");

function fenceSpan(line: FenceSpec) {
  const dx = line.to[0] - line.from[0];
  const dz = line.to[1] - line.from[1];
  const len = Math.hypot(dx, dz);
  return { dx, dz, len, posts: Math.max(2, Math.round(len / 1.05)), rot: Math.atan2(dx, dz) };
}

function FenceBatch({ lines, locked }: { lines: FenceSpec[]; locked: boolean }) {
  const posts = useRef<InstancedMesh>(null);
  const caps = useRef<InstancedMesh>(null);
  const rails = useRef<InstancedMesh>(null);
  const curbs = useRef<InstancedMesh>(null);
  const counts = useMemo(() => {
    let postCount = 0;
    for (const line of lines) postCount += fenceSpan(line).posts + 1;
    return { postCount, railCount: lines.length * 3, curbCount: lines.length };
  }, [lines]);

  useLayoutEffect(() => {
    let postIndex = 0;
    let railIndex = 0;
    let curbIndex = 0;
    for (const line of lines) {
      const span = fenceSpan(line);
      for (let i = 0; i <= span.posts; i += 1) {
        const t = i / span.posts;
        const x = line.from[0] + span.dx * t;
        const z = line.from[1] + span.dz * t;
        FENCE_DUMMY.position.set(x, 0.42, z);
        FENCE_DUMMY.rotation.set(0, 0, 0);
        FENCE_DUMMY.scale.set(1, 1, 1);
        FENCE_DUMMY.updateMatrix();
        posts.current?.setMatrixAt(postIndex, FENCE_DUMMY.matrix);
        FENCE_DUMMY.position.y = 0.88;
        FENCE_DUMMY.updateMatrix();
        caps.current?.setMatrixAt(postIndex, FENCE_DUMMY.matrix);
        postIndex += 1;
      }
      const mx = (line.from[0] + line.to[0]) / 2;
      const mz = (line.from[1] + line.to[1]) / 2;
      for (const y of [0.28, 0.5, 0.72]) {
        FENCE_DUMMY.position.set(mx, y, mz);
        FENCE_DUMMY.rotation.set(0, span.rot, 0);
        FENCE_DUMMY.scale.set(1, 1, span.len);
        FENCE_DUMMY.updateMatrix();
        rails.current?.setMatrixAt(railIndex, FENCE_DUMMY.matrix);
        railIndex += 1;
      }
      FENCE_DUMMY.position.set(mx, 0.08, mz);
      FENCE_DUMMY.rotation.set(0, span.rot, 0);
      FENCE_DUMMY.scale.set(1, 1, span.len);
      FENCE_DUMMY.updateMatrix();
      curbs.current?.setMatrixAt(curbIndex, FENCE_DUMMY.matrix);
      curbIndex += 1;
    }
    for (const mesh of [posts.current, caps.current, rails.current, curbs.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [lines]);

  if (counts.postCount === 0) return null;
  return (
    <group>
      <instancedMesh
        ref={posts}
        args={[FENCE_POST_GEO, locked ? LOCKED_POST : OPEN_POST, counts.postCount]}
        dispose={null}
        raycast={SKIP}
      />
      <instancedMesh
        ref={caps}
        args={[FENCE_CAP_GEO, locked ? LOCKED_CAP : OPEN_CAP, counts.postCount]}
        dispose={null}
        raycast={SKIP}
      />
      <instancedMesh
        ref={rails}
        args={[FENCE_RAIL_GEO, locked ? LOCKED_RAIL : OPEN_RAIL, counts.railCount]}
        dispose={null}
        raycast={SKIP}
      />
      <instancedMesh
        ref={curbs}
        args={[FENCE_CURB_GEO, locked ? LOCKED_CURB : OPEN_CURB, counts.curbCount]}
        receiveShadow
        dispose={null}
        raycast={SKIP}
      />
    </group>
  );
}

export function FenceField({ lines }: { lines: FenceSpec[] }) {
  const locked = useMemo(() => lines.filter((line) => line.locked), [lines]);
  const open = useMemo(() => lines.filter((line) => !line.locked), [lines]);
  return (
    <>
      <FenceBatch lines={locked} locked />
      <FenceBatch lines={open} locked={false} />
    </>
  );
}

export function FenceLine({ from, to, locked = false }: FenceSpec) {
  const lines = useMemo(() => [{ from, to, locked }], [from, locked, to]);
  return <FenceField lines={lines} />;
}

export function LockedSign({
  position,
  ready = false,
  label,
}: {
  position: [number, number, number];
  ready?: boolean;
  label: string;
}) {
  return (
    <group position={position}>
      <YardSprite
        src={ready ? YARD_MAPS.signReady : YARD_MAPS.signLocked}
        position={[0, 0.02, 0]}
        scale={1.35}
        aspect={260 / 280}
        anchor="bottom"
      />
      <CanvasHtml position={[0, 0.88, 0]} center pointerEvents="none">
        <div className={`yk-region-sign${ready ? " is-ready" : ""}`}>{label}</div>
      </CanvasHtml>
    </group>
  );
}

export function Scaffolding() {
  return (
    <group>
      {[
        [-0.85, -0.7],
        [0.85, -0.7],
        [-0.85, 0.7],
        [0.85, 0.7],
      ].map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 0.85, z]} castShadow>
          <cylinderGeometry args={[0.045, 0.05, 1.7, 12]} />
          <Steel color="#d97706" />
        </mesh>
      ))}
      <mesh position={[0, 1.64, 0]}>
        <boxGeometry args={[1.82, 0.08, 1.52]} />
        <Steel color="#d6d3d1" />
      </mesh>
      <mesh position={[0, 0.92, 0.72]}>
        <boxGeometry args={[1.72, 0.08, 0.08]} />
        <Gloss color="#1d4ed8" />
      </mesh>
    </group>
  );
}

export function FoundationPad({
  w = 4.4,
  d = 3.8,
}: {
  w?: number;
  d?: number;
}) {
  return (
    <group rotation={[0, BUILDING_YAW, 0]} name="foundation-pad">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[w + 0.46, d + 0.46]} />
        <SurfaceMat src={YARD_MAPS.dirt} repeat={[1.8, 1.8]} color="#7A6244" roughness={0.97} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.026, 0]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[w + 0.42, d + 0.42]} />
        <SurfaceMat src={YARD_MAPS.gravel} repeat={[2.1, 2.1]} color="#A89070" roughness={0.94} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.036, 0]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[w, d]} />
        <SurfaceMat src={YARD_MAPS.dirtPacked} repeat={[1.6, 1.6]} color="#C4B193" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.044, 0]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[w - 0.34, d - 0.34]} />
        <SurfaceMat src={YARD_MAPS.dirtPacked} repeat={[1.3, 1.3]} color="#D2C3A6" roughness={0.86} />
      </mesh>
    </group>
  );
}

export function EmptyLot({
  labelColor = PALETTE.safety,
  highlight = false,
}: {
  labelColor?: string;
  highlight?: boolean;
}) {
  const ring = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ring.current && highlight) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 3.2) * 0.04;
      ring.current.scale.setScalar(s);
    }
  });
  return (
    <group rotation={[0, BUILDING_YAW, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <planeGeometry args={[2.5, 2.15]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[1.02, 1.2, 24]} />
        <meshStandardMaterial color={highlight ? PALETTE.safety : "#6b6256"} roughness={0.7} metalness={0.12} />
      </mesh>
      <group ref={ring}>
        {[
          [-1.15, -0.95],
          [1.15, -0.95],
          [-1.15, 0.95],
          [1.15, 0.95],
        ].map(([x, z]) => (
          <mesh key={`${x}-${z}`} position={[x, 0.28, z]} castShadow>
            <boxGeometry args={[0.1, 0.5, 0.1]} />
            <Steel color="#4b5563" />
          </mesh>
        ))}
        {[
          [0, 0.42, -0.95, 2.3, 0],
          [0, 0.42, 0.95, 2.3, 0],
          [-1.15, 0.42, 0, 1.9, Math.PI / 2],
          [1.15, 0.42, 0, 1.9, Math.PI / 2],
        ].map(([x, y, z, len, rot]) => (
          <mesh
            key={`${x}-${z}`}
            position={[x as number, y as number, z as number]}
            rotation={rot ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.028, 0.028, len as number, 10]} />
            <Gloss color={labelColor} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function DirtPile({
  fill,
  color = PALETTE.dirt,
  shade = PALETTE.dirtDark,
}: {
  fill: number;
  color?: string;
  shade?: string;
}) {
  const t = Math.min(1, Math.max(0.08, fill));
  const h = 0.28 + t * 0.92;
  const r = 0.58 + t * 0.62;
  const mound = color === PALETTE.dirt ? "#C4843A" : color;
  const deep = shade === PALETTE.dirtDark ? "#8A4E22" : shade;
  const mapSrc = color === PALETTE.dirt ? YARD_MAPS.dirt : YARD_MAPS.gravel;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <circleGeometry args={[r * 1.34, 20]} />
        <SurfaceMat src={mapSrc} repeat={[1.4, 1.4]} color={deep} roughness={0.96} />
      </mesh>
      <mesh position={[0, h * 0.2, 0]} scale={[1.28, 0.52, 1.12]} rotation={[0.18, 0.4, 0.08]} castShadow>
        <dodecahedronGeometry args={[r * 0.78, 0]} />
        <SurfaceMat src={mapSrc} repeat={[1.6, 1.6]} color={mound} roughness={0.94} />
      </mesh>
      <mesh position={[0.26, h * 0.36, -0.12]} scale={[1.08, 0.58, 0.92]} rotation={[0.1, 0.8, -0.12]} castShadow>
        <dodecahedronGeometry args={[r * 0.5, 0]} />
        <SurfaceMat src={mapSrc} repeat={[1.3, 1.3]} color={deep} roughness={0.93} />
      </mesh>
      <mesh position={[-0.28, h * 0.3, 0.16]} scale={[1.02, 0.56, 1.08]} rotation={[-0.12, 0.2, 0.16]} castShadow>
        <dodecahedronGeometry args={[r * 0.46, 0]} />
        <SurfaceMat src={mapSrc} repeat={[1.2, 1.2]} color={mound} roughness={0.92} />
      </mesh>
      <mesh position={[0.04, h * 0.52, 0.02]} scale={[1.08, 0.62, 0.96]} rotation={[0.2, -0.3, 0.1]} castShadow>
        <dodecahedronGeometry args={[r * 0.34, 0]} />
        <SurfaceMat src={mapSrc} repeat={[1.1, 1.1]} color="#D49248" roughness={0.9} />
      </mesh>
      {t > 0.35 ? (
        <mesh position={[-0.08, h * 0.62, -0.06]} scale={[1.04, 0.58, 0.98]} rotation={[0.16, 0.5, -0.08]} castShadow>
          <dodecahedronGeometry args={[r * 0.24, 0]} />
          <SurfaceMat src={mapSrc} repeat={[1, 1]} color="#E0A45A" roughness={0.9} />
        </mesh>
      ) : null}
      <Rock position={[r * 0.78, 0.08, r * 0.38]} scale={0.62} rot={0.4} />
      <Rock position={[-r * 0.7, 0.07, -r * 0.3]} scale={0.48} rot={1.1} />
      <Rock position={[r * 0.18, 0.06, -r * 0.72]} scale={0.4} rot={2.2} />
    </group>
  );
}

export function SteelRack({ fill }: { fill: number }) {
  const bars = Math.max(1, Math.round(1 + Math.min(1, fill) * 5));
  return (
    <group>
      <Pallet position={[0, 0, 0]} />
      <mesh position={[0, 0.16, 0]} receiveShadow>
        <boxGeometry args={[1.48, 0.08, 0.86]} />
        <Steel color="#6b7280" />
      </mesh>
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 0.42, 0]} castShadow>
          <boxGeometry args={[0.08, 0.52, 0.78]} />
          <Steel color="#4b5563" />
        </mesh>
      ))}
      {Array.from({ length: bars }, (_, i) => (
        <mesh key={i} position={[0, 0.28 + i * 0.1, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 1.28, 12]} />
          <Steel color={i % 2 ? "#cbd5e1" : "#94a3b8"} />
        </mesh>
      ))}
    </group>
  );
}

export function DumpTruck({ fill = 0, lights = false }: { fill?: number; lights?: boolean }) {
  return (
    <group scale={1.12}>
      <mesh position={[0.06, 0.26, 0]} castShadow>
        <boxGeometry args={[1.86, 0.14, 0.78]} />
        <Steel color="#3f4754" />
      </mesh>
      <SoftBox args={[0.64, 0.54, 0.76]} radius={0.05} color="#F5C518" position={[-0.58, 0.64, 0]} />
      <mesh position={[-0.58, 0.94, 0]} castShadow>
        <boxGeometry args={[0.66, 0.09, 0.78]} />
        <Gloss color="#EAB308" />
      </mesh>
      <mesh position={[-0.22, 0.62, 0.4]} castShadow>
        <boxGeometry args={[0.08, 0.16, 0.08]} />
        <Steel color="#1f2937" />
      </mesh>
      <mesh position={[-0.22, 0.62, -0.4]} castShadow>
        <boxGeometry args={[0.08, 0.16, 0.08]} />
        <Steel color="#1f2937" />
      </mesh>
      <mesh position={[-0.9, 0.66, 0]} castShadow>
        <boxGeometry args={[0.05, 0.3, 0.58]} />
        <meshPhysicalMaterial color="#7dd3fc" roughness={0.08} metalness={0.22} transparent opacity={0.82} />
      </mesh>
      <mesh position={[-0.18, 0.42, 0]} rotation={[0, 0, 0.55]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 0.42, 8]} />
        <Steel color="#6b7280" />
      </mesh>
      {[-0.12, 0.12].map((z) => (
        <group key={z} position={[-0.88, 0.66, z]}>
          <mesh>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.22} />
          </mesh>
          <mesh position={[-0.02, -0.006, 0]}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshStandardMaterial color="#1E3A5F" roughness={0.28} />
          </mesh>
        </group>
      ))}
      <mesh position={[-0.86, 0.42, 0.22]}>
        <boxGeometry args={[0.04, 0.08, 0.1]} />
        {lights ? <CastLamp /> : <Steel color="#d1d5db" />}
      </mesh>
      <mesh position={[-0.86, 0.42, -0.22]}>
        <boxGeometry args={[0.04, 0.08, 0.1]} />
        {lights ? <CastLamp /> : <Steel color="#d1d5db" />}
      </mesh>
      <mesh position={[-0.28, 0.38, 0]} castShadow>
        <boxGeometry args={[0.16, 0.18, 0.22]} />
        <Steel color="#4b5563" />
      </mesh>
      <mesh position={[-0.16, 0.68, 0.34]} castShadow>
        <cylinderGeometry args={[0.03, 0.035, 0.36, 10]} />
        <Steel color="#6b7280" />
      </mesh>
      <group position={[0.38, 0.44, 0]} rotation={[0, 0, -0.08]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <boxGeometry args={[1.08, 0.08, 0.76]} />
          <Gloss color="#f5c518" />
        </mesh>
        <mesh position={[0, 0.38, 0.37]} castShadow>
          <boxGeometry args={[1.08, 0.42, 0.06]} />
          <Gloss color="#eab308" />
        </mesh>
        <mesh position={[0, 0.38, -0.37]} castShadow>
          <boxGeometry args={[1.08, 0.42, 0.06]} />
          <Gloss color="#eab308" />
        </mesh>
        <mesh position={[0.52, 0.36, 0]} castShadow>
          <boxGeometry args={[0.06, 0.38, 0.72]} />
          <Gloss color="#ca8a04" />
        </mesh>
        {[-0.22, 0, 0.22].map((x) => (
          <mesh key={x} position={[x, 0.34, 0.37]}>
            <boxGeometry args={[0.04, 0.3, 0.03]} />
            <ToonMat color="#A16207" />
          </mesh>
        ))}
        {fill > 0.05 ? (
          <mesh position={[0, 0.24 + fill * 0.12, 0]} scale={[1.15, 0.72, 1]} rotation={[0.2, 0.4, 0]} castShadow>
            <dodecahedronGeometry args={[0.28 + fill * 0.08, 0]} />
            <SurfaceMat src={YARD_MAPS.dirt} repeat={[1.2, 1.2]} color={PALETTE.dirtDark} roughness={0.92} />
          </mesh>
        ) : null}
      </group>
      {[
        [-0.58, 0.4],
        [0.18, 0.4],
        [0.5, 0.4],
        [-0.58, -0.4],
        [0.18, -0.4],
        [0.5, -0.4],
      ].map(([x, z]) => (
        <Tire key={`${x}-${z}`} position={[x, 0.18, z]} radius={0.18} width={0.15} />
      ))}
    </group>
  );
}
