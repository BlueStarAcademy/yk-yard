import type { ReactElement } from "react";

function CabEyes({ x = 16, y = 14 }: { x?: number; y?: number }) {
  return (
    <>
      <circle cx={x - 3.2} cy={y} r="2.3" fill="#f8fafc" stroke="#1f2937" strokeWidth="0.7" />
      <circle cx={x + 3.2} cy={y} r="2.3" fill="#f8fafc" stroke="#1f2937" strokeWidth="0.7" />
      <circle cx={x - 2.6} cy={y + 0.2} r="1.05" fill="#1e3a5f" />
      <circle cx={x + 3.8} cy={y + 0.2} r="1.05" fill="#1e3a5f" />
    </>
  );
}

function Tracks() {
  return (
    <>
      <rect x="5" y="29" width="30" height="7" rx="1.4" fill="#2b2f36" stroke="#1f2937" strokeWidth="1.2" />
      <circle cx="11" cy="32.5" r="2" fill="#4b5563" />
      <circle cx="20" cy="32.5" r="2" fill="#4b5563" />
      <circle cx="29" cy="32.5" r="2" fill="#4b5563" />
    </>
  );
}

function Wheels() {
  return (
    <>
      <circle cx="13" cy="32" r="4.6" fill="#2b2f36" stroke="#1f2937" strokeWidth="1.2" />
      <circle cx="31" cy="32" r="4.6" fill="#2b2f36" stroke="#1f2937" strokeWidth="1.2" />
      <circle cx="13" cy="32" r="1.8" fill="#9ca3af" />
      <circle cx="31" cy="32" r="1.8" fill="#9ca3af" />
    </>
  );
}

function YanmarSprite() {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true">
      <Tracks />
      <rect x="8" y="18" width="24" height="12" rx="1.6" fill="#dc1e37" stroke="#1f2937" strokeWidth="1.3" />
      <rect x="9" y="9" width="13" height="11" rx="1.4" fill="#dc1e37" stroke="#1f2937" strokeWidth="1.2" />
      <rect x="11" y="11" width="9" height="6" rx="0.6" fill="#7dd3fc" stroke="#1f2937" strokeWidth="0.7" />
      <path d="M31 20 L43 11 L45 14 L34 23 Z" fill="#b91c1c" stroke="#1f2937" strokeWidth="1.1" />
      <path d="M42 13 L46 16 L43 20 L39 17 Z" fill="#6b7280" stroke="#1f2937" strokeWidth="1" />
      <CabEyes x={15.5} y={14} />
    </svg>
  );
}

function HammSprite() {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true">
      <circle cx="35" cy="26" r="9" fill="#1f2937" stroke="#111827" strokeWidth="1.2" />
      <circle cx="35" cy="26" r="4.2" fill="#6b7280" />
      <rect x="6" y="16" width="20" height="13" rx="1.6" fill="#f5c518" stroke="#1f2937" strokeWidth="1.3" />
      <rect x="8" y="8" width="11" height="9" rx="1.2" fill="#fff7ed" stroke="#1f2937" strokeWidth="1.1" />
      <rect x="9.5" y="10" width="8" height="5" fill="#7dd3fc" />
      <CabEyes x={13.5} y={12.5} />
    </svg>
  );
}

function ManitouSprite() {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true">
      <Wheels />
      <rect x="5" y="16" width="24" height="13" rx="1.6" fill="#e10600" stroke="#1f2937" strokeWidth="1.3" />
      <path d="M27 20 L43 9 L45 12 L30 23 Z" fill="#1f2937" />
      <rect x="40" y="18" width="6" height="3.2" rx="0.4" fill="#9ca3af" stroke="#1f2937" strokeWidth="0.8" />
      <rect x="8" y="8" width="11" height="9" rx="1.2" fill="#fff7ed" stroke="#1f2937" strokeWidth="1.1" />
      <rect x="9.5" y="10" width="8" height="5" fill="#7dd3fc" />
      <CabEyes x={13.5} y={12.5} />
    </svg>
  );
}

