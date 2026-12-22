"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Canvas } from "@react-three/fiber";
import { View } from "@react-three/drei";

let users = 0;
let owner: string | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

export function useMachineStage() {
  useEffect(() => {
    users += 1;
    notify();
    return () => {
      users -= 1;
      notify();
    };
  }, []);
}

export function MachineStageHost() {
  const id = useId();
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!owner) owner = id;
    const listener = () => setTick((value) => value + 1);
    listeners.add(listener);
    listener();
    return () => {
      listeners.delete(listener);
      if (owner === id) owner = null;
      notify();
    };
  }, [id]);
  if (owner !== id || users <= 0 || typeof document === "undefined") return null;
  return createPortal(
    <div className="yk-machine-stage" aria-hidden="true">
      <Canvas
        dpr={[1, 1.35]}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 6], fov: 30 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        style={{ width: "100%", height: "100%", pointerEvents: "none" }}
      >
        <View.Port />
      </Canvas>
    </div>,
    document.body,
  );
}
