"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { CanvasTexture, type Group } from "three";
import { Glass, Gloss, Lamp, Rubber, Steel } from "../cast/CastMaterials";

export function HeroFace({ scale = 1 }: { scale?: number }) {
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  useFrame(({ clock }) => {
    const lid = clock.getElapsedTime() % 3.6 > 3.46 ? 0.28 : 1;
    if (left.current) left.current.scale.y = lid;
    if (right.current) right.current.scale.y = lid;
  });
  return (
    <group scale={scale}>
      {([-1, 1] as const).map((side) => (
        <group key={side} ref={side < 0 ? left : right} position={[side * 0.105, 0.015, 0]}>
          <mesh scale={[1, 1.18, 0.42]}>
            <sphereGeometry args={[0.086, 22, 16]} />
            <meshStandardMaterial color="#ffffff" roughness={0.28} />
          </mesh>
          <mesh position={[0.008, -0.012, 0.028]} scale={[1, 1.08, 0.5]}>
            <sphereGeometry args={[0.046, 18, 14]} />
            <meshStandardMaterial color="#2f6fe0" roughness={0.24} />
          </mesh>
          <mesh position={[0.012, -0.016, 0.046]} scale={[1, 1, 0.45]}>
            <sphereGeometry args={[0.022, 14, 12]} />
            <meshStandardMaterial color="#16315f" roughness={0.3} />
          </mesh>
          <mesh position={[0.02, 0.02, 0.05]}>
            <sphereGeometry args={[0.014, 10, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.12} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.078, 0.02]} rotation={[0.1, 0, Math.PI]}>
        <torusGeometry args={[0.038, 0.007, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#243044" roughness={0.4} />
      </mesh>
    </group>
  );
}

export function HeroCab({
  width = 0.62,
  height = 0.56,
  depth = 0.58,
  roof = "#1f2937",
  face = "z",
}: {
  width?: number;
  height?: number;
  depth?: number;
  roof?: string;
  face?: "x" | "z";
}) {
  const faceOnX = face === "x";
  return (
    <group>
      <RoundedBox args={[width * 0.92, height * 0.86, depth * 0.92]} radius={0.04} smoothness={3} position={[0, height * 0.48, 0]} castShadow>
        <meshPhysicalMaterial color="#8fd0ee" roughness={0.08} metalness={0.04} transparent opacity={0.55} clearcoat={1} />
      </RoundedBox>
      <mesh position={[0, height * 0.08, 0]}>
        <boxGeometry args={[width * 0.92, 0.04, depth * 0.92]} />
        <Gloss color="#1f2937" roughness={0.32} />
      </mesh>
      {faceOnX ? (
        <group position={[width * 0.47, height * 0.5, 0]} rotation={[0, Math.PI / 2, 0]}>
          <HeroFace scale={0.92} />
        </group>
      ) : (
        <group position={[0, height * 0.5, depth * 0.47]}>
          <HeroFace scale={0.92} />
        </group>
      )}
      {([-1, 1] as const).flatMap((x) =>
        ([-1, 1] as const).map((z) => (
          <mesh key={`${x}-${z}`} position={[x * width * 0.46, height * 0.48, z * depth * 0.46]}>
            <boxGeometry args={[0.045, height * 0.9, 0.045]} />
            <Gloss color="#1f2937" roughness={0.28} />
          </mesh>
        )),
      )}
      <RoundedBox args={[width * 1.08, 0.08, depth * 1.08]} radius={0.03} position={[0, height * 0.96, 0]} castShadow>
        <Gloss color={roof} roughness={0.24} />
      </RoundedBox>
      <mesh position={[0, height * 0.5, faceOnX ? 0 : depth * 0.5]}>
        <boxGeometry args={faceOnX ? [0.02, height * 0.62, depth * 0.7] : [width * 0.7, height * 0.62, 0.02]} />
        <Glass />
      </mesh>
    </group>
  );
}

export function FacePlate({
  width = 0.42,
  height = 0.36,
  color = "#f4f7fb",
}: {
  width?: number;
  height?: number;
  color?: string;
}) {
  return (
    <group>
      <RoundedBox args={[width, height, 0.06]} radius={0.04} castShadow>
        <Gloss color={color} roughness={0.28} />
      </RoundedBox>
      <group position={[0, 0.02, 0.04]}>
        <HeroFace scale={0.95} />
      </group>
    </group>
  );
}

export function Decal({
  text,
  color = "#f8fafc",
  width = 0.42,
  height = 0.1,
  position,
  rotation,
}: {
  text: string;
  color?: string;
  width?: number;
  height?: number;
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 256, 64);
      ctx.fillStyle = color;
      ctx.font = "800 40px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 128, 34);
    }
    const next = new CanvasTexture(canvas);
    next.needsUpdate = true;
    return next;
  }, [text, color]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

export function HeroTracks({
  length = 1.28,
  gap = 0.42,
  driving = false,
}: {
  length?: number;
  gap?: number;
  driving?: boolean;
}) {
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  useFrame((_, dt) => {
    const crawl = dt * (driving ? 1.15 : 0.35);
    for (const belt of [left.current, right.current]) {
      if (!belt) continue;
      for (const child of belt.children) {
        child.position.x += crawl;
        if (child.position.x > length * 0.46) child.position.x -= length * 0.92;
      }
    }
  });
  return (
    <>
      {([-gap, gap] as const).map((z, index) => (
        <group key={z} position={[0, 0.18, z]}>
          <RoundedBox args={[length, 0.3, 0.28]} radius={0.13} smoothness={4} castShadow>
            <Rubber color="#1a1f27" />
          </RoundedBox>
          <mesh position={[0, 0.02, z > 0 ? 0.12 : -0.12]}>
            <boxGeometry args={[length * 0.72, 0.16, 0.04]} />
            <Steel color="#4b5563" />
          </mesh>
          <group ref={index === 0 ? left : right}>
            {Array.from({ length: 10 }, (_, i) => {
              const x = -length * 0.42 + (i * length * 0.84) / 9;
              return (
                <mesh key={i} position={[x, -0.145, 0]} castShadow>
                  <boxGeometry args={[0.07, 0.04, 0.3]} />
                  <Rubber color="#0f141b" />
                </mesh>
              );
            })}
          </group>
        </group>
      ))}
    </>
  );
}

export function HeroWheel({
  position,
  radius = 0.22,
  width = 0.16,
  rim = "#f5c518",
  spinRef,
}: {
  position: [number, number, number];
  radius?: number;
  width?: number;
  rim?: string;
  spinRef?: (node: Group | null) => void;
}) {
  return (
    <group position={position} ref={spinRef}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, width, 22]} />
        <Rubber color="#1c2128" />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.58, radius * 0.58, width + 0.02, 18]} />
        <Gloss color={rim} roughness={0.22} metalness={0.28} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.16, radius * 0.16, width + 0.03, 12]} />
        <Steel color="#6b7280" />
      </mesh>
    </group>
  );
}

export function HeroLamp({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <mesh position={position} scale={scale}>
      <sphereGeometry args={[0.04, 12, 12]} />
      <Lamp />
    </mesh>
  );
}

export function Beacon({ position }: { position: [number, number, number] }) {
  const lamp = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (lamp.current) lamp.current.rotation.y = clock.getElapsedTime() * 4;
  });
  return (
    <group ref={lamp} position={position}>
      <mesh>
        <cylinderGeometry args={[0.035, 0.04, 0.07, 12]} />
        <Lamp color="#fb923c" />
      </mesh>
    </group>
  );
}

export function Body({
  args,
  color,
  position,
  rotation,
  radius = 0.06,
}: {
  args: [number, number, number];
  color: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
}) {
  const maxR = Math.min(args[0], args[1], args[2]) / 2 - 0.004;
  return (
    <RoundedBox
      args={args}
      radius={Math.min(radius, Math.max(0.01, maxR))}
      smoothness={4}
      position={position}
      rotation={rotation}
      castShadow
      receiveShadow
    >
      <Gloss color={color} />
    </RoundedBox>
  );
}
