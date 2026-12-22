"use client";

export function BuildingCast({
  kind,
  size = 118,
}: {
  kind: "office" | "hangar" | "workshop" | "warehouse";
  size?: number;
}) {
  return (
    <span className="yk-cast-building" style={{ width: size, height: size * 0.92 }}>
      {kind === "office" ? <OfficeArt /> : null}
      {kind === "hangar" ? <HangarArt /> : null}
      {kind === "workshop" ? <WorkshopArt /> : null}
      {kind === "warehouse" ? <WarehouseArt /> : null}
    </span>
  );
}

function OfficeArt() {
  return (
    <svg viewBox="0 0 180 160" aria-hidden="true">
      <ellipse cx="90" cy="148" rx="62" ry="9" fill="rgba(31,41,55,0.2)" />
      <rect x="38" y="62" width="104" height="74" rx="10" fill="#fff7e8" stroke="#1f2937" strokeWidth="3" />
      <polygon points="28,66 90,22 152,66" fill="#e11d2e" stroke="#1f2937" strokeWidth="3" />
      <rect x="78" y="92" width="24" height="44" rx="4" fill="#1d4ed8" stroke="#1f2937" strokeWidth="2" />
      <rect x="48" y="78" width="22" height="18" rx="4" fill="#7dd3fc" stroke="#1f2937" strokeWidth="2" />
      <rect x="110" y="78" width="22" height="18" rx="4" fill="#7dd3fc" stroke="#1f2937" strokeWidth="2" />
      <rect x="58" y="48" width="64" height="16" rx="6" fill="#f5c518" stroke="#1f2937" strokeWidth="2" />
      <text x="90" y="60" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1f2937">
        YK
      </text>
      <rect x="138" y="40" width="4" height="46" fill="#1f2937" />
      <polygon points="142,42 168,50 142,60" fill="#e11d2e" />
    </svg>
  );
}

function HangarArt() {
  return (
    <svg viewBox="0 0 180 160" aria-hidden="true">
      <ellipse cx="90" cy="148" rx="68" ry="9" fill="rgba(31,41,55,0.2)" />
      <rect x="28" y="70" width="124" height="66" rx="8" fill="#dbeafe" stroke="#1f2937" strokeWidth="3" />
      <path d="M24 74 Q90 18 156 74" fill="#1d4ed8" stroke="#1f2937" strokeWidth="3" />
      <rect x="58" y="86" width="64" height="50" rx="4" fill="#334155" stroke="#1f2937" strokeWidth="2" />
      <rect x="54" y="80" width="72" height="10" rx="3" fill="#f5c518" stroke="#1f2937" strokeWidth="2" />
      <rect x="36" y="92" width="16" height="14" rx="3" fill="#7dd3fc" stroke="#1f2937" strokeWidth="2" />
    </svg>
  );
}

function WorkshopArt() {
  return (
    <svg viewBox="0 0 180 160" aria-hidden="true">
      <ellipse cx="90" cy="148" rx="62" ry="9" fill="rgba(31,41,55,0.2)" />
      <rect x="36" y="68" width="108" height="68" rx="10" fill="#f59e0b" stroke="#1f2937" strokeWidth="3" />
      <polygon points="28,72 90,30 152,72" fill="#78350f" stroke="#1f2937" strokeWidth="3" />
      <rect x="78" y="96" width="36" height="40" rx="4" fill="#78350f" stroke="#1f2937" strokeWidth="2" />
      <rect x="48" y="86" width="20" height="16" rx="3" fill="#7dd3fc" stroke="#1f2937" strokeWidth="2" />
      <rect x="122" y="38" width="14" height="34" rx="3" fill="#57534e" stroke="#1f2937" strokeWidth="2" />
      <ellipse cx="129" cy="36" rx="10" ry="6" fill="#44403c" />
    </svg>
  );
}

