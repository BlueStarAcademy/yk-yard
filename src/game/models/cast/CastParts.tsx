"use client";

import { RoundedBox } from "@react-three/drei";
import { Gloss, Rubber, Steel } from "./CastMaterials";

export function TrackPair({
  length = 1.15,
  z = 0.34,
  y = 0.16,
}: {
  length?: number;
  z?: number;
  y?: number;
}) {
  return (
    <>
      {([-z, z] as const).map((zz) => (
        <group key={zz} position={[0, y, zz]}>
          <RoundedBox args={[length, 0.24, 0.28]} radius={0.1} smoothness={3} castShadow>
            <Rubber />
          </RoundedBox>
          {[-length * 0.34, 0, length * 0.34].map((x) => (
            <mesh key={x} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.09, 0.3, 14]} />
              <Steel color="#4b5563" />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}

export function Tire({
  position,
  radius = 0.2,
  width = 0.14,
  rim = "#d1d5db",
}: {
  position: [number, number, number];
  radius?: number;
  width?: number;
  rim?: string;
}) {
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, width, 20]} />
        <Rubber />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.48, radius * 0.48, width + 0.02, 16]} />
        <Gloss color={rim} roughness={0.22} metalness={0.3} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.16, radius * 0.16, width + 0.04, 12]} />
        <Steel color="#6b7280" />
      </mesh>
    </group>
  );
}

export function SoftBody({
  args,
  color,
  position,
  rotation,
  radius = 0.06,
}: {
  args: [number, number, number];
  color: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
}) {
  const maxR = Math.min(args[0], args[1], args[2]) / 2 - 0.004;
  return (
    <RoundedBox
      args={args}
      radius={Math.min(radius, maxR)}
      smoothness={3}
      position={position}
      rotation={rotation}
      castShadow
    >
      <Gloss color={color} />
    </RoundedBox>
  );
}
