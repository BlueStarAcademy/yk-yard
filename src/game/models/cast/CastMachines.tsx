"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { HeroMachine } from "@/src/game/models/hero/HeroMachines";
import { GlassCab } from "./CastEyes";
import { Gloss, Lamp, Rubber, Steel } from "./CastMaterials";
import { SoftBody, Tire, TrackPair } from "./CastParts";

export type CastPose = "idle" | "blink" | "work";

type MachineProps = {
  pose?: CastPose;
  animate?: boolean;
  driving?: boolean;
};

function useMotion(animate: boolean, driving: boolean) {
  const root = useRef<Group>(null);
  const spin = useRef(0);
  useFrame(({ clock }, dt) => {
    if (!root.current) return;
    const t = clock.getElapsedTime();
    if (!animate) {
      root.current.position.y = 0;
      root.current.rotation.z = 0;
      return;
    }
    const bob = driving ? 0.045 : 0.03;
    root.current.position.y = Math.sin(t * (driving ? 8 : 2.4)) * bob;
    root.current.rotation.z = driving ? Math.sin(t * 7) * 0.03 : Math.sin(t * 1.6) * 0.012;
    spin.current += dt * (driving ? 6 : 1.4);
  });
  return { root, spin };
}

function Yanmar({ pose = "idle", animate = false, driving = false }: MachineProps) {
  const { root } = useMotion(animate, driving);
  const boom = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const blink = pose === "blink";
  const work = pose === "work";
  useFrame(({ clock }) => {
    if (!animate || !boom.current || !arm.current) return;
    const t = clock.getElapsedTime();
    boom.current.rotation.z = -0.55 + Math.sin(t * (driving ? 2.4 : 1.2)) * 0.16;
    arm.current.rotation.z = 0.85 + Math.sin(t * (driving ? 2.4 : 1.2) + 0.6) * 0.18;
  });
  return (
    <group ref={root}>
      <TrackPair length={1.18} z={0.36} />
      <SoftBody args={[0.92, 0.16, 0.7]} color="#7f1d1d" position={[0, 0.3, 0]} />
      <SoftBody args={[0.86, 0.28, 0.66]} color="#e11d2e" position={[-0.04, 0.5, 0]} />
      <group position={[-0.18, 0.88, 0]}>
        <GlassCab width={0.54} height={0.5} depth={0.52} blink={blink} roof="#f5c518" eyeScale={1.05} />
      </group>
      <mesh position={[0.08, 1.16, 0.12]}>
        <cylinderGeometry args={[0.03, 0.035, 0.12, 10]} />
        <Lamp />
      </mesh>
      <SoftBody args={[0.38, 0.26, 0.5]} color="#b91c1c" position={[0.28, 0.62, 0]} />
      <group ref={boom} position={[0.32, 0.64, 0]} rotation={[0, 0, work ? -0.22 : -0.72]}>
        <mesh position={[0.08, 0.42, 0]} castShadow>
          <boxGeometry args={[0.16, 0.9, 0.16]} />
          <Gloss color="#e11d2e" />
        </mesh>
        <mesh position={[0.12, 0.28, 0.1]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.55, 10]} />
          <Steel />
        </mesh>
        <group ref={arm} position={[0.08, 0.86, 0]} rotation={[0, 0, work ? 1.35 : 1.05]}>
          <mesh position={[0, -0.38, 0]} castShadow>
            <boxGeometry args={[0.13, 0.78, 0.13]} />
            <Gloss color="#1f2937" />
          </mesh>
          <group position={[0.02, -0.82, 0]} rotation={[0, 0, work ? 0.55 : 0.2]}>
            <mesh castShadow>
              <boxGeometry args={[0.3, 0.2, 0.32]} />
              <Rubber color="#1f2937" />
            </mesh>
            {[-0.09, 0, 0.09].map((z) => (
              <mesh key={z} position={[0.16, -0.08, z]}>
                <boxGeometry args={[0.1, 0.03, 0.03]} />
                <Steel color="#d1d5db" />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}

function JohnDeere({ pose = "idle", animate = false, driving = false }: MachineProps) {
  const { root } = useMotion(animate, driving);
  const blink = pose === "blink";
  const spin = pose === "work" || driving ? 0.6 : 0;
  return (
    <group ref={root}>
      <Tire position={[-0.38, 0.34, 0.4]} radius={0.34} width={0.2} rim="#f5c518" spin={spin} />
      <Tire position={[-0.38, 0.34, -0.4]} radius={0.34} width={0.2} rim="#f5c518" spin={spin} />
      <Tire position={[0.48, 0.22, 0.34]} radius={0.22} width={0.14} rim="#f5c518" spin={spin} />
      <Tire position={[0.48, 0.22, -0.34]} radius={0.22} width={0.14} rim="#f5c518" spin={spin} />
      <SoftBody args={[1.18, 0.28, 0.62]} color="#2f9e44" position={[0.04, 0.52, 0]} />
      <SoftBody args={[0.7, 0.28, 0.5]} color="#248a38" position={[0.28, 0.72, 0]} />
      <mesh position={[0.62, 0.62, 0]} castShadow>
        <boxGeometry args={[0.08, 0.22, 0.42]} />
        <Rubber color="#14532d" />
      </mesh>
      <mesh position={[0.18, 0.96, 0.18]}>
        <cylinderGeometry args={[0.035, 0.04, 0.28, 10]} />
        <Rubber color="#14532d" />
      </mesh>
      <group position={[-0.12, 0.98, 0]}>
        <GlassCab width={0.56} height={0.5} depth={0.54} blink={blink} roof="#1f7a32" eyeScale={1.08} />
      </group>
      <mesh position={[-0.12, 1.28, 0.16]}>
        <sphereGeometry args={[0.04, 10, 10]} />
        <Lamp color="#f97316" />
      </mesh>
      <mesh position={[-0.12, 1.28, -0.16]}>
        <sphereGeometry args={[0.04, 10, 10]} />
        <Lamp color="#f97316" />
      </mesh>
    </group>
  );
}

function Manitou({ pose = "idle", animate = false, driving = false }: MachineProps) {
  const { root } = useMotion(animate, driving);
  const boom = useRef<Group>(null);
  const blink = pose === "blink";
  const work = pose === "work";
  const spin = driving || work ? 0.5 : 0;
  useFrame(({ clock }) => {
    if (!animate || !boom.current) return;
    boom.current.rotation.z = -0.42 + Math.sin(clock.getElapsedTime() * 1.5) * 0.12;
  });
  return (
    <group ref={root}>
      <Tire position={[-0.38, 0.22, 0.36]} radius={0.22} width={0.16} spin={spin} />
      <Tire position={[-0.38, 0.22, -0.36]} radius={0.22} width={0.16} spin={spin} />
      <Tire position={[0.4, 0.22, 0.36]} radius={0.22} width={0.16} spin={spin} />
      <Tire position={[0.4, 0.22, -0.36]} radius={0.22} width={0.16} spin={spin} />
      <SoftBody args={[1.12, 0.3, 0.66]} color="#e10600" position={[0, 0.48, 0]} />
      <SoftBody args={[0.42, 0.22, 0.58]} color="#b91c1c" position={[-0.38, 0.68, 0]} />
      <group position={[-0.08, 0.86, 0]}>
        <GlassCab width={0.5} height={0.46} depth={0.5} blink={blink} roof="#1f2937" />
      </group>
      <group ref={boom} position={[0.18, 0.7, 0]} rotation={[0, 0, work ? -0.18 : -0.48]}>
        <mesh position={[0.62, 0.28, 0]} rotation={[0, 0, -0.55]} castShadow>
          <boxGeometry args={[1.28, 0.12, 0.14]} />
          <Gloss color="#1f2937" />
        </mesh>
        <mesh position={[1.18, 0.02, 0.1]} castShadow>
          <boxGeometry args={[0.08, 0.08, 0.42]} />
          <Steel />
        </mesh>
        <mesh position={[1.34, -0.02, 0.16]} castShadow>
          <boxGeometry args={[0.36, 0.05, 0.06]} />
          <Steel color="#d1d5db" />
        </mesh>
        <mesh position={[1.34, -0.02, -0.16]} castShadow>
          <boxGeometry args={[0.36, 0.05, 0.06]} />
          <Steel color="#d1d5db" />
        </mesh>
      </group>
    </group>
  );
}

function Wirtgen({ pose = "idle", animate = false, driving = false }: MachineProps) {
  const { root } = useMotion(animate, driving);
  const belt = useRef<Group>(null);
  const blink = pose === "blink";
  useFrame(({ clock }) => {
    if (!animate || !belt.current) return;
    belt.current.rotation.z = -0.42 + Math.sin(clock.getElapsedTime() * 2.2) * 0.05;
  });
  return (
    <group ref={root}>
      <TrackPair length={1.42} z={0.38} />
      <SoftBody args={[1.28, 0.34, 0.72]} color="#f8fafc" position={[0.04, 0.52, 0]} />
      <mesh position={[0.04, 0.42, 0.37]}>
        <boxGeometry args={[1.2, 0.1, 0.02]} />
        <Gloss color="#f97316" />
      </mesh>
      <mesh position={[0.04, 0.42, -0.37]}>
        <boxGeometry args={[1.2, 0.1, 0.02]} />
        <Gloss color="#f97316" />
      </mesh>
      <SoftBody args={[0.36, 0.28, 0.58]} color="#e5e7eb" position={[0.58, 0.7, 0]} />
      <mesh position={[0.74, 0.58, 0]} castShadow>
        <boxGeometry args={[0.08, 0.22, 0.4]} />
        <Rubber color="#111827" />
      </mesh>
      <group position={[0.22, 0.92, 0]}>
        <GlassCab width={0.5} height={0.44} depth={0.5} blink={blink} roof="#1f2937" />
      </group>
      <group ref={belt} position={[-0.42, 0.7, 0]} rotation={[0, 0, pose === "work" ? -0.28 : -0.42]}>
        <mesh position={[-0.55, 0.28, 0]} rotation={[0, 0, -0.15]} castShadow>
          <boxGeometry args={[1.2, 0.08, 0.34]} />
          <Gloss color="#d1d5db" />
        </mesh>
        <mesh position={[-0.55, 0.34, 0]} rotation={[0, 0, -0.15]}>
          <boxGeometry args={[1.16, 0.03, 0.28]} />
          <Rubber color="#374151" />
        </mesh>
      </group>
    </group>
  );
}

function Voegle({ pose = "idle", animate = false, driving = false }: MachineProps) {
  const { root } = useMotion(animate, driving);
  const hopper = useRef<Group>(null);
  const blink = pose === "blink";
  useFrame(({ clock }) => {
    if (!animate || !hopper.current) return;
    hopper.current.rotation.x = Math.sin(clock.getElapsedTime() * 1.8) * 0.08;
  });
  return (
    <group ref={root}>
      <TrackPair length={1.28} z={0.38} />
      <SoftBody args={[1.18, 0.32, 0.78]} color="#0f9b8e" position={[0.02, 0.52, 0]} />
      <group ref={hopper} position={[0.62, 0.5, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.28, 0.28, 0.86]} />
          <Gloss color="#0f766e" />
        </mesh>
        <mesh position={[0.12, 0.08, 0]}>
          <boxGeometry args={[0.08, 0.16, 0.78]} />
          <Steel />
        </mesh>
      </group>
      <SoftBody args={[0.7, 0.16, 0.7]} color="#f5c518" position={[-0.08, 1.18, 0]} />
      <mesh position={[-0.38, 0.92, 0.28]} castShadow>
        <boxGeometry args={[0.05, 0.42, 0.05]} />
        <Gloss color="#1f2937" />
      </mesh>
      <mesh position={[-0.38, 0.92, -0.28]} castShadow>
        <boxGeometry args={[0.05, 0.42, 0.05]} />
        <Gloss color="#1f2937" />
      </mesh>
      <mesh position={[0.22, 0.92, 0.28]} castShadow>
        <boxGeometry args={[0.05, 0.42, 0.05]} />
        <Gloss color="#1f2937" />
      </mesh>
      <mesh position={[0.22, 0.92, -0.28]} castShadow>
        <boxGeometry args={[0.05, 0.42, 0.05]} />
        <Gloss color="#1f2937" />
      </mesh>
      <group position={[-0.06, 0.92, 0]}>
        <GlassCab width={0.52} height={0.44} depth={0.5} blink={blink} roof="#f5c518" eyeScale={1.05} />
      </group>
    </group>
  );
}

function Gehl({ pose = "idle", animate = false, driving = false }: MachineProps) {
  const { root } = useMotion(animate, driving);
  const arms = useRef<Group>(null);
  const blink = pose === "blink";
  const work = pose === "work";
  const spin = driving || work ? 0.7 : 0;
  useFrame(({ clock }) => {
    if (!animate || !arms.current) return;
    arms.current.rotation.z = Math.sin(clock.getElapsedTime() * 2) * 0.12;
  });
  return (
    <group ref={root}>
      <Tire position={[-0.28, 0.2, 0.34]} radius={0.2} width={0.14} spin={spin} />
      <Tire position={[-0.28, 0.2, -0.34]} radius={0.2} width={0.14} spin={spin} />
      <Tire position={[0.28, 0.2, 0.34]} radius={0.2} width={0.14} spin={spin} />
      <Tire position={[0.28, 0.2, -0.34]} radius={0.2} width={0.14} spin={spin} />
      <SoftBody args={[0.86, 0.34, 0.64]} color="#f5c518" position={[0, 0.5, 0]} />
      <group position={[-0.08, 0.86, 0]}>
        <GlassCab width={0.5} height={0.44} depth={0.5} blink={blink} roof="#1f2937" />
      </group>
      <group ref={arms} position={[0.2, 0.62, 0]} rotation={[0, 0, work ? -0.28 : -0.08]}>
        <mesh position={[0.28, -0.08, 0.3]} rotation={[0, 0, -0.4]} castShadow>
          <boxGeometry args={[0.62, 0.08, 0.08]} />
          <Gloss color="#eab308" />
        </mesh>
        <mesh position={[0.28, -0.08, -0.3]} rotation={[0, 0, -0.4]} castShadow>
          <boxGeometry args={[0.62, 0.08, 0.08]} />
          <Gloss color="#eab308" />
        </mesh>
        <mesh position={[0.58, -0.22, 0]} castShadow>
          <boxGeometry args={[0.28, 0.16, 0.62]} />
          <Rubber color="#1f2937" />
        </mesh>
      </group>
    </group>
  );
}

function Hamm({ pose = "idle", animate = false, driving = false }: MachineProps) {
  const { root } = useMotion(animate, driving);
  const drum = useRef<Group>(null);
  const blink = pose === "blink";
  useFrame((_, dt) => {
    if (!animate || !drum.current) return;
    drum.current.rotation.x += dt * (driving ? 5 : 1.6);
  });
  return (
    <group ref={root}>
      <group ref={drum} position={[0.48, 0.3, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.78, 22]} />
          <Steel color="#d1d5db" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.82, 14]} />
          <Gloss color="#f97316" />
        </mesh>
      </group>
      <Tire position={[-0.38, 0.22, 0.28]} radius={0.22} width={0.16} rim="#f97316" />
      <Tire position={[-0.38, 0.22, -0.28]} radius={0.22} width={0.16} rim="#f97316" />
      <SoftBody args={[0.86, 0.32, 0.62]} color="#f97316" position={[-0.12, 0.52, 0]} />
      <SoftBody args={[0.36, 0.2, 0.5]} color="#ea580c" position={[0.22, 0.62, 0]} />
      <group position={[-0.16, 0.9, 0]}>
        <GlassCab width={0.5} height={0.46} depth={0.5} blink={blink} roof="#1f2937" />
      </group>
    </group>
  );
}

function Kleemann({ pose = "idle", animate = false, driving = false }: MachineProps) {
  const { root } = useMotion(animate, driving);
  const belt = useRef<Group>(null);
  const blink = pose === "blink";
  useFrame(({ clock }) => {
    if (!animate || !belt.current) return;
    belt.current.position.y = 0.78 + Math.sin(clock.getElapsedTime() * 2.4) * 0.03;
  });
  return (
    <group ref={root}>
      <TrackPair length={1.4} z={0.38} />
      <SoftBody args={[1.22, 0.34, 0.74]} color="#2563eb" position={[0, 0.52, 0]} />
      <mesh position={[0.18, 0.82, 0]} castShadow>
        <boxGeometry args={[0.5, 0.2, 0.66]} />
        <Gloss color="#1d4ed8" />
      </mesh>
      <mesh position={[0.18, 0.96, 0]} rotation={[0.15, 0, 0]} castShadow>
        <boxGeometry args={[0.56, 0.07, 0.72]} />
        <Steel color="#64748b" />
      </mesh>
      <group position={[-0.28, 0.92, 0]}>
        <GlassCab width={0.48} height={0.44} depth={0.48} blink={blink} roof="#1e3a8a" eyeScale={1} />
      </group>
      <group ref={belt} position={[0.28, 0.78, 0]} rotation={[0, 0, pose === "work" ? 0.28 : 0.42]}>
        <mesh position={[0.58, 0.22, 0]} castShadow>
          <boxGeometry args={[1.15, 0.08, 0.32]} />
          <Gloss color="#1e40af" />
        </mesh>
        <mesh position={[0.58, 0.28, 0]}>
          <boxGeometry args={[1.1, 0.03, 0.26]} />
          <Rubber color="#1e293b" />
        </mesh>
      </group>
    </group>
  );
}

const MACHINES = {
  yanmar: Yanmar,
  johndeere: JohnDeere,
  manitou: Manitou,
  wirtgen: Wirtgen,
  voegle: Voegle,
  gehl: Gehl,
  hamm: Hamm,
  kleemann: Kleemann,
} as const;

export const CAST_SCALE: Record<string, number> = {
  yanmar: 1,
  johndeere: 0.92,
  manitou: 0.9,
  wirtgen: 0.82,
  voegle: 0.86,
  gehl: 1.02,
  hamm: 0.95,
  kleemann: 0.8,
};

export function CastMachine({
  brandId,
  pose = "idle",
  animate = false,
  driving = false,
}: {
  brandId: string;
  pose?: CastPose;
  animate?: boolean;
  driving?: boolean;
}) {
  const Machine = MACHINES[brandId as keyof typeof MACHINES] ?? Yanmar;
  const scale = CAST_SCALE[brandId] ?? 1;
  const [blinking, setBlinking] = useState(false);
  useFrame(({ clock }) => {
    if (!animate) return;
    const next = clock.getElapsedTime() % 3.4 > 3.15;
    if (next !== blinking) setBlinking(next);
  });
  const livePose: CastPose = animate && blinking ? "blink" : pose;
  return (
    <group scale={scale} rotation={[0, 0.38, 0]}>
      <HeroMachine brandId={brandId} driving={driving || animate} />
    </group>
  );
}

export function CastLights() {
  return (
    <>
      <hemisphereLight args={["#fff7d6", "#8fd36a", 1.05]} />
      <directionalLight position={[4.2, 6.4, 3.2]} intensity={1.7} castShadow />
      <directionalLight position={[-3.4, 2.6, -2.2]} intensity={0.45} color="#dbeafe" />
      <ambientLight intensity={0.32} />
    </>
  );
}
