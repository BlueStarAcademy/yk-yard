"use client";

import { PerspectiveCamera, View } from "@react-three/drei";
import { HeroMachine } from "@/src/game/models/hero/HeroMachines";
import { trialYaw } from "@/src/game/models/trial/trialModels";
import { MachineStageHost, useMachineStage } from "./MachineStage";

export const MACHINE_SHOT = {
  position: [3.15, 1.95, 3.45] as [number, number, number],
  look: [0.18, 0.48, 0] as [number, number, number],
  fov: 28,
  group: [0, -0.42, 0] as [number, number, number],
};

export function machineYaw(brandId: string) {
  return trialYaw(brandId) + 1.52;
}

function ShotRig({ brandId, driving, working }: { brandId: string; driving: boolean; working: boolean }) {
  const wide = brandId === "manitou" || brandId === "wirtgen" || brandId === "kleemann" || brandId === "yanmar";
  const pull = wide ? 1.28 : 1.12;
  const position: [number, number, number] = [
    MACHINE_SHOT.position[0] * pull,
    MACHINE_SHOT.position[1] * pull,
    MACHINE_SHOT.position[2] * pull,
  ];
  return (
    <>
      <PerspectiveCamera
        makeDefault
        fov={MACHINE_SHOT.fov}
        position={position}
        onUpdate={(camera) => camera.lookAt(...MACHINE_SHOT.look)}
      />
      <hemisphereLight args={["#fff6dd", "#8fd36a", 1.05]} />
      <directionalLight position={[3.4, 5.2, 2.6]} intensity={1.85} />
      <directionalLight position={[-2.6, 2.2, -1.8]} intensity={0.42} color="#dbeafe" />
      <ambientLight intensity={0.4} />
      <group position={MACHINE_SHOT.group} rotation={[0, machineYaw(brandId), 0]}>
        <HeroMachine brandId={brandId} driving={driving} working={working} />
      </group>
    </>
  );
}

export function MachineCanvas({
  brandId,
  size,
  driving = false,
  working = false,
  label,
}: {
  brandId: string;
  size: number;
  driving?: boolean;
  working?: boolean;
  label?: string;
}) {
  useMachineStage();
  return (
    <>
      <MachineStageHost />
      <div role="img" aria-label={label ?? brandId}>
        <View
          className={`yk-play-machine yk-machine-canvas${driving ? " is-driving" : ""}${working ? " is-working" : ""}`}
          style={{ width: size, height: size }}
        >
          <ShotRig brandId={brandId} driving={driving} working={working || driving} />
        </View>
      </div>
    </>
  );
}
