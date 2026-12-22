"use client";

import { Component, Suspense, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { clone as cloneScene } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Group, Object3D } from "three";

export const MACHINE_MODEL_IDS = [
  "yanmar",
  "johndeere",
  "manitou",
  "wirtgen",
  "voegle",
  "gehl",
  "hamm",
  "kleemann",
] as const;

export const BUILDING_MODEL_IDS = ["office", "warehouse", "workshop", "hangar"] as const;

const MODEL_REV = "v2";

function modelUrl(id: string) {
  return `/models/${id}.glb?v=${MODEL_REV}`;
}

for (const id of MACHINE_MODEL_IDS) useGLTF.preload(modelUrl(id));
for (const id of BUILDING_MODEL_IDS) useGLTF.preload(modelUrl(id));

function part(root: Object3D, name: string) {
  return root.getObjectByName(name) ?? null;
}

function spinWheels(root: Object3D, dt: number, speed: number) {
  for (const name of ["wheelFL", "wheelFR", "wheelRL", "wheelRR"]) {
    const wheel = part(root, name);
    if (wheel) wheel.rotation.z += dt * speed;
  }
  root.traverse((node) => {
    if (node.name.includes("sprocket")) node.rotation.z += dt * speed;
  });
}

export function GlbMachine({
  brandId,
  animate = false,
  driving = false,
}: {
  brandId: string;
  animate?: boolean;
  driving?: boolean;
}) {
  const url = modelUrl(MACHINE_MODEL_IDS.includes(brandId as (typeof MACHINE_MODEL_IDS)[number]) ? brandId : "yanmar");
  const { scene } = useGLTF(url);
  const model = useMemo(() => cloneScene(scene) as Group, [scene]);
  const baseY = useRef(0);
  baseY.current = model.position.y;

  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();
    if (!animate) {
      model.position.y = baseY.current;
      model.rotation.z = 0;
      return;
    }
    const bob = driving ? 0.045 : 0.028;
    model.position.y = baseY.current + Math.sin(t * (driving ? 8 : 2.4)) * bob;
    model.rotation.z = driving ? Math.sin(t * 7) * 0.028 : Math.sin(t * 1.6) * 0.012;

    const eyes = part(model, "eyes");
    if (eyes) {
      const blink = t % 3.4 > 3.18;
      eyes.scale.y = blink ? 0.08 : eyes.scale.x;
    }

    const work = driving ? 2.3 : 1.25;
    const boom = part(model, "boom");
    const arm = part(model, "arm");
    const bucket = part(model, "bucket");
    const drum = part(model, "drum");
    const conveyor = part(model, "conveyor");
    const hopper = part(model, "hopper");

    if (brandId === "yanmar" && boom && arm) {
      boom.rotation.z = -0.62 + Math.sin(t * work) * 0.16;
      arm.rotation.z = 1.08 + Math.sin(t * work + 0.6) * 0.18;
      if (bucket) bucket.rotation.z = 0.25 + Math.sin(t * work + 1.1) * 0.12;
    }
    if (brandId === "manitou" && boom) {
      boom.rotation.z = -0.46 + Math.sin(t * 1.5) * 0.12;
    }
    if (brandId === "gehl" && boom) {
      boom.rotation.z = -0.1 + Math.sin(t * 2) * 0.14;
      if (bucket) bucket.rotation.z = Math.sin(t * 2 + 0.4) * 0.1;
    }
    if (brandId === "wirtgen" && conveyor) {
      conveyor.rotation.z = -0.42 + Math.sin(t * 2.2) * 0.05;
    }
    if (brandId === "kleemann" && conveyor) {
      conveyor.rotation.z = 0.4 + Math.sin(t * 2.1) * 0.06;
    }
    if (brandId === "voegle" && hopper) {
      hopper.rotation.x = Math.sin(t * 1.8) * 0.08;
    }
    if (drum) drum.rotation.z += dt * (driving ? 5 : 1.6);
    spinWheels(model, dt, driving ? 6 : 1.5);
  });

  return <primitive object={model} />;
}

export function GlbBuilding({ kind }: { kind: (typeof BUILDING_MODEL_IDS)[number] }) {
  const { scene } = useGLTF(modelUrl(kind));
  const model = useMemo(() => cloneScene(scene) as Group, [scene]);
  return <primitive object={model} />;
}

class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function GlbMachineGate({
  brandId,
  animate,
  driving,
  fallback,
}: {
  brandId: string;
  animate?: boolean;
  driving?: boolean;
  fallback: ReactNode;
}) {
  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GlbMachine brandId={brandId} animate={animate} driving={driving} />
      </Suspense>
    </ModelErrorBoundary>
  );
}

export function GlbBuildingGate({
  kind,
  fallback,
}: {
  kind: (typeof BUILDING_MODEL_IDS)[number];
  fallback: ReactNode;
}) {
  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GlbBuilding kind={kind} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
