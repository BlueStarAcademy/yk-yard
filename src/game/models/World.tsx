"use client";

import { CircleGeometry } from "three";
import {
  ACTIVE_REGION_IDS,
  DECOR_YARD_SCALE,
  REGION_META,
  nextSignRegion,
  regionLockedSignLabel,
  type RegionId,
} from "@/src/lib/layout";
import {
  SeasonGroundMat,
  SiteGroundMat,
  YardSprite,
  yardTreeKindsForMonth,
  yardTreeLook,
  yardTreeShadow,
  type YardTreeKind,
} from "../look/yardMaps";
import { useYardMonth } from "../look/yardMonthView";
import { yardShowsFlowers } from "../look/yardSeason";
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
import { YardFence } from "./YardFence";
import { YardRoads } from "./YardRoads";
import { YARD_RIM } from "./yardRimBounds";

const TREE_SHADOW = new CircleGeometry(1, 12);

const SKY = "#20BBFB";

function hashRegion(id: string) {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return hash >>> 0;
}

function regionTrees(
  region: RegionId,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  kinds: YardTreeKind[],
) {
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
    const kind = kinds[(seed + i * 5) % kinds.length];
    const tall = kind === "cypress" || kind === "pine" || kind === "birch" || kind === "tall" || kind === "snowPine" || kind === "snowCypress" || kind === "bare";
    trees.push({
      x,
      z,
      scale: ((tall ? 1.7 : 1.9) + ((seed >>> (i + 2)) % 6) * 0.12) * DECOR_YARD_SCALE,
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
  const month = useYardMonth();
  const tree = yardTreeLook(kind, month);
  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[x, 0.03, z]}
        scale={scale * 0.28}
        geometry={TREE_SHADOW}
        raycast={() => null}
      >
        <meshBasicMaterial color={yardTreeShadow(month)} transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <YardSprite
        src={tree.src}
        position={[x, 0.02, z]}
        scale={scale}
        aspect={tree.aspect}
        flip={flip}
        anchor="bottom"
        color={tree.tint}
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
  const month = useYardMonth();
  const b = REGION_META[region].bounds;
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;
  const signX = cx;
  const signZ = cz;
  return (
    <group scale={reveal ? 1.02 : 1}>
      {!unlocked ? (
        <>
          {regionTrees(region, b, yardTreeKindsForMonth(month)).map((tree) => (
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
  const month = useYardMonth();
  const lampsOn = officeLevel >= 2;
  const starter = REGION_META.starter.bounds;
  const signRegion = nextSignRegion(unlockedRegions);
  const flowersOn = yardShowsFlowers(month);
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
          (YARD_RIM.minX + YARD_RIM.maxX) / 2,
          0.012,
          (YARD_RIM.minZ + YARD_RIM.maxZ) / 2,
        ]}
        receiveShadow
        raycast={() => null}
      >
        <planeGeometry args={[YARD_RIM.maxX - YARD_RIM.minX, YARD_RIM.maxZ - YARD_RIM.minZ]} />
        <SiteGroundMat />
      </mesh>
      <YardFence unlockedRegions={unlockedRegions} />
      <YardRoads unlockedRegions={unlockedRegions} />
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
        [-34.8, -10.2, 2.5, false, "pine"],
        [-34.5, 9.6, 2.15, true, "birch"],
        [-34.7, 20.4, 2.05, false, "oak"],
        [34.8, -10.4, 2.45, true, "cypress"],
        [34.5, 10.2, 2.3, false, "autumn"],
        [34.7, 20.8, 2.1, true, "willow"],
        [-12.4, -34.6, 2.25, false, "blossom"],
        [12.6, -34.5, 2.15, true, "pine"],
      ].map(([x, z, s, flip, kind]) => (
        <YardTree
          key={`${x}-${z}`}
          x={x as number}
          z={z as number}
          scale={(s as number) * DECOR_YARD_SCALE}
          flip={Boolean(flip)}
          kind={kind as YardTreeKind}
        />
      ))}
      <YardTree x={-9.5} z={-10.35} scale={2.2 * DECOR_YARD_SCALE} kind="oak" />
      <YardTree x={8.9} z={-10.3} scale={2.1 * DECOR_YARD_SCALE} flip kind="pine" />
      <YardTree x={-9.3} z={11.7} scale={2.05 * DECOR_YARD_SCALE} kind="blossom" />
      <YardTree x={1.8} z={11.8} scale={2.0 * DECOR_YARD_SCALE} flip kind="birch" />
      <Bush position={[-9.55, 0, 11.9]} />
      <Bush position={[9.2, 0, -0.4]} scale={1.05} />
      <Rock position={[-9.4, 0.1, 11.6]} scale={1.1} rot={0.3} />
      <Rock position={[8.9, 0.1, -10.2]} rot={1.2} />

      {flowersOn ? (
        <>
          <Flower position={[-9.4, 0, -10.35]} />
          <Flower position={[-9.1, 0, -10.5]} color="#FDE68A" />
          <Flower position={[1.6, 0, 11.7]} color="#FB7185" />
          <Flower position={[1.9, 0, 11.9]} />
        </>
      ) : null}

      <Cone position={[-1.5, 0, 2.2]} />
      <Cone position={[-1.0, 0, 2.5]} />
      <Barrier position={[1.7, 0, 2.4]} rot={0.2} />
      <Drum position={[-2.2, 0, -1.6]} color={PALETTE.ykBlue} />
      <Drum position={[2.3, 0, -1.5]} color={PALETTE.ykRed} />
      <Pallet position={[2.4, 0, 2.6]} />
      <Lamp position={[-2.4, 0, 4.8]} on={lampsOn} />
      <Lamp position={[2.4, 0, 4.8]} on={lampsOn} />
      <Lamp position={[-2.4, 0, -4.6]} on={lampsOn} />
      <Lamp position={[2.4, 0, -4.6]} on={officeLevel >= 3} />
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
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={180}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
        shadow-bias={-0.00025}
      />
      <ambientLight intensity={0.18} />
    </>
  );
}
