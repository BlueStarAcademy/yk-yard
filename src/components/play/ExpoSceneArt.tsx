type SceneId = "main" | "play";

function Defs({ id }: { id: SceneId }) {
  return (
    <defs>
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1aa7f2" />
        <stop offset="42%" stopColor="#4ec4f8" />
        <stop offset="72%" stopColor="#7ad4fb" />
        <stop offset="100%" stopColor="#b7e8ff" />
      </linearGradient>
      <radialGradient id={`${id}-sun`} cx="50%" cy="8%" r="48%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="55%" stopColor="#ffffff" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-ground`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f0c57a" />
        <stop offset="38%" stopColor="#e2b05e" />
        <stop offset="100%" stopColor="#c98b3c" />
      </linearGradient>
      <linearGradient id={`${id}-mound`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#c4843e" />
        <stop offset="100%" stopColor="#8a5424" />
      </linearGradient>
      <linearGradient id={`${id}-red`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ff5a4a" />
        <stop offset="38%" stopColor="#ee1d16" />
        <stop offset="100%" stopColor="#b10d0d" />
      </linearGradient>
      <linearGradient id={`${id}-redSide`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ff6b58" />
        <stop offset="100%" stopColor="#c41210" />
      </linearGradient>
      <linearGradient id={`${id}-yellow`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffe56a" />
        <stop offset="45%" stopColor="#ffc21a" />
        <stop offset="100%" stopColor="#e39600" />
      </linearGradient>
      <linearGradient id={`${id}-cab`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#3a4250" />
        <stop offset="100%" stopColor="#151922" />
      </linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#d7f3ff" />
        <stop offset="55%" stopColor="#7ec8f0" />
        <stop offset="100%" stopColor="#4aa3d8" />
      </linearGradient>
      <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#6b7280" />
        <stop offset="100%" stopColor="#2b313c" />
      </linearGradient>
      <linearGradient id={`${id}-track`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#3a4150" />
        <stop offset="100%" stopColor="#12151c" />
      </linearGradient>
      <linearGradient id={`${id}-dirt`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#c9843a" />
        <stop offset="100%" stopColor="#7a4518" />
      </linearGradient>
      <linearGradient id={`${id}-city`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#d7ecff" />
        <stop offset="100%" stopColor="#8fb8de" />
      </linearGradient>
      <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#7adf62" />
        <stop offset="100%" stopColor="#2f9a38" />
      </linearGradient>
      <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#1a1208" floodOpacity="0.28" />
      </filter>
      <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="1.2" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}

function Cloud({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff">
      <ellipse cx="0" cy="18" rx="58" ry="20" opacity="0.96" />
      <ellipse cx="34" cy="6" rx="34" ry="24" />
      <ellipse cx="-30" cy="8" rx="28" ry="18" />
      <ellipse cx="10" cy="20" rx="46" ry="16" opacity="0.7" />
    </g>
  );
}

function Confetti() {
  const bits = [
    [48, 92, "#ff5a7a", 18],
    [92, 48, "#ffe14a", -22],
    [160, 36, "#7c5cff", 40],
    [250, 28, "#3ddc84", -12],
    [330, 70, "#ff8a1f", 28],
    [612, 44, "#ff5a7a", -30],
    [668, 96, "#4cc3ff", 16],
    [580, 130, "#ffe14a", 50],
    [200, 118, "#ff7ad9", -8],
    [430, 54, "#fff", 12],
  ] as const;
  return (
    <g>
      {bits.map(([x, y, c, r], i) => (
        <rect key={i} x={x} y={y} width="10" height="16" rx="2" fill={c} transform={`rotate(${r} ${x + 5} ${y + 8})`} />
      ))}
    </g>
  );
}

function City({ id, y }: { id: SceneId; y: number }) {
  const towers = [
    [78, 118, 34],
    [118, 156, 28],
    [152, 102, 26],
    [184, 136, 32],
    [222, 88, 24],
    [430, 126, 30],
    [466, 164, 34],
    [506, 108, 26],
    [538, 142, 28],
    [572, 96, 22],
  ] as const;
  return (
    <g opacity="0.92">
      {towers.map(([x, h, w], i) => (
        <g key={i}>
          <rect x={x} y={y - h} width={w} height={h} rx="3" fill={`url(#${id}-city)`} />
          {Array.from({ length: Math.floor(h / 18) }, (_, row) =>
            Array.from({ length: 2 }, (_, col) => (
              <rect
                key={`${row}-${col}`}
                x={x + 6 + col * 10}
                y={y - h + 10 + row * 16}
                width="6"
                height="8"
                rx="1"
                fill="#f4fbff"
                opacity="0.7"
              />
            )),
          )}
        </g>
      ))}
    </g>
  );
}

function Tree({ id, x, y, s = 1 }: { id: SceneId; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-7" y="18" width="14" height="36" rx="4" fill="#8a5424" />
      <ellipse cx="0" cy="8" rx="38" ry="30" fill="#2f9a38" />
      <ellipse cx="-16" cy="-6" rx="24" ry="20" fill={`url(#${id}-leaf)`} />
      <ellipse cx="16" cy="-4" rx="22" ry="18" fill="#5fd24e" />
      <ellipse cx="4" cy="-18" rx="20" ry="16" fill="#7adf62" />
      <ellipse cx="-6" cy="-8" rx="10" ry="7" fill="#c8f5b0" opacity="0.45" />
    </g>
  );
}

function Crane({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="18" y="46" width="16" height="168" fill="#f5b400" stroke="#b45309" strokeWidth="2" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M18 ${58 + i * 18} L34 ${70 + i * 18} M34 ${58 + i * 18} L18 ${70 + i * 18}`} stroke="#c77800" strokeWidth="1.6" />
      ))}
      <rect x="0" y="40" width="118" height="12" rx="3" fill="#ffcc33" stroke="#b45309" strokeWidth="2" />
      <rect x="-28" y="42" width="30" height="10" rx="2" fill="#9ca3af" />
      <rect x="96" y="38" width="22" height="16" rx="3" fill="#f59e0b" />
      <path d="M112 52 L112 108" stroke="#334155" strokeWidth="2.4" />
      <rect x="100" y="108" width="24" height="18" rx="3" fill="#64748b" stroke="#1f2937" strokeWidth="1.5" />
      <path d="M18 40 L54 18 L54 40 Z" fill="#ffe27a" />
    </g>
  );
}

function Building({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="40" width="78" height="92" fill="#94a3b8" stroke="#475569" strokeWidth="2" />
      <rect x="8" y="52" width="18" height="16" fill="#cbd5e1" />
      <rect x="32" y="52" width="18" height="16" fill="#cbd5e1" />
      <rect x="54" y="52" width="16" height="16" fill="#7dd3fc" />
      <rect x="8" y="78" width="18" height="16" fill="#cbd5e1" />
      <rect x="32" y="78" width="38" height="16" fill="#64748b" />
      <rect x="0" y="28" width="86" height="14" fill="#cbd5e1" />
      <rect x="70" y="8" width="8" height="28" fill="#f59e0b" />
    </g>
  );
}

function Cone({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="38" rx="22" ry="7" fill="#000" opacity="0.16" />
      <path d="M-16 34 L-8 -8 L8 -8 L16 34 Z" fill="#f97316" stroke="#9a3412" strokeWidth="2" />
      <path d="M-12 16 H12 L10 24 H-10 Z" fill="#fff" />
      <rect x="-18" y="32" width="36" height="8" rx="3" fill="#ea580c" />
    </g>
  );
}

function Barrier({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="8" y="18" width="8" height="46" fill="#c4a574" />
      <rect x="86" y="18" width="8" height="46" fill="#c4a574" />
      <rect x="0" y="8" width="102" height="22" rx="3" fill="#fff" stroke="#9a3412" strokeWidth="2" />
      <path d="M0 8 H18 L8 30 H0 Z" fill="#f97316" />
      <path d="M28 8 H48 L38 30 H18 Z" fill="#f97316" />
      <path d="M58 8 H78 L68 30 H48 Z" fill="#f97316" />
      <path d="M88 8 H102 V30 H78 Z" fill="#f97316" />
    </g>
  );
}

function Grass({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <path d="M0 40 C10 10 28 8 36 28 C30 6 52 4 58 30 C70 12 86 22 78 42 C92 28 108 40 92 56 H4 Z" fill="#3cb44a" />
      <path d="M18 48 C24 22 40 20 46 40" fill="none" stroke="#2f9a38" strokeWidth="3" />
      <circle cx="22" cy="46" r="7" fill="#fff" />
      <circle cx="22" cy="46" r="3" fill="#f5c518" />
      <circle cx="48" cy="50" r="6" fill="#fff" />
      <circle cx="48" cy="50" r="2.5" fill="#f5c518" />
    </g>
  );
}

function Face({ cx, cy, s = 1 }: { cx: number; cy: number; s?: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <ellipse cx="-18" cy="0" rx="15" ry="17" fill="#fff" stroke="#123a86" strokeWidth="2.6" />
      <ellipse cx="18" cy="0" rx="15" ry="17" fill="#fff" stroke="#123a86" strokeWidth="2.6" />
      <circle cx="-16" cy="3" r="7.4" fill="#2563eb" />
      <circle cx="20" cy="3" r="7.4" fill="#2563eb" />
      <circle cx="-18" cy="0" r="2.8" fill="#fff" />
      <circle cx="18" cy="0" r="2.8" fill="#fff" />
      <path d="M-22 24 Q0 38 22 24" fill="none" stroke="#123a86" strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="0" cy="29" rx="8" ry="4.5" fill="#fb7185" />
    </g>
  );
}

function Tracks({ id, w = 168 }: { id: SceneId; w?: number }) {
  const rollers = [22, 52, 84, 116, 146, 176].filter((x) => x < w - 10);
  return (
    <g>
      <rect x="0" y="0" width={w} height="46" rx="22" fill={`url(#${id}-track)`} stroke="#0b0d12" strokeWidth="3" />
      <rect x="10" y="8" width={w - 20} height="30" rx="15" fill="#1f2430" />
      {rollers.map((x) => (
        <g key={x}>
          <circle cx={x} cy="23" r="13" fill="#f5c518" stroke="#111827" strokeWidth="2.5" />
          <circle cx={x} cy="23" r="5" fill="#374151" />
        </g>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={8 + i * ((w - 16) / 9)} y="3" width="6" height="6" rx="1" fill="#4b5563" />
      ))}
    </g>
  );
}

function Excavator({
  id,
  x,
  y,
  s = 1,
  pose = "idle",
}: {
  id: SceneId;
  x: number;
  y: number;
  s?: number;
  pose?: "idle" | "scoop" | "dump";
}) {
  const boomRot = pose === "dump" ? -22 : pose === "scoop" ? 18 : -4;
  const stickRot = pose === "dump" ? 36 : pose === "scoop" ? 42 : 24;
  const bucketRot = pose === "dump" ? 58 : pose === "scoop" ? 12 : 28;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} filter={`url(#${id}-soft)`}>
      <ellipse cx="118" cy="228" rx="108" ry="16" fill="#000" opacity="0.2" />
      <g transform="translate(10 176)">
        <Tracks id={id} w={196} />
      </g>
      <path d="M34 158 H176 Q196 158 198 176 V190 H26 V174 Q26 158 34 158 Z" fill="#171b22" />
      <path d="M42 126 H154 Q176 126 178 146 V164 H36 V144 Q36 126 42 126 Z" fill={`url(#${id}-red)`} stroke="#7f1010" strokeWidth="3" />
      <path d="M50 136 H108" stroke="#ff9a88" strokeWidth="5" strokeLinecap="round" opacity="0.75" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={118} y={136 + i * 6} width="34" height="3.2" rx="1" fill="#8b1010" />
      ))}
      <path d="M34 52 H142 Q164 52 166 74 V132 H28 V72 Q28 52 34 52 Z" fill={`url(#${id}-cab)`} stroke="#0b0d12" strokeWidth="3.5" />
      <path d="M46 64 H142 Q152 64 152 76 V120 H40 V74 Q40 64 46 64 Z" fill={`url(#${id}-glass)`} />
      <path d="M52 72 H96" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
      <Face cx={96} cy={90} s={1.18} />
      <rect x="26" y="46" width="22" height="12" rx="4" fill="#111827" />
      <circle cx="164" cy="78" r="6" fill="#f5c518" stroke="#9a3412" strokeWidth="1.5" />
      <g transform={`rotate(${boomRot} 148 108)`}>
        <path d="M140 118 L214 42 L246 58 L168 132 Z" fill="#8f1010" />
        <path d="M146 114 L214 48 L238 60 L166 124 Z" fill={`url(#${id}-redSide)`} />
        <path d="M168 86 L214 56" stroke="#ffb0a4" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
        <text x="158" y="92" fill="#fff" fontSize="18" fontWeight="800" transform="rotate(-42 186 84)">
          YANMAR
        </text>
        <rect x="198" y="78" width="12" height="52" rx="5" fill="#e5e7eb" stroke="#4b5563" strokeWidth="2" transform="rotate(28 204 104)" />
        <circle cx="236" cy="62" r="11" fill="#374151" stroke="#111827" strokeWidth="2.5" />
        <g transform={`rotate(${stickRot} 236 62)`}>
          <path d="M228 54 L292 112 L278 128 L214 70 Z" fill="#8f1010" />
          <path d="M232 60 L286 112 L276 122 L222 70 Z" fill={`url(#${id}-red)`} />
          <circle cx="286" cy="118" r="9" fill="#374151" stroke="#111827" strokeWidth="2" />
          <g transform={`translate(278 112) rotate(${bucketRot})`}>
            <path d="M0 0 H58 L50 42 H10 Z" fill={`url(#${id}-steel)`} stroke="#111827" strokeWidth="3" />
            <path d="M8 10 H50" stroke="#9ca3af" strokeWidth="3" />
            <path d="M12 42 L16 52 L22 42 L28 52 L34 42 L40 52 L46 42" fill="#111827" />
            {pose !== "idle" ? (
              <g>
                <ellipse cx="30" cy="20" rx="22" ry="12" fill={`url(#${id}-dirt)`} />
                <circle cx="18" cy="14" r="6" fill="#8a5424" />
                <circle cx="38" cy="16" r="5" fill="#a16207" />
              </g>
            ) : null}
          </g>
        </g>
      </g>
      {pose === "dump" ? (
        <g>
          <path d="M292 128 C310 150 318 176 312 206 C328 184 336 156 322 132 Z" fill="#8a5424" />
          <ellipse cx="318" cy="142" rx="10" ry="7" fill="#a16207" />
          <ellipse cx="332" cy="164" rx="9" ry="7" fill="#c9843a" />
          <ellipse cx="308" cy="186" rx="8" ry="6" fill="#7a4518" />
          <ellipse cx="338" cy="198" rx="8" ry="6" fill="#8a5424" />
          <ellipse cx="320" cy="214" rx="7" ry="5" fill="#a16207" />
          <ellipse cx="344" cy="176" rx="6" ry="5" fill="#6b3a14" />
        </g>
      ) : null}
    </g>
  );
}

function DumpTruck({ id, x, y, s = 1, loaded }: { id: SceneId; x: number; y: number; s?: number; loaded?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} filter={`url(#${id}-soft)`}>
      <ellipse cx="132" cy="188" rx="124" ry="16" fill="#000" opacity="0.2" />
      <path d="M8 36 H158 L176 18 H214 Q236 18 240 44 V132 H8 Z" fill={`url(#${id}-yellow)`} stroke="#9a5b00" strokeWidth="3.5" />
      <path d="M18 48 H150 L164 28 H28 Z" fill="#b45309" opacity="0.28" />
      <path d="M12 36 H154" stroke="#ffe9a0" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
      {loaded ? (
        <g>
          <ellipse cx="84" cy="46" rx="58" ry="18" fill={`url(#${id}-dirt)`} />
          <circle cx="58" cy="40" r="9" fill="#8a5424" />
          <circle cx="96" cy="38" r="8" fill="#a16207" />
        </g>
      ) : (
        <ellipse cx="84" cy="50" rx="50" ry="11" fill="#b45309" opacity="0.3" />
      )}
      <path d="M164 42 H228 Q248 42 250 64 V132 H164 Z" fill={`url(#${id}-yellow)`} stroke="#9a5b00" strokeWidth="3.5" />
      <path d="M176 52 H232 Q240 52 240 66 V104 H176 Z" fill={`url(#${id}-glass)`} />
      <Face cx={208} cy={76} s={1.08} />
      <rect x="240" y="108" width="18" height="12" rx="3" fill="#fde68a" stroke="#9a5b00" strokeWidth="2" />
      <rect x="10" y="128" width="242" height="18" rx="5" fill="#1f2430" />
      {[52, 122, 198].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="162" r="26" fill="#171b22" stroke="#0b0d12" strokeWidth="3" />
          <circle cx={cx} cy="162" r="13" fill="#f5c518" />
          <circle cx={cx} cy="162" r="5.5" fill="#374151" />
        </g>
      ))}
      <rect x="240" y="74" width="10" height="16" rx="3" fill="#111827" />
    </g>
  );
}

function DirtPile({ id, x, y, s = 1 }: { id: SceneId; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="78" rx="132" ry="28" fill="#000" opacity="0.16" />
      <path d="M-126 70 C-108 18 -62 -18 -8 -46 C18 -58 48 -42 78 -8 C112 28 128 52 130 72 C86 96 -84 98 -126 70 Z" fill="#7a4518" />
      <path d="M-108 64 C-86 16 -40 -22 4 -40 C40 -28 86 8 112 64 C70 84 -70 86 -108 64 Z" fill={`url(#${id}-mound)`} />
      <path d="M-62 28 C-36 -8 8 -22 42 -4 C18 16 -18 28 -62 28 Z" fill="#d7a05a" opacity="0.8" />
      <ellipse cx="-18" cy="8" rx="34" ry="16" fill="#c9843a" opacity="0.55" />
      <circle cx="-58" cy="42" r="10" fill="#6b3a14" />
      <circle cx="-16" cy="22" r="8" fill="#8a5424" />
      <circle cx="28" cy="36" r="11" fill="#7a4518" />
      <circle cx="64" cy="50" r="8" fill="#5c3010" />
      <circle cx="-34" cy="54" r="7" fill="#a16207" />
      <ellipse cx="8" cy="58" rx="18" ry="8" fill="#c9843a" />
      <ellipse cx="-86" cy="68" rx="14" ry="7" fill="#9aa3ad" />
      <ellipse cx="92" cy="70" rx="12" ry="6" fill="#9aa3ad" />
    </g>
  );
}

function Rocks() {
  return (
    <g fill="#9aa3ad" stroke="#6b7280" strokeWidth="1.5">
      <ellipse cx="168" cy="792" rx="16" ry="9" />
      <ellipse cx="214" cy="812" rx="11" ry="7" />
      <ellipse cx="548" cy="804" rx="14" ry="8" />
      <ellipse cx="590" cy="822" rx="10" ry="6" />
    </g>
  );
}

function Backdrop({ id, play }: { id: SceneId; play?: boolean }) {
  const groundY = play ? 560 : 620;
  return (
    <>
      <Defs id={id} />
      <rect width="720" height="1280" fill={`url(#${id}-sky)`} />
      <rect width="720" height="1280" fill={`url(#${id}-sun)`} />
      <Cloud x={86} y={play ? 118 : 168} s={1.15} />
      <Cloud x={520} y={play ? 96 : 142} s={1} />
      <Cloud x={300} y={play ? 168 : 214} s={0.72} />
      {!play ? <Confetti /> : null}
      <City id={id} y={groundY - 8} />
      <Tree id={id} x={48} y={groundY - 78} s={1.15} />
      <Tree id={id} x={128} y={groundY - 58} s={0.82} />
      <Tree id={id} x={668} y={groundY - 72} s={1.1} />
      <Tree id={id} x={600} y={groundY - 50} s={0.78} />
      <Crane x={468} y={groundY - 248} />
      <Building x={512} y={groundY - 132} />
      <path d={`M0 ${groundY} C120 ${groundY - 36} 240 ${groundY + 18} 360 ${groundY - 8} C500 ${groundY - 40} 620 ${groundY + 10} 720 ${groundY - 16} V1280 H0 Z`} fill={`url(#${id}-ground)`} />
      <ellipse cx="180" cy={groundY + 18} rx="150" ry="28" fill="#d7a45c" opacity="0.55" />
      <ellipse cx="560" cy={groundY + 24} rx="140" ry="26" fill="#c9954a" opacity="0.45" />
      <Barrier x={play ? 292 : 548} y={groundY - 42} />
      <Rocks />
    </>
  );
}

export function ExpoMainScene() {
  return (
    <svg className="yk-expo-scene" viewBox="0 0 720 1280" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Backdrop id="main" />
      <ellipse cx="270" cy="900" rx="190" ry="30" fill="#8a5424" opacity="0.28" />
      <DirtPile id="main" x={292} y={838} s={0.78} />
      <DumpTruck id="main" x={360} y={648} s={1.24} loaded />
      <Cone x={86} y={1008} s={1.15} />
      <Grass x={8} y={1188} />
      <Grass x={620} y={1192} flip />
    </svg>
  );
}

export function ExpoPlayScene({ holding }: { holding?: boolean }) {
  return (
    <svg className="yk-expo-scene" viewBox="0 0 720 1280" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Backdrop id="play" play />
      <DirtPile id="play" x={368} y={668} s={1.28} />
      <DumpTruck id="play" x={404} y={608} s={1.14} loaded={holding} />
      <Cone x={70} y={888} />
      <Cone x={620} y={896} s={0.92} />
      <Grass x={4} y={1196} />
      <Grass x={624} y={1200} flip />
    </svg>
  );
}
