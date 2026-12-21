"use client";

import { PALETTE } from "../look/palette";

export function ToonMat({
  color,
  roughness = 0.58,
  metalness = 0.08,
}: {
  color: string;
  roughness?: number;
  metalness?: number;
}) {
  return (
    <meshStandardMaterial
      color={color}
      roughness={roughness}
      metalness={metalness}
    />
  );
}

export function WindowMat({ glow = 0.18 }: { glow?: number }) {
  return (
    <meshStandardMaterial
      color={PALETTE.window}
      roughness={0.12}
      metalness={0.42}
      emissive="#1d4e89"
      emissiveIntensity={glow}
      transparent
      opacity={0.86}
    />
  );
}

export function GlowMat({ color, intensity = 0.7 }: { color: string; intensity?: number }) {
  return (
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} roughness={0.3} />
  );
}