function WarehouseArt() {
  return (
    <svg viewBox="0 0 180 160" aria-hidden="true">
      <ellipse cx="90" cy="148" rx="64" ry="9" fill="rgba(31,41,55,0.2)" />
      <rect x="32" y="64" width="116" height="72" rx="8" fill="#2563eb" stroke="#1f2937" strokeWidth="3" />
      <rect x="28" y="54" width="124" height="16" rx="4" fill="#e11d2e" stroke="#1f2937" strokeWidth="3" />
      {[48, 68, 88, 108, 128].map((x) => (
        <rect key={x} x={x} y="70" width="4" height="60" fill="#1e40af" />
      ))}
      <rect x="70" y="90" width="40" height="46" rx="3" fill="#0f172a" />
      <ellipse cx="52" cy="128" rx="10" ry="12" fill="#f5c518" stroke="#1f2937" strokeWidth="2" />
      <ellipse cx="128" cy="128" rx="10" ry="12" fill="#93c5fd" stroke="#1f2937" strokeWidth="2" />
    </svg>
  );
}

export function DumpCast({ size = 108, fill = 0 }: { size?: number; fill?: number }) {
  return (
    <span className="yk-cast is-moving" style={{ width: size, height: size * 0.78 }}>
      <svg viewBox="0 0 220 170" aria-hidden="true">
        <ellipse cx="110" cy="156" rx="80" ry="10" fill="rgba(31,41,55,0.22)" />
        <g className="cast-bob">
          <g className="cast-wheel" style={{ transformOrigin: "62px 132px" }}>
            <circle cx="62" cy="132" r="16" fill="#1f2937" stroke="#111827" strokeWidth="2" />
            <circle cx="62" cy="132" r="6" fill="#d1d5db" />
          </g>
          <g className="cast-wheel" style={{ transformOrigin: "150px 132px" }}>
            <circle cx="150" cy="132" r="16" fill="#1f2937" stroke="#111827" strokeWidth="2" />
            <circle cx="150" cy="132" r="6" fill="#d1d5db" />
          </g>
          <rect x="78" y="78" width="108" height="46" rx="10" fill="#f5c518" stroke="#a16207" strokeWidth="3" />
          {fill > 0.08 ? (
            <ellipse cx="132" cy={96 - fill * 10} rx="40" ry={8 + fill * 10} fill="#a56b32" />
          ) : null}
          <rect x="28" y="70" width="58" height="52" rx="12" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="3" />
          <rect x="36" y="78" width="42" height="26" rx="8" fill="#7dd3fc" stroke="#1e3a5f" strokeWidth="2" />
          <ellipse cx="48" cy="90" rx="7" ry="8" fill="#fff" stroke="#16324f" strokeWidth="1.4" />
          <ellipse cx="66" cy="90" rx="7" ry="8" fill="#fff" stroke="#16324f" strokeWidth="1.4" />
          <circle cx="50" cy="91" r="3" fill="#16324f" />
          <circle cx="68" cy="91" r="3" fill="#16324f" />
          <rect className="cast-lid" x="38" y="80" width="38" height="22" rx="8" fill="#7dd3fc" />
        </g>
      </svg>
    </span>
  );
}

export function PileCast({
  fill,
  color = "#d4a05a",
  size = 86,
}: {
  fill: number;
  color?: string;
  size?: number;
}) {
  const h = 28 + Math.min(1, fill) * 34;
  return (
    <span className="yk-cast-pile" style={{ width: size, height: size * 0.7 }}>
      <svg viewBox="0 0 120 90" aria-hidden="true">
        <ellipse cx="60" cy="78" rx="42" ry="8" fill="rgba(31,41,55,0.18)" />
        <ellipse cx="60" cy={78 - h * 0.28} rx={28 + fill * 10} ry={h * 0.42} fill={color} stroke="#1f2937" strokeWidth="2" />
        <ellipse cx="60" cy={70 - h * 0.45} rx={18 + fill * 6} ry={10 + fill * 8} fill={color} />
      </svg>
    </span>
  );
}
