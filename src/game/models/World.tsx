"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CircleGeometry, Vector3, type DirectionalLight } from "three";
import { REGION_IDS, REGION_META, type RegionId } from "@/src/lib/layout";
import { GroundMat, YARD_MAPS, YARD_TREE_KINDS, YARD_TREES, YardSprite, type YardTreeKind } from "../look/yardMaps";
import { PALETTE } from "../look/palette";
import {
  Barrier,
  Bush,
  Cone,
  Drum,
  FenceField,
  Flower,
  Lamp,
  LockedSign,
  Pallet,
  Rock,
  type FenceSpec,
} from "./Props";
import { ToonMat } from "./ToonMat";
import { YARD_RIM } from "./yardRim";

const TREE_SHADOW = new CircleGeometry(1, 12);
const LIGHT_DIR = new Vector3();

const SKY = "#20BBFB";

function hashRegion(id: string) {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return hash >>> 0;
}

function regionTrees(region: RegionId, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }) {
  const seed = hashRegion(region);
  const w = bounds.maxX - bounds.minX;
  const d = bounds.maxZ - bounds.minZ;
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  const count = 3 + (seed % 3);
  const trees: { x: number; z: number; scale: number; flip: boolean; kind: YardTreeKind }[] = [];
  for (let i = 0; i < count; i++) {
    const spin = ((seed >>> (i * 3)) % 1000) / 1000;
    const reach = ((seed >>> (i * 4 + 1)) % 1000) / 1000;
    const ang = (i / count) * Math.PI * 2 + spin * 0.9 + (seed % 7) * 0.17;
    const x = Math.min(bounds.maxX - 1.55, Math.max(bounds.minX + 1.55, cx + Math.cos(ang) * w * (0.26 + reach * 0.12)));
    const z = Math.min(bounds.maxZ - 1.55, Math.max(bounds.minZ + 1.55, cz + Math.sin(ang) * d * (0.26 + reach * 0.12)));
    const kind = YARD_TREE_KINDS[(seed + i * 5) % YARD_TREE_KINDS.length];
    const tall = kind === "cypress" || kind === "pine" || kind === "birch" || kind === "tall";
    trees.push({
      x,
      z,
      scale: (tall ? 1.7 : 1.9) + ((seed >>> (i + 2)) % 6) * 0.12,
      flip: ((seed >>> (i + 3)) & 1) === 1,
      kind,
    });
  }
  return trees;
}

function YardTree({
  x,
  z,
  scale = 2.4,
  flip = false,
  kind = "round",
}: {
  x: number;
  z: number;
  scale?: number;
  flip?: boolean;
  kind?: YardTreeKind;
}) {
  const tree = YARD_TREES[kind];
  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[x, 0.03, z]}
        scale={scale * 0.28}
        geometry={TREE_SHADOW}
        raycast={() => null}
      >
        <meshBasicMaterial color="#1F3B22" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <YardSprite
        src={tree.src}
        position={[x, 0.02, z]}
        scale={scale}
        aspect={tree.aspect}
        flip={flip}
        anchor="bottom"
      />
    </group>
  );
}

