"use client";

import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import type { JobMode } from "@/src/lib/balance";
import { Excavator } from "../models/Excavator";
import { BrandMachine } from "../models/Lineup";
import { Barrier, Cone, DirtPile, DumpTruck, Flower, SteelRack, Tree } from "../models/Props";
import { Lights } from "../models/World";
import { PALETTE } from "../look/palette";
import { FaceFront, SoftBox } from "../models/CuteBits";
import { ToonMat } from "../models/ToonMat";

function FlashOrb({ flash }: { flash: "perfect" | "good" | "miss" | null }) {
  if (!flash) return null;
  const color = flash === "perfect" ? "#F5C518" : flash === "good" ? "#60A5FA" : "#F87171";
  return (
    <mesh position={[0, 2.4, 0]}>
      <sphereGeometry args={[0.18, 10, 10]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
    </mesh>
  );
}

function DirtSite({
  excavatorScale,
  excavatorLevel,
  loads,
  targetLoads,
  working,
  swing,
}: {
  excavatorScale: number;
  excavatorLevel: number;
  loads: number;
  targetLoads: number;
  working: boolean;
  swing: number;
}) {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <circleGeometry args={[4.6, 24]} />
        <ToonMat color={PALETTE.dirtDark} />
      </mesh>
      {[-2.4, -1.6, -0.9].map((x, i) => (
        <mesh key={x} position={[x, 0.3, -1.6 + i * 0.15]} castShadow>
          <coneGeometry args={[0.52, 0.58, 9]} />
          <ToonMat color={PALETTE.dirtLite} />
        </mesh>
      ))}
      <group position={[-1.15, 0, 0.15]}>
        <Excavator scale={excavatorScale} level={excavatorLevel} working={working} swing={swing} />
      </group>
      <group position={[2.25, 0, 0.55]}>
        <DumpTruck fill={Math.min(1, loads / Math.max(1, targetLoads))} lights />
      </group>
    </>
  );
}

function CrushSite({
  loads,
  targetLoads,
  working,
  pulse,
}: {
  loads: number;
  targetLoads: number;
  working: boolean;
  pulse: number;
}) {
  const rock = Math.max(0.22, 0.42 - loads * 0.03);
  return (
    <>
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[1.55, 1.75, 0.2, 18]} />
        <ToonMat color={PALETTE.concrete} />
      </mesh>
      <group position={[-2.55, 0, -0.55]} rotation={[0, 0.55, 0]} scale={1.28}>
        <BrandMachine brandId="wirtgen" labeled={false} />
      </group>
      <mesh position={[0, 0.46, 0]} castShadow>
        <boxGeometry args={[1.18, 0.52, 1.12]} />
        <ToonMat color="#334155" />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[0.86, 0.18, 0.86]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <FaceFront position={[0.6, 0.5, 0]} scale={0.82} />
      <mesh position={[0, 0.92, 0]} rotation={[0, 0, working ? 0.55 : 0.12]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.78, 12]} />
        <ToonMat color="#64748B" metalness={0.28} />
      </mesh>
      <mesh position={[0, 1.28, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[0.62, 0.5, 8]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
      <mesh position={[0, 1.54, 0]} castShadow>
        <cylinderGeometry args={[0.64, 0.64, 0.06, 8]} />
        <ToonMat color="#CA8A04" />
      </mesh>
      <mesh position={[0.52, 0.7, 0.58]} castShadow>
        <boxGeometry args={[0.22, 0.28, 0.18]} />
        <ToonMat color={PALETTE.ykBlue} />
      </mesh>
      <mesh position={[0, 1.52, 0]} castShadow>
        <dodecahedronGeometry args={[rock, 0]} />
        <ToonMat color="#A8A29E" />
      </mesh>
      <mesh position={[1.18, 0.42, 0.18]} rotation={[0, 0.12, 0.22]} castShadow>
        <boxGeometry args={[1.32, 0.1, 0.36]} />
        <ToonMat color={PALETTE.ykBlue} />
      </mesh>
      <mesh position={[1.72, 0.22, 0.28]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.4, 10]} />
        <ToonMat color={PALETTE.track} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[1.5 + pulse * 0.8, 1.62 + pulse * 0.8, 28]} />
        <meshBasicMaterial color="#F5C518" />
      </mesh>
      <group position={[2.6, 0, 1.1]} scale={1.35}>
        <DirtPile fill={Math.max(0.45, Math.min(1, loads / Math.max(1, targetLoads)))} color="#C4B5A0" shade="#8A8478" />
      </group>
    </>
  );
}

function StackSite({ loads, slot }: { loads: number; slot: number }) {
  return (
    <>
      {[-1.5, 0, 1.5].map((x, index) => (
        <group key={x} position={[x, 0, 0.2]}>
          <SoftBox
            args={[1.18, 0.12, 1.32]}
            radius={0.03}
            color={index === slot ? PALETTE.safety : PALETTE.concreteDark}
            position={[0, 0.07, 0]}
            receiveShadow
            castShadow={false}
          />
          <SteelRack fill={index === slot ? Math.min(1, (loads + 1) / 5) : Math.min(1, loads / 6)} />
        </group>
      ))}
      <group position={[-2.8, 0, -1.6]} rotation={[0, 0.5, 0]} scale={1.25}>
        <BrandMachine brandId="manitou" labeled={false} />
      </group>
    </>
  );
}

export function JobCanvas({
  mode,
  excavatorScale,
  excavatorLevel,
  loads,
  targetLoads,
  working,
  swing,
  flash,
  pulse = 0,
  slot = 0,
  ground,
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
      {mode === "timing" ? (
        <>
          <DirtSite
            excavatorScale={excavatorScale}
            excavatorLevel={excavatorLevel}
            loads={loads}
            targetLoads={targetLoads}
            working={working}
            swing={swing}
          />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.05, 1.35]}>
            <ringGeometry args={[0.72, 0.92, 28]} />
            <meshBasicMaterial
              color={timingHot === "perfect" ? "#F5C518" : timingHot === "good" ? "#60A5FA" : "#FFF7E8"}
            />
          </mesh>
        </>
      ) : null}
      {mode === "crush" ? (
        <CrushSite loads={loads} targetLoads={targetLoads} working={working} pulse={pulse} />
      ) : null}
      {mode === "stack" ? <StackSite loads={loads} slot={slot} /> : null}
      <Cone position={[3.4, 0, -1.2]} />
      <Barrier position={[-3.5, 0, 1.8]} rot={0.4} />
      <Tree position={[-4.6, 0, -3.2]} />
      <Flower position={[3.8, 0, 1.6]} color="#F472B6" />
      <Flower position={[4.1, 0, 1.2]} color="#FDE68A" />
      <Flower position={[-3.9, 0, -1.5]} color="#FB7185" />
      <FlashOrb flash={flash} />
      <ContactShadows opacity={0.32} scale={16} blur={2} far={6} />
    </Canvas>
  );
}
