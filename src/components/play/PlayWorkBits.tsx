"use client";

import type { RefObject } from "react";

export function DirtPile({
  fill = 1,
  beat,
}: {
  fill?: number;
  beat?: "ok" | "bad" | "win" | "lose" | null;
}) {
  const scale = Math.max(0.48, Math.min(1, fill));
  return (
    <div className={`yk-work-bit yk-work-dirt${beat ? ` is-${beat}` : ""}`} aria-hidden>
      <svg viewBox="0 0 220 168" preserveAspectRatio="xMidYMid meet">
        <ellipse cx="110" cy="158" rx="102" ry="12" fill="#2a1406" opacity="0.42" />
        <g transform={`translate(110 152) scale(${scale}) translate(-110 -152)`}>
          <path
            d="M16 142 C22 108 40 78 68 68 C78 34 118 18 148 42 C176 30 206 58 208 92 C214 122 188 150 148 156 C104 162 52 156 28 146 C14 140 10 146 16 142 Z"
            fill="#4a220c"
            stroke="#2a1406"
            strokeWidth="5"
          />
          <path
            d="M34 134 C46 100 70 78 98 74 C112 46 150 50 168 76 C190 74 200 96 192 118 C176 140 140 150 106 150 C68 150 44 142 34 134 Z"
            fill="#d0893c"
          />
          <path d="M78 78 C98 42 142 40 164 72 C146 98 98 104 78 78 Z" fill="#ffe0a0" />
          <ellipse cx="58" cy="112" rx="22" ry="14" fill="#a85e28" />
          <ellipse cx="164" cy="108" rx="24" ry="14" fill="#b56a2c" />
          <ellipse cx="112" cy="128" rx="34" ry="12" fill="#d4924a" />
          <path d="M88 100 C106 84 134 86 148 102 C130 116 102 116 88 100 Z" fill="#e8b468" />
          <circle cx="70" cy="136" r="4" fill="#6e3c14" />
          <circle cx="152" cy="138" r="3.4" fill="#7a4318" />
          <circle cx="100" cy="142" r="3" fill="#5a3210" />
          <circle cx="178" cy="124" r="3.6" fill="#c4b49a" />
          <circle cx="46" cy="140" r="3.2" fill="#b0a494" />
          <circle cx="126" cy="118" r="2.6" fill="#8a5424" />
        </g>
      </svg>
    </div>
  );
}

