"use client";

import type { JobMode } from "@/src/lib/balance";

type Span = { y: number; l: number; r: number };

function RoadDeck({
  tone,
  far,
  near,
}: {
  tone: "stone" | "night" | "asphalt" | "farm";
  far: Span;
  near: Span;
}) {
  const shoulder = tone === "farm" ? 5.4 : tone === "night" ? 4.4 : 3.8;
  const midFar = (far.l + far.r) / 2;
  const midNear = (near.l + near.r) / 2;
  const laneFar = (far.r - far.l) / 3;
  const laneNear = (near.r - near.l) / 3;
  const stones = [0.1, 0.24, 0.4, 0.56, 0.72, 0.88];
  const posts = [0.18, 0.4, 0.62, 0.84];
  return (
    <svg className={`yk-play-deck is-${tone}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`yk-deck-bed-${tone}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone === "night" ? "#4a5564" : tone === "asphalt" ? "#5a626c" : tone === "farm" ? "#efc07a" : "#d2c4b0"} />
          <stop offset="0.42" stopColor={tone === "farm" ? "#c8883e" : tone === "stone" ? "#a0907c" : tone === "night" ? "#262e3a" : "#303841"} />
          <stop offset="1" stopColor={tone === "farm" ? "#8a4c18" : tone === "stone" ? "#5a5348" : "#10141a"} />
        </linearGradient>
        <linearGradient id={`yk-deck-shoulder-${tone}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone === "asphalt" ? "#8aab5c" : tone === "night" ? "#7a5430" : tone === "farm" ? "#f0c888" : "#e0b878"} />
          <stop offset="1" stopColor={tone === "farm" ? "#7a4414" : tone === "stone" ? "#6a543c" : tone === "night" ? "#2a1c10" : "#3f5c2c"} />
        </linearGradient>
        <linearGradient id={`yk-deck-lip-${tone}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone === "night" || tone === "asphalt" ? "#1a2028" : "#8a5a28"} />
          <stop offset="1" stopColor={tone === "night" || tone === "asphalt" ? "#0c1014" : "#5a3414"} />
        </linearGradient>
        <pattern id={`yk-deck-grain-${tone}`} width="3.2" height="3.2" patternUnits="userSpaceOnUse">
          <circle cx="0.8" cy="1.1" r="0.28" fill={tone === "night" || tone === "asphalt" ? "#8b96a4" : "#5a3a18"} opacity="0.22" />
          <circle cx="2.2" cy="2.2" r="0.2" fill="#fff" opacity={tone === "night" || tone === "asphalt" ? 0.1 : 0.2} />
        </pattern>
      </defs>
      <path
        className="is-cast"
        d={`M${far.l - shoulder - 2.6} ${far.y + 1.8} H${far.r + shoulder + 2.6} L${near.r + shoulder + 4.2} ${near.y + 2.8} H${near.l - shoulder - 4.2} Z`}
      />
      <path
        className="is-shoulder"
        d={`M${far.l - shoulder} ${far.y} H${far.r + shoulder} L${near.r + shoulder + 2.6} ${near.y} H${near.l - shoulder - 2.6} Z`}
        fill={`url(#yk-deck-shoulder-${tone})`}
      />
      <path className="is-bed" d={`M${far.l} ${far.y} H${far.r} L${near.r} ${near.y} H${near.l} Z`} fill={`url(#yk-deck-bed-${tone})`} />
      <path className="is-grain" d={`M${far.l} ${far.y} H${far.r} L${near.r} ${near.y} H${near.l} Z`} fill={`url(#yk-deck-grain-${tone})`} />
      <path className="is-edge" d={`M${far.l - 0.7} ${far.y} L${near.l - 1.5} ${near.y}`} />
      <path className="is-edge" d={`M${far.r + 0.7} ${far.y} L${near.r + 1.5} ${near.y}`} />
      <path
        className="is-lip"
        d={`M${near.l - shoulder - 1.6} ${near.y} H${near.r + shoulder + 1.6} L${near.r + shoulder + 2.2} ${near.y + 2.6} H${near.l - shoulder - 2.2} Z`}
        fill={`url(#yk-deck-lip-${tone})`}
      />
      <path className="is-curb" d={`M${far.l} ${far.y} L${near.l} ${near.y}`} />
      <path className="is-curb" d={`M${far.r} ${far.y} L${near.r} ${near.y}`} />
      <path className="is-rail" d={`M${far.l + 1.15} ${far.y + 0.55} L${near.l + 2.2} ${near.y - 0.75}`} />
      <path className="is-rail" d={`M${far.r - 1.15} ${far.y + 0.55} L${near.r - 2.2} ${near.y - 0.75}`} />
      {posts.map((t) => {
        const y = far.y + (near.y - far.y) * t;
        const left = far.l - shoulder + (near.l - shoulder - 2.6 - (far.l - shoulder)) * t;
        const right = far.r + shoulder + (near.r + shoulder + 2.6 - (far.r + shoulder)) * t;
        const h = 1.4 + t * 1.6;
        return (
          <g key={`post-${t}`} className="is-post-set">
            <rect x={left - 0.55} y={y - h} width={0.7 + t * 0.25} height={h} rx="0.15" />
            <rect x={right - 0.15} y={y - h} width={0.7 + t * 0.25} height={h} rx="0.15" />
          </g>
        );
      })}
      {stones.map((t) => {
        const y = far.y + (near.y - far.y) * t;
        const left = far.l - shoulder + (near.l - shoulder - 2.6 - (far.l - shoulder)) * t;
        const right = far.r + shoulder + (near.r + shoulder + 2.6 - (far.r + shoulder)) * t;
        return (
          <g key={t} className="is-stone-set">
            <ellipse cx={left - 0.5} cy={y} rx={0.75 + t * 0.55} ry={0.3 + t * 0.2} />
            <ellipse cx={right + 0.5} cy={y} rx={0.75 + t * 0.55} ry={0.3 + t * 0.2} />
          </g>
        );
      })}
      {tone === "farm" ? (
        <>
          <path className="is-lane" d={`M${far.l + laneFar} ${far.y + 1.6} L${near.l + laneNear} ${near.y - 1.6}`} />
          <path className="is-lane" d={`M${far.l + laneFar * 2} ${far.y + 1.6} L${near.l + laneNear * 2} ${near.y - 1.6}`} />
          <path className="is-rut" d={`M${midFar - 3.6} ${far.y + 2.2} L${midNear - 9.6} ${near.y - 2}`} />
          <path className="is-rut" d={`M${midFar + 3.6} ${far.y + 2.2} L${midNear + 9.6} ${near.y - 2}`} />
        </>
      ) : (
        <path className="is-dash" d={`M${midFar} ${far.y + 2} L${midNear} ${near.y - 2}`} />
      )}
      <path className="is-near" d={`M${near.l + 3.2} ${near.y - 2.2} H${near.r - 3.2}`} />
    </svg>
  );
}

