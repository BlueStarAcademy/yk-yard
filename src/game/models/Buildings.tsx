"use client";

import { visualTier } from "@/src/lib/balance";
import { PALETTE } from "../look/palette";
import { SurfaceMat, YARD_MAPS, YardSprite } from "../look/yardMaps";
import { FrameWindow, PitchRoof, Plinth, SawtoothRoof, SoftBox } from "./CuteBits";
import { Flag } from "./Props";
import { ToonMat } from "./ToonMat";

function Door({
  position,
  w = 0.38,
  h = 0.68,
  color = PALETTE.ykBlue,
}: {
  position: [number, number, number];
  w?: number;
  h?: number;
  color?: string;
}) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[w + 0.08, h + 0.08, 0.05]} />
        <ToonMat color="#1F2937" />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[w, h, 0.04]} />
        <ToonMat color={color} />
      </mesh>
      <mesh position={[w * 0.28, 0, 0.05]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <ToonMat color={PALETTE.safety} metalness={0.4} />
      </mesh>
    </group>
  );
}

function Step({ position, w = 0.7 }: { position: [number, number, number]; w?: number }) {
  return (
    <mesh position={position} receiveShadow>
      <boxGeometry args={[w, 0.08, 0.28]} />
      <ToonMat color={PALETTE.concreteDark} />
    </mesh>
  );
}

function Ribs({
  count,
  span,
  y,
  z,
  h,
  color,
}: {
  count: number;
  span: number;
  y: number;
  z: number;
  h: number;
  color: string;
}) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const x = -span / 2 + ((i + 0.5) * span) / count;
        return (
          <mesh key={x} position={[x, y, z]}>
            <boxGeometry args={[0.035, h, 0.03]} />
            <ToonMat color={color} />
          </mesh>
        );
      })}
    </>
  );
}

export function OfficeBuilding({ level }: { level: number }) {
  const tier = visualTier(level);
  const tall = tier >= 3;
  const mid = tier >= 2;
  return (
    <group scale={1.28}>
      <Plinth w={2.55} d={2.15} />
      <mesh position={[0, 0.16, 0.92]} receiveShadow>
        <boxGeometry args={[1.1, 0.08, 0.36]} />
        <ToonMat color={PALETTE.concrete} />
      </mesh>
      {tier === 1 ? (
        <>
          <SoftBox args={[1.92, 1.12, 1.38]} radius={0.04} color="#E8C48A" position={[0, 0.72, 0]} mapSrc={YARD_MAPS.plaster} />
          <PitchRoof w={2.12} d={1.52} y={1.28} color="#B45309" rise={0.38} mapSrc={YARD_MAPS.roofTile} />
          <Door position={[0.42, 0.58, 0.72]} color={PALETTE.ykBlue} />
          <FrameWindow position={[-0.42, 0.78, 0.72]} w={0.34} h={0.3} />
          <mesh position={[0, 1.18, 0.74]}>
            <boxGeometry args={[0.72, 0.16, 0.05]} />
            <ToonMat color={PALETTE.ykRed} />
          </mesh>
        </>
      ) : (
        <>
          <SoftBox args={[2.12, 1.62, 1.68]} radius={0.045} color={PALETTE.cream} position={[0, 0.98, 0]} mapSrc={YARD_MAPS.plaster} mapRepeat={[1.6, 1.5]} />
          <mesh position={[0, 1.78, 0]} castShadow>
            <boxGeometry args={[2.28, 0.1, 1.84]} />
            <ToonMat color="#F3E0B5" />
          </mesh>
          <PitchRoof w={2.36} d={1.86} y={1.82} color={PALETTE.ykRed} rise={0.46} mapSrc={YARD_MAPS.roofTile} />
          <mesh position={[0, 1.28, 0.88]}>
            <boxGeometry args={[1.42, 0.28, 0.07]} />
            <ToonMat color={PALETTE.ykBlue} />
          </mesh>
          <mesh position={[0, 1.28, 0.93]}>
            <boxGeometry args={[1.18, 0.14, 0.03]} />
            <ToonMat color={PALETTE.cabin} />
          </mesh>
          <Door position={[0, 0.62, 0.88]} w={0.4} h={0.74} />
          <FrameWindow position={[-0.62, 1.08, 0.88]} w={0.36} h={0.34} glow={0.24} />
          <FrameWindow position={[0.62, 1.08, 0.88]} w={0.36} h={0.34} glow={0.24} />
          <FrameWindow position={[-1.08, 1.05, 0.2]} rotation={[0, -Math.PI / 2, 0]} w={0.32} h={0.3} />
          <Step position={[0, 0.2, 1.08]} />
          {tall ? (
            <>
              <SoftBox args={[1.72, 0.78, 1.38]} radius={0.04} color="#FFF7ED" position={[0, 2.28, 0]} mapSrc={YARD_MAPS.plaster} />
              <PitchRoof w={1.92} d={1.52} y={2.66} color="#B91C1C" rise={0.34} mapSrc={YARD_MAPS.roofTile} />
              <FrameWindow position={[-0.38, 2.28, 0.72]} w={0.3} h={0.26} glow={0.3} />
              <FrameWindow position={[0.38, 2.28, 0.72]} w={0.3} h={0.26} glow={0.3} />
              <mesh position={[0.62, 2.92, -0.2]} castShadow>
                <cylinderGeometry args={[0.035, 0.035, 0.55, 8]} />
                <ToonMat color="#334155" />
              </mesh>
            </>
          ) : null}
        </>
      )}
      <mesh position={[0.92, 0.42, 0.55]} castShadow>
        <boxGeometry args={[0.28, 0.22, 0.22]} />
        <ToonMat color="#94A3B8" metalness={0.3} />
      </mesh>
      <group position={[1.18, 0, 0.82]}>
        <Flag color={PALETTE.ykRed} tall={mid ? 1.9 : 1.45} />
      </group>
      {mid ? (
        <group position={[-1.18, 0, 0.82]}>
          <Flag color={PALETTE.ykBlue} />
        </group>
      ) : null}
    </group>
  );
}

