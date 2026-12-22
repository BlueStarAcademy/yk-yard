"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { PALETTE } from "../look/palette";
import { ChunkyWheel, FaceFront, FrameWindow, SoftBox } from "./CuteBits";
import { ToonMat } from "./ToonMat";

const SKIP = () => null;

export function Flag({ color, tall = 1.4 }: { color: string; tall?: number }) {
  const cloth = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (cloth.current) cloth.current.rotation.y = Math.sin(clock.getElapsedTime() * 2.2) * 0.18;
  });
  return (
    <group>
      <mesh position={[0, tall / 2, 0]} raycast={SKIP}>
        <cylinderGeometry args={[0.035, 0.04, tall, 10]} />
        <ToonMat color="#E5E7EB" />
      </mesh>
      <mesh position={[0, tall + 0.04, 0]} raycast={SKIP}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
      <group ref={cloth} position={[0.24, tall - 0.2, 0]}>
        <SoftBox args={[0.46, 0.26, 0.05]} radius={0.04} color={color} raycastSkip />
      </group>
    </group>
  );
}

export function Cone({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.18, 0]} castShadow raycast={SKIP}>
        <coneGeometry args={[0.13, 0.34, 12]} />
        <ToonMat color="#F97316" />
      </mesh>
      <mesh position={[0, 0.16, 0]} raycast={SKIP}>
        <cylinderGeometry args={[0.1, 0.11, 0.05, 12]} />
        <ToonMat color="#F8FAFC" />
      </mesh>
      <mesh position={[0, 0.03, 0]} raycast={SKIP}>
        <cylinderGeometry args={[0.13, 0.14, 0.05, 12]} />
        <ToonMat color="#1F2937" />
      </mesh>
    </group>
  );
}

export function Barrier({ position, rot = 0 }: { position: [number, number, number]; rot?: number }) {
  return (
    <group position={position} rotation={[0, rot, 0]}>
      <SoftBox args={[1.12, 0.14, 0.1]} radius={0.04} color={PALETTE.safety} position={[0, 0.3, 0]} raycastSkip />
      <SoftBox args={[1.12, 0.12, 0.1]} radius={0.04} color="#111827" position={[0, 0.48, 0]} raycastSkip />
      {[-0.42, 0.42].map((x) => (
        <mesh key={x} position={[x, 0.26, 0]} raycast={SKIP}>
          <cylinderGeometry args={[0.045, 0.05, 0.52, 10]} />
          <ToonMat color="#F8FAFC" />
        </mesh>
      ))}
    </group>
  );
}

export function Lamp({ position, on = true }: { position: [number, number, number]; on?: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.08, 0]} raycast={SKIP}>
        <cylinderGeometry args={[0.12, 0.14, 0.12, 12]} />
        <ToonMat color="#334155" />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow raycast={SKIP}>
        <cylinderGeometry args={[0.05, 0.07, 1.36, 10]} />
        <ToonMat color="#334155" />
      </mesh>
      <mesh position={[0.16, 1.36, 0]} raycast={SKIP}>
        <boxGeometry args={[0.26, 0.08, 0.14]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <mesh position={[0.26, 1.3, 0]} raycast={SKIP}>
        <boxGeometry args={[0.12, 0.08, 0.12]} />
        <meshStandardMaterial
          color="#FDE68A"
          emissive="#F59E0B"
          emissiveIntensity={on ? 0.9 : 0.16}
        />
      </mesh>
    </group>
  );
}

export function Flower({
  position,
  color = "#F472B6",
}: {
  position: [number, number, number];
  color?: string;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.12, 0]} raycast={SKIP}>
        <cylinderGeometry args={[0.02, 0.028, 0.24, 6]} />
        <ToonMat color="#3F7A32" />
      </mesh>
      <mesh position={[0, 0.26, 0]} raycast={SKIP}>
        <sphereGeometry args={[0.09, 8, 8]} />
        <ToonMat color={color} />
      </mesh>
      <mesh position={[0, 0.26, 0]} raycast={SKIP}>
        <sphereGeometry args={[0.034, 6, 6]} />
        <ToonMat color="#FDE68A" />
      </mesh>
    </group>
  );
}

