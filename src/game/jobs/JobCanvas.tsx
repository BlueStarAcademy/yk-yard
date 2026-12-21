"use client";

import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import type { JobMode } from "@/src/lib/balance";
import { Excavator } from "../models/Excavator";
import { Barrier, Cone, DirtPile, DumpTruck, SteelRack, Tree } from "../models/Props";
import { Lights } from "../models/World";
import { PALETTE } from "../look/palette";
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
        <mesh key={x} position={[x, 0.32, -1.6 + i * 0.15]} castShadow>
          <coneGeometry args={[0.58, 0.62, 8]} />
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
  const rock = Math.max(0.35, 1.15 - loads * 0.1);
  return (
    <>
      <mesh position={[0, 0.18, 0]} receiveShadow>
        <cylinderGeometry args={[1.7, 1.9, 0.28, 16]} />
        <ToonMat color="#6B7280" />
      </mesh>
      <mesh position={[0, 0.55 + rock * 0.35, 0]} castShadow>
        <dodecahedronGeometry args={[rock, 0]} />
        <ToonMat color="#9CA3AF" />
      </mesh>
      <mesh position={[-1.15, 0.85, 0]} rotation={[0, 0, working ? 0.35 : 0.08]} castShadow>
        <boxGeometry args={[0.28, 1.3, 0.7]} />
        <ToonMat color={PALETTE.ykBlue} />
      </mesh>
      <mesh position={[1.15, 0.85, 0]} rotation={[0, 0, working ? -0.35 : -0.08]} castShadow>
        <boxGeometry args={[0.28, 1.3, 0.7]} />
        <ToonMat color={PALETTE.ykBlue} />
      </mesh>
      <mesh position={[0, 1.7, 0]} castShadow>
        <boxGeometry args={[2.6, 0.28, 0.8]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[1.5 + pulse * 0.8, 1.62 + pulse * 0.8, 28]} />
        <meshBasicMaterial color="#F5C518" />
      </mesh>
      <group position={[2.6, 0, 1.1]} scale={1.35}>
        <DirtPile fill={Math.max(0.45, Math.min(1, loads / Math.max(1, targetLoads)))} color="#D1D5DB" shade="#6B7280" />
      </group>
    </>
  );
}

function StackSite({ loads, slot }: { loads: number; slot: number }) {
  return (
    <>
      {[-1.5, 0, 1.5].map((x, index) => (
        <group key={x} position={[x, 0, 0.2]}>
          <mesh position={[0, 0.06, 0]} receiveShadow>
            <boxGeometry args={[1.15, 0.1, 1.3]} />
            <ToonMat color={index === slot ? PALETTE.safety : PALETTE.concreteDark} />
          </mesh>
          <SteelRack fill={index === slot ? Math.min(1, (loads + 1) / 5) : Math.min(1, loads / 6)} />
        </group>
      ))}
      <group position={[-2.8, 0, -1.6]}>
        <Excavator scale={0.85} level={1} working={false} />
      </group>
    </>
  );
}

function HaulSite({
  dirt,
  gravel,
  steel,
  targetLoads,
}: {
  dirt: number;
  gravel: number;
  steel: number;
  targetLoads: number;
}) {
  const fill = Math.min(1, (dirt + gravel + steel) / Math.max(1, targetLoads));
  return (
    <>
      <group position={[-2.3, 0, -0.4]}>
        <DirtPile fill={0.7} />
      </group>
      <group position={[0, 0, -1.5]}>
        <DirtPile fill={0.65} color="#9CA3AF" shade="#6B7280" />
      </group>
      <group position={[2.3, 0, -0.3]}>
        <SteelRack fill={0.8} />
      </group>
      <group position={[0.2, 0, 1.3]} rotation={[0, -0.4, 0]}>
        <DumpTruck fill={fill} lights />
      </group>
      {dirt > 0 ? (
        <mesh position={[0.15, 0.85, 1.15]} castShadow>
          <boxGeometry args={[0.28, 0.16, 0.22]} />
          <ToonMat color={PALETTE.dirtDark} />
        </mesh>
      ) : null}
      {gravel > 0 ? (
        <mesh position={[0.42, 0.85, 1.28]} castShadow>
          <boxGeometry args={[0.28, 0.16, 0.22]} />
          <ToonMat color="#9CA3AF" />
        </mesh>
      ) : null}
      {steel > 0 ? (
        <mesh position={[0.68, 0.85, 1.4]} castShadow>
          <boxGeometry args={[0.28, 0.12, 0.22]} />
          <ToonMat color={PALETTE.steel} metalness={0.4} />
        </mesh>
      ) : null}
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
  haul = { dirt: 0, gravel: 0, steel: 0 },
  ground,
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
  haul?: { dirt: number; gravel: number; steel: number };
  ground: string;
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
        <DirtSite
          excavatorScale={excavatorScale}
          excavatorLevel={excavatorLevel}
          loads={loads}
          targetLoads={targetLoads}
          working={working}
          swing={swing}
        />
      ) : null}
      {mode === "crush" ? (
        <CrushSite loads={loads} targetLoads={targetLoads} working={working} pulse={pulse} />
      ) : null}
      {mode === "stack" ? <StackSite loads={loads} slot={slot} /> : null}
      {mode === "haul" ? (
        <HaulSite dirt={haul.dirt} gravel={haul.gravel} steel={haul.steel} targetLoads={targetLoads} />
      ) : null}
      <Cone position={[3.4, 0, -1.2]} />
      <Barrier position={[-3.5, 0, 1.8]} rot={0.4} />
      <Tree position={[-4.6, 0, -3.2]} />
      <FlashOrb flash={flash} />
      <ContactShadows opacity={0.32} scale={16} blur={2} far={6} />
    </Canvas>
  );
}