export function HangarBuilding({ level }: { level: number }) {
  const tier = visualTier(level);
  const wide = 2.15 + tier * 0.12;
  return (
    <group scale={1.24}>
      <Plinth w={2.95} d={2.45} />
      <mesh position={[0, 0.82, 0]} castShadow>
        <boxGeometry args={[wide, 1.42, 1.88]} />
        <SurfaceMat src={YARD_MAPS.corrugatedGray} repeat={[2.4, 1.6]} color={tier >= 3 ? "#F8FAFC" : "#E2E8F0"} metalness={0.22} roughness={0.4} />
      </mesh>
      <Ribs count={6} span={wide - 0.2} y={0.82} z={0.96} h={1.28} color="#94A3B8" />
      <mesh position={[0, 1.62, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[1.02, 1.02, wide + 0.08, 18, 1, false, 0, Math.PI]} />
        <ToonMat color={tier >= 2 ? PALETTE.ykBlue : "#334155"} metalness={0.22} />
      </mesh>
      {[-0.55, 0, 0.55].map((x) => (
        <mesh key={x} position={[x, 1.78, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[1.03, 0.025, 6, 16, Math.PI]} />
          <ToonMat color="#1E3A8A" />
        </mesh>
      ))}
      <mesh position={[0, 0.72, 0.96]}>
        <boxGeometry args={[1.22, 1.12, 0.06]} />
        <ToonMat color="#0F172A" />
      </mesh>
      <mesh position={[0, 0.72, 0.99]}>
        <boxGeometry args={[1.08, 0.98, 0.04]} />
        <ToonMat color="#1E293B" />
      </mesh>
      {[-0.28, 0, 0.28].map((x) => (
        <mesh key={x} position={[x, 0.72, 1.02]}>
          <boxGeometry args={[0.04, 0.92, 0.02]} />
          <ToonMat color="#334155" />
        </mesh>
      ))}
      <mesh position={[0, 1.34, 1.0]}>
        <boxGeometry args={[1.18, 0.14, 0.05]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
      <FrameWindow position={[-wide / 2 + 0.02, 0.95, 0.15]} rotation={[0, -Math.PI / 2, 0]} w={0.34} h={0.28} />
      {tier >= 2 ? (
        <>
          <SoftBox args={[0.72, 0.7, 0.9]} radius={0.03} color="#E2E8F0" position={[-wide / 2 - 0.28, 0.5, 0.35]} />
          <FrameWindow position={[-wide / 2 - 0.28, 0.62, 0.82]} w={0.28} h={0.22} />
          <group position={[1.35, 0, 0.95]}>
            <Flag color={PALETTE.yanmar} />
          </group>
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          <mesh position={[0, 2.28, 0]} castShadow>
            <boxGeometry args={[0.78, 0.22, 0.42]} />
            <ToonMat color={PALETTE.ykRed} />
          </mesh>
          <mesh position={[wide / 2 - 0.12, 1.12, 0]}>
            <boxGeometry args={[0.05, 0.7, 1.2]} />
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
    <group scale={1.24}>
      <Plinth w={2.55} d={2.15} />
      <SoftBox args={[1.98, 1.22, 1.58]} radius={0.04} color={tier >= 2 ? "#F59E0B" : "#D97706"} position={[0, 0.78, 0]} mapSrc={YARD_MAPS.stuccoOrange} mapRepeat={[1.5, 1.3]} />
      <SawtoothRoof w={2.12} d={1.68} y={1.4} color="#78350F" />
      <mesh position={[0, 1.18, 0.82]}>
        <boxGeometry args={[1.7, 0.1, 0.08]} />
        <ToonMat color={PALETTE.safety} />
      </mesh>
      <mesh position={[0.58, 1.72, -0.28]} castShadow>
        <cylinderGeometry args={[0.12, 0.15, 0.72, 12]} />
        <ToonMat color="#57534E" />
      </mesh>
      <mesh position={[0.58, 2.1, -0.28]}>
        <cylinderGeometry args={[0.16, 0.12, 0.08, 12]} />
        <ToonMat color="#44403C" />
      </mesh>
      <mesh position={[0.08, 0.62, 0.82]}>
        <boxGeometry args={[0.86, 0.86, 0.05]} />
        <ToonMat color="#7C2D12" />
      </mesh>
      <mesh position={[0.08, 0.62, 0.85]}>
        <boxGeometry args={[0.74, 0.74, 0.03]} />
        <ToonMat color="#9A3412" />
      </mesh>
      <FrameWindow position={[-0.62, 0.86, 0.82]} w={0.32} h={0.28} />
      {tier >= 2 ? (
        <>
          <mesh position={[-0.95, 0.42, 0.7]} castShadow>
            <boxGeometry args={[0.42, 0.18, 0.28]} />
            <ToonMat color="#78716C" />
          </mesh>
          <mesh position={[0.82, 0.32, 0.92]} castShadow>
            <cylinderGeometry args={[0.16, 0.17, 0.4, 12]} />
            <ToonMat color={PALETTE.steel} metalness={0.35} />
          </mesh>
          <mesh position={[-0.78, 1.22, 0.55]}>
            <boxGeometry args={[0.28, 0.16, 0.22]} />
            <ToonMat color={PALETTE.ykRed} />
          </mesh>
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          <SoftBox args={[1.42, 0.48, 1.18]} radius={0.03} color="#FDE68A" position={[0, 1.78, 0]} />
          <mesh position={[0.52, 2.08, 0.18]}>
            <sphereGeometry args={[0.07, 10, 10]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.7} />
          </mesh>
        </>
      ) : null}
    </group>
  );
}

export function WarehouseBuilding({
  level,
  kind = "dirt",
}: {
  level: number;
  kind?: "dirt" | "gravel" | "steel";
}) {
  const tier = visualTier(level);
  const wall = kind === "gravel" ? (tier >= 3 ? "#E7D3A1" : "#F3E2B8") : kind === "steel" ? (tier >= 3 ? "#CBD5E1" : "#E2E8F0") : tier >= 3 ? "#93C5FD" : "#BFDBFE";
  const rib = kind === "gravel" ? "#92400E" : kind === "steel" ? "#334155" : "#1E40AF";
  return (
    <group scale={1.24}>
      <Plinth w={2.6} d={2.25} />
      <mesh position={[0, 0.22, 0.98]} receiveShadow>
        <boxGeometry args={[1.35, 0.16, 0.42]} />
        <ToonMat color={PALETTE.concreteDark} />
      </mesh>
      <mesh position={[0, 0.86, 0]} castShadow>
        <boxGeometry args={[2.18, 1.42, 1.72]} />
        <SurfaceMat src={YARD_MAPS.corrugatedBlue} repeat={[2.6, 1.7]} color={wall} metalness={0.16} roughness={0.42} />
      </mesh>
      <Ribs count={7} span={2.0} y={0.86} z={0.88} h={1.28} color={rib} />
      <mesh position={[0, 1.64, 0]} castShadow>
        <boxGeometry args={[2.36, 0.12, 1.9]} />
        <ToonMat color={PALETTE.ykRed} />
      </mesh>
      <PitchRoof w={2.4} d={1.88} y={1.68} color="#B91C1C" rise={0.28} mapSrc={YARD_MAPS.roofTile} />
      <mesh position={[0, 0.72, 0.88]}>
        <boxGeometry args={[0.98, 1.02, 0.05]} />
        <ToonMat color="#0F172A" />
      </mesh>
      {[-0.22, 0, 0.22].map((x) => (
        <mesh key={x} position={[x, 0.72, 0.91]}>
          <boxGeometry args={[0.035, 0.96, 0.02]} />
          <ToonMat color="#1E293B" />
        </mesh>
      ))}
      {[-0.62, -0.22, 0.22].slice(0, tier + 1).map((x, i) => (
        <mesh key={x} position={[x, 0.38, 1.05]} castShadow>
          <cylinderGeometry args={[0.16, 0.17, 0.4, 12]} />
          <ToonMat color={i % 2 ? PALETTE.ykBlue : PALETTE.safety} />
        </mesh>
      ))}
      {tier >= 2 ? <FrameWindow position={[0.72, 1.05, 0.88]} w={0.32} h={0.26} /> : null}
      {tier >= 3 ? (
        <>
          <mesh position={[0, 2.02, 0]} castShadow>
            <boxGeometry args={[1.55, 0.38, 1.22]} />
            <ToonMat color="#1E3A8A" />
          </mesh>
          <mesh position={[0.95, 0.55, 0.2]} castShadow>
            <boxGeometry args={[0.18, 0.7, 0.7]} />
            <ToonMat color="#93C5FD" />
          </mesh>
        </>
      ) : null}
    </group>
  );
}

export function PlantBuilding({
  level,
  kind,
}: {
  level: number;
  kind: "gold" | "diamond";
}) {
  const tier = visualTier(level);
  const wall = kind === "gold" ? (tier >= 3 ? "#FDE68A" : "#FEF3C7") : tier >= 3 ? "#BAE6FD" : "#E0F2FE";
  const accent = kind === "gold" ? "#B45309" : "#0369A1";
  return (
    <group scale={1.18}>
      <Plinth w={2.45} d={2.1} />
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[1.95, 1.22, 1.55]} />
        <ToonMat color={wall} />
      </mesh>
      <mesh position={[0, 1.46, 0]} castShadow>
        <boxGeometry args={[2.18, 0.12, 1.76]} />
        <ToonMat color={accent} />
      </mesh>
      <PitchRoof w={2.22} d={1.8} y={1.5} color={accent} rise={0.24} />
      <mesh position={[0, 0.7, 0.8]}>
        <boxGeometry args={[0.72, 0.86, 0.05]} />
        <ToonMat color="#0F172A" />
      </mesh>
      <YardSprite
        src={kind === "gold" ? "/images/icons/gold.webp" : "/images/icons/diamond.webp"}
        position={[0, 0.92, 0.84]}
        scale={0.78}
      />
      <YardSprite
        src={kind === "gold" ? "/images/icons/gold.webp" : "/images/icons/diamond.webp"}
        position={[0.78, 0.48, 1.02]}
        scale={0.42}
        anchor="bottom"
      />
      {tier >= 2 ? (
        <YardSprite
          src={kind === "gold" ? "/images/icons/gold.webp" : "/images/icons/diamond.webp"}
          position={[0, 2.05, 0.12]}
          scale={0.52}
        />
      ) : null}
      {tier >= 3 ? (
        <mesh position={[0.86, 0.62, -0.2]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 0.7, 8]} />
          <ToonMat color={accent} />
        </mesh>
      ) : null}
    </group>
  );
}

export function CafeBuilding({ level, giftReady = false }: { level: number; giftReady?: boolean }) {
  const tier = visualTier(level);
  return (
    <group scale={1.16}>
      <Plinth w={2.45} d={2.15} />
      <SoftBox
        args={[2.02, 1.18, 1.62]}
        radius={0.04}
        color={tier >= 3 ? "#FDE68A" : "#F6E7C1"}
        position={[0, 0.76, 0]}
        mapSrc={YARD_MAPS.plaster}
      />
      <mesh position={[0, 1.4, 0]} castShadow>
        <boxGeometry args={[2.22, 0.1, 1.8]} />
        <ToonMat color="#7C2D12" />
      </mesh>
      <PitchRoof w={2.28} d={1.84} y={1.44} color={tier >= 2 ? PALETTE.ykRed : "#B45309"} rise={0.28} mapSrc={YARD_MAPS.roofTile} />
      <mesh position={[0, 1.12, 0.84]}>
        <boxGeometry args={[1.28, 0.22, 0.06]} />
        <ToonMat color={PALETTE.ykBlue} />
      </mesh>
      <Door position={[0, 0.58, 0.84]} w={0.4} h={0.7} color="#7C2D12" />
      <FrameWindow position={[-0.62, 0.86, 0.84]} w={0.34} h={0.3} glow={0.22} />
      <FrameWindow position={[0.62, 0.86, 0.84]} w={0.34} h={0.3} glow={0.22} />
      <mesh position={[0, 0.42, 1.08]} receiveShadow>
        <boxGeometry args={[1.46, 0.1, 0.34]} />
        <ToonMat color="#A16207" />
      </mesh>
      <mesh position={[-0.48, 0.58, 1.1]} castShadow>
        <cylinderGeometry args={[0.11, 0.12, 0.22, 12]} />
        <ToonMat color="#F8FAFC" />
      </mesh>
      <mesh position={[0.46, 0.56, 1.08]} castShadow>
        <cylinderGeometry args={[0.1, 0.11, 0.18, 12]} />
        <ToonMat color="#FEF3C7" />
      </mesh>
      <YardSprite
        src="/images/ui/cafe-gift-elite.webp"
        position={[0.06, giftReady ? 0.78 : 0.62, 1.14]}
        scale={giftReady ? 0.72 : 0.52}
        anchor="bottom"
        color={giftReady ? "#ffffff" : "#d6d3d1"}
      />
      {tier >= 2 ? (
        <>
          <mesh position={[0, 1.12, 0.88]}>
            <boxGeometry args={[0.86, 0.12, 0.04]} />
            <ToonMat color="#FEF3C7" />
          </mesh>
          <group position={[1.08, 0, 0.86]}>
            <Flag color={PALETTE.ykBlue} tall={1.35} />
          </group>
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          <SoftBox args={[1.42, 0.52, 1.18]} radius={0.03} color="#FFF7ED" position={[0, 1.92, 0]} mapSrc={YARD_MAPS.plaster} />
          <FrameWindow position={[0, 1.92, 0.62]} w={0.3} h={0.24} glow={0.28} />
          <mesh position={[0.72, 2.22, -0.12]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.42, 8]} />
            <ToonMat color="#334155" />
          </mesh>
        </>
      ) : null}
    </group>
  );
}

export function ExchangeBuilding() {
  return (
    <group scale={1.12}>
      <Plinth w={2.35} d={2.05} />
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[1.92, 1.18, 1.52]} />
        <ToonMat color="#F4E4C4" />
      </mesh>
      <mesh position={[0, 1.38, 0]} castShadow>
        <boxGeometry args={[2.18, 0.12, 1.74]} />
        <ToonMat color="#B45309" />
      </mesh>
      <PitchRoof w={2.22} d={1.78} y={1.42} color="#C2410C" rise={0.26} />
      <mesh position={[0, 0.78, 0.8]} castShadow>
        <boxGeometry args={[1.28, 0.72, 0.08]} />
        <ToonMat color="#7C2D12" />
      </mesh>
      <mesh position={[0, 0.48, 0.92]} receiveShadow>
        <boxGeometry args={[1.42, 0.12, 0.36]} />
        <ToonMat color="#A16207" />
      </mesh>
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 1.08, 0.86]}>
          <boxGeometry args={[0.08, 0.62, 0.08]} />
          <ToonMat color="#78350F" />
        </mesh>
      ))}
      <mesh position={[0, 1.22, 0.98]} rotation={[0.18, 0, 0]} castShadow>
        <boxGeometry args={[1.58, 0.08, 0.52]} />
        <ToonMat color="#F59E0B" />
      </mesh>
      <mesh position={[-0.72, 0.34, 1.02]} castShadow>
        <cylinderGeometry args={[0.14, 0.15, 0.34, 12]} />
        <ToonMat color="#A16207" />
      </mesh>
      <mesh position={[0.7, 0.32, 1.04]} castShadow>
        <cylinderGeometry args={[0.13, 0.14, 0.3, 12]} />
        <ToonMat color="#CA8A04" />
      </mesh>
      <mesh position={[0, 1.02, 0.86]}>
        <boxGeometry args={[0.72, 0.22, 0.04]} />
        <ToonMat color="#FEF3C7" />
      </mesh>
      <group position={[0.92, 1.52, -0.42]}>
        <Flag color="#F59E0B" tall={0.9} />
      </group>
    </group>
  );
}

export { DumpTruck } from "./Props";