function GroundPatch({
  region,
  unlocked,
  unlockable,
  paved,
  reveal,
  emphasize,
}: {
  region: RegionId;
  unlocked: boolean;
  unlockable: boolean;
  paved: boolean;
  reveal: boolean;
  emphasize: boolean;
}) {
  const b = REGION_META[region].bounds;
  const w = b.maxX - b.minX;
  const d = b.maxZ - b.minZ;
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;
  const src = !unlocked
    ? YARD_MAPS.grassDark
    : paved && region === "starter"
      ? YARD_MAPS.pave
      : region === "hangar"
        ? YARD_MAPS.dirtPacked
        : region === "workshop"
          ? YARD_MAPS.gravel
          : YARD_MAPS.dirt;
  const tint = !unlocked ? (unlockable ? "#d7e8b0" : "#b7c99a") : "#ffffff";
  return (
    <group scale={reveal ? 1.02 : 1}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, unlocked ? 0.012 : -0.004, cz]} receiveShadow raycast={() => null}>
        <planeGeometry args={[w, d]} />
        <GroundMat src={src} repeat={[w / 4.6, d / 4.6]} color={tint} />
      </mesh>
      {!unlocked ? (
        <>
          {regionTrees(region, b).map((tree) => (
            <YardTree
              key={`${region}-${tree.x.toFixed(2)}-${tree.z.toFixed(2)}`}
              x={tree.x}
              z={tree.z}
              scale={tree.scale}
              flip={tree.flip}
              kind={tree.kind}
            />
          ))}
          <Bush position={[cx - 2.4, 0, cz + 1.6]} />
          <Rock position={[cx + 2.2, 0.1, cz - 1.2]} scale={1.1} rot={0.6} />
          <LockedSign position={[cx, 0, cz + 0.2]} ready={unlockable} />
          <mesh position={[cx, 1.1, cz]} raycast={() => null}>
            <sphereGeometry args={[emphasize || unlockable ? 3.4 : 3.0, 8, 8]} />
            <meshStandardMaterial
              color={unlockable ? "#FEF3C7" : "#D6EEF8"}
              transparent
              opacity={emphasize ? 0.22 : unlockable ? 0.14 : 0.1}
              depthWrite={false}
            />
          </mesh>
          {unlockable ? (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.04, cz]} raycast={() => null}>
              <ringGeometry args={[2.6, 3.25, 28]} />
              <meshStandardMaterial
                color="#F5C518"
                transparent
                opacity={emphasize ? 0.85 : 0.55}
                depthWrite={false}
              />
            </mesh>
          ) : null}
        </>
      ) : null}
      {unlocked && reveal ? (
        <mesh position={[cx, 0.4, cz]} raycast={() => null}>
          <sphereGeometry args={[2.2, 10, 10]} />
          <meshStandardMaterial color="#F5C518" transparent opacity={0.18} depthWrite={false} />
        </mesh>
      ) : null}
    </group>
  );
}

