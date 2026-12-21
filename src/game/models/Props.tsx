"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { PALETTE } from "../look/palette";
import { ToonMat } from "./ToonMat";

export function Flag({ color, tall = 1.4 }: { color: string; tall?: number }) {
  const cloth = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (cloth.current) cloth.current.rotation.y = Math.sin(clock.getElapsedTime() * 2.2) * 0.18;
  });
  return (
    <group>
      <mesh position={[0, tall / 2, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.03, 0.03, tall, 8]} />
        <ToonMat color="#E5E7EB" />
      </mesh>
      <group ref={cloth} position={[0.22, tall - 0.18, 0]}>
        <mesh raycast={() => null}>
          <boxGeometry args={[0.44, 0.24, 0.03]} />
          <ToonMat color={color} />
        </mesh>
      </group>
    </group>
  );
}

export function Cone({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.16, 0]} castShadow raycast={() => null}>
        <coneGeometry args={[0.12, 0.32, 8]} />
        <ToonMat color="#F97316" />
      </mesh>
      <mesh position={[0, 0.14, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.09, 0.1, 0.04, 8]} />
        <ToonMat color="#F8FAFC" />
      </mesh>
      <mesh position={[0, 0.02, 0]} raycast={() => null}>
        <boxGeometry args={[0.22, 0.04, 0.22]} />
        <ToonMat color="#1F2937" />
      </mesh>
    </group>
  );
}

export function Barrier({ position, rot = 0 }: { position: [number, number, number]; rot?: number }) {
  return (
    <group position={position} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.28, 0]} castShadow raycast={() => null}>
        <boxGeometry args={[1.1, 0.12, 0.08]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow raycast={() => null}>
        <boxGeometry args={[1.1, 0.1, 0.08]} />
        <ToonMat color="#111827" />
      </mesh>
      {[-0.42, 0.42].map((x) => (
        <mesh key={x} position={[x, 0.24, 0]} raycast={() => null}>
          <boxGeometry args={[0.08, 0.48, 0.08]} />
          <ToonMat color="#F8FAFC" />
        </mesh>
      ))}
    </group>
  );
}

export function Lamp({ position, on = true }: { position: [number, number, number]; on?: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.7, 0]} castShadow raycast={() => null}>
        <cylinderGeometry args={[0.05, 0.07, 1.4, 8]} />
        <ToonMat color="#334155" />
      </mesh>
      <mesh position={[0.12, 1.38, 0]} raycast={() => null}>
        <boxGeometry args={[0.28, 0.08, 0.16]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <mesh position={[0.2, 1.3, 0]} raycast={() => null}>
        <sphereGeometry args={[0.08, 10, 10]} />
        <meshStandardMaterial
          color="#FDE68A"
          emissive="#F59E0B"
          emissiveIntensity={on ? 0.85 : 0.15}
        />
      </mesh>
    </group>
  );
}

export function Tree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.45, 0]} castShadow raycast={() => null}>
        <cylinderGeometry args={[0.1, 0.14, 0.9, 7]} />
        <ToonMat color="#7C4A1E" />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow raycast={() => null}>
        <coneGeometry args={[0.7, 1.3, 8]} />
        <ToonMat color={PALETTE.grassDark} />
      </mesh>
      <mesh position={[0, 1.7, 0]} castShadow raycast={() => null}>
        <coneGeometry args={[0.48, 0.9, 8]} />
        <ToonMat color={PALETTE.grass} />
      </mesh>
    </group>
  );
}

export function FenceLine({
  from,
  to,
  locked = false,
}: {
  from: [number, number];
  to: [number, number];
  locked?: boolean;
}) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  const posts = Math.max(2, Math.round(len / 1.15));
  const rot = Math.atan2(dx, dz);
  return (
    <group>
      {Array.from({ length: posts + 1 }).map((_, i) => {
        const t = i / posts;
        return (
          <mesh
            key={i}
            position={[from[0] + dx * t, 0.38, from[1] + dz * t]}
            castShadow
            raycast={() => null}
          >
            <boxGeometry args={[0.08, 0.76, 0.08]} />
            <ToonMat color={locked ? "#57534E" : PALETTE.wood} />
          </mesh>
        );
      })}
      <mesh
        position={[(from[0] + to[0]) / 2, 0.52, (from[1] + to[1]) / 2]}
        rotation={[0, rot, 0]}
        raycast={() => null}
      >
        <boxGeometry args={[0.05, 0.08, len]} />
        <ToonMat color={locked ? "#44403C" : "#D6D3D1"} />
      </mesh>
    </group>
  );
}

export function LockedSign({
  position,
  ready = false,
}: {
  position: [number, number, number];
  ready?: boolean;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 1.4, 8]} />
        <ToonMat color="#44403C" />
      </mesh>
      <mesh position={[0, 1.28, 0]} castShadow>
        <boxGeometry args={[1.15, 0.48, 0.08]} />
        <ToonMat color={ready ? PALETTE.ykBlue : "#7F1D1D"} />
      </mesh>
      <mesh position={[0, 1.28, 0.05]}>
        <boxGeometry args={[0.95, 0.28, 0.02]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
    </group>
  );
}

