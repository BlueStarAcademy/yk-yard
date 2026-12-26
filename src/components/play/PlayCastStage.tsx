"use client";

import { Suspense, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import type { Group } from "three";
import { CuteDumpTruck } from "@/src/game/models/CuteDumpTruck";
import { CuteMachine } from "@/src/game/models/CuteMachines";
import { trialYaw } from "@/src/game/models/trial/trialModels";

export const YANMAR_DIG_YAW = 0.88;
export const YANMAR_DUMP_YAW = 1.36;
export const DUMP_BED_YAW = 1.7;

export type ScoopPhase = "idle" | "dig" | "carry" | "dump";

function CastYaw({
  yaw,
  yawRef,
  children,
}: {
  yaw: number;
  yawRef?: MutableRefObject<number>;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  useFrame((_, dt) => {
    const node = group.current;
    if (!node) return;
    const target = yawRef?.current ?? yaw;
    const step = Math.min(1, dt * 4.4);
    node.rotation.y += (target - node.rotation.y) * step;
  });
  return (
    <group ref={group} rotation={[0, yaw, 0]}>
      {children}
    </group>
  );
}

export function PlayCastStage({
  brandId,
  driving = false,
  working = true,
  className,
  yaw,
  view = "threeQuarter",
  scale,
  scoopPhase,
  scoopPhaseRef,
  scoopFillRef,
  yawRef,
  tone = "day",
  close = false,
}: {
  brandId: string;
  driving?: boolean;
  working?: boolean;
  className?: string;
  yaw?: number;
  view?: "threeQuarter" | "rear";
  scale?: number;
  scoopPhase?: ScoopPhase;
  scoopPhaseRef?: MutableRefObject<ScoopPhase>;
  scoopFillRef?: MutableRefObject<number>;
  yawRef?: MutableRefObject<number>;
  tone?: "day" | "night";
  close?: boolean;
}) {
  const rear = view === "rear";
  const modelScale = scale ?? (rear ? 0.92 : 0.9);
  const night = tone === "night";
  const heading = yaw ?? (rear ? Math.PI / 2 : trialYaw(brandId) + 1.55);
  return (
    <div className={className ?? "yk-play-cast"} aria-hidden="true">
      <Canvas
        shadows
        camera={
          rear
            ? { position: [0.05, close ? 1.58 : 1.72, close ? 3.85 : 4.35], fov: 28, near: 0.1, far: 30 }
            : { position: [4.15, 2.45, 4.35], fov: 30, near: 0.1, far: 30 }
        }
        gl={{ alpha: true, antialias: true }}
        onCreated={({ camera }) => camera.lookAt(rear ? 0 : 0.04, rear ? (close ? 0.58 : 0.62) : 0.68, 0)}
        style={{ width: "100%", height: "100%", background: "transparent", pointerEvents: "none", overflow: "visible" }}
      >
        <hemisphereLight args={[night ? "#d7e6ff" : "#fff6dd", night ? "#1c2838" : "#8fd36a", night ? 1.25 : 1.05]} />
        <directionalLight position={[3.2, 5.1, 2.4]} intensity={night ? 2.15 : 1.7} castShadow />
        <ambientLight intensity={night ? 0.62 : 0.42} />
        {night ? <pointLight position={[0.4, 1.8, 1.6]} intensity={1.4} color="#ffd27a" distance={8} /> : null}
        <Suspense fallback={null}>
          <CastYaw yaw={heading} yawRef={yawRef}>
            <CuteMachine
              brandId={brandId}
              driving={driving}
              working={working}
              scale={modelScale}
              scoopPhase={scoopPhase}
              scoopPhaseRef={scoopPhaseRef}
              scoopFillRef={scoopFillRef}
            />
          </CastYaw>
        </Suspense>
        <ContactShadows opacity={0.28} scale={5} blur={2.1} far={2.6} />
      </Canvas>
    </div>
  );
}

export function PlayDumpStage({
  fill = 0,
  className,
  yaw = -0.72,
}: {
  fill?: number;
  className?: string;
  yaw?: number;
}) {
  return (
    <div className={className ?? "yk-play-cast"} aria-hidden="true">
      <Canvas
        shadows
        camera={{ position: [3.6, 2.15, 4.1], fov: 30, near: 0.1, far: 30 }}
        gl={{ alpha: true, antialias: true }}
        onCreated={({ camera }) => camera.lookAt(0, 0.72, 0)}
        style={{ width: "100%", height: "100%", background: "transparent", pointerEvents: "none", overflow: "visible" }}
      >
        <hemisphereLight args={["#fff6dd", "#8fd36a", 1.05]} />
        <directionalLight position={[3.2, 5.1, 2.4]} intensity={1.7} castShadow />
        <ambientLight intensity={0.42} />
        <Suspense fallback={null}>
          <group rotation={[0, yaw, 0]} position={[0, -0.15, 0]}>
            <CuteDumpTruck fill={fill} />
          </group>
        </Suspense>
        <ContactShadows opacity={0.28} scale={5} blur={2.1} far={2.6} />
      </Canvas>
    </div>
  );
}

export function ExpoDirtPile() {
  return (
    <div className="yk-expo-pile" aria-hidden="true">
      <img src="/images/play/expo/dirt-pile.webp?v=clay4" alt="" draggable={false} />
    </div>
  );
}

export function ExpoCastLineup({ working = true }: { working?: boolean }) {
  const scoopPhaseRef = useRef<ScoopPhase>("dig");
  const scoopFillRef = useRef(0);
  const yawRef = useRef(YANMAR_DIG_YAW);
  const [haul, setHaul] = useState<"dig" | "carry" | "approach" | "pour">("dig");

  useEffect(() => {
    if (!working) return;
    let frame = 0;
    const started = performance.now();
    const tick = (now: number) => {
      const t = ((now - started) / 1000) % 5.4;
      if (t < 1.5) {
        scoopPhaseRef.current = "dig";
        scoopFillRef.current = Math.min(1, t / 1.35);
        yawRef.current = YANMAR_DIG_YAW;
        setHaul((prev) => (prev === "dig" ? prev : "dig"));
      } else if (t < 2.15) {
        scoopPhaseRef.current = "carry";
        scoopFillRef.current = 1;
        yawRef.current = YANMAR_DIG_YAW;
        setHaul((prev) => (prev === "carry" ? prev : "carry"));
      } else if (t < 3.15) {
        scoopPhaseRef.current = "carry";
        scoopFillRef.current = 1;
        yawRef.current = YANMAR_DUMP_YAW;
        setHaul((prev) => (prev === "approach" ? prev : "approach"));
      } else if (t < 4.35) {
        scoopPhaseRef.current = "dump";
        scoopFillRef.current = Math.max(0, 1 - (t - 3.15) / 0.7);
        yawRef.current = YANMAR_DUMP_YAW;
        setHaul((prev) => (prev === "pour" ? prev : "pour"));
      } else {
        scoopPhaseRef.current = "carry";
        scoopFillRef.current = 0;
        yawRef.current = YANMAR_DIG_YAW;
        setHaul((prev) => (prev === "carry" ? prev : "carry"));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [working]);

  const approaching = haul === "approach" || haul === "pour";
  return (
    <div className="yk-expo-cast-lineup" aria-hidden="true">
      <ExpoDirtPile />
      <div className={`yk-expo-cast-unit is-yanmar${approaching ? " is-haul" : ""}`}>
        <PlayCastStage
          brandId="yanmar"
          working={working}
          driving={haul === "approach"}
          yaw={YANMAR_DIG_YAW}
          yawRef={yawRef}
          scoopPhaseRef={scoopPhaseRef}
          scoopFillRef={scoopFillRef}
        />
      </div>
      <div className="yk-expo-cast-unit is-dump">
        <PlayDumpStage fill={haul === "pour" ? 0.62 : 0.38} yaw={DUMP_BED_YAW} />
      </div>
    </div>
  );
}
