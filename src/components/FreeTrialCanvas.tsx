"use client";

import { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls, useGLTF } from "@react-three/drei";
import { Box3, Vector3, type Object3D } from "three";
import { clone as cloneScene } from "three/examples/jsm/utils/SkeletonUtils.js";
import { prepareTrialScene } from "@/src/game/models/trial/prepareTrialScene";
import type { Group } from "three";
import type { FREE_TRIAL_MODELS } from "./FreeTrialPreview";

type TrialModel = (typeof FREE_TRIAL_MODELS)[number];

function fitObject(root: Object3D) {
  const box = new Box3().setFromObject(root);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const longest = Math.max(size.x, size.y, size.z, 0.001);
  const scale = 2.35 / longest;
  root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  root.scale.setScalar(scale);
}

function TrialMachine({ model }: { model: TrialModel }) {
  const { scene } = useGLTF(model.file);
  const prepared = useMemo(() => {
    const cloned = cloneScene(scene) as Group;
    cloned.rotation.y = model.yaw;
    prepareTrialScene(cloned, model.id);
    fitObject(cloned);
    cloned.updateWorldMatrix(true, true);
    return cloned;
  }, [scene, model]);

  return <primitive object={prepared} />;
}

export function FreeTrialCanvas({ model }: { model: TrialModel }) {
  return (
    <Canvas camera={{ position: [3.15, 1.85, 3.55], fov: 34 }} shadows>
      <color attach="background" args={["#9adcf8"]} />
      <hemisphereLight args={["#fff6dd", "#8fd36a", 1.05]} />
      <directionalLight position={[3.6, 5.4, 2.4]} intensity={1.7} castShadow />
      <ambientLight intensity={0.42} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[4.2, 40]} />
        <meshStandardMaterial color="#d7b277" roughness={0.92} />
      </mesh>
      <Suspense fallback={null}>
        <TrialMachine model={model} />
      </Suspense>
      <ContactShadows opacity={0.32} scale={8} blur={2.2} far={3.4} />
      <OrbitControls enablePan={false} minDistance={2.4} maxDistance={8} target={[0, 0.9, 0]} />
    </Canvas>
  );
}