export function YardWorld({
  officeLevel,
  unlockedRegions,
  unlockableRegions = [],
  revealRegion = null,
  emphasizeRegion = null,
}: {
  officeLevel: number;
  unlockedRegions: string[];
  unlockableRegions?: string[];
  revealRegion?: string | null;
  emphasizeRegion?: string | null;
}) {
  const paved = officeLevel >= 3;
  const lampsOn = officeLevel >= 2;
  const starter = REGION_META.starter.bounds;
  const fenceLines = useMemo(() => {
    const lines: FenceSpec[] = [];
    for (const id of REGION_IDS) {
      if (unlockedRegions.includes(id)) continue;
      const bounds = REGION_META[id].bounds;
      const locked = !unlockableRegions.includes(id);
      lines.push(
        { from: [bounds.minX, bounds.minZ], to: [bounds.maxX, bounds.minZ], locked },
        { from: [bounds.minX, bounds.maxZ], to: [bounds.maxX, bounds.maxZ], locked },
        { from: [bounds.minX, bounds.minZ], to: [bounds.minX, bounds.maxZ], locked },
        { from: [bounds.maxX, bounds.minZ], to: [bounds.maxX, bounds.maxZ], locked },
      );
    }
    if (unlockedRegions.includes("starter")) {
      lines.push(
        { from: [starter.minX, starter.minZ], to: [starter.maxX, starter.minZ] },
        { from: [starter.minX, starter.maxZ], to: [-1.3, starter.maxZ] },
        { from: [1.3, starter.maxZ], to: [starter.maxX, starter.maxZ] },
        { from: [starter.minX, starter.minZ], to: [starter.minX, starter.maxZ] },
        { from: [starter.maxX, starter.minZ], to: [starter.maxX, starter.maxZ] },
      );
    }
    return lines;
  }, [starter.maxX, starter.maxZ, starter.minX, starter.minZ, unlockableRegions, unlockedRegions]);
  return (
    <group>
      <FenceField lines={fenceLines} />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[
          (YARD_RIM.minX - YARD_RIM.farPad + YARD_RIM.maxX) / 2,
          -0.04,
          (YARD_RIM.minZ - YARD_RIM.farPad + YARD_RIM.maxZ) / 2,
        ]}
        receiveShadow
        raycast={() => null}
      >
        <planeGeometry
          args={[
            YARD_RIM.maxX - (YARD_RIM.minX - YARD_RIM.farPad),
            YARD_RIM.maxZ - (YARD_RIM.minZ - YARD_RIM.farPad),
          ]}
        />
        <GroundMat
          src={YARD_MAPS.grass}
          repeat={[
            (YARD_RIM.maxX - (YARD_RIM.minX - YARD_RIM.farPad)) / 9.1,
            (YARD_RIM.maxZ - (YARD_RIM.minZ - YARD_RIM.farPad)) / 9.1,
          ]}
        />
      </mesh>
      {REGION_IDS.map((id) => (
        <GroundPatch
          key={id}
          region={id}
          unlocked={unlockedRegions.includes(id)}
          unlockable={unlockableRegions.includes(id)}
          paved={paved}
          reveal={revealRegion === id}
          emphasize={emphasizeRegion === id}
        />
      ))}

      {unlockedRegions.includes("starter") ? (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 5.7]} receiveShadow raycast={() => null}>
            <planeGeometry args={[2.4, 5.2]} />
            <GroundMat src={YARD_MAPS.dirtPacked} repeat={[1.2, 2.6]} />
          </mesh>
          <mesh position={[-1.3, 0.55, starter.maxZ]} castShadow>
            <boxGeometry args={[0.16, 1.1, 0.16]} />
            <ToonMat color="#8B5A2B" />
          </mesh>
          <mesh position={[1.3, 0.55, starter.maxZ]} castShadow>
            <boxGeometry args={[0.16, 1.1, 0.16]} />
            <ToonMat color="#8B5A2B" />
          </mesh>
        </>
      ) : null}

      {paved ? (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.024, 5.4]} receiveShadow>
            <planeGeometry args={[2.5, 5.5]} />
            <GroundMat src={YARD_MAPS.concrete} repeat={[1.4, 3.2]} />
          </mesh>
          {unlockedRegions.includes("workshop") ? (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.024, 9.4]} receiveShadow>
              <planeGeometry args={[2.3, 4.3]} />
              <GroundMat src={YARD_MAPS.pave} repeat={[1.3, 2.4]} />
            </mesh>
          ) : null}
          {unlockedRegions.includes("hangar") ? (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10.4, 0.024, 0.4]} receiveShadow>
              <planeGeometry args={[6.5, 2.2]} />
              <GroundMat src={YARD_MAPS.pave} repeat={[3.4, 1.2]} />
            </mesh>
          ) : null}
        </>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 5.5]} receiveShadow>
          <planeGeometry args={[1.9, 4.7]} />
          <GroundMat src={YARD_MAPS.road} repeat={[1, 1]} transparent clamp />
        </mesh>
      )}

      {unlockedRegions.includes("starter") ? (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, starter.minZ + 0.32]} receiveShadow raycast={() => null}>
            <planeGeometry args={[starter.maxX - starter.minX, 0.64]} />
            <GroundMat src={YARD_MAPS.edge} repeat={[3.2, 1]} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, Math.PI]} position={[0, 0.02, starter.maxZ - 0.32]} receiveShadow raycast={() => null}>
            <planeGeometry args={[starter.maxX - starter.minX, 0.64]} />
            <GroundMat src={YARD_MAPS.edge} repeat={[3.2, 1]} />
          </mesh>
        </>
      ) : null}

      {[
        [-45.6, -10.2, 2.7, false, "pine"],
        [-45.2, 9.6, 2.15, true, "birch"],
        [-45.8, 22.4, 2.05, false, "oak"],
        [45.6, -10.4, 2.55, true, "cypress"],
        [45.2, 10.2, 2.3, false, "autumn"],
        [45.8, 22.8, 2.1, true, "willow"],
        [-18.4, -34.8, 2.35, false, "blossom"],
        [18.6, -34.6, 2.2, true, "pine"],
      ].map(([x, z, s, flip, kind]) => (
        <YardTree
          key={`${x}-${z}`}
          x={x as number}
          z={z as number}
          scale={s as number}
          flip={Boolean(flip)}
          kind={kind as YardTreeKind}
        />
      ))}
      <YardTree x={-8.3} z={-6.6} scale={2.55} kind="oak" />
      <YardTree x={8.5} z={-6.3} scale={2.35} flip kind="pine" />
      <YardTree x={-7.7} z={6.45} scale={2.4} kind="blossom" />
      <YardTree x={7.9} z={6.55} scale={2.2} flip kind="birch" />
      <YardTree x={-10.6} z={-7.4} scale={2.05} flip kind="willow" />
      <YardTree x={10.8} z={-7.1} scale={2.15} kind="cypress" />
      <Bush position={[-8.6, 0, -5.4]} />
      <Bush position={[8.8, 0, 5.6]} scale={1.1} />
      <Bush position={[-6.8, 0, 7.2]} />
      <Rock position={[-8.8, 0.1, 5.2]} scale={1.2} rot={0.3} />
      <Rock position={[8.6, 0.1, -5.4]} rot={1.2} />
      <Rock position={[-5.4, 0.08, -7.4]} scale={0.8} rot={2.1} />

      <Flower position={[-7.4, 0, -6.1]} />
      <Flower position={[-7.1, 0, -6.35]} color="#FDE68A" />
      <Flower position={[7.2, 0, 6.1]} color="#FB7185" />
      <Flower position={[7.5, 0, 6.35]} />
      <Flower position={[-8.1, 0, 6.8]} color="#F9A8D4" />
      <Flower position={[8.2, 0, -6.6]} color="#FDE68A" />
      <Bush position={[6.6, 0, -6.8]} scale={0.9} />
      <Bush position={[-7.2, 0, -4.2]} scale={0.85} />
      <Rock position={[6.9, 0.08, 6.9]} scale={0.7} rot={0.8} />
      <Rock position={[-4.8, 0.08, 7.3]} scale={0.65} rot={1.6} />

      <Cone position={[-1.4, 0, 4.4]} />
      <Cone position={[-0.9, 0, 4.7]} />
      <Cone position={[1.15, 0, 4.55]} />
      <Barrier position={[1.6, 0, 5.1]} rot={0.2} />
      <Drum position={[-5.6, 0, 3.8]} color={PALETTE.ykBlue} />
      <Drum position={[-5.2, 0, 4.15]} />
      <Drum position={[5.8, 0, 2.6]} color={PALETTE.ykRed} />
      <Pallet position={[5.4, 0, 3.6]} />
      <Pallet position={[5.9, 0, 3.15]} />
      <Lamp position={[-6.2, 0, 4.6]} on={lampsOn} />
      <Lamp position={[6.4, 0, 4.2]} on={lampsOn} />
      <Lamp position={[-6.4, 0, -4.8]} on={lampsOn} />
      <Lamp position={[6.2, 0, -5.1]} on={officeLevel >= 3} />

      <mesh position={[0, 0.08, 5.55]} receiveShadow>
        <boxGeometry args={[2.3, 0.16, 0.28]} />
        <ToonMat color={PALETTE.concreteDark} />
      </mesh>
      <mesh position={[0, 0.78, 5.55]} castShadow>
        <boxGeometry args={[2.2, 0.86, 0.14]} />
        <ToonMat color={PALETTE.ykRed} />
      </mesh>
      <mesh position={[-0.92, 0.42, 5.55]}>
        <boxGeometry args={[0.12, 0.7, 0.12]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <mesh position={[0.92, 0.42, 5.55]}>
        <boxGeometry args={[0.12, 0.7, 0.12]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <mesh position={[0, 0.78, 5.64]}>
        <boxGeometry args={[1.62, 0.34, 0.04]} />
        <ToonMat color={PALETTE.cabin} />
      </mesh>
      <mesh position={[0, 0.78, 5.67]}>
        <boxGeometry args={[1.28, 0.12, 0.02]} />
        <ToonMat color={PALETTE.ykBlue} />
      </mesh>
    </group>
  );
}

