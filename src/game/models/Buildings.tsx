"use client";

import { visualTier } from "@/src/lib/balance";
import { PALETTE } from "../look/palette";
import { Flag } from "./Props";
import { ToonMat, WindowMat } from "./ToonMat";

function Pad({ w = 2.5, d = 2.1 }: { w?: number; d?: number }) {
  return (
    <mesh position={[0, 0.07, 0]} receiveShadow>
      <boxGeometry args={[w, 0.14, d]} />
      <ToonMat color={PALETTE.concrete} />
    </mesh>
  );
}

export function OfficeBuilding({ level }: { level: number }) {
  const tier = visualTier(level);
  return (
    <group>
      <Pad />
      {tier === 1 ? (
        <>
          <mesh position={[0, 0.62, 0]} castShadow>
            <boxGeometry args={[1.85, 1.05, 1.25]} />
            <ToonMat color="#D97706" />
          </mesh>
          <mesh position={[0, 1.18, 0]} castShadow>
            <boxGeometry args={[2.0, 0.1, 1.38]} />
            <ToonMat color="#92400E" />
          </mesh>
          <mesh position={[0.38, 0.58, 0.64]}>
            <boxGeometry args={[0.38, 0.62, 0.04]} />
            <ToonMat color={PALETTE.ykBlue} />
          </mesh>
          <mesh position={[-0.4, 0.72, 0.64]}>
            <boxGeometry args={[0.36, 0.32, 0.04]} />
            <WindowMat />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0.95, 0]} castShadow>
            <boxGeometry args={[2.05, 1.7, 1.62]} />
            <ToonMat color={PALETTE.cream} />
          </mesh>
          <mesh position={[0, 1.88, 0]} castShadow>
            <boxGeometry args={[2.2, 0.18, 1.78]} />
            <ToonMat color={PALETTE.ykBlue} />
          </mesh>
          <mesh position={[0, 1.22, 0.82]}>
            <boxGeometry args={[1.35, 0.3, 0.06]} />
            <ToonMat color={PALETTE.ykRed} />
          </mesh>
          {[-0.55, 0.55].map((x) => (
            <mesh key={x} position={[x, 1.05, 0.82]}>
              <boxGeometry args={[0.4, 0.4, 0.04]} />
              <WindowMat glow={0.22} />
            </mesh>
          ))}
          {tier >= 3 ? (
            <>
              <mesh position={[0, 2.28, 0]} castShadow>
                <boxGeometry args={[1.7, 0.7, 1.35]} />
                <ToonMat color="#FFF7ED" />
              </mesh>
              <mesh position={[0, 2.68, 0]}>
                <boxGeometry args={[1.85, 0.12, 1.5]} />
                <ToonMat color={PALETTE.ykRed} />
              </mesh>
              {[-0.4, 0.4].map((x) => (
                <mesh key={`u${x}`} position={[x, 2.28, 0.69]}>
                  <boxGeometry args={[0.32, 0.28, 0.04]} />
                  <WindowMat glow={0.3} />
                </mesh>
              ))}
            </>
          ) : null}
        </>
      )}
      <mesh position={[0, tier === 1 ? 1.32 : 2.08, 0.7]}>
        <boxGeometry args={[0.9, 0.16, 0.04]} />
        <ToonMat color={PALETTE.ykRed} />
      </mesh>
      <group position={[1.15, 0, 0.78]}>
        <Flag color={PALETTE.ykRed} tall={tier >= 2 ? 1.8 : 1.4} />
      </group>
      {tier >= 2 ? (
        <group position={[-1.15, 0, 0.78]}>
          <Flag color={PALETTE.ykBlue} />
        </group>
      ) : null}
    </group>
  );
}

