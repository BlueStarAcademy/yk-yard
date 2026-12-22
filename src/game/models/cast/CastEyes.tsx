"use client";

import { RoundedBox } from "@react-three/drei";

export function CastEyes({
  blink = false,
  scale = 1,
}: {
  blink?: boolean;
  scale?: number;
}) {
  const lid = blink ? 0.08 : 1;
  return (
    <group scale={scale}>
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * 0.12, 0.02, 0]} scale={[1, lid, 1]}>
          <mesh>
            <sphereGeometry args={[0.1, 20, 20]} />
            <meshStandardMaterial color="#ffffff" roughness={0.16} />
          </mesh>
          <mesh position={[0.016, -0.01, 0.066]}>
            <sphereGeometry args={[0.048, 14, 14]} />
            <meshStandardMaterial color="#16324f" roughness={0.2} />
          </mesh>
          <mesh position={[0.034, 0.024, 0.09]}>
            <sphereGeometry args={[0.018, 10, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.1} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.09, 0.05]} rotation={[Math.PI / 2, 0, Math.PI]}>
        <torusGeometry args={[0.05, 0.009, 8, 14, Math.PI]} />
        <meshStandardMaterial color="#16324f" roughness={0.4} />
      </mesh>
    </group>
  );
}

export function GlassCab({
  width = 0.56,
  height = 0.5,
  depth = 0.52,
  blink = false,
  roof = "#1f2937",
  eyeScale = 1.05,
}: {
  width?: number;
  height?: number;
  depth?: number;
  blink?: boolean;
  roof?: string;
  eyeScale?: number;
}) {
  return (
    <group>
      <RoundedBox args={[width, height, depth]} radius={0.05} smoothness={3}>
        <meshPhysicalMaterial
          color="#8fd4f7"
          roughness={0.08}
          metalness={0.05}
          transparent
          opacity={0.42}
          clearcoat={1}
          clearcoatRoughness={0.08}
        />
      </RoundedBox>
      {(
        [
          [0, height / 2, depth / 2, width, 0.03, 0.03],
          [0, -height / 2, depth / 2, width, 0.03, 0.03],
          [-width / 2, 0, depth / 2, 0.03, height, 0.03],
          [width / 2, 0, depth / 2, 0.03, height, 0.03],
        ] as Array<[number, number, number, number, number, number]>
      ).map(([x, y, z, w, h, d]) => (
        <mesh key={`${x}-${y}`} position={[x, y, z]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#1f2937" roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, height * 0.54, 0]}>
        <boxGeometry args={[width + 0.08, 0.07, depth + 0.08]} />
        <meshPhysicalMaterial color={roof} roughness={0.26} metalness={0.18} clearcoat={0.75} clearcoatRoughness={0.18} />
      </mesh>
      <group position={[0, 0.02, depth * 0.28]}>
        <CastEyes blink={blink} scale={eyeScale} />
      </group>
    </group>
  );
}
