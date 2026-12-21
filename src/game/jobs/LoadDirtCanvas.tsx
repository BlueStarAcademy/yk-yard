"use client";

import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { Excavator } from "../models/Excavator";
import { DumpTruck } from "../models/Props";
import { Lights } from "../models/World";
import { PALETTE } from "../look/palette";
import { ToonMat } from "../models/ToonMat";
import { Cone, Barrier, Tree } from "../models/Props";

export function LoadDirtCanvas({
  excavatorScale,
  excavatorLevel,
  loads,
  targetLoads = 6,
  working,
  swing,
  flash,
  ground = PALETTE.dirt,
}: {
  excavatorScale: number;
  excavatorLevel: number;
  loads: number;
  targetLoads?: number;
  working: boolean;
  swing: number;
  flash: "perfect" | "good" | "miss" | null;
  ground?: string;
}) {
  return (
    <Canvas
      shadows
      camera={{ position: [11.4, 12.2, 11.4], fov: 38 }}
      style={{ width: "100%", height: "100%", touchAction: "none" }}
    >
      <Lights />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[11, 32]} />
        <ToonMat color={ground} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <circleGeometry args={[4.6, 24]} />
        <ToonMat color={PALETTE.dirtDark} />
      </mesh>
      {[-2.4, -1.6, -0.9].map((x, i) => (
        <mesh key={x} position={[x, 0.32, -1.6 + i * 0.15]} castShadow>
          <coneGeometry args={[0.58, 0.62, 8]} />
          <ToonMat color={PALETTE.dirtLite} />
        </mesh>
      ))}
      <group position={[-1.15, 0, 0.15]}>
        <Excavator
          scale={excavatorScale}
          level={excavatorLevel}
          working={working}
          swing={swing}
        />
      </group>
      <group position={[2.25, 0, 0.55]}>
        <DumpTruck fill={Math.min(1, loads / Math.max(1, targetLoads))} lights />
      </group>
      <Cone position={[3.4, 0, -1.2]} />
      <Barrier position={[-3.5, 0, 1.8]} rot={0.4} />
      <Tree position={[-4.6, 0, -3.2]} />
      {flash ? (
        <mesh position={[0, 2.4, 0]}>
          <sphereGeometry args={[0.18, 10, 10]} />
          <meshStandardMaterial
            color={flash === "perfect" ? "#F5C518" : flash === "good" ? "#60A5FA" : "#F87171"}
            emissive={flash === "perfect" ? "#F5C518" : flash === "good" ? "#60A5FA" : "#F87171"}
            emissiveIntensity={1.2}
          />
        </mesh>
      ) : null}
      <ContactShadows opacity={0.32} scale={16} blur={2} far={6} />
    </Canvas>
  );
}