export function AsphaltStrip({
  hits,
  packed,
  zone,
  beat,
  fillRef,
}: {
  hits: number;
  packed?: number;
  zone?: number;
  beat?: "ok" | "bad" | "win" | "lose" | null;
  fillRef?: RefObject<HTMLElement | null>;
}) {
  const fill = packed ?? Math.min(100, 18 + hits * 10);
  return (
    <div className={`yk-work-bit yk-work-asphalt${beat ? ` is-${beat}` : ""}`} aria-hidden>
      <i ref={fillRef} style={{ height: `${Math.min(100, fill)}%` }} />
      {zone != null ? (
        <b style={{ bottom: `${zone}%` }}>
          <span />
        </b>
      ) : null}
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
      <span>절삭 깊이</span>
      <i>
        <b style={{ width: `${Math.max(8, depth)}%` }} />
        <em />
      </i>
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
  const reach = Math.min(100, 36 + progress * 3.6);
  return (
    <div
      className={`yk-work-bit yk-work-pave${beat ? ` is-${beat}` : ""}`}
      style={{ transform: `translateX(${tilt * 0.08}%)` }}
      aria-hidden
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d={`M36 0 H64 L${74 + reach * 0.04} ${reach} H${26 - reach * 0.04} Z`} fill="#12161c" />
        <path d={`M40 2 H60 L${68} ${reach - 2} H${32} Z`} fill="#2c343e" />
        <path d={`M45 4 H55 L${61} ${reach - 4} H${39} Z`} fill="#4d5966" opacity="0.92" />
        <path
          d={`M50 4 V${reach - 2}`}
          fill="none"
          stroke="rgba(255, 214, 120, 0.55)"
          strokeWidth="1.05"
          strokeDasharray="3.4 4.2"
        />
      </svg>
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
  const fill = kind === "dirt" ? "#c9843e" : kind === "gravel" ? "#b7b1a6" : "#9a7350";
  const top = kind === "dirt" ? "#f0c27a" : kind === "gravel" ? "#fff8ee" : "#efd2ae";
  const shade = kind === "dirt" ? "#8a4e1c" : kind === "gravel" ? "#7a756c" : "#6a4a32";
  return (
    <div className={`yk-work-bit yk-work-pile is-${kind}${hot ? " is-hot" : ""}${beat ? ` is-${beat}` : ""}`} aria-hidden>
      <svg viewBox="0 0 140 120" preserveAspectRatio="xMidYMax meet">
        <ellipse cx="70" cy="110" rx="58" ry="8" fill="#3a2410" opacity="0.3" />
        <path d="M10 98 L20 68 L34 48 L50 58 L62 28 L84 40 L100 22 L118 50 L130 70 L124 98 C104 112 36 114 10 98 Z" fill={shade} />
        <path d="M24 92 L36 64 L52 54 L66 66 L78 36 L96 50 L114 70 L116 92 C98 104 40 106 24 92 Z" fill={fill} />
        <path d="M56 42 L76 30 L92 50 L74 62 Z" fill={top} />
        {kind === "gravel" ? (
          <>
            <circle cx="44" cy="74" r="6" fill="#4e4a44" />
            <circle cx="90" cy="62" r="5" fill="#fffaf2" />
            <circle cx="68" cy="84" r="4.2" fill="#efe6d8" />
            <circle cx="104" cy="80" r="3.6" fill="#3f3c38" />
            <circle cx="56" cy="90" r="3.2" fill="#d8d0c4" />
          </>
        ) : null}
        {kind === "rubble" ? (
          <>
            <path d="M36 84 L50 54 L68 74 L52 92 Z" fill="#3a2a1c" />
            <path d="M70 72 L92 48 L112 76 L90 90 Z" fill="#e2c19a" />
            <path d="M54 92 L74 76 L90 94 Z" fill="#6a4a30" />
          </>
        ) : null}
        {kind === "dirt" ? (
          <>
            <ellipse cx="50" cy="82" rx="12" ry="8" fill="#a85e28" />
            <circle cx="96" cy="78" r="3.2" fill="#5c3010" />
            <circle cx="72" cy="90" r="2.6" fill="#6e3c14" />
          </>
        ) : null}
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
  const scale = size === "s" ? 0.82 : size === "m" ? 1 : 1.18;
  return (
    <div
      className={`yk-work-bit yk-work-rock is-${size}${beat ? ` is-${beat}` : ""}`}
      style={{ transform: `translateX(-50%) scale(${scale})` }}
      aria-hidden
    >
      <svg viewBox="0 0 160 130">
        <ellipse cx="80" cy="116" rx="62" ry="11" fill="#1c120a" opacity="0.5" />
        <path d="M22 86 C18 58 36 30 62 22 C78 8 112 12 128 32 C150 40 154 70 142 92 C128 114 92 122 58 116 C34 112 24 102 22 86 Z" fill="#6d6258" stroke="#2c241c" strokeWidth="4" />
        <path d="M48 36 C62 18 98 16 118 36 C108 52 70 56 48 36 Z" fill="#f3eadc" />
        <path d="M40 78 C52 62 96 58 122 78 C112 100 62 108 40 78 Z" fill="#4a433c" />
        <path d="M112 40 C128 36 144 50 140 72 C128 78 114 62 112 40 Z" fill="#8a7d70" />
        <path d="M28 70 C34 52 48 48 56 62 C50 84 34 90 28 70 Z" fill="#c4b6a6" />
        <path d="M70 28 L88 24 L80 42 Z" fill="#fffdf8" opacity="0.95" />
        <path d="M72 82 L92 72 L96 90 Z" fill="#2e2822" opacity="0.55" />
        <path d="M48 74 L60 68 L64 82 Z" fill="#3a332c" opacity="0.45" />
      </svg>
    </div>
  );
}

export function FarmHay({ variant = 0 }: { variant?: number }) {
  const shift = variant % 2 === 0 ? 0 : 3;
  return (
    <svg className="yk-farm-mark" viewBox="0 0 110 78" aria-hidden>
      <ellipse cx="55" cy="68" rx="36" ry="7" fill="#5a3a12" opacity="0.26" />
      <g transform={`translate(${shift} 0)`}>
        <path d="M28 24 H78 C90 24 96 34 96 42 C96 52 88 60 76 60 H30 C18 60 12 50 12 42 C12 32 18 24 28 24 Z" fill="#c9921c" />
        <ellipse cx="28" cy="42" rx="16" ry="20" fill="#e8b433" />
        <ellipse cx="28" cy="42" rx="10" ry="13" fill="#f6d36a" />
        <ellipse cx="28" cy="42" rx="4" ry="6" fill="#c48a16" />
        <path d="M40 28 H78 M42 36 H86 M42 48 H84 M44 56 H76" stroke="#b67a12" strokeWidth="2.2" />
        <path d="M70 26 Q78 42 70 58" fill="none" stroke="#ffe08a" strokeWidth="1.8" />
      </g>
    </svg>
  );
}

export function FarmRock() {
  return (
    <svg className="yk-farm-mark" viewBox="0 0 72 56" aria-hidden>
      <ellipse cx="36" cy="46" rx="24" ry="7" fill="#3a2a18" opacity="0.24" />
      <path d="M10 38 L20 16 L46 10 L62 26 L52 44 L16 46 Z" fill="#8d8880" />
      <path d="M20 16 L46 10 L38 26 L22 26 Z" fill="#d5d0c6" />
      <path d="M38 26 L46 10 L62 26 L50 38 Z" fill="#6f6a64" />
    </svg>
  );
}

export function FarmGate() {
  return (
    <svg className="yk-farm-mark" viewBox="0 0 140 72" aria-hidden>
      <ellipse cx="70" cy="64" rx="52" ry="6" fill="#3a2a18" opacity="0.2" />
      <rect x="12" y="18" width="10" height="42" rx="3" fill="#8a5a28" />
      <rect x="118" y="18" width="10" height="42" rx="3" fill="#8a5a28" />
      <rect x="20" y="26" width="100" height="18" rx="4" fill="#fff6e4" />
      <path d="M24 26 L38 44 H28 L14 26 Z M48 26 L62 44 H52 L38 26 Z M72 26 L86 44 H76 L62 26 Z M96 26 L110 44 H100 L86 26 Z" fill="#e24b2f" />
      <circle cx="24" cy="16" r="6" fill="#f6c445" />
      <circle cx="116" cy="16" r="6" fill="#f6c445" />
    </svg>
  );
}
