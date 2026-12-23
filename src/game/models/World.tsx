"use client";

import { REGION_IDS, REGION_META, type RegionId } from "@/src/lib/layout";
import { PALETTE } from "../look/palette";
import { Barrier, Cone, FenceLine, Lamp, LockedSign, Tree } from "./Props";
import { ToonMat } from "./ToonMat";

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
  const color = !unlocked
    ? unlockable
      ? "#6B8F4E"
      : "#4B6B3A"
    : paved && region === "starter"
      ? PALETTE.pave
      : region === "hangar"
        ? "#B08958"
        : PALETTE.dirt;
  return (
    <group scale={reveal ? 1.02 : 1}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, unlocked ? 0.005 : -0.01, cz]} receiveShadow raycast={() => null}>
        <planeGeometry args={[w, d]} />
        <ToonMat color={color} />
      </mesh>
      {!unlocked ? (
        <>
          <FenceLine from={[b.minX, b.minZ]} to={[b.maxX, b.minZ]} locked={!unlockable} />
          <FenceLine from={[b.minX, b.maxZ]} to={[b.maxX, b.maxZ]} locked={!unlockable} />
          <FenceLine from={[b.minX, b.minZ]} to={[b.minX, b.maxZ]} locked={!unlockable} />
          <FenceLine from={[b.maxX, b.minZ]} to={[b.maxX, b.maxZ]} locked={!unlockable} />
          <Tree position={[cx - 1.6, 0, cz]} scale={1.15} />
          <Tree position={[cx + 1.8, 0, cz + 1.1]} scale={0.9} />
          <Tree position={[cx + 0.2, 0, cz - 1.4]} scale={1.05} />
          <LockedSign position={[cx, 0, cz + 0.2]} ready={unlockable} />
          <mesh position={[cx, 1.1, cz]} raycast={() => null}>
            <sphereGeometry args={[emphasize || unlockable ? 3.9 : 3.4, 12, 12]} />
            <meshStandardMaterial
              color={unlockable ? "#FEF3C7" : "#D6EEF8"}
              transparent
              opacity={emphasize ? 0.34 : unlockable ? 0.22 : 0.18}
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
      ) : reveal ? (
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
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 2]} receiveShadow raycast={() => null}>
        <planeGeometry args={[56, 52]} />
        <ToonMat color={PALETTE.grass} />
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

      {paved ? (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.02, 5.4]} receiveShadow>
            <planeGeometry args={[2.4, 5.4]} />
            <ToonMat color={PALETTE.concrete} />
          </mesh>
          {unlockedRegions.includes("workshop") ? (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.02, 9.4]} receiveShadow>
              <planeGeometry args={[2.2, 4.2]} />
              <ToonMat color={PALETTE.pave} />
            </mesh>
          ) : null}
          {unlockedRegions.includes("hangar") ? (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10.4, 0.02, 0.4]} receiveShadow>
              <planeGeometry args={[6.4, 2.1]} />
              <ToonMat color={PALETTE.pave} />
            </mesh>
          ) : null}
        </>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 5.5]} receiveShadow>
          <planeGeometry args={[1.8, 4.6]} />
          <ToonMat color={PALETTE.dirtDark} />
        </mesh>
      )}

      <mesh position={[0, -0.35, -18]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[70, 16]} />
        <ToonMat color={PALETTE.water} roughness={0.22} />
      </mesh>
      {[-14, -9, -4, 2, 8, 13].map((x, i) => (
        <mesh key={x} position={[x, 0.85 + (i % 2) * 0.35, -15.2]} castShadow>
          <boxGeometry args={[1.5, 1.6 + (i % 3) * 0.55, 1.2]} />
          <ToonMat color={i % 2 ? "#93C5FD" : "#FDE68A"} />
        </mesh>
      ))}
      <mesh position={[-22, 1.8, -8]} castShadow>
        <coneGeometry args={[3.2, 4.2, 8]} />
        <ToonMat color={PALETTE.grassDark} />
      </mesh>
      <mesh position={[23, 2, -7]} castShadow>
        <coneGeometry args={[3.6, 4.6, 8]} />
        <ToonMat color="#4D7C3A" />
      </mesh>
      <Tree position={[-8.2, 0, -6.6]} />
      <Tree position={[8.4, 0, -6.2]} scale={0.85} />
      <Tree position={[-7.6, 0, 6.4]} scale={1.1} />

      <Cone position={[-1.4, 0, 4.4]} />
      <Cone position={[-0.9, 0, 4.7]} />
      <Barrier position={[1.6, 0, 5.1]} rot={0.2} />
      <Lamp position={[-6.2, 0, 4.6]} on={lampsOn} />
      <Lamp position={[6.4, 0, 4.2]} on={lampsOn} />
      <Lamp position={[-6.4, 0, -4.8]} on={lampsOn} />
      <Lamp position={[6.2, 0, -5.1]} on={officeLevel >= 3} />

      <mesh position={[0, 0.62, 5.55]} castShadow>
        <boxGeometry args={[2.1, 0.72, 0.12]} />
        <ToonMat color={PALETTE.ykRed} />
      </mesh>
      <mesh position={[0, 0.2, 5.55]}>
        <boxGeometry args={[0.12, 0.4, 0.12]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <mesh position={[0, 0.62, 5.62]}>
        <boxGeometry args={[1.5, 0.28, 0.04]} />
        <ToonMat color={PALETTE.cabin} />
      </mesh>
    </group>
  );
}

export function Lights() {
  return (
    <>
      <color attach="background" args={[PALETTE.sky]} />
      <fog attach="fog" args={[PALETTE.fog, 96, 180]} />
      <hemisphereLight args={["#FFF4D6", "#6B8F4E", 0.9]} />
      <directionalLight
        position={[10, 18, 8]}
        intensity={1.45}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={90}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
      />
      <ambientLight intensity={0.22} />
    </>
  );
}
