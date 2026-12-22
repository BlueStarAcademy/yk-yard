"use client";

import { visualTier } from "@/src/lib/balance";
import { PALETTE } from "../look/palette";
import { FrameWindow, PitchRoof, Plinth, SoftBox } from "./CuteBits";
import { Flag } from "./Props";
import { ToonMat } from "./ToonMat";

function Door({
  position,
  color = PALETTE.ykBlue,
  w = 0.4,
  h = 0.68,
}: {
  position: [number, number, number];
  color?: string;
  w?: number;
  h?: number;
}) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[w + 0.08, h + 0.06, 0.05]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <mesh position={[0, -0.01, 0.02]}>
        <boxGeometry args={[w, h, 0.04]} />
        <ToonMat color={color} />
      </mesh>
      <mesh position={[w * 0.28, 0, 0.05]}>
        <boxGeometry args={[0.04, 0.04, 0.03]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
    </group>
  );
}

export function OfficeBuilding({ level }: { level: number }) {
  const tier = visualTier(level);
  const wall = tier === 1 ? "#D97706" : PALETTE.cream;
  return (
    <group>
      <Plinth w={2.55} d={2.15} />
      {tier === 1 ? (
        <>
          <mesh position={[0, 0.68, 0]} castShadow>
            <boxGeometry args={[1.86, 1.08, 1.28]} />
            <ToonMat color={wall} />
          </mesh>
          <PitchRoof w={1.86} d={1.28} y={1.22} color="#9A3412" rise={0.34} />
          <Door position={[0.38, 0.5, 0.66]} />
          <FrameWindow position={[-0.42, 0.78, 0.66]} />
        </>
      ) : (
        <>
          <mesh position={[0, 0.98, 0]} castShadow>
            <boxGeometry args={[2.08, 1.72, 1.64]} />
            <ToonMat color={wall} />
          </mesh>
          <mesh position={[0, 1.18, 0.83]}>
            <boxGeometry args={[2.1, 0.08, 0.04]} />
            <ToonMat color={PALETTE.ykRed} />
          </mesh>
          <PitchRoof w={2.08} d={1.64} y={1.84} color={PALETTE.ykBlue} rise={0.4} />
          <Door position={[0, 0.5, 0.84]} w={0.42} h={0.74} />
          {[-0.58, 0.58].map((x) => (
            <FrameWindow key={x} position={[x, 1.12, 0.84]} glow={0.22} />
          ))}
          {tier >= 3 ? (
            <>
              <mesh position={[0, 2.28, 0]} castShadow>
                <boxGeometry args={[1.62, 0.68, 1.28]} />
                <ToonMat color="#FFF7ED" />
              </mesh>
              <PitchRoof w={1.62} d={1.28} y={2.62} color={PALETTE.ykRed} rise={0.28} />
              {[-0.38, 0.38].map((x) => (
                <FrameWindow key={`u${x}`} position={[x, 2.28, 0.66]} w={0.26} h={0.22} glow={0.3} />
              ))}
            </>
          ) : null}
        </>
      )}
      <mesh position={[0, tier === 1 ? 1.08 : 1.52, 0.86]}>
        <boxGeometry args={[0.88, 0.16, 0.05]} />
        <ToonMat color={PALETTE.ykRed} />
      </mesh>
      <group position={[1.18, 0, 0.78]}>
        <Flag color={PALETTE.ykRed} tall={tier >= 2 ? 1.8 : 1.4} />
      </group>
      {tier >= 2 ? (
        <group position={[-1.18, 0, 0.78]}>
          <Flag color={PALETTE.ykBlue} />
        </group>
      ) : null}
    </group>
  );
}

export function HangarBuilding({ level }: { level: number }) {
  const tier = visualTier(level);
  const wide = 2.28 + tier * 0.14;
  return (
    <group>
      <Plinth w={2.95} d={2.45} />
      <mesh position={[0, 0.82, 0]} castShadow>
        <boxGeometry args={[wide, 1.4, 1.92]} />
        <ToonMat color={tier >= 3 ? "#F8FAFC" : "#DBEAFE"} metalness={0.1} />
      </mesh>
      <mesh position={[0, 1.52, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.98, 0.98, wide + 0.08, 16, 1, false, 0, Math.PI]} />
        <ToonMat color={tier >= 2 ? PALETTE.ykBlue : "#3B82F6"} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.7, 0.97]}>
        <boxGeometry args={[1.42, 1.18, 0.05]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <mesh position={[0, 0.68, 1.0]}>
        <boxGeometry args={[1.26, 1.04, 0.04]} />
        <ToonMat color="#334155" />
      </mesh>
      <mesh position={[0, 1.34, 1.0]}>
        <boxGeometry args={[1.42, 0.12, 0.05]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
      {[-0.28, 0, 0.28].map((x) => (
        <mesh key={x} position={[x, 0.68, 1.03]}>
          <boxGeometry args={[0.03, 1.0, 0.02]} />
          <ToonMat color="#1F2937" />
        </mesh>
      ))}
      <FrameWindow
        position={[-wide / 2 - 0.01, 0.98, 0.2]}
        rotation={[0, -Math.PI / 2, 0]}
        w={0.36}
        h={0.28}
      />
      {tier >= 2 ? (
        <>
          <FrameWindow
            position={[wide / 2 + 0.01, 0.92, 0.2]}
            rotation={[0, Math.PI / 2, 0]}
            w={0.36}
            h={0.28}
          />
          <group position={[1.28, 0, 0.88]}>
            <Flag color={PALETTE.yanmar} />
          </group>
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          <mesh position={[0, 2.08, 0]} castShadow>
            <boxGeometry args={[0.62, 0.22, 0.36]} />
            <ToonMat color={PALETTE.ykRed} />
          </mesh>
          <mesh position={[wide / 2 - 0.08, 1.08, 0]}>
            <boxGeometry args={[0.06, 0.48, 1.05]} />
            <ToonMat color={PALETTE.safety} />
          </mesh>
        </>
      ) : null}
    </group>
  );
}