export function Lights() {
  const light = useRef<DirectionalLight>(null);
  useFrame(({ camera, scene }) => {
    const node = light.current;
    if (!node) return;
    if (node.target.parent !== scene) scene.add(node.target);
    camera.getWorldDirection(LIGHT_DIR);
    const reach = Math.abs(LIGHT_DIR.y) > 0.001 ? -camera.position.y / LIGHT_DIR.y : 48;
    const fx = camera.position.x + LIGHT_DIR.x * reach;
    const fz = camera.position.z + LIGHT_DIR.z * reach;
    node.position.set(fx + 12, 20, fz + 7);
    node.target.position.set(fx, 0, fz);
    node.target.updateMatrixWorld();
  });
  return (
    <>
      <color attach="background" args={[SKY]} />
      <fog attach="fog" args={["#8FDBFB", 240, 430]} />
      <hemisphereLight args={["#FFF6DE", "#5E8A45", 0.78]} />
      <directionalLight
        ref={light}
        position={[12, 20, 7]}
        intensity={1.72}
        color="#FFF4D2"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={90}
        shadow-camera-left={-42}
        shadow-camera-right={42}
        shadow-camera-top={42}
        shadow-camera-bottom={-42}
        shadow-bias={-0.00025}
      />
      <ambientLight intensity={0.18} />
    </>
  );
}