function DeereSprite() {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true">
      <circle cx="13" cy="30" r="7.2" fill="#2b2f36" stroke="#1f2937" strokeWidth="1.2" />
      <circle cx="34" cy="32" r="4.6" fill="#2b2f36" stroke="#1f2937" strokeWidth="1.2" />
      <rect x="8" y="15" width="26" height="12" rx="1.6" fill="#367c2b" stroke="#1f2937" strokeWidth="1.3" />
      <rect x="16" y="7" width="13" height="10" rx="1.2" fill="#f5c518" stroke="#1f2937" strokeWidth="1.1" />
      <rect x="18" y="9" width="9" height="5.5" fill="#7dd3fc" />
      <CabEyes x={22.5} y={11.8} />
    </svg>
  );
}

function WirtgenSprite() {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true">
      <Tracks />
      <rect x="5" y="15" width="28" height="14" rx="1.6" fill="#f8fafc" stroke="#1f2937" strokeWidth="1.3" />
      <rect x="26" y="8" width="11" height="10" rx="1.2" fill="#65a30d" stroke="#1f2937" strokeWidth="1.1" />
      <rect x="27.5" y="9.5" width="8" height="5" fill="#7dd3fc" />
      <circle cx="39" cy="27" r="5.4" fill="#6b7280" stroke="#1f2937" strokeWidth="1.1" />
      <CabEyes x={31.5} y={12} />
    </svg>
  );
}

function VoegleSprite() {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true">
      <Tracks />
      <rect x="8" y="15" width="28" height="14" rx="1.6" fill="#f59e0b" stroke="#1f2937" strokeWidth="1.3" />
      <rect x="3" y="26" width="10" height="5" rx="0.8" fill="#6b7280" stroke="#1f2937" strokeWidth="1" />
      <rect x="12" y="8" width="11" height="9" rx="1.2" fill="#fff7ed" stroke="#1f2937" strokeWidth="1.1" />
      <CabEyes x={17.5} y={12.5} />
    </svg>
  );
}

function GehlSprite() {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true">
      <Tracks />
      <rect x="7" y="16" width="24" height="13" rx="1.6" fill="#f97316" stroke="#1f2937" strokeWidth="1.3" />
      <rect x="29" y="20" width="12" height="7" rx="0.8" fill="#1f2937" />
      <rect x="11" y="8" width="11" height="9" rx="1.2" fill="#fff7ed" stroke="#1f2937" strokeWidth="1.1" />
      <CabEyes x={13.5} y={12.5} />
    </svg>
  );
}

function KleemannSprite() {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true">
      <Tracks />
      <rect x="5" y="16" width="30" height="13" rx="1.6" fill="#0f766e" stroke="#1f2937" strokeWidth="1.3" />
      <path d="M15 16 L23 7 L31 16 Z" fill="#f5c518" stroke="#1f2937" strokeWidth="1.1" />
      <rect x="7" y="8" width="10" height="9" rx="1.2" fill="#fff7ed" stroke="#1f2937" strokeWidth="1.1" />
      <rect x="8.2" y="9.4" width="7.4" height="5" fill="#7dd3fc" />
      <CabEyes x={12} y={12} />
    </svg>
  );
}

const SPRITES: Record<string, () => ReactElement> = {
  yanmar: YanmarSprite,
  hamm: HammSprite,
  manitou: ManitouSprite,
  johndeere: DeereSprite,
  wirtgen: WirtgenSprite,
  voegle: VoegleSprite,
  gehl: GehlSprite,
  kleemann: KleemannSprite,
};

export function DefenseUnitSprite({ brandId }: { brandId: string }) {
  const Sprite = SPRITES[brandId] ?? YanmarSprite;
  return (
    <span className={`yk-defense-unit-mark is-${brandId}`} aria-hidden="true">
      <Sprite />
    </span>
  );
}
