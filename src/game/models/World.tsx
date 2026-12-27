"use client";

import { CircleGeometry } from "three";
import {
  ACTIVE_REGION_IDS,
  REGION_META,
  nextSignRegion,
  regionLockedSignLabel,
  type RegionId,
} from "@/src/lib/layout";
import { SeasonGroundMat, SiteGroundMat, YARD_TREE_KINDS, YARD_TREES, YardSprite, type YardTreeKind } from "../look/yardMaps";
import { PALETTE } from "../look/palette";
import {
  Barrier,
  Bush,
  Cone,
  Drum,
  Flower,
  Lamp,
  LockedSign,
  Pallet,
  Rock,
} from "./Props";
import { ToonMat } from "./ToonMat";
import { YARD_SITE_WORLD } from "../look/yardSite";
import { YARD_RIM } from "./yardRimBounds";

const YARD_CURB = 0.64;
const YARD_CURB_EDGES = (() => {
  const siteW = YARD_SITE_WORLD.maxX - YARD_SITE_WORLD.minX;
  const siteD = YARD_SITE_WORLD.maxZ - YARD_SITE_WORLD.minZ;
  const cx = (YARD_SITE_WORLD.minX + YARD_SITE_WORLD.maxX) / 2;
  const cz = (YARD_SITE_WORLD.minZ + YARD_SITE_WORLD.maxZ) / 2;
  return [
    { x: cx, z: YARD_SITE_WORLD.maxZ - YARD_CURB / 2, w: siteW, d: YARD_CURB },
    { x: cx, z: YARD_SITE_WORLD.minZ + YARD_CURB / 2, w: siteW, d: YARD_CURB },
    { x: YARD_SITE_WORLD.maxX - YARD_CURB / 2, z: cz, w: YARD_CURB, d: siteD - YARD_CURB * 2 },
    { x: YARD_SITE_WORLD.minX + YARD_CURB / 2, z: cz, w: YARD_CURB, d: siteD - YARD_CURB * 2 },
  ];
})();

const TREE_SHADOW = new CircleGeometry(1, 12);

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
  const count = Math.min(5, Math.max(2, Math.round((w * d) / 90)));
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
  showSign,
  reveal,
  emphasize,
}: {
  region: RegionId;
  unlocked: boolean;
  unlockable: boolean;
  showSign: boolean;
  reveal: boolean;
  emphasize: boolean;
}) {
  const b = REGION_META[region].bounds;
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;
  const signX = cx;
  const signZ = cz;
  return (
    <group scale={reveal ? 1.02 : 1}>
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
          <Bush position={[signX - 2.4, 0, signZ + 1.6]} />
          <Rock position={[signX + 2.2, 0.1, signZ - 1.2]} scale={1.1} rot={0.6} />
          {showSign ? (
            <LockedSign
              position={[signX, 0, signZ + 0.2]}
              ready={unlockable}
              label={unlockable ? "개방 가능" : regionLockedSignLabel(region)}
            />
          ) : null}
          {showSign && (unlockable || emphasize) ? (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[signX, 0.035, signZ]} raycast={() => null}>
              <ringGeometry args={[2.5, 3.15, 32]} />
              <meshStandardMaterial
                color="#F5C518"
                transparent
                opacity={emphasize ? 0.72 : 0.42}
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
  const lampsOn = officeLevel >= 2;
  const starter = REGION_META.starter.bounds;
  const signRegion = nextSignRegion(unlockedRegions);
  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[
          (YARD_RIM.minX + YARD_RIM.maxX) / 2,
          0,
          (YARD_RIM.minZ + YARD_RIM.maxZ) / 2,
        ]}
        receiveShadow
        raycast={() => null}
      >
        <planeGeometry args={[YARD_RIM.maxX - YARD_RIM.minX, YARD_RIM.maxZ - YARD_RIM.minZ]} />
        <SeasonGroundMat />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[
          (YARD_SITE_WORLD.minX + YARD_SITE_WORLD.maxX) / 2,
          0.02,
          (YARD_SITE_WORLD.minZ + YARD_SITE_WORLD.maxZ) / 2,
        ]}
        receiveShadow
        raycast={() => null}
      >
        <planeGeometry
          args={[YARD_SITE_WORLD.maxX - YARD_SITE_WORLD.minX, YARD_SITE_WORLD.maxZ - YARD_SITE_WORLD.minZ]}
        />
        <SiteGroundMat />
      </mesh>
      {YARD_CURB_EDGES.map((edge) => (
        <mesh
          key={`${edge.x}-${edge.z}`}
          position={[edge.x, 0.04, edge.z]}
          receiveShadow
          castShadow
          raycast={() => null}
        >
          <boxGeometry args={[edge.w, 0.062, edge.d]} />
          <meshStandardMaterial color="#b39d84" roughness={0.68} metalness={0.06} />
        </mesh>
      ))}
      {ACTIVE_REGION_IDS.map((id) => (
        <GroundPatch
          key={id}
          region={id}
          unlocked={
            unlockedRegions.includes(id) ||
            (id === "hangar" && unlockedRegions.includes("gravelYard")) ||
            (id === "diamondYard" && unlockedRegions.includes("outer"))
          }
          unlockable={unlockableRegions.includes(id)}
          showSign={signRegion === id}
          reveal={revealRegion === id}
          emphasize={emphasizeRegion === id}
        />
      ))}

      {unlockedRegions.includes("starter") ? (
        <>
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

      {[
        [-29.4, -10.2, 2.5, false, "pine"],
        [-29.1, 9.6, 2.15, true, "birch"],
        [-29.3, 20.4, 2.05, false, "oak"],
        [29.4, -10.4, 2.45, true, "cypress"],
        [29.1, 10.2, 2.3, false, "autumn"],
        [29.3, 20.8, 2.1, true, "willow"],
        [-12.4, -29.2, 2.25, false, "blossom"],
        [12.6, -29.1, 2.15, true, "pine"],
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
      <YardTree x={-6.6} z={-5.6} scale={2.35} kind="oak" />
      <YardTree x={6.7} z={-5.4} scale={2.2} flip kind="pine" />
      <YardTree x={-6.4} z={5.7} scale={2.25} kind="blossom" />
      <YardTree x={6.5} z={5.8} scale={2.1} flip kind="birch" />
      <YardTree x={-7.1} z={-6.2} scale={1.95} flip kind="willow" />
      <YardTree x={7.2} z={-6.0} scale={2.05} kind="cypress" />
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
  return (
    <>
      <color attach="background" args={[SKY]} />
      <fog attach="fog" args={["#8FDBFB", 420, 820]} />
      <hemisphereLight args={["#FFF6DE", "#5E8A45", 0.78]} />
      <directionalLight
        position={[12, 20, 7]}
        intensity={1.72}
        color="#FFF4D2"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={140}
        shadow-camera-left={-64}
        shadow-camera-right={64}
        shadow-camera-top={64}
        shadow-camera-bottom={-64}
        shadow-bias={-0.00025}
      />
      <ambientLight intensity={0.18} />
    </>
  );
}