export function WorkshopBuilding({ level }: { level: number }) {
  const tier = visualTier(level);
  return (
    <group>
      <Plinth w={2.45} d={2.05} />
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[1.88, 1.18, 1.52]} />
        <ToonMat color={tier >= 2 ? "#F59E0B" : "#D97706"} />
      </mesh>
      <PitchRoof w={1.88} d={1.52} y={1.31} color="#78350F" rise={0.32} />
      <mesh position={[0.62, 1.62, -0.28]} castShadow>
        <cylinderGeometry args={[0.12, 0.15, 0.7, 10]} />
        <ToonMat color="#57534E" />
      </mesh>
      <mesh position={[0.62, 2.0, -0.28]}>
        <cylinderGeometry args={[0.16, 0.12, 0.08, 10]} />
        <ToonMat color="#44403C" />
      </mesh>
      <Door position={[0.08, 0.52, 0.78]} color="#78350F" w={0.7} h={0.78} />
      <FrameWindow position={[-0.55, 0.86, 0.78]} w={0.3} h={0.26} />
      {tier >= 2 ? (
        <>
          <mesh position={[-0.78, 1.22, 0.42]}>
            <boxGeometry args={[0.28, 0.18, 0.22]} />
            <ToonMat color={PALETTE.ykRed} />
          </mesh>
          <mesh position={[0.72, 0.26, 0.92]} castShadow>
            <cylinderGeometry args={[0.15, 0.16, 0.34, 10]} />
            <ToonMat color={PALETTE.steel} metalness={0.25} />
          </mesh>
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          <mesh position={[0, 1.72, 0]} castShadow>
            <boxGeometry args={[1.32, 0.42, 1.08]} />
            <ToonMat color="#FDE68A" />
          </mesh>
          <mesh position={[0.5, 1.96, 0.18]}>
            <boxGeometry args={[0.12, 0.08, 0.12]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.7} />
          </mesh>
        </>
      ) : null}
    </group>
  );
}

export function WarehouseBuilding({ level }: { level: number }) {
  const tier = visualTier(level);
  return (
    <group>
      <Plinth w={2.5} d={2.15} />
      <mesh position={[0, 0.8, 0]} castShadow>
        <boxGeometry args={[2.08, 1.34, 1.62]} />
        <ToonMat color={tier >= 3 ? "#1D4ED8" : "#2563EB"} />
      </mesh>
      <mesh position={[0, 1.52, 0]} castShadow>
        <boxGeometry args={[2.28, 0.12, 1.82]} />
        <ToonMat color={PALETTE.ykRed} />
      </mesh>
      <mesh position={[0, 1.62, 0]} castShadow>
        <boxGeometry args={[2.12, 0.1, 1.66]} />
        <ToonMat color="#B91C1C" />
      </mesh>
      {[-0.7, -0.35, 0, 0.35, 0.7].map((x) => (
        <mesh key={`rib${x}`} position={[x, 0.8, 0.82]}>
          <boxGeometry args={[0.04, 1.28, 0.03]} />
          <ToonMat color="#1E40AF" />
        </mesh>
      ))}
      <mesh position={[0, 0.66, 0.83]}>
        <boxGeometry args={[0.98, 1.02, 0.05]} />
        <ToonMat color="#0F172A" />
      </mesh>
      {[-0.55, -0.15, 0.25].slice(0, tier + 1).map((x, i) => (
        <mesh key={x} position={[x, 0.38, 0.96]} castShadow>
          <cylinderGeometry args={[0.16, 0.17, 0.4, 10]} />
          <ToonMat color={i % 2 ? PALETTE.ykBlue : PALETTE.safety} />
        </mesh>
      ))}
      {tier >= 2 ? <FrameWindow position={[0.7, 1.02, 0.83]} w={0.28} h={0.24} /> : null}
      {tier >= 3 ? (
        <mesh position={[0, 1.9, 0]} castShadow>
          <boxGeometry args={[1.42, 0.4, 1.12]} />
          <ToonMat color="#F8FAFC" />
        </mesh>
      ) : null}
    </group>
  );
}

export { DumpTruck } from "./Props";
