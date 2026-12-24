"use client";

import { Suspense } from "react";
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
}: {
  brandId: string;
  driving?: boolean;
  working?: boolean;
  className?: string;
  yaw?: number;
}) {
  return (
    <div className={className ?? "yk-play-cast"} aria-hidden="true">
      <Canvas
        shadows
        camera={{ position: [3.35, 2.05, 3.55], fov: 32, near: 0.1, far: 30 }}
        gl={{ alpha: true, antialias: true }}
        onCreated={({ camera }) => camera.lookAt(0.08, 0.7, 0)}
        style={{ width: "100%", height: "100%", background: "transparent", pointerEvents: "none" }}
      >
        <hemisphereLight args={["#fff6dd", "#8fd36a", 1.05]} />
        <directionalLight position={[3.2, 5.1, 2.4]} intensity={1.7} castShadow />
        <ambientLight intensity={0.42} />
        <Suspense fallback={null}>
          <group rotation={[0, yaw ?? trialYaw(brandId) + 1.55, 0]}>
            <CuteMachine brandId={brandId} driving={driving} working={working} scale={1.05} />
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
