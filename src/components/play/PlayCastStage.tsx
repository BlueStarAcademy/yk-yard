"use client";

import { Suspense, type MutableRefObject } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { CuteMachine } from "@/src/game/models/CuteMachines";
import { trialYaw } from "@/src/game/models/trial/trialModels";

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
  scoopPhase?: "idle" | "dig" | "dump";
  scoopPhaseRef?: MutableRefObject<"idle" | "dig" | "dump">;
  scoopFillRef?: MutableRefObject<number>;
  tone?: "day" | "night";
  close?: boolean;
}) {
  const rear = view === "rear";
  const modelScale = scale ?? (rear ? 0.92 : 0.9);
  const night = tone === "night";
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
          <group rotation={[0, yaw ?? (rear ? Math.PI / 2 : trialYaw(brandId) + 1.55), 0]}>
            <CuteMachine
              brandId={brandId}
              driving={driving}
              working={working}
              scale={modelScale}
              scoopPhase={scoopPhase}
              scoopPhaseRef={scoopPhaseRef}
              scoopFillRef={scoopFillRef}
            />
          </group>
        </Suspense>
        <ContactShadows opacity={0.28} scale={5} blur={2.1} far={2.6} />
      </Canvas>
    </div>
  );
}

export function ExpoCastLineup({ working = true }: { working?: boolean }) {
  const cast = [
    { id: "yanmar", left: "-2%", bottom: "30%", width: "48%", height: "34%" },
    { id: "gehl", left: "42%", bottom: "36%", width: "24%", height: "22%" },
    { id: "hamm", left: "66%", bottom: "36%", width: "24%", height: "22%" },
    { id: "wirtgen", left: "78%", bottom: "28%", width: "22%", height: "20%" },
    { id: "johndeere", left: "0%", bottom: "22%", width: "26%", height: "20%" },
    { id: "manitou", left: "24%", bottom: "21%", width: "28%", height: "22%" },
    { id: "voegle", left: "50%", bottom: "21%", width: "26%", height: "20%" },
    { id: "kleemann", left: "74%", bottom: "20%", width: "26%", height: "20%" },
  ] as const;
  return (
    <div className="yk-expo-cast-lineup" aria-hidden="true">
      {cast.map((item) => (
        <div
          key={item.id}
          className="yk-expo-cast-unit"
          style={{ left: item.left, bottom: item.bottom, width: item.width, height: item.height }}
        >
          <PlayCastStage brandId={item.id} working={working} driving={item.id !== "yanmar"} />
        </div>
      ))}
    </div>
  );
}
