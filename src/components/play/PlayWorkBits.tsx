"use client";

export function DirtPile({
  fill = 1,
  beat,
}: {
  fill?: number;
  beat?: "ok" | "bad" | "win" | "lose" | null;
}) {
  const scale = Math.max(0.42, Math.min(1, fill));
  return (
    <div className={`yk-work-bit yk-work-dirt${beat ? ` is-${beat}` : ""}`} aria-hidden>
      <svg viewBox="0 0 180 90">
        <ellipse cx="90" cy="72" rx="78" ry="14" fill="#8a5428" opacity="0.28" />
        <ellipse cx="90" cy="58" rx={70 * scale} ry={28 * scale} fill="#c9843e" />
        <ellipse cx="78" cy="48" rx={42 * scale} ry={18 * scale} fill="#e0a85a" />
        <ellipse cx="108" cy="52" rx={28 * scale} ry={14 * scale} fill="#b87438" />
      </svg>
    </div>
  );
}

export function AsphaltStrip({
  hits,
  beat,
}: {
  hits: number;
  beat?: "ok" | "bad" | "win" | "lose" | null;
}) {
  return (
    <div className={`yk-work-bit yk-work-asphalt${beat ? ` is-${beat}` : ""}`} aria-hidden>
      <i style={{ width: `${Math.min(100, 18 + hits * 10)}%` }} />
    </div>
  );
}

export function MillCut({
  depth,
  beat,
}: {
  depth: number;
  beat?: "ok" | "bad" | "win" | "lose" | null;
}) {
  return (
    <div className={`yk-work-bit yk-work-mill${beat ? ` is-${beat}` : ""}`} aria-hidden>
      <b style={{ height: `${Math.max(8, depth)}%` }} />
    </div>
  );
}

export function FreshPave({
  progress,
  tilt,
  beat,
}: {
  progress: number;
  tilt: number;
  beat?: "ok" | "bad" | "win" | "lose" | null;
}) {
  return (
    <div
      className={`yk-work-bit yk-work-pave${beat ? ` is-${beat}` : ""}`}
      style={{ transform: `translateX(${tilt * 0.22}%) rotate(${tilt * 0.08}deg)` }}
      aria-hidden
    >
      <i style={{ height: `${Math.min(100, 12 + progress * 4)}%` }} />
    </div>
  );
}

export function HaulPile({
  kind,
  hot,
  beat,
}: {
  kind: "dirt" | "gravel" | "rubble";
  hot?: boolean;
  beat?: "ok" | "bad" | "win" | "lose" | null;
}) {
  const fill = kind === "dirt" ? "#c9843e" : kind === "gravel" ? "#b7b1a4" : "#8a6a48";
  const top = kind === "dirt" ? "#e0a85a" : kind === "gravel" ? "#d5d0c4" : "#c4a070";
  return (
    <div className={`yk-work-bit yk-work-pile is-${kind}${hot ? " is-hot" : ""}${beat ? ` is-${beat}` : ""}`} aria-hidden>
      <svg viewBox="0 0 120 70">
        <ellipse cx="60" cy="56" rx="48" ry="10" fill="#000" opacity="0.16" />
        <ellipse cx="60" cy="44" rx="46" ry="20" fill={fill} />
        <ellipse cx="50" cy="36" rx="24" ry="12" fill={top} />
      </svg>
    </div>
  );
}

export function CrushRock({
  size,
  beat,
}: {
  size: "s" | "m" | "l";
  beat?: "ok" | "bad" | "win" | "lose" | null;
}) {
  const scale = size === "s" ? 0.72 : size === "m" ? 1 : 1.28;
  return (
    <div className={`yk-work-bit yk-work-rock${beat ? ` is-${beat}` : ""}`} style={{ transform: `scale(${scale})` }} aria-hidden>
      <svg viewBox="0 0 120 90">
        <ellipse cx="60" cy="74" rx="40" ry="10" fill="#000" opacity="0.18" />
        <path d="M28 58 L40 28 L78 22 L98 46 L86 70 L42 74 Z" fill="#8d8174" />
        <path d="M40 28 L78 22 L70 40 L48 42 Z" fill="#c4b8aa" />
      </svg>
    </div>
  );
}
