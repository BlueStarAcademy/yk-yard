"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  LinearFilter,
  SRGBColorSpace,
  TextureLoader,
  type Group,
  type Texture,
} from "three";
import { PALETTE } from "../look/palette";
import { visualTier } from "@/src/lib/balance";
import { ChunkyTracks, FaceFront, FrameWindow, SoftBox } from "./CuteBits";
import { ToonMat } from "./ToonMat";

function useYkMark() {
  const [texture, setTexture] = useState<Texture | null>(null);
  useEffect(() => {
    let cancelled = false;
    let loaded: Texture | null = null;
    new TextureLoader().load("/images/brand/yk-excavator-mark.png", (map) => {
      if (cancelled) {
        map.dispose();
        return;
      }
      map.colorSpace = SRGBColorSpace;
      map.generateMipmaps = false;
      map.minFilter = LinearFilter;
      map.magFilter = LinearFilter;
      map.needsUpdate = true;
      loaded = map;
      setTexture(map);
    });
    return () => {
      cancelled = true;
      loaded?.dispose();
    };
  }, []);
  return texture;
}

export function Excavator({
  scale = 1,
  working = false,
  moving = false,
  level = 1,
  swing = 0,
}: {
  scale?: number;
  working?: boolean;
  moving?: boolean;
  level?: number;
  swing?: number;
}) {
  const boom = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const bucket = useRef<Group>(null);
  const body = useRef<Group>(null);
  const tracks = useRef<Group>(null);
  const ykMark = useYkMark();
  const tier = visualTier(level);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const idle = working || moving ? 2.6 : 0.85;
    const swingAmt = working ? 0.18 : moving ? 0.05 : 0.07;
    if (body.current) {
      body.current.rotation.y = moving ? swing * 0.15 : Math.sin(t * 0.45) * (working ? 0.18 : 0.06) + swing;
    }
    if (tracks.current) tracks.current.position.y = moving ? Math.sin(t * 14) * 0.015 : 0;
    if (boom.current) boom.current.rotation.z = -0.42 + Math.sin(t * idle) * swingAmt;
    if (arm.current) arm.current.rotation.z = 0.78 + Math.sin(t * idle + 0.55) * (swingAmt + 0.04);
    if (bucket.current) bucket.current.rotation.z = 0.2 + Math.sin(t * idle + 1.1) * 0.12;
  });

  return (
    <group scale={scale}>
      <group ref={tracks}>
        <ChunkyTracks length={1.28} z={0.36} />
      </group>

      <mesh position={[0, 0.32, 0]} castShadow>
        <boxGeometry args={[1.02, 0.12, 0.78]} />
        <ToonMat color="#7F1D1D" />
      </mesh>

      <group ref={body}>
        <SoftBox args={[1.0, 0.26, 0.74]} radius={0.04} color={PALETTE.yanmar} position={[0, 0.5, 0]} metalness={0.12} />
        <mesh position={[-0.22, 0.86, 0]} castShadow>
          <boxGeometry args={[0.54, 0.48, 0.58]} />
          <ToonMat color={PALETTE.yanmar} />
        </mesh>
        <mesh position={[-0.22, 1.12, 0]} castShadow>
          <boxGeometry args={[0.6, 0.07, 0.64]} />
          <ToonMat color={tier >= 3 ? PALETTE.safety : "#B91C1C"} />
        </mesh>
        <FrameWindow position={[-0.22, 0.9, 0.3]} w={0.34} h={0.22} glow={tier >= 2 ? 0.28 : 0.16} eyes />
        <FrameWindow position={[-0.22, 0.9, -0.3]} w={0.34} h={0.22} />
        <FrameWindow position={[-0.5, 0.9, 0]} rotation={[0, -Math.PI / 2, 0]} w={0.32} h={0.22} />
        {ykMark ? (
          <>
            <mesh position={[-0.22, 0.66, 0.36]}>
              <planeGeometry args={[0.48, 0.18]} />
              <meshBasicMaterial map={ykMark} toneMapped={false} />
            </mesh>
            <mesh position={[-0.22, 0.66, -0.36]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.48, 0.18]} />
              <meshBasicMaterial map={ykMark} toneMapped={false} />
            </mesh>
            <mesh position={[0.22, 0.68, 0.3]}>
              <planeGeometry args={[0.34, 0.14]} />
              <meshBasicMaterial map={ykMark} toneMapped={false} />
            </mesh>
          </>
        ) : null}
        <mesh position={[0.28, 0.68, 0]} castShadow>
          <boxGeometry args={[0.42, 0.3, 0.54]} />
          <ToonMat color="#B91C1C" />
        </mesh>
        <FaceFront position={[0.5, 0.68, 0]} scale={0.92} />
        <mesh position={[0.02, 1.18, 0.18]}>
          <cylinderGeometry args={[0.035, 0.04, 0.16, 8]} />
          <ToonMat color={PALETTE.safety} />
        </mesh>
        {tier >= 2 ? (
          <mesh position={[0.22, 0.92, 0.22]}>
            <boxGeometry args={[0.08, 0.06, 0.08]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.8} />
          </mesh>
        ) : null}

        <group ref={boom} position={[0.32, 0.64, 0]}>
          <mesh position={[0.5, 0.2, 0]} rotation={[0, 0, -0.52]} castShadow>
            <boxGeometry args={[1.04, 0.14, 0.15]} />
            <ToonMat color={PALETTE.yanmar} />
          </mesh>
          <mesh position={[0.3, 0.08, 0.1]} rotation={[0, 0, -0.2]} castShadow>
            <cylinderGeometry args={[0.032, 0.032, 0.55, 8]} />
            <ToonMat color={PALETTE.steel} metalness={0.42} />
          </mesh>
          <group ref={arm} position={[0.9, 0.46, 0]}>
            <mesh position={[0.34, -0.14, 0]} rotation={[0, 0, 0.92]} castShadow>
              <boxGeometry args={[0.78, 0.12, 0.13]} />
              <ToonMat color={PALETTE.cabin} />
            </mesh>
            <mesh position={[0.18, 0.02, 0.08]} rotation={[0, 0, 0.4]}>
              <cylinderGeometry args={[0.028, 0.028, 0.42, 8]} />
              <ToonMat color={PALETTE.steel} metalness={0.38} />
            </mesh>
            <group ref={bucket} position={[0.64, -0.46, 0]}>
              <mesh rotation={[0, 0, 0.35]} castShadow>
                <boxGeometry args={[0.32, 0.2, 0.3]} />
                <ToonMat color={PALETTE.steel} metalness={0.32} />
              </mesh>
              {[-0.1, 0, 0.1].map((z) => (
                <mesh key={z} position={[0.16, -0.08, z]} rotation={[0, 0, 0.5]}>
                  <boxGeometry args={[0.1, 0.035, 0.035]} />
                  <ToonMat color="#D6D3D1" metalness={0.45} />
                </mesh>
              ))}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
