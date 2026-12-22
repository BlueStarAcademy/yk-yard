"use client";

export function Gloss({
  color,
  roughness = 0.2,
  metalness = 0.16,
}: {
  color: string;
  roughness?: number;
  metalness?: number;
}) {
  return (
    <meshPhysicalMaterial
      color={color}
      roughness={roughness}
      metalness={metalness}
      clearcoat={0.92}
      clearcoatRoughness={0.16}
    />
  );
}

export function Rubber({ color = "#1f2933" }: { color?: string }) {
  return <meshStandardMaterial color={color} roughness={0.86} metalness={0.04} />;
}

export function Steel({ color = "#9aa3ad" }: { color?: string }) {
  return (
    <meshPhysicalMaterial
      color={color}
      roughness={0.28}
      metalness={0.62}
      clearcoat={0.4}
      clearcoatRoughness={0.22}
    />
  );
}

export function Glass() {
  return (
    <meshPhysicalMaterial
      color="#b9e7ff"
      roughness={0.06}
      metalness={0.08}
      transparent
      opacity={0.34}
      transmission={0.42}
      thickness={0.4}
      clearcoat={1}
      clearcoatRoughness={0.08}
    />
  );
}

export function Lamp({ color = "#fde68a" }: { color?: string }) {
  return <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.85} roughness={0.28} />;
}
