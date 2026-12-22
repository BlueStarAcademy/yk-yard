"use client";

import { REGION_IDS, REGION_META, type RegionId } from "@/src/lib/layout";
import { PALETTE } from "../look/palette";
import { SoftBox } from "./CuteBits";
import { Barrier, Cloud, Cone, FenceLine, Flower, Lamp, LockedSign, Tree } from "./Props";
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
              color={unlockable ? "#F5C518" : "#D6EEF8"}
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
      <Cloud position={[-7.2, 4.4, -7.4]} scale={1.15} />
      <Cloud position={[6.6, 4.7, -7.8]} scale={1.05} />
      <Cloud position={[0.2, 5.0, -8.6]} scale={1.28} />
      <Flower position={[-2.4, 0, 4.6]} color="#F472B6" />
      <Flower position={[-2.0, 0, 4.95]} color="#FDE68A" />
      <Flower position={[2.6, 0, 4.5]} color="#FB7185" />
      <Flower position={[2.95, 0, 4.9]} color="#F9A8D4" />
      <Flower position={[-4.6, 0, -2.2]} color="#FDE68A" />
      <Flower position={[4.7, 0, -2.4]} color="#F472B6" />
      <Flower position={[-1.8, 0, -4.4]} color="#FB7185" />
      <Flower position={[1.9, 0, 2.2]} color="#FDE68A" />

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
      {[-14, -9, -4, 2, 8, 13].map((x, i) => {
        const h = 1.6 + (i % 3) * 0.55;
        return (
          <group key={x} position={[x, 0, -15.2]}>
            <mesh position={[0, h / 2, 0]} castShadow>
              <boxGeometry args={[1.5, h, 1.2]} />
              <ToonMat color={i % 2 ? "#F8FAFC" : "#FDE68A"} />
            </mesh>
            <mesh position={[0, h + 0.16, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[1.12, 0.4, 4]} />
              <ToonMat color={i % 2 ? PALETTE.ykBlue : PALETTE.ykRed} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[-22, 0.55, -8]} castShadow>
        <boxGeometry args={[6.4, 1.1, 4.2]} />
        <ToonMat color={PALETTE.grassDark} />
      </mesh>
      <mesh position={[23, 0.6, -7]} castShadow>
        <boxGeometry args={[6.8, 1.2, 4.4]} />
        <ToonMat color="#4D9A3C" />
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

      <SoftBox args={[2.14, 0.76, 0.16]} radius={0.03} color={PALETTE.ykRed} position={[0, 0.64, 5.55]} />
      <mesh position={[0, 0.2, 5.55]}>
        <cylinderGeometry args={[0.06, 0.07, 0.4, 10]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <SoftBox args={[1.52, 0.3, 0.06]} radius={0.02} color={PALETTE.cabin} position={[0, 0.64, 5.64]} />
    </group>
  );
}

export function Lights() {
  return (
    <>
      <color attach="background" args={[PALETTE.sky]} />
      <fog attach="fog" args={[PALETTE.fog, 88, 170]} />
      <hemisphereLight args={["#FFF7D6", "#7BC85A", 1.02]} />
      <directionalLight
        position={[10, 18, 8]}
        intensity={1.55}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={90}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
      />
      <ambientLight intensity={0.28} />
    </>
  );
}
