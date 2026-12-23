"use client";

import { GroundMat, YARD_MAPS, useYardMap } from "../look/yardMaps";
import { Barrier, Bush, Cone, Drum, Rock } from "./Props";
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
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[midX, 0.012, YARD_RIM.maxZ - 0.55]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[spanX, 1.15]} />
        <GroundMat src={YARD_MAPS.dirt} repeat={[spanX / 6, 0.4]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[YARD_RIM.maxX - 0.55, 0.012, midZ]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[1.15, spanZ]} />
        <GroundMat src={YARD_MAPS.gravel} repeat={[0.4, spanZ / 6]} />
      </mesh>

      <CliffFace width={spanX + 260} position={[midX, faceY, YARD_RIM.maxZ + 0.02]} rotationY={0} />
      <CliffFace width={spanZ + 260} position={[YARD_RIM.maxX + 0.02, faceY, midZ]} rotationY={Math.PI / 2} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[midX, floorY - 0.04, midZ]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[920, 920]} />
        <GroundMat src={YARD_MAPS.grass} repeat={[78, 78]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[midX, floorY + 0.02, YARD_RIM.maxZ + 5.2]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[spanX + 280, 7.2]} />
        <GroundMat src={YARD_MAPS.gravel} repeat={[22, 1.1]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[midX, floorY + 0.03, YARD_RIM.maxZ + 9.4]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[spanX + 320, 3.4]} />
        <meshStandardMaterial color="#4B5160" roughness={0.88} metalness={0.02} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[midX, floorY + 0.04, YARD_RIM.maxZ + 9.4]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[spanX + 320, 0.18]} />
        <meshStandardMaterial color="#E2C15A" roughness={0.7} metalness={0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[YARD_RIM.maxX + 8.2, floorY, midZ]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[5.2, spanZ + 280]} />
        <GroundMat src={YARD_MAPS.dirt} repeat={[0.8, 22]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[YARD_RIM.maxX + 4.6, floorY + 0.02, midZ]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[6.4, spanZ + 280]} />
        <GroundMat src={YARD_MAPS.gravel} repeat={[1, 22]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[YARD_RIM.maxX + 28, floorY + 0.03, midZ]} receiveShadow raycast={SKIP}>
        <planeGeometry args={[3.2, spanZ + 320]} />
        <meshStandardMaterial color="#4B5160" roughness={0.88} metalness={0.02} />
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
