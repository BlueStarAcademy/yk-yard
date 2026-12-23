"use client";

import { RoundedBox } from "@react-three/drei";
import { PALETTE } from "../look/palette";
import { SurfaceMat } from "../look/yardMaps";
import { ToonMat, WindowMat } from "./ToonMat";

const SKIP_RAYCAST = () => null;

export function SoftBox({
  args,
  radius = 0.035,
  color,
  position,
  rotation,
  metalness,
  roughness,
  castShadow = true,
  receiveShadow = false,
  raycastSkip = false,
  mapSrc,
  mapRepeat = [1.4, 1.4],
}: {
  args: [number, number, number];
  radius?: number;
  color: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  metalness?: number;
  roughness?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  raycastSkip?: boolean;
  mapSrc?: string;
  mapRepeat?: [number, number];
}) {
  const maxR = Math.min(args[0], args[1], args[2]) / 2 - 0.002;
  return (
    <RoundedBox
      args={args}
      radius={Math.max(0.012, Math.min(radius, maxR))}
      smoothness={2}
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      raycast={raycastSkip ? SKIP_RAYCAST : undefined}
    >
      {mapSrc ? (
        <SurfaceMat src={mapSrc} repeat={mapRepeat} color={color} metalness={metalness} roughness={roughness ?? 0.62} />
      ) : (
        <ToonMat color={color} metalness={metalness} roughness={roughness} />
      )}
    </RoundedBox>
  );
}

export function CabEyes({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale} position={[0, 0.01, 0.042]}>
      {[-0.055, 0.055].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh>
            <sphereGeometry args={[0.038, 10, 10]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.22} />
          </mesh>
          <mesh position={[0.008, -0.004, 0.026]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshStandardMaterial color="#1E3A5F" roughness={0.28} />
          </mesh>
          <mesh position={[0.014, 0.01, 0.036]}>
            <sphereGeometry args={[0.007, 6, 6]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.18} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function FrameWindow({
  position,
  rotation = [0, 0, 0],
  w = 0.32,
  h = 0.28,
  glow = 0.18,
  eyes = false,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  w?: number;
  h?: number;
  glow?: number;
  eyes?: boolean;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[w + 0.06, h + 0.06, 0.045]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[w, h, 0.03]} />
        <WindowMat glow={glow} />
      </mesh>
      {eyes ? (
        <CabEyes scale={Math.min(1.15, w / 0.28)} />
      ) : (
        <mesh position={[0, 0, 0.038]}>
          <boxGeometry args={[0.025, h, 0.012]} />
          <ToonMat color="#E5E7EB" />
        </mesh>
      )}
    </group>
  );
}

export function FaceFront({
  position,
  rotation = [0, 0, 0],
  scale = 1,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {[-0.1, 0.1].map((z) => (
        <group key={z} position={[0, 0.03, z]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.042, 0.042, 0.035, 10]} />
            <meshStandardMaterial color="#FFF7D6" roughness={0.32} />
          </mesh>
          <mesh position={[0.016, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.018, 0.018, 0.018, 8]} />
            <meshStandardMaterial color="#1F2937" roughness={0.4} />
          </mesh>
        </group>
      ))}
      <mesh position={[0.012, -0.05, 0]} rotation={[Math.PI / 2, 0, Math.PI]}>
        <torusGeometry args={[0.055, 0.01, 6, 10, Math.PI]} />
        <meshStandardMaterial color="#1F2937" roughness={0.45} />
      </mesh>
    </group>
  );
}

export function ChunkyWheel({
  position,
  radius = 0.18,
  width = 0.14,
  color = PALETTE.track,
}: {
  position: [number, number, number];
  radius?: number;
  width?: number;
  color?: string;
}) {
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, width, 12]} />
        <ToonMat color={color} roughness={0.78} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.4, radius * 0.4, width + 0.02, 8]} />
        <ToonMat color="#9CA3AF" metalness={0.32} />
      </mesh>
    </group>
  );
}