function binPath(farY: number, nearY: number, farL: number, farR: number, nearL: number, nearR: number) {
  return `M${farL} ${farY} H${farR} L${nearR} ${nearY} H${nearL} Z`;
}

export function PlayBoard({ mode }: { mode: JobMode }) {
  return (
    <div className={`yk-play-board is-${mode}`} aria-hidden>
      {mode === "scoop" ? (
        <svg className="yk-play-scoop-board" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id="yk-scoop-earth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f6d49a" />
              <stop offset="0.46" stopColor="#d9984c" />
              <stop offset="1" stopColor="#a85c22" />
            </linearGradient>
            <linearGradient id="yk-scoop-timber" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f6d8a6" />
              <stop offset="1" stopColor="#c07a34" />
            </linearGradient>
            <linearGradient id="yk-scoop-timber-side" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#c88842" />
              <stop offset="1" stopColor="#6a3810" />
            </linearGradient>
            <radialGradient id="yk-scoop-pitfill" cx="46%" cy="36%" r="70%">
              <stop offset="0" stopColor="#1c0c04" />
              <stop offset="0.55" stopColor="#5c3010" />
              <stop offset="1" stopColor="#b56c2c" />
            </radialGradient>
            <linearGradient id="yk-scoop-apron" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f0cc8a" />
              <stop offset="1" stopColor="#c88840" />
            </linearGradient>
            <linearGradient id="yk-scoop-steel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e7eef4" />
              <stop offset="1" stopColor="#7d90a0" />
            </linearGradient>
            <pattern id="yk-scoop-gravel" width="4.2" height="3.4" patternUnits="userSpaceOnUse">
              <circle cx="1.1" cy="1" r="0.38" fill="#8a5420" opacity="0.26" />
              <circle cx="3.1" cy="2.4" r="0.26" fill="#f6d7a4" opacity="0.4" />
            </pattern>
          </defs>
          <ellipse className="is-cast" cx="50" cy="86.4" rx="47.6" ry="4.4" />
          <path className="is-frame" d="M2.8 84.2 L97.2 84.2 L89.2 47.6 L10.8 47.6 Z" fill="url(#yk-scoop-timber)" />
          <path className="is-frame-lip" d="M2.8 84.2 L97.2 84.2 L95.4 88.2 L4.6 88.2 Z" fill="url(#yk-scoop-timber-side)" />
          <path className="is-pad" d="M8.4 81.4 L91.6 81.4 L85.2 51.2 L14.8 51.2 Z" fill="url(#yk-scoop-earth)" />
          <path className="is-grain" d="M8.4 81.4 L91.6 81.4 L85.2 51.2 L14.8 51.2 Z" fill="url(#yk-scoop-gravel)" />
          <path className="is-rim" d="M8.4 81.4 L91.6 81.4 L85.2 51.2 L14.8 51.2 Z" />
          <path className="is-plank" d="M17.6 55.4 H82.4 M15.2 61.8 H84.8 M12.8 68.4 H87.2 M10.6 75 H89.4" />
          <path className="is-bay" d="M15.6 53.4 H52.2 L49.4 79.6 H10.8 Z" />
          <ellipse className="is-pit" cx="31.6" cy="71.2" rx="16.2" ry="7.6" fill="url(#yk-scoop-pitfill)" />
          <ellipse className="is-pit-lip" cx="31.6" cy="69.1" rx="12.2" ry="5.1" />
          <ellipse className="is-pit-core" cx="31.6" cy="71.6" rx="6.6" ry="2.7" />
          <path className="is-apron" d="M54.6 53.6 H88.6 L91.8 79.8 H51.8 Z" fill="url(#yk-scoop-apron)" />
          <path className="is-apron-rail" d="M56.4 55.2 H86.8 L89.2 77.6 H54.2 Z" fill="url(#yk-scoop-steel)" opacity="0.28" />
          <path className="is-rut" d="M64.2 56.4 L61.2 76.4 M78.4 56.6 L82.2 76.8" />
          <path className="is-plank" d="M59.4 60.2 H85.8 M58 66.6 H87.2 M56.6 73.2 H88.4" />
          <g className="is-stake-set">
            <rect x="9.4" y="45.6" width="2.3" height="6.8" rx="0.3" />
            <rect x="88.2" y="45.8" width="2.3" height="6.8" rx="0.3" />
            <rect x="4.8" y="78.2" width="2.5" height="7.2" rx="0.3" />
            <rect x="92.6" y="78.4" width="2.5" height="7.2" rx="0.3" />
          </g>
          <path className="is-tape" d="M12.6 49.6 H87.4" />
          <path className="is-hazard" d="M13.2 50.9 H86.8" />
          <circle className="is-bolt" cx="12.2" cy="52.6" r="0.7" />
          <circle className="is-bolt" cx="87.6" cy="52.8" r="0.7" />
          <circle className="is-bolt" cx="9.4" cy="79.6" r="0.75" />
          <circle className="is-bolt" cx="90.4" cy="79.8" r="0.75" />
        </svg>
      ) : null}

      {mode === "runner" ? <RoadDeck tone="farm" far={{ y: 39.2, l: 40.6, r: 59.4 }} near={{ y: 85.2, l: 10.4, r: 89.6 }} /> : null}

      {mode === "puzzle" ? (
        <svg className="yk-play-plinth-art" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id="yk-plinth-steel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#9ad0f2" />
              <stop offset="0.36" stopColor="#2f74b0" />
              <stop offset="1" stopColor="#123454" />
            </linearGradient>
            <linearGradient id="yk-plinth-deck" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f7e6c4" />
              <stop offset="1" stopColor="#d4b27c" />
            </linearGradient>
            <linearGradient id="yk-plinth-gate" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffe7a0" />
              <stop offset="1" stopColor="#e09a18" />
            </linearGradient>
          </defs>
          <rect className="is-shadow" x="0.6" y="31.8" width="92.4" height="50.2" rx="3.6" />
          <rect className="is-plinth" x="0.2" y="29.4" width="90.4" height="50.4" rx="3.6" fill="url(#yk-plinth-steel)" />
          <rect className="is-deck" x="3" y="31.8" width="80.2" height="45.4" rx="1.8" fill="url(#yk-plinth-deck)" />
          <path className="is-grid" d="M23 31.8 V77.2 M43 31.8 V77.2 M63 31.8 V77.2 M3 43.15 H83.2 M3 54.5 H83.2 M3 65.85 H83.2" />
          <rect className="is-lip" x="0.2" y="29.4" width="90.4" height="50.4" rx="3.6" />
          <rect className="is-gate" x="86.2" y="46.2" width="12.4" height="15.6" rx="1.6" fill="url(#yk-plinth-gate)" />
          <path className="is-gate-bar" d="M88.6 48.8 V59.6 M92.2 48.8 V59.6 M95.8 48.8 V59.6" />
          <circle className="is-bolt" cx="4" cy="32.8" r="1" />
          <circle className="is-bolt" cx="86.2" cy="32.8" r="1" />
          <circle className="is-bolt" cx="4" cy="76.2" r="1" />
          <circle className="is-bolt" cx="86.2" cy="76.2" r="1" />
          <circle className="is-bolt" cx="45" cy="32.8" r="0.82" />
          <circle className="is-bolt" cx="45" cy="76.2" r="0.82" />
        </svg>
      ) : null}

      {mode === "compact" ? <RoadDeck tone="stone" far={{ y: 42.4, l: 40.2, r: 59.8 }} near={{ y: 85.4, l: 7.2, r: 92.8 }} /> : null}

      {mode === "mill" ? (
        <>
          <RoadDeck tone="night" far={{ y: 47.2, l: 31.8, r: 70.6 }} near={{ y: 85, l: 8.8, r: 92.2 }} />
          <svg className="yk-play-mill-cut" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="yk-mill-fresh" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#3a342c" />
                <stop offset="0.45" stopColor="#2a261f" />
                <stop offset="1" stopColor="#1a1713" />
              </linearGradient>
              <pattern id="yk-mill-chips" width="2.4" height="2.2" patternUnits="userSpaceOnUse">
                <circle cx="0.6" cy="0.7" r="0.22" fill="#c4b49a" opacity="0.28" />
                <circle cx="1.7" cy="1.5" r="0.16" fill="#8d8170" opacity="0.34" />
              </pattern>
            </defs>
            <path className="is-cut" d="M37.4 71.2 H65.4 L70.4 84.2 H32.6 Z" fill="url(#yk-mill-fresh)" />
            <path className="is-cut-grain" d="M37.4 71.2 H65.4 L70.4 84.2 H32.6 Z" fill="url(#yk-mill-chips)" />
            <path className="is-cut-lip" d="M39.6 72.4 H63.2" />
            <path className="is-groove" d="M42.6 73.2 L40.4 83.2 M47.2 73.2 L46.2 83.4 M51.8 73.2 V83.4 M56.4 73.2 L57.6 83.4 M61 73.2 L63.2 83.2" />
            <path className="is-cut-edge" d="M37.4 71.2 L32.6 84.2 M65.4 71.2 L70.4 84.2" />
          </svg>
        </>
      ) : null}

      {mode === "pave" ? <RoadDeck tone="asphalt" far={{ y: 35.4, l: 42.8, r: 57.2 }} near={{ y: 85.2, l: 4, r: 96 }} /> : null}

      {mode === "haul" ? (
        <>
          <svg className="yk-play-haul-board" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id="yk-haul-yard" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f3d7a4" />
                <stop offset="0.55" stopColor="#d7a45c" />
                <stop offset="1" stopColor="#b56e2c" />
              </linearGradient>
              <linearGradient id="yk-haul-side" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#c4924e" />
                <stop offset="1" stopColor="#6a3c12" />
              </linearGradient>
              <linearGradient id="yk-haul-dirt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e8b56a" />
                <stop offset="1" stopColor="#9a541c" />
              </linearGradient>
              <linearGradient id="yk-haul-gravel" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f4efe6" />
                <stop offset="1" stopColor="#b7b0a4" />
              </linearGradient>
              <linearGradient id="yk-haul-rubble" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#d7b48a" />
                <stop offset="1" stopColor="#7d5a38" />
              </linearGradient>
              <linearGradient id="yk-haul-steel" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e7eef4" />
                <stop offset="0.45" stopColor="#8aa0b0" />
                <stop offset="1" stopColor="#3d5362" />
              </linearGradient>
              <linearGradient id="yk-haul-lip" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f0d2a0" />
                <stop offset="1" stopColor="#8a5220" />
              </linearGradient>
            </defs>
            <ellipse className="is-yard-shadow" cx="50" cy="87.2" rx="48.6" ry="4.2" />
            <path className="is-yard" d="M2.4 85.2 L97.6 85.2 L90.4 43.6 L9.6 43.6 Z" fill="url(#yk-haul-yard)" />
            <path className="is-yard-lip" d="M2.4 85.2 L97.6 85.2 L95.6 89.4 L4.4 89.4 Z" fill="url(#yk-haul-side)" />
            <path className="is-lane-deck" d="M11.2 44.4 H88.8 L87.2 56.6 H12.8 Z" fill="url(#yk-haul-steel)" />
            <path className="is-lane-rail" d="M13.4 47.2 H86.6 M14.2 53.4 H85.8" />
            <path className="is-lane-edge" d="M12.6 56.6 H87.4" />
            <path className="is-bin is-dirt" d={binPath(58.4, 80.4, 11.8, 34.2, 7.4, 32.4)} fill="url(#yk-haul-dirt)" />
            <path className="is-bin is-gravel" d={binPath(58.4, 80.4, 38.6, 61.4, 36.2, 63.8)} fill="url(#yk-haul-gravel)" />
            <path className="is-bin is-rubble" d={binPath(58.4, 80.4, 65.8, 88.2, 67.6, 92.6)} fill="url(#yk-haul-rubble)" />
            <path className="is-bin-floor is-dirt" d={binPath(61.6, 77.2, 14.6, 31.8, 11.4, 30.4)} />
            <path className="is-bin-floor is-gravel" d={binPath(61.6, 77.2, 41.2, 58.8, 39.4, 60.8)} />
            <path className="is-bin-floor is-rubble" d={binPath(61.6, 77.2, 68.2, 85.4, 70.2, 89.2)} />
            <path className="is-bin-shade" d="M12.8 59.2 H33.4 L32.4 64.2 H11.6 Z" />
            <path className="is-bin-shade" d="M39.4 59.2 H60.6 L60.2 64.2 H39 Z" />
            <path className="is-bin-shade" d="M66.6 59.2 H87.4 L88.4 64.2 H67.4 Z" />
            <path className="is-bin-wall" d="M11.8 58.4 L7.4 80.4 M34.2 58.4 L32.4 80.4 M38.6 58.4 L36.2 80.4 M61.4 58.4 L63.8 80.4 M65.8 58.4 L67.6 80.4 M88.2 58.4 L92.6 80.4" />
            <path className="is-bin-front is-dirt" d="M7.4 80.4 H32.4 L31.6 83.6 H6.6 Z" fill="url(#yk-haul-lip)" />
            <path className="is-bin-front is-gravel" d="M36.2 80.4 H63.8 L64.2 83.6 H35.8 Z" fill="url(#yk-haul-lip)" />
            <path className="is-bin-front is-rubble" d="M67.6 80.4 H92.6 L93.4 83.6 H68.4 Z" fill="url(#yk-haul-lip)" />
            <path className="is-bin-lip" d={binPath(58.4, 80.4, 11.8, 34.2, 7.4, 32.4)} />
            <path className="is-bin-lip" d={binPath(58.4, 80.4, 38.6, 61.4, 36.2, 63.8)} />
            <path className="is-bin-lip" d={binPath(58.4, 80.4, 65.8, 88.2, 67.6, 92.6)} />
            <rect className="is-post" x="9.4" y="42.2" width="2.2" height="7.2" rx="0.28" />
            <rect className="is-post" x="88.4" y="42.2" width="2.2" height="7.2" rx="0.28" />
            <rect className="is-post" x="4.2" y="79.6" width="2.3" height="7.4" rx="0.28" />
            <rect className="is-post" x="93.6" y="79.8" width="2.3" height="7.4" rx="0.28" />
          </svg>
          <span className="yk-haul-bin-label is-dirt">흙</span>
          <span className="yk-haul-bin-label is-gravel">골재</span>
          <span className="yk-haul-bin-label is-rubble">잔해</span>
        </>
      ) : null}

      {mode === "crush" ? (
        <svg className="yk-play-crush-board" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id="yk-crush-stone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f0d8ae" />
              <stop offset="0.55" stopColor="#c89a62" />
              <stop offset="1" stopColor="#9a6840" />
            </linearGradient>
            <linearGradient id="yk-crush-rim" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e0b87c" />
              <stop offset="1" stopColor="#7a5228" />
            </linearGradient>
            <linearGradient id="yk-crush-side" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8a5a28" />
              <stop offset="1" stopColor="#4e2c12" />
            </linearGradient>
            <radialGradient id="yk-crush-jaw" cx="50%" cy="38%" r="72%">
              <stop offset="0" stopColor="#161210" />
              <stop offset="1" stopColor="#5a4030" />
            </radialGradient>
            <linearGradient id="yk-crush-steel" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#dce6ee" />
              <stop offset="1" stopColor="#4e6272" />
            </linearGradient>
            <radialGradient id="yk-crush-bowl" cx="50%" cy="40%" r="70%">
              <stop offset="0" stopColor="#2c1a0c" />
              <stop offset="1" stopColor="#8a5a28" />
            </radialGradient>
          </defs>
          <ellipse className="is-cast" cx="50" cy="86.2" rx="46.4" ry="4.1" />
          <path className="is-frame" d="M4.2 84.2 L95.8 84.2 L87.6 46.6 L12.4 46.6 Z" fill="url(#yk-crush-rim)" />
          <path className="is-frame-lip" d="M4.2 84.2 L95.8 84.2 L94 88 L6 88 Z" fill="url(#yk-crush-side)" />
          <path className="is-pad" d="M9.4 81.2 L90.6 81.2 L83.8 50.2 L16.2 50.2 Z" fill="url(#yk-crush-stone)" />
          <path className="is-rim" d="M9.4 81.2 L90.6 81.2 L83.8 50.2 L16.2 50.2 Z" />
          <path className="is-plank" d="M18.6 54.8 H81.4 M15.8 63.2 H84.2 M13.2 71.8 H86.8" />
          <path className="is-deck" d="M12.2 64.8 H49.4 L51.2 78.6 H10.4 Z" fill="url(#yk-crush-steel)" />
          <path className="is-jaw" d="M16.8 68.2 H44.6 L43 76.2 H18.6 Z" fill="url(#yk-crush-jaw)" />
          <path className="is-jaw-teeth" d="M20 69.4 L22.2 74.6 M25.6 69.4 L27.4 74.6 M31.2 69.4 L32.4 74.6 M36.8 69.4 L37.2 74.6 M42.2 69.4 L41.6 74.6" />
          <ellipse className="is-track" cx="30.6" cy="77.6" rx="17.2" ry="2.7" />
          <path className="is-belt-rail" d="M41.2 57.4 H72.8 L74.4 67.8 H42.6 Z" />
          <path className="is-belt" d="M43.6 58.6 H71.2 L72.6 66.6 H45 Z" fill="url(#yk-crush-steel)" />
          <path className="is-belt-rib" d="M48.2 59.8 L49.6 65.4 M53.4 59.8 L55 65.4 M58.6 59.8 L60.4 65.4 M63.8 59.8 L65.8 65.4 M68.8 59.8 L70.6 65.4" />
          <ellipse className="is-hopper-shadow" cx="76.2" cy="70.6" rx="14.8" ry="5.2" />
          <ellipse className="is-hopper" cx="76.2" cy="65.4" rx="14.6" ry="8.4" fill="url(#yk-crush-steel)" />
          <ellipse className="is-bowl" cx="76.2" cy="64.8" rx="10.8" ry="6" fill="url(#yk-crush-bowl)" />
          <ellipse className="is-bowl-lip" cx="76.2" cy="63" rx="8.2" ry="3.6" />
          <path className="is-chute" d="M69.4 62.4 L73.6 67.2 L70.8 69.2 L66.8 64.2 Z" fill="url(#yk-crush-steel)" />
          <path className="is-crack" d="M17.8 55.6 L25.6 61.6 L21.8 65.2 M84.4 54.8 L78.8 59.6" />
          <circle className="is-bolt" cx="13.6" cy="51.2" r="1.05" />
          <circle className="is-bolt" cx="86.4" cy="51.4" r="1.05" />
          <circle className="is-bolt" cx="10.2" cy="78.4" r="1.05" />
          <circle className="is-bolt" cx="89.8" cy="78.6" r="1.05" />
        </svg>
      ) : null}
    </div>
  );
}