export function Scaffolding() {
  return (
    <group>
      {[
        [-0.85, -0.7],
        [0.85, -0.7],
        [-0.85, 0.7],
        [0.85, 0.7],
      ].map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 0.85, z]} castShadow>
          <boxGeometry args={[0.08, 1.7, 0.08]} />
          <ToonMat color={PALETTE.safety} />
        </mesh>
      ))}
      <mesh position={[0, 1.62, 0]}>
        <boxGeometry args={[1.8, 0.08, 1.5]} />
        <ToonMat color="#F8FAFC" />
      </mesh>
      <mesh position={[0, 0.9, 0.72]}>
        <boxGeometry args={[1.7, 0.08, 0.08]} />
        <ToonMat color={PALETTE.ykBlue} />
      </mesh>
    </group>
  );
}

export function EmptyLot({
  labelColor = PALETTE.safety,
  highlight = false,
}: {
  labelColor?: string;
  highlight?: boolean;
}) {
  const ring = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ring.current && highlight) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 3.2) * 0.04;
      ring.current.scale.setScalar(s);
    }
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
        <planeGeometry args={[2.7, 2.3]} />
        <ToonMat color={PALETTE.dirtDark} />
      </mesh>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[2.5, 0.08, 2.1]} />
        <ToonMat color={PALETTE.concreteDark} />
      </mesh>
      <group ref={ring}>
        {[
          [-1.15, -0.95],
          [1.15, -0.95],
          [-1.15, 0.95],
          [1.15, 0.95],
        ].map(([x, z]) => (
          <mesh key={`${x}-${z}`} position={[x, 0.22, z]}>
            <boxGeometry args={[0.1, 0.32, 0.1]} />
            <ToonMat color={labelColor} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function DirtPile({
  fill,
  color = PALETTE.dirt,
  shade = PALETTE.dirtDark,
}: {
  fill: number;
  color?: string;
  shade?: string;
}) {
  const h = 0.18 + Math.min(1, fill) * 0.85;
  const r = 0.42 + Math.min(1, fill) * 0.55;
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow>
        <coneGeometry args={[r, h, 9]} />
        <ToonMat color={color} />
      </mesh>
      {fill > 0.35 ? (
        <mesh position={[0.28, 0.16, 0.12]} castShadow>
          <coneGeometry args={[r * 0.45, h * 0.45, 8]} />
          <ToonMat color={shade} />
        </mesh>
      ) : null}
    </group>
  );
}

export function SteelRack({ fill }: { fill: number }) {
  const bars = Math.max(1, Math.round(1 + Math.min(1, fill) * 4));
  return (
    <group>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[1.35, 0.12, 0.72]} />
        <ToonMat color={PALETTE.concreteDark} />
      </mesh>
      {Array.from({ length: bars }, (_, i) => (
        <mesh key={i} position={[0, 0.2 + i * 0.1, 0]} castShadow>
          <boxGeometry args={[1.2, 0.08, 0.18]} />
          <ToonMat color={i % 2 ? PALETTE.steel : "#9CA3AF"} metalness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

export function SalvageCrates({ ready }: { ready: boolean }) {
  return (
    <group>
      <mesh position={[-0.28, 0.22, 0.08]} castShadow>
        <boxGeometry args={[0.52, 0.42, 0.46]} />
        <ToonMat color={ready ? PALETTE.wood : "#78716C"} />
      </mesh>
      <mesh position={[0.3, 0.18, -0.06]} castShadow>
        <boxGeometry args={[0.46, 0.34, 0.4]} />
        <ToonMat color={ready ? "#B45309" : "#57534E"} />
      </mesh>
      {ready ? (
        <mesh position={[0.02, 0.52, 0.02]} castShadow>
          <boxGeometry args={[0.38, 0.22, 0.34]} />
          <ToonMat color={PALETTE.safety} />
        </mesh>
      ) : null}
    </group>
  );
}

export function DumpTruck({ fill = 0, lights = false }: { fill?: number; lights?: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[1.45, 0.28, 0.68]} />
        <ToonMat color="#F8FAFC" />
      </mesh>
      <mesh position={[-0.48, 0.56, 0]} castShadow>
        <boxGeometry args={[0.42, 0.4, 0.64]} />
        <ToonMat color={PALETTE.ykBlue} />
      </mesh>
      <mesh position={[-0.48, 0.62, 0.33]}>
        <boxGeometry args={[0.28, 0.18, 0.03]} />
        <meshStandardMaterial color={PALETTE.window} roughness={0.15} metalness={0.4} />
      </mesh>
      <mesh position={[0.26, 0.58, 0]} rotation={[0, 0, -0.08]} castShadow>
        <boxGeometry args={[0.82, 0.38, 0.64]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
      {fill > 0.05 ? (
        <mesh position={[0.26, 0.72 + fill * 0.12, 0]} castShadow>
          <boxGeometry args={[0.7, 0.12 + fill * 0.22, 0.52]} />
          <ToonMat color={PALETTE.dirtDark} />
        </mesh>
      ) : null}
      {[
        [-0.46, 0.36],
        [0.42, 0.36],
        [-0.46, -0.36],
        [0.42, -0.36],
      ].map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 0.15, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 0.12, 12]} />
          <ToonMat color={PALETTE.track} />
        </mesh>
      ))}
      {lights ? (
        <mesh position={[-0.7, 0.42, 0]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.7} />
        </mesh>
      ) : null}
    </group>
  );
}