export function HangarBuilding({ level }: { level: number }) {
  const tier = visualTier(level);
  const wide = 1.85 + tier * 0.16;
  return (
    <group>
      <Pad w={2.8} d={2.3} />
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[wide, 1.35, 1.75]} />
        <ToonMat color={tier >= 3 ? "#CBD5E1" : "#94A3B8"} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.58, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.92, 0.92, wide, 14, 1, false, 0, Math.PI]} />
        <ToonMat color={tier >= 2 ? PALETTE.ykBlue : "#475569"} />
      </mesh>
      <mesh position={[0, 0.7, 0.89]}>
        <boxGeometry args={[1.05, 1.05, 0.05]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <mesh position={[0, 1.32, 0.9]}>
        <boxGeometry args={[0.85, 0.18, 0.04]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
      {tier >= 2 ? (
        <>
          <mesh position={[-wide / 2 + 0.2, 0.7, 0.2]}>
            <boxGeometry args={[0.08, 0.7, 0.9]} />
            <WindowMat />
          </mesh>
          <group position={[1.25, 0, 0.85]}>
            <Flag color={PALETTE.yanmar} />
          </group>
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          <mesh position={[0, 2.15, 0]} castShadow>
            <boxGeometry args={[0.7, 0.28, 0.4]} />
            <ToonMat color={PALETTE.ykRed} />
          </mesh>
          <mesh position={[wide / 2 - 0.15, 1.1, 0]}>
            <boxGeometry args={[0.06, 0.5, 1.1]} />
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
      <Pad w={2.4} d={2} />
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[1.85, 1.2, 1.5]} />
        <ToonMat color={tier >= 2 ? "#F59E0B" : "#D97706"} />
      </mesh>
      <mesh position={[0, 1.36, 0]} castShadow>
        <boxGeometry args={[2.0, 0.14, 1.64]} />
        <ToonMat color="#78350F" />
      </mesh>
      <mesh position={[0.62, 1.55, -0.28]} castShadow>
        <cylinderGeometry args={[0.16, 0.2, 0.78, 10]} />
        <ToonMat color="#57534E" />
      </mesh>
      <mesh position={[0, 0.62, 0.76]}>
        <boxGeometry args={[0.78, 0.78, 0.04]} />
        <ToonMat color="#78350F" />
      </mesh>
      <mesh position={[-0.55, 0.78, 0.76]}>
        <boxGeometry args={[0.34, 0.3, 0.04]} />
        <WindowMat />
      </mesh>
      {tier >= 2 ? (
        <>
          <mesh position={[-0.78, 1.28, 0.42]}>
            <boxGeometry args={[0.3, 0.2, 0.3]} />
            <ToonMat color={PALETTE.ykRed} />
          </mesh>
          <mesh position={[0.7, 0.28, 0.9]} castShadow>
            <cylinderGeometry args={[0.16, 0.16, 0.36, 10]} />
            <ToonMat color={PALETTE.steel} />
          </mesh>
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          <mesh position={[0, 1.7, 0]} castShadow>
            <boxGeometry args={[1.4, 0.5, 1.15]} />
            <ToonMat color="#FDE68A" />
          </mesh>
          <mesh position={[0.55, 1.95, 0.2]}>
            <sphereGeometry args={[0.08, 8, 8]} />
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
      <Pad w={2.45} d={2.1} />
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[2.05, 1.35, 1.6]} />
        <ToonMat color={tier >= 3 ? "#475569" : "#64748B"} />
      </mesh>
      <mesh position={[0, 1.52, 0]} castShadow>
        <boxGeometry args={[2.2, 0.16, 1.75]} />
        <ToonMat color={PALETTE.ykRed} />
      </mesh>
      <mesh position={[0, 0.7, 0.81]}>
        <boxGeometry args={[0.9, 0.95, 0.04]} />
        <ToonMat color="#1E293B" />
      </mesh>
      {[-0.55, -0.15, 0.25].slice(0, tier + 1).map((x, i) => (
        <mesh key={x} position={[x, 0.4, 0.92]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 0.42, 10]} />
          <ToonMat color={i % 2 ? PALETTE.ykBlue : PALETTE.safety} />
        </mesh>
      ))}
      {tier >= 2 ? (
        <mesh position={[0.7, 0.95, 0.81]}>
          <boxGeometry args={[0.36, 0.28, 0.04]} />
          <WindowMat />
        </mesh>
      ) : null}
      {tier >= 3 ? (
        <mesh position={[0, 1.85, 0]} castShadow>
          <boxGeometry args={[1.5, 0.45, 1.2]} />
          <ToonMat color="#94A3B8" />
        </mesh>
      ) : null}
    </group>
  );
}

export { DumpTruck } from "./Props";
