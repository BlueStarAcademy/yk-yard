"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Group, Mesh, type Material, type MeshStandardMaterial, type Object3D } from "three";
import { clone as cloneScene } from "three/examples/jsm/utils/SkeletonUtils.js";
import { prepareTrialMaterials } from "./trial/prepareTrialScene";

const MODEL_URL = "/models/free-trial/cute-dump-truck.glb?v=glb17";
useGLTF.preload(MODEL_URL);

function cloneMaterials(root: Object3D) {
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const source = mesh.material;
    mesh.material = Array.isArray(source) ? source.map((item) => item.clone()) : source.clone();
  });
}

function setOpacity(root: Object3D, opacity: number) {
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      const mat = material as Material & { opacity: number; transparent: boolean; depthWrite: boolean };
      const transparent = opacity < 0.98;
      if (mat.transparent !== transparent) {
        mat.transparent = transparent;
        mat.needsUpdate = true;
      }
      mat.opacity = opacity;
      mat.depthWrite = opacity > 0.45;
    }
  });
}

export function CuteDumpTruck({
  fill = 0,
  departing = false,
  onDeparted,
  settle,
  yardVisual,
}: {
  fill?: number;
  departing?: boolean;
  onDeparted?: () => void;
  settle?: boolean;
  yardVisual?: MutableRefObject<{ opacity: number; fill: number; colors: string[] }>;
}) {
  const { scene } = useGLTF(MODEL_URL);
  const root = useRef<Group>(null);
  const startedAt = useRef<number | null>(null);
  const finished = useRef(false);
  const prevFill = useRef(fill);
  const prevSettle = useRef(false);
  const bounceAt = useRef<number | null>(null);
  const cargo = useRef<Group>(null);
  const model = useMemo(() => {
    const cloned = cloneScene(scene) as Group;
    cloneMaterials(cloned);
    prepareTrialMaterials(cloned, "truck");
    return cloned;
  }, [scene]);

  useFrame(({ clock }) => {
    const node = root.current;
    if (!node) return;
    if (yardVisual) {
      const visual = yardVisual.current;
      setOpacity(node, visual.opacity);
      if (cargo.current) {
        cargo.current.visible = visual.fill > 0.01;
        cargo.current.scale.setScalar(Math.max(0.001, visual.fill));
        cargo.current.children.forEach((child, index) => {
          const mesh = child as Mesh;
          const material = mesh.material as MeshStandardMaterial;
          const color = visual.colors[index % Math.max(1, visual.colors.length)];
          if (color) material.color.set(color);
        });
      }
      return;
    }
    if (!departing) {
      startedAt.current = null;
      finished.current = false;
      if (settle === undefined) {
        if (fill > prevFill.current + 0.01) bounceAt.current = clock.elapsedTime;
      } else if (settle && !prevSettle.current) {
        bounceAt.current = clock.elapsedTime;
      }
      prevFill.current = fill;
      prevSettle.current = !!settle;
      let dip = 0;
      if (bounceAt.current != null) {
        const t = (clock.elapsedTime - bounceAt.current) / 0.52;
        if (t >= 1) bounceAt.current = null;
        else {
          const wave = t < 0.38 ? t / 0.38 : 1 - (t - 0.38) / 0.62;
          dip = Math.max(0, wave) * 0.09;
        }
      }
      node.position.set(0, -dip, 0);
      node.rotation.y = 0;
      setOpacity(node, 1);
      return;
    }
    if (startedAt.current == null) startedAt.current = clock.elapsedTime;
    const t = Math.min(1, (clock.elapsedTime - startedAt.current) / 2);
    const ease = t * t * (3 - 2 * t);
    node.position.set(ease * 3.6, 0, ease * -1.05);
    node.rotation.y = ease * -0.22;
    setOpacity(node, 1 - Math.max(0, (t - 0.28) / 0.72));
    if (t >= 1 && !finished.current) {
      finished.current = true;
      onDeparted?.();
    }
  });

  const loaded = fill > 0.05;

  return (
    <group ref={root}>
      <group position={[0, 0.68, 0]} scale={1.28}>
        <primitive object={model} />
        {loaded || yardVisual ? (
          <group ref={cargo} position={[0, 0.52, -0.34]}>
            <mesh castShadow position={[0, 0.1, 0]} scale={[1.35, 0.72, 1.55]}>
              <dodecahedronGeometry args={[0.3, 0]} />
              <meshStandardMaterial color="#8a5424" roughness={0.92} />
            </mesh>
            <mesh castShadow position={[0.14, 0.22, 0.1]} scale={[0.78, 0.5, 0.78]}>
              <dodecahedronGeometry args={[0.24, 0]} />
              <meshStandardMaterial color="#c9843a" roughness={0.88} />
            </mesh>
            <mesh castShadow position={[-0.16, 0.2, -0.08]} scale={[0.7, 0.46, 0.74]}>
              <dodecahedronGeometry args={[0.22, 0]} />
              <meshStandardMaterial color="#a36a32" roughness={0.9} />
            </mesh>
          </group>
        ) : null}
      </group>
    </group>
  );
}