export function Cloud({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh>
        <boxGeometry args={[1.8, 0.38, 0.7]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </mesh>
      <mesh position={[-0.55, 0.16, 0.04]}>
        <boxGeometry args={[0.7, 0.32, 0.55]} />
        <meshStandardMaterial color="#F8FBFF" roughness={0.9} />
      </mesh>
      <mesh position={[0.48, 0.14, -0.02]}>
        <boxGeometry args={[0.78, 0.3, 0.52]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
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
      <mesh position={[0, 0.42, 0]} castShadow raycast={SKIP}>
        <cylinderGeometry args={[0.1, 0.15, 0.84, 10]} />
        <ToonMat color="#8B5A2B" />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow raycast={SKIP}>
        <coneGeometry args={[0.62, 1.15, 8]} />
        <ToonMat color={PALETTE.grassDark} />
      </mesh>
      <mesh position={[0, 1.62, 0]} castShadow raycast={SKIP}>
        <coneGeometry args={[0.42, 0.82, 8]} />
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
          <group key={i} position={[from[0] + dx * t, 0, from[1] + dz * t]}>
            <mesh position={[0, 0.38, 0]} castShadow raycast={SKIP}>
              <cylinderGeometry args={[0.05, 0.055, 0.76, 10]} />
              <ToonMat color={locked ? "#57534E" : PALETTE.wood} />
            </mesh>
            <mesh position={[0, 0.78, 0]} raycast={SKIP}>
              <sphereGeometry args={[0.07, 8, 8]} />
              <ToonMat color={locked ? "#44403C" : PALETTE.safety} />
            </mesh>
          </group>
        );
      })}
      <mesh
        position={[(from[0] + to[0]) / 2, 0.52, (from[1] + to[1]) / 2]}
        rotation={[Math.PI / 2, rot, 0]}
        raycast={SKIP}
      >
        <cylinderGeometry args={[0.03, 0.03, len, 8]} />
        <ToonMat color={locked ? "#44403C" : "#F5E6C8"} />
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
        <cylinderGeometry args={[0.055, 0.06, 1.4, 10]} />
        <ToonMat color="#44403C" />
      </mesh>
      <SoftBox
        args={[1.18, 0.52, 0.1]}
        radius={0.03}
        color={ready ? PALETTE.ykBlue : "#7F1D1D"}
        position={[0, 1.3, 0]}
      />
      <SoftBox args={[0.96, 0.28, 0.04]} radius={0.02} color={PALETTE.safety} position={[0, 1.3, 0.06]} />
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
          <cylinderGeometry args={[0.05, 0.055, 1.7, 10]} />
          <ToonMat color={PALETTE.safety} />
        </mesh>
      ))}
      <SoftBox args={[1.82, 0.1, 1.52]} radius={0.04} color="#FFF7ED" position={[0, 1.64, 0]} />
      <SoftBox args={[1.72, 0.1, 0.1]} radius={0.04} color={PALETTE.ykBlue} position={[0, 0.92, 0.72]} />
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
        <circleGeometry args={[1.35, 20]} />
        <ToonMat color={PALETTE.dirt} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
        <ringGeometry args={[1.05, 1.22, 20]} />
        <ToonMat color={highlight ? PALETTE.safety : PALETTE.dirtDark} />
      </mesh>
      <group ref={ring}>
        {[
          [-1.15, -0.95],
          [1.15, -0.95],
          [-1.15, 0.95],
          [1.15, 0.95],
        ].map(([x, z]) => (
          <mesh key={`${x}-${z}`} position={[x, 0.28, z]} castShadow>
            <cylinderGeometry args={[0.055, 0.06, 0.5, 10]} />
            <ToonMat color={PALETTE.wood} />
          </mesh>
        ))}
        {[
          [0, 0.42, -0.95, 2.3, 0],
          [0, 0.42, 0.95, 2.3, 0],
          [-1.15, 0.42, 0, 1.9, Math.PI / 2],
          [1.15, 0.42, 0, 1.9, Math.PI / 2],
        ].map(([x, y, z, len, rot]) => (
          <mesh
            key={`${x}-${z}`}
            position={[x, y, z]}
            rotation={rot ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.03, 0.03, len, 8]} />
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
  const h = 0.2 + Math.min(1, fill) * 0.72;
  const r = 0.46 + Math.min(1, fill) * 0.5;
  return (
    <group>
      <mesh position={[0, h * 0.22, 0]} castShadow>
        <cylinderGeometry args={[r * 0.92, r, h * 0.38, 10]} />
        <ToonMat color={color} />
      </mesh>
      <mesh position={[0, h * 0.52, 0]} castShadow>
        <coneGeometry args={[r * 0.78, h * 0.72, 10]} />
        <ToonMat color={color} />
      </mesh>
      {fill > 0.35 ? (
        <mesh position={[0.26, h * 0.22, 0.12]} castShadow>
          <coneGeometry args={[r * 0.36, h * 0.4, 8]} />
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
      <SoftBox args={[1.38, 0.14, 0.76]} radius={0.03} color={PALETTE.concreteDark} position={[0, 0.08, 0]} receiveShadow castShadow={false} />
      {Array.from({ length: bars }, (_, i) => (
        <mesh key={i} position={[0, 0.22 + i * 0.11, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 1.22, 10]} />
          <ToonMat color={i % 2 ? PALETTE.steel : "#9CA3AF"} metalness={0.32} />
        </mesh>
      ))}
    </group>
  );
}

export function SalvageCrates({ ready }: { ready: boolean }) {
  return (
    <group>
      <SoftBox args={[0.54, 0.44, 0.48]} radius={0.03} color={ready ? PALETTE.wood : "#78716C"} position={[-0.28, 0.24, 0.08]} />
      <SoftBox args={[0.48, 0.36, 0.42]} radius={0.03} color={ready ? "#B45309" : "#57534E"} position={[0.3, 0.2, -0.06]} />
      {ready ? (
        <SoftBox args={[0.4, 0.24, 0.36]} radius={0.03} color={PALETTE.safety} position={[0.02, 0.54, 0.02]} />
      ) : null}
    </group>
  );
}

export function DumpTruck({ fill = 0, lights = false }: { fill?: number; lights?: boolean }) {
  return (
    <group>
      <mesh position={[0.02, 0.26, 0]} castShadow>
        <boxGeometry args={[1.52, 0.12, 0.62]} />
        <ToonMat color="#334155" />
      </mesh>
      <mesh position={[-0.52, 0.58, 0]} castShadow>
        <boxGeometry args={[0.48, 0.46, 0.64]} />
        <ToonMat color={PALETTE.ykBlue} />
      </mesh>
      <mesh position={[-0.52, 0.84, 0]} castShadow>
        <boxGeometry args={[0.5, 0.06, 0.66]} />
        <ToonMat color={PALETTE.ykRed} />
      </mesh>
      <FrameWindow position={[-0.52, 0.64, 0.33]} w={0.28} h={0.2} eyes />
      <FrameWindow position={[-0.52, 0.64, -0.33]} w={0.28} h={0.2} />
      <mesh position={[-0.76, 0.5, 0]}>
        <boxGeometry args={[0.04, 0.22, 0.5]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <FaceFront position={[-0.8, 0.48, 0]} rotation={[0, Math.PI, 0]} scale={0.82} />
      <mesh position={[-0.28, 0.34, 0]} castShadow>
        <boxGeometry args={[0.12, 0.18, 0.18]} />
        <ToonMat color="#475569" />
      </mesh>
      <group position={[0.3, 0.42, 0]} rotation={[0, 0, -0.06]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <boxGeometry args={[0.82, 0.08, 0.62]} />
          <ToonMat color={PALETTE.safety} />
        </mesh>
        <mesh position={[0, 0.28, 0.3]} castShadow>
          <boxGeometry args={[0.82, 0.28, 0.05]} />
          <ToonMat color="#EAB308" />
        </mesh>
        <mesh position={[0, 0.28, -0.3]} castShadow>
          <boxGeometry args={[0.82, 0.28, 0.05]} />
          <ToonMat color="#EAB308" />
        </mesh>
        <mesh position={[0.4, 0.26, 0]} castShadow>
          <boxGeometry args={[0.05, 0.24, 0.58]} />
          <ToonMat color="#CA8A04" />
        </mesh>
        {fill > 0.05 ? (
          <mesh position={[0, 0.24 + fill * 0.08, 0]} castShadow>
            <boxGeometry args={[0.7, 0.08 + fill * 0.16, 0.5]} />
            <ToonMat color={PALETTE.dirtDark} />
          </mesh>
        ) : null}
      </group>
      {[
        [-0.48, 0.36],
        [0.42, 0.36],
        [-0.48, -0.36],
        [0.42, -0.36],
      ].map(([x, z]) => (
        <ChunkyWheel key={`${x}-${z}`} position={[x, 0.16, z]} radius={0.16} width={0.13} />
      ))}
      {lights ? (
        <mesh position={[-0.78, 0.38, 0.18]}>
          <boxGeometry args={[0.04, 0.06, 0.08]} />
          <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.7} />
        </mesh>
      ) : null}
    </group>
  );
}
