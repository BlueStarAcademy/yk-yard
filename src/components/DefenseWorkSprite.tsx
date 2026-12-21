import type { ReactElement } from "react";
import type { WorkKind } from "@/src/lib/defense";

function Face({ x = 24, y = 26 }: { x?: number; y?: number }) {
  return (
    <>
      <circle cx={x - 5} cy={y} r="2.2" fill="#1f2937" />
      <circle cx={x + 5} cy={y} r="2.2" fill="#1f2937" />
      <path d={`M${x - 4} ${y + 6} Q${x} ${y + 9} ${x + 4} ${y + 6}`} fill="none" stroke="#1f2937" strokeWidth="1.6" strokeLinecap="round" />
    </>
  );
}

function DirtSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="40" rx="14" ry="3.2" fill="rgba(31,41,55,0.18)" />
      <path d="M10 30 C8 20 16 12 24 14 C34 10 42 20 38 30 C40 38 30 42 24 40 C16 42 8 38 10 30Z" fill="#b45309" stroke="#1f2937" strokeWidth="2" />
      <path d="M16 22 C20 18 28 18 32 22" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
      <Face y={28} />
    </svg>
  );
}

function RockSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="40" rx="14" ry="3.2" fill="rgba(31,41,55,0.18)" />
      <path d="M12 32 L16 16 L28 12 L40 22 L36 36 L18 38 Z" fill="#9ca3af" stroke="#1f2937" strokeWidth="2" strokeLinejoin="round" />
      <path d="M20 18 L26 16 L24 24" fill="none" stroke="#4b5563" strokeWidth="1.6" />
      <Face y={28} />
    </svg>
  );
}

function SteelSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="40" rx="14" ry="3.2" fill="rgba(31,41,55,0.18)" />
      <rect x="14" y="12" width="20" height="28" rx="3" fill="#475569" stroke="#1f2937" strokeWidth="2" />
      <rect x="18" y="12" width="4" height="28" fill="#94a3b8" />
      <rect x="26" y="12" width="4" height="28" fill="#cbd5e1" />
      <circle cx="20" cy="16" r="1.3" fill="#1f2937" />
      <circle cx="28" cy="16" r="1.3" fill="#1f2937" />
      <Face y={28} />
    </svg>
  );
}

function PaveSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="40" rx="14" ry="3.2" fill="rgba(31,41,55,0.18)" />
      <rect x="8" y="16" width="32" height="22" rx="6" fill="#1f2937" stroke="#111827" strokeWidth="2" />
      <path d="M12 27 H36" stroke="#facc15" strokeWidth="2.4" strokeDasharray="4 3" />
      <circle cx="19" cy="24" r="2.2" fill="#f8fafc" />
      <circle cx="29" cy="24" r="2.2" fill="#f8fafc" />
      <path d="M20 32 Q24 35 28 32" fill="none" stroke="#f8fafc" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function RubbleSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="40" rx="14" ry="3.2" fill="rgba(31,41,55,0.18)" />
      <path d="M11 34 L16 22 L24 26 L30 16 L38 24 L36 36 Z" fill="#92400e" stroke="#1f2937" strokeWidth="2" strokeLinejoin="round" />
      <path d="M18 30 L22 24 L27 31" fill="#d6d3d1" stroke="#1f2937" strokeWidth="1.4" />
      <Face y={30} />
    </svg>
  );
}

function BossSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="42" rx="13" ry="3" fill="rgba(31,41,55,0.2)" />
      <rect x="14" y="24" width="20" height="16" rx="4" fill="#1e3a5f" stroke="#1f2937" strokeWidth="2" />
      <path d="M24 24 L21 30 L24 38 L27 30 Z" fill="#dc1e37" />
      <circle cx="24" cy="16" r="9" fill="#f3d2b3" stroke="#1f2937" strokeWidth="2" />
      <path d="M16 14 C18 8 30 8 32 14" fill="#1f2937" />
      <circle cx="21" cy="17" r="1.5" fill="#1f2937" />
      <circle cx="27" cy="17" r="1.5" fill="#1f2937" />
      <path d="M21 21 H27" stroke="#1f2937" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const MATERIAL_SPRITES: Record<WorkKind, () => ReactElement> = {
  dirt: DirtSprite,
  rock: RockSprite,
  steel: SteelSprite,
  pave: PaveSprite,
  rubble: RubbleSprite,
};

export function DefenseWorkSprite({ kind, boss }: { kind: WorkKind; boss: boolean }) {
  if (boss) return <BossSprite />;
  const Sprite = MATERIAL_SPRITES[kind];
  return <Sprite />;
}
