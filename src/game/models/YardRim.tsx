"use client";

import { SeasonGroundMat, YARD_MAPS, useYardMap } from "../look/yardMaps";
import { Barrier, Bush, Cone, Drum, Rock } from "./Props";
import { YARD_MAP_WORLD } from "../look/yardSeason";
import { YARD_RIM } from "./yardRimBounds";

const SKIP = () => null;

function CliffFace({
  width,
  position,
  rotationY,
}: {
  width: number;
  position: [number, number, number];
  rotationY: number;
}) {
  const map = useYardMap(YARD_MAPS.cliff, Math.max(2, width / 8), 1, false);
  return (
    <mesh position={position} rotation={[0, rotationY, 0]} receiveShadow raycast={SKIP}>
      <planeGeometry args={[width, YARD_RIM.drop]} />
      <meshStandardMaterial map={map} roughness={0.94} metalness={0} />
    </mesh>
  );
}

export function YardRim() {
  const spanX = YARD_RIM.maxX - YARD_RIM.minX;
  const spanZ = YARD_RIM.maxZ - YARD_RIM.minZ;
  const midX = (YARD_RIM.minX + YARD_RIM.maxX) / 2;
  const midZ = (YARD_RIM.minZ + YARD_RIM.maxZ) / 2;
  const faceY = -YARD_RIM.drop / 2;
  const floorY = -YARD_RIM.drop - 0.02;

  return (
    <group>
      <CliffFace width={spanX + 260} position={[midX, faceY, YARD_RIM.maxZ + 0.02]} rotationY={0} />
      <CliffFace width={spanZ + 260} position={[YARD_RIM.maxX + 0.02, faceY, midZ]} rotationY={Math.PI / 2} />

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[
          (YARD_MAP_WORLD.minX + YARD_MAP_WORLD.maxX) / 2,
          floorY - 0.04,
          (YARD_MAP_WORLD.minZ + YARD_MAP_WORLD.maxZ) / 2,
        ]}
        receiveShadow
        raycast={SKIP}
      >
        <planeGeometry
          args={[YARD_MAP_WORLD.maxX - YARD_MAP_WORLD.minX, YARD_MAP_WORLD.maxZ - YARD_MAP_WORLD.minZ]}
        />
        <SeasonGroundMat />
      </mesh>

      {[
        [-18.4, YARD_RIM.maxZ - 1.15, 1.15, 0.4],
        [-11.2, YARD_RIM.maxZ - 0.9, 0.9, 1.3],
        [8.6, YARD_RIM.maxZ - 1.05, 1.05, 2.1],
        [16.8, YARD_RIM.maxZ - 0.85, 0.85, 0.7],
        [YARD_RIM.maxX - 1.05, -6.4, 1.1, 1.8],
        [YARD_RIM.maxX - 0.9, 4.8, 0.95, 0.2],
        [YARD_RIM.maxX - 1.1, 14.6, 1.2, 2.4],
      ].map(([x, z, scale, rot]) => (
        <Rock key={`${x}-${z}`} position={[x, 0.08, z]} scale={scale * 1.35} rot={rot} />
      ))}
      <Bush position={[-15.2, 0, YARD_RIM.maxZ - 1.3]} scale={1.15} />
      <Bush position={[12.4, 0, YARD_RIM.maxZ - 1.2]} scale={1.05} />
      <Bush position={[YARD_RIM.maxX - 1.25, 0, 9.4]} scale={1.1} />
      <Cone position={[-4.6, 0, YARD_RIM.maxZ - 1.35]} />
      <Cone position={[-3.9, 0, YARD_RIM.maxZ - 1.55]} />
      <Barrier position={[2.4, 0, YARD_RIM.maxZ - 1.4]} rot={0.08} />
      <Drum position={[YARD_RIM.maxX - 1.5, 0, -1.6]} color="#1D4ED8" />
      <Drum position={[YARD_RIM.maxX - 1.7, 0, -1.05]} />
    </group>
  );
}
