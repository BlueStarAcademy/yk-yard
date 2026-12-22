"use client";

import { PALETTE } from "../look/palette";
import { CanvasHtml } from "../yard/CanvasHtml";
import { ChunkyTracks, ChunkyWheel, CuteCab, FaceFront, SoftBox } from "./CuteBits";
import { Excavator } from "./Excavator";
import { ToonMat } from "./ToonMat";

const BRAND_LOOK: Record<string, { body: string; accent: string; label: string }> = {
  yanmar: { body: PALETTE.yanmar, accent: "#7F1D1D", label: "얀마" },
  hamm: { body: "#F5C518", accent: "#1F2937", label: "햄" },
  manitou: { body: "#E10600", accent: "#1F2937", label: "마니또" },
  johndeere: { body: "#367C2B", accent: "#F5C518", label: "존디어" },
  wirtgen: { body: "#F8FAFC", accent: "#65A30D", label: "빌트겐" },
  voegle: { body: "#F59E0B", accent: "#1F2937", label: "보겔" },
  gehl: { body: "#F97316", accent: "#1F2937", label: "겔" },
  kleemann: { body: "#0F766E", accent: "#F5C518", label: "클래만" },
};

function Wheels({ radius = 0.2 }: { radius?: number }) {
  return (
    <>
      {[
        [-0.38, 0.38],
        [0.38, 0.38],
        [-0.38, -0.38],
        [0.38, -0.38],
      ].map(([x, z]) => (
        <ChunkyWheel key={`${x}-${z}`} position={[x, radius, z]} radius={radius} />
      ))}
    </>
  );
}

export function BrandMachine({
  brandId,
  labeled = true,
}: {
  brandId: string;
  labeled?: boolean;
}) {
  const look = BRAND_LOOK[brandId] ?? { body: PALETTE.safety, accent: PALETTE.ykBlue, label: brandId };
  return (
    <group>
      {brandId === "yanmar" ? <Excavator scale={0.92} /> : null}
      {brandId === "hamm" ? (
        <>
          <mesh position={[0.32, 0.4, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.4, 0.4, 0.78, 16]} />
            <ToonMat color={look.accent} />
          </mesh>
          <mesh position={[0.32, 0.4, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.08, 12]} />
            <ToonMat color="#9CA3AF" metalness={0.25} />
          </mesh>
          <SoftBox args={[0.78, 0.46, 0.68]} radius={0.04} color={look.body} position={[-0.28, 0.46, 0]} />
          <FaceFront position={[0.12, 0.48, 0]} scale={0.92} />
          <CuteCab color={PALETTE.cabin} position={[-0.34, 0.82, 0]} />
        </>
      ) : null}
      {brandId === "manitou" ? (
        <>
          <Wheels radius={0.2} />
          <SoftBox args={[1.12, 0.4, 0.74]} radius={0.04} color={look.body} position={[0, 0.46, 0]} />
          <FaceFront position={[0.56, 0.48, 0]} />
          <SoftBox
            args={[1.18, 0.16, 0.16]}
            radius={0.03}
            color={look.accent}
            position={[0.42, 0.98, 0]}
            rotation={[0, 0, -0.55]}
          />
          <SoftBox args={[0.44, 0.08, 0.1]} radius={0.03} color={PALETTE.steel} position={[0.94, 0.64, 0.12]} metalness={0.3} />
          <SoftBox args={[0.44, 0.08, 0.1]} radius={0.03} color={PALETTE.steel} position={[0.94, 0.64, -0.12]} metalness={0.3} />
          <CuteCab color={PALETTE.cabin} position={[-0.24, 0.78, 0]} />
        </>
      ) : null}
      {brandId === "johndeere" ? (
        <>
          {[-0.4, 0.4].map((z) => (
            <ChunkyWheel key={z} position={[-0.34, 0.3, z]} radius={0.3} width={0.18} />
          ))}
          {[-0.34, 0.34].map((z) => (
            <ChunkyWheel key={`f${z}`} position={[0.4, 0.2, z]} radius={0.2} />
          ))}
          <SoftBox args={[1.1, 0.4, 0.66]} radius={0.04} color={look.body} position={[0.04, 0.5, 0]} />
          <FaceFront position={[0.58, 0.5, 0]} />
          <CuteCab color={look.accent} position={[-0.08, 0.82, 0]} />
        </>
      ) : null}
      {brandId === "wirtgen" || brandId === "voegle" || brandId === "kleemann" ? (
        <>
          <ChunkyTracks length={1.42} z={0.4} />
          <SoftBox args={[1.48, 0.44, 0.82]} radius={0.04} color={look.body} position={[0, 0.5, 0]} />
          <SoftBox
            args={[0.56, 0.4, 0.72]}
            radius={0.04}
            color={look.accent}
            position={[brandId === "kleemann" ? -0.36 : 0.46, 0.82, 0]}
          />
          {brandId === "wirtgen" ? (
            <>
              <mesh position={[0.74, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.26, 0.26, 0.86, 14]} />
                <ToonMat color={PALETTE.steel} metalness={0.28} />
              </mesh>
              <SoftBox
                args={[0.72, 0.12, 0.44]}
                radius={0.03}
                color={PALETTE.ykBlue}
                position={[0.38, 0.64, 0]}
                rotation={[0, 0, -0.4]}
              />
            </>
          ) : null}
          {brandId === "voegle" ? (
            <SoftBox args={[0.32, 0.14, 0.96]} radius={0.03} color={PALETTE.steel} position={[-0.64, 0.24, 0]} />
          ) : null}
          {brandId === "kleemann" ? (
            <mesh position={[0.18, 0.96, 0]} rotation={[Math.PI, 0, 0]} castShadow>
              <coneGeometry args={[0.42, 0.4, 12]} />
              <ToonMat color={PALETTE.safety} />
            </mesh>
          ) : null}
          <FaceFront position={[0.72, 0.52, 0]} scale={0.9} />
          <CuteCab color={PALETTE.cabin} position={[-0.38, 0.84, 0]} />
        </>
      ) : null}
      {brandId === "gehl" ? (
        <>
          <ChunkyTracks length={1.05} z={0.36} />
          <SoftBox args={[0.9, 0.4, 0.72]} radius={0.04} color={look.body} position={[0, 0.44, 0]} />
          <SoftBox args={[0.3, 0.16, 0.66]} radius={0.03} color={look.accent} position={[0.46, 0.4, 0]} />
          <FaceFront position={[0.46, 0.5, 0]} scale={0.88} />
          <CuteCab color={PALETTE.cabin} position={[-0.1, 0.76, 0]} />
        </>
      ) : null}
      {labeled ? (
        <CanvasHtml position={[0, 1.5, 0]} center pointerEvents="none">
          <div className="yk-lineup-tag">{look.label}</div>
        </CanvasHtml>
      ) : null}
    </group>
  );
}