export function ChunkyTracks({
  length = 1.22,
  z = 0.36,
  y = 0.16,
}: {
  length?: number;
  z?: number;
  y?: number;
}) {
  return (
    <>
      {[-z, z].map((zz) => (
        <group key={zz} position={[0, y, zz]}>
          <mesh castShadow>
            <boxGeometry args={[length, 0.2, 0.26]} />
            <ToonMat color={PALETTE.track} roughness={0.82} />
          </mesh>
          {[-length * 0.36, 0, length * 0.36].map((x) => (
            <mesh key={x} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.09, 0.28, 10]} />
              <ToonMat color="#4B5563" metalness={0.24} />
            </mesh>
          ))}
          {[-length * 0.46, length * 0.46].map((x) => (
            <mesh key={`end${x}`} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.12, 0.28, 10]} />
              <ToonMat color="#111827" />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}

export function CuteCab({
  color,
  position = [0, 0, 0],
  glow = 0.18,
}: {
  color: string;
  position?: [number, number, number];
  glow?: number;
}) {
  return (
    <group position={position}>
      <SoftBox args={[0.48, 0.42, 0.5]} radius={0.04} color={color} />
      <FrameWindow position={[0.22, 0.04, 0]} rotation={[0, Math.PI / 2, 0]} w={0.28} h={0.22} glow={glow} eyes />
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[0.5, 0.05, 0.52]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
    </group>
  );
}

export function PitchRoof({
  w,
  d,
  y,
  color,
  rise = 0.36,
  mapSrc,
}: {
  w: number;
  d: number;
  y: number;
  color: string;
  rise?: number;
  mapSrc?: string;
}) {
  const half = w / 2 + 0.08;
  const len = Math.hypot(half, rise);
  const angle = Math.atan2(rise, half);
  const roofMat = mapSrc ? (
    <SurfaceMat src={mapSrc} repeat={[2.2, 1.6]} color={color} roughness={0.55} />
  ) : (
    <ToonMat color={color} />
  );
  return (
    <group position={[0, y, 0]}>
      <mesh position={[-half / 2, rise / 2, 0]} rotation={[0, 0, angle]} castShadow>
        <boxGeometry args={[len, 0.1, d + 0.28]} />
        {mapSrc ? <SurfaceMat src={mapSrc} repeat={[2.2, 1.6]} color={color} roughness={0.55} /> : <ToonMat color={color} />}
      </mesh>
      <mesh position={[half / 2, rise / 2, 0]} rotation={[0, 0, -angle]} castShadow>
        <boxGeometry args={[len, 0.1, d + 0.28]} />
        {mapSrc ? <SurfaceMat src={mapSrc} repeat={[2.2, 1.6]} color={color} roughness={0.55} /> : <ToonMat color={color} />}
      </mesh>
      <mesh position={[0, rise + 0.02, 0]} castShadow>
        <boxGeometry args={[0.12, 0.08, d + 0.3]} />
        <ToonMat color={color} />
      </mesh>
      <mesh position={[0, rise * 0.42, d / 2 + 0.04]}>
        <boxGeometry args={[w * 0.94, rise * 0.78, 0.06]} />
        {roofMat}
      </mesh>
    </group>
  );
}

export function Plinth({ w, d }: { w: number; d: number }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.08, 0.025, 0.06]} raycast={() => null}>
        <circleGeometry args={[Math.max(w, d) * 0.62, 22]} />
        <meshBasicMaterial color="#1F2933" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.07, 0]} receiveShadow>
        <boxGeometry args={[w, 0.14, d]} />
        <ToonMat color={PALETTE.concrete} />
      </mesh>
      <mesh position={[0, 0.145, 0]} receiveShadow>
        <boxGeometry args={[w + 0.08, 0.03, d + 0.08]} />
        <ToonMat color={PALETTE.concreteDark} />
      </mesh>
    </group>
  );
}

export function SawtoothRoof({
  w,
  d,
  y,
  color,
}: {
  w: number;
  d: number;
  y: number;
  color: string;
}) {
  return (
    <group position={[0, y, 0]}>
      {[-0.42, 0.42].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.16, 0]} rotation={[0, 0, -0.55]} castShadow>
            <boxGeometry args={[0.92, 0.07, d + 0.12]} />
            <ToonMat color={color} />
          </mesh>
          <mesh position={[0.28, 0.12, 0]}>
            <boxGeometry args={[0.06, 0.28, d]} />
            <ToonMat color="#7C2D12" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.04, 0]} castShadow>
        <boxGeometry args={[w, 0.06, d]} />
        <ToonMat color="#92400E" />
      </mesh>
    </group>
  );
}
