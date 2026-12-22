"use client";

import { Canvas } from "@react-three/fiber";
import { CastLights, CastMachine } from "@/src/game/models/cast/CastMachines";

export function CastStage({
  brandId,
  size = 96,
  driving = false,
  label,
}: {
  brandId: string;
  size?: number;
  driving?: boolean;
  label?: string;
}) {
  return (
    <span className="yk-cast is-live" style={{ width: size, height: size * 0.86 }}>
      <Canvas
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true }}
        camera={{ position: [3.15, 1.85, 3.55], fov: 30, near: 0.1, far: 40 }}
        onCreated={({ gl, camera }) => {
          gl.setClearColor(0x000000, 0);
          camera.lookAt(0, 0.55, 0);
        }}
        style={{ width: "100%", height: "100%", background: "transparent" }}
      >
        <CastLights />
        <CastMachine brandId={brandId} animate driving={driving} />
      </Canvas>
      {label ? <span className="yk-cast-label">{label}</span> : null}
    </span>
  );
}

export function LandingCastStage({
  units,
}: {
  units: Array<{ id: string; x: number; z: number; driving?: boolean }>;
}) {
  return (
    <div className="yk-landing-cast-stage">
      <Canvas
        shadows
        dpr={[1, 1.6]}
        gl={{ alpha: true, antialias: true }}
        camera={{ position: [0, 5.7, 8.15], fov: 34, near: 0.1, far: 40 }}
        onCreated={({ gl, camera }) => {
          gl.setClearColor(0x000000, 0);
          camera.lookAt(0, 0.35, 0);
        }}
        style={{ width: "100%", height: "100%", background: "transparent" }}
      >
        <CastLights />
        {units.map((unit) => (
          <group key={unit.id} position={[unit.x, 0, unit.z]} scale={1.22}>
            <CastMachine brandId={unit.id} animate driving={unit.driving} />
          </group>
        ))}
      </Canvas>
    </div>
  );
}
