"use client";

import { Canvas } from "@react-three/fiber";
import type { JobMode } from "@/src/lib/balance";
import { CastLights, CastMachine } from "@/src/game/models/cast/CastMachines";
import { Steel } from "@/src/game/models/cast/CastMaterials";
import { DirtPile, DumpTruck } from "@/src/game/models/Props";

export function JobCanvas({
  mode,
  loads,
  targetLoads,
  working,
  flash,
  pulse = 0,
  slot = 0,
  timingHot = "idle",
}: {
  mode: JobMode;
  excavatorScale: number;
  excavatorLevel: number;
  loads: number;
  targetLoads: number;
  working: boolean;
  swing: number;
  flash: "perfect" | "good" | "miss" | null;
  pulse?: number;
  slot?: number;
  ground: string;
  timingHot?: "perfect" | "good" | "idle";
}) {
  const fill = Math.min(1, loads / Math.max(1, targetLoads));
  return (
    <div className={`yk-job-cast is-${mode}${working ? " is-working" : ""}`}>
      <Canvas
        shadows
        camera={{ position: [4.2, 2.6, 4.8], fov: 34, near: 0.1, far: 40 }}
        onCreated={({ camera }) => camera.lookAt(0, 0.5, 0)}
        style={{ width: "100%", height: "100%" }}
      >
        <CastLights />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
          <circleGeometry args={[4.2, 40]} />
          <meshStandardMaterial color="#b08958" roughness={0.94} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
          <ringGeometry args={[3.55, 3.85, 40]} />
          <meshStandardMaterial color="#6b6256" roughness={0.8} metalness={0.08} />
        </mesh>
        {mode === "scoop" ? (
          <>
            <group position={[-1.15, 0, 0.2]} scale={1.05}>
              <CastMachine brandId="yanmar" animate driving={working} />
            </group>
            <group position={[1.28, 0, 0.08]} rotation={[0, -0.7, 0]} scale={0.92}>
              <DumpTruck fill={fill} lights />
            </group>
          </>
        ) : null}
        {mode === "runner" ? (
          <>
            <group position={[-1.2, 0, 0.15]}>
              <CastMachine brandId="wirtgen" animate driving={working} />
            </group>
            <group position={[1.15, 0, -0.1]}>
              <CastMachine brandId="kleemann" animate />
            </group>
            <group position={[0.15, 0, 0.85]} scale={0.72 + pulse * 0.12}>
              <DirtPile fill={0.45 + pulse * 0.4} color="#c4b5a0" shade="#8a8175" />
            </group>
          </>
        ) : null}
        {mode === "puzzle" ? (
          <>
            <group position={[-1.2, 0, 0.1]}>
              <CastMachine brandId="manitou" animate driving />
            </group>
            {[0, 1, 2].map((index) => (
              <mesh key={index} position={[0.4 + index * 0.7, 0.16, 0.7]} castShadow>
                <cylinderGeometry args={[0.22, 0.26, 0.18 + (index === slot ? 0.12 : 0), 16]} />
                <Steel color={index === slot ? "#d6d3d1" : "#6b7280"} />
              </mesh>
            ))}
          </>
        ) : null}
        {mode !== "scoop" && mode !== "runner" && mode !== "puzzle" ? (
          <group position={[-1.1, 0, 0.1]}>
            <CastMachine brandId="yanmar" animate driving={working} />
          </group>
        ) : null}
      </Canvas>
      <div className={`yk-job-cast-ring is-${timingHot}`} />
      {flash ? <div className={`yk-job-cast-flash is-${flash}`} /> : null}
    </div>
  );
}
