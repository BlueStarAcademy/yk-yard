"use client";

import { Gloss, Lamp, Rubber, Steel } from "./CastMaterials";

export const CAST_ICON_IDS = [
  "dirt",
  "gravel",
  "steel",
  "gold",
  "diamond",
  "stamina",
  "ticket",
  "heavyCoin",
  "part",
  "truck",
] as const;

export type CastIconId = (typeof CAST_ICON_IDS)[number];

export function CastIcon({ id }: { id: string }) {
  if (id === "dirt") {
    return (
      <group>
        <mesh position={[0, 0.18, 0]} castShadow>
          <sphereGeometry args={[0.42, 18, 14]} />
          <meshStandardMaterial color="#c4843a" roughness={0.72} />
        </mesh>
        <mesh position={[0.16, 0.28, 0.08]} castShadow>
          <sphereGeometry args={[0.26, 16, 12]} />
          <meshStandardMaterial color="#e0a85a" roughness={0.68} />
        </mesh>
        <mesh position={[-0.18, 0.22, -0.06]} castShadow>
          <sphereGeometry args={[0.22, 16, 12]} />
          <meshStandardMaterial color="#a56b32" roughness={0.74} />
        </mesh>
      </group>
    );
  }
  if (id === "gravel") {
    return (
      <group>
        {[
          [0, 0.18, 0, 0.22, "#c4b5a0"],
          [0.22, 0.14, 0.1, 0.16, "#9ca3af"],
          [-0.2, 0.13, 0.08, 0.15, "#d6d3d1"],
          [0.08, 0.16, -0.18, 0.14, "#a8a29e"],
          [-0.08, 0.28, -0.04, 0.13, "#e7e5e4"],
        ].map(([x, y, z, r, color], index) => (
          <mesh key={index} position={[x as number, y as number, z as number]} castShadow>
            <dodecahedronGeometry args={[r as number, 0]} />
            <meshStandardMaterial color={color as string} roughness={0.55} />
          </mesh>
        ))}
      </group>
    );
  }
  if (id === "steel") {
    return (
      <group rotation={[0.2, 0.5, 0.1]}>
        {[-0.16, 0, 0.16].map((z, index) => (
          <mesh key={z} position={[0, 0.12 + index * 0.02, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.9, 10]} />
            <Steel color={index === 1 ? "#94a3b8" : "#64748b"} />
          </mesh>
        ))}
      </group>
    );
  }
  if (id === "gold") {
    return (
      <group rotation={[0.4, 0.3, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.38, 0.38, 0.1, 24]} />
          <Gloss color="#f5c518" roughness={0.18} metalness={0.55} />
        </mesh>
        <mesh>
          <torusGeometry args={[0.28, 0.035, 10, 24]} />
          <Gloss color="#fde68a" metalness={0.4} />
        </mesh>
      </group>
    );
  }
  if (id === "diamond") {
    return (
      <group rotation={[0.2, 0.5, 0]}>
        <mesh castShadow>
          <octahedronGeometry args={[0.4, 0]} />
          <meshPhysicalMaterial color="#67e8f9" roughness={0.08} metalness={0.12} clearcoat={1} transmission={0.2} />
        </mesh>
      </group>
    );
  }
  if (id === "stamina") {
    return (
      <group rotation={[0, 0.2, -0.4]}>
        <mesh castShadow>
          <coneGeometry args={[0.16, 0.7, 3]} />
          <Lamp color="#facc15" />
        </mesh>
        <mesh position={[0.08, -0.18, 0]} rotation={[0, 0, 0.5]}>
          <boxGeometry args={[0.18, 0.28, 0.08]} />
          <Gloss color="#f59e0b" />
        </mesh>
      </group>
    );
  }
  if (id === "ticket") {
    return (
      <group rotation={[0.3, 0.4, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.78, 0.08, 0.46]} />
          <Gloss color="#fb7185" />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[0.5, 0.02, 0.08]} />
          <Gloss color="#fff7ed" />
        </mesh>
      </group>
    );
  }
  if (id === "heavyCoin") {
    return (
      <group rotation={[0.35, 0.25, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.38, 0.38, 0.1, 24]} />
          <Gloss color="#f97316" roughness={0.2} metalness={0.4} />
        </mesh>
        <mesh>
          <torusGeometry args={[0.26, 0.04, 10, 24]} />
          <Gloss color="#fdba74" />
        </mesh>
      </group>
    );
  }
  if (id === "part") {
    return (
      <group rotation={[0.5, 0.4, 0.2]}>
        <mesh castShadow>
          <torusGeometry args={[0.28, 0.1, 10, 16]} />
          <Steel color="#94a3b8" />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]} position={[Math.cos((i * Math.PI) / 3) * 0.34, Math.sin((i * Math.PI) / 3) * 0.34, 0]} castShadow>
            <boxGeometry args={[0.12, 0.16, 0.1]} />
            <Steel color="#cbd5e1" />
          </mesh>
        ))}
      </group>
    );
  }
  return (
    <group>
      <mesh position={[-0.28, 0.28, 0]} castShadow>
        <boxGeometry args={[0.36, 0.32, 0.4]} />
        <Gloss color="#1d4ed8" />
      </mesh>
      <mesh position={[0.22, 0.24, 0]} castShadow>
        <boxGeometry args={[0.62, 0.28, 0.42]} />
        <Gloss color="#f5c518" />
      </mesh>
      <mesh position={[-0.28, 0.12, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.08, 12]} />
        <Rubber />
      </mesh>
      <mesh position={[0.28, 0.12, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.08, 12]} />
        <Rubber />
      </mesh>
    </group>
  );
}
