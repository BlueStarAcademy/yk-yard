import type { ReactElement } from "react";
import type { WorkKind } from "@/src/lib/defense";

function CabEyes({ x = 24, y = 24 }: { x?: number; y?: number }) {
  return (
    <>
      <circle cx={x - 5} cy={y} r="3.1" fill="#f8fafc" stroke="#1f2937" strokeWidth="0.8" />
      <circle cx={x + 5} cy={y} r="3.1" fill="#f8fafc" stroke="#1f2937" strokeWidth="0.8" />
      <circle cx={x - 4.2} cy={y + 0.3} r="1.4" fill="#1e3a5f" />
      <circle cx={x + 5.8} cy={y + 0.3} r="1.4" fill="#1e3a5f" />
    </>
  );
}

function DirtSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="40" rx="14" ry="3.2" fill="rgba(31,41,55,0.18)" />
      <path d="M8 34 L14 18 L24 12 L34 18 L40 34 Z" fill="#b45309" stroke="#1f2937" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M14 34 L20 24 L28 22 L34 34" fill="#d97706" />
      <CabEyes y={26} />
    </svg>
  );
}

function RockSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="40" rx="14" ry="3.2" fill="rgba(31,41,55,0.18)" />
      <path d="M12 32 L16 16 L28 12 L40 22 L36 36 L18 38 Z" fill="#9ca3af" stroke="#1f2937" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M20 18 L26 16 L24 24" fill="none" stroke="#4b5563" strokeWidth="1.4" />
      <CabEyes y={26} />
    </svg>
  );
}

function SteelSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="40" rx="14" ry="3.2" fill="rgba(31,41,55,0.18)" />
      <path d="M12 12 H36 V18 H28 V30 H36 V38 H12 V30 H20 V18 H12 Z" fill="#64748B" stroke="#1f2937" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M18 18 H30" stroke="#F5C518" strokeWidth="1.4" />
      <path d="M18 32 H30" stroke="#94A3B8" strokeWidth="1.4" />
      <CabEyes y={22} />
    </svg>
  );
}

function PaveSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="40" rx="14" ry="3.2" fill="rgba(31,41,55,0.18)" />
      <rect x="8" y="16" width="32" height="22" rx="2" fill="#1f2937" stroke="#111827" strokeWidth="1.8" />
      <path d="M12 27 H36" stroke="#facc15" strokeWidth="2.2" strokeDasharray="4 3" />
      <CabEyes y={20} />
    </svg>
  );
}

function RubbleSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="40" rx="14" ry="3.2" fill="rgba(31,41,55,0.18)" />
      <path d="M11 34 L16 22 L24 26 L30 16 L38 24 L36 36 Z" fill="#92400e" stroke="#1f2937" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M18 30 L22 24 L27 31" fill="#d6d3d1" stroke="#1f2937" strokeWidth="1.2" />
      <CabEyes y={28} />
    </svg>
  );
}

function BossSprite() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="42" rx="13" ry="3" fill="rgba(31,41,55,0.2)" />
      <rect x="14" y="24" width="20" height="16" rx="2" fill="#1e3a5f" stroke="#1f2937" strokeWidth="1.8" />
      <path d="M24 24 L21 30 L24 38 L27 30 Z" fill="#dc1e37" />
      <rect x="16" y="8" width="16" height="16" rx="2" fill="#f3d2b3" stroke="#1f2937" strokeWidth="1.6" />
      <path d="M16 12 H32 V8 H16 Z" fill="#1f2937" />
      <rect x="19" y="15" width="3.2" height="2.4" fill="#1f2937" />
      <rect x="26" y="15" width="3.2" height="2.4" fill="#1f2937" />
      <path d="M21 21 H27" stroke="#1f2937" strokeWidth="1.4" strokeLinecap="round" />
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
