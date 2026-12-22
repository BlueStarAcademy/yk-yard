import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const outDir = path.join(process.cwd(), "public", "images", "play");

function eyes(cx, cy, scale = 1) {
  const r = 11 * scale;
  return `
    <ellipse cx="${cx - 16 * scale}" cy="${cy}" rx="${r}" ry="${r * 1.15}" fill="#fff"/>
    <ellipse cx="${cx + 16 * scale}" cy="${cy}" rx="${r}" ry="${r * 1.15}" fill="#fff"/>
    <circle cx="${cx - 14 * scale}" cy="${cy + 2}" r="${5.2 * scale}" fill="#1d4ed8"/>
    <circle cx="${cx + 18 * scale}" cy="${cy + 2}" r="${5.2 * scale}" fill="#1d4ed8"/>
    <circle cx="${cx - 12 * scale}" cy="${cy}" r="${1.8 * scale}" fill="#fff"/>
    <circle cx="${cx + 20 * scale}" cy="${cy}" r="${1.8 * scale}" fill="#fff"/>
  `;
}

function machineSvg(kind) {
  const bodies = {
    yanmar: `
      <ellipse cx="128" cy="214" rx="86" ry="16" fill="#000" opacity=".18"/>
      <rect x="42" y="168" width="150" height="36" rx="16" fill="#1f2937"/>
      <rect x="52" y="176" width="18" height="20" rx="6" fill="#4b5563"/>
      <rect x="86" y="176" width="18" height="20" rx="6" fill="#4b5563"/>
      <rect x="120" y="176" width="18" height="20" rx="6" fill="#4b5563"/>
      <rect x="154" y="176" width="18" height="20" rx="6" fill="#4b5563"/>
      <path d="M58 118 h92 a18 18 0 0 1 18 18 v34 H52 v-28 a24 24 0 0 1 6-24z" fill="#e10600"/>
      <path d="M78 78 h62 a16 16 0 0 1 16 16 v42 H70 V96 a18 18 0 0 1 8-18z" fill="#c8102e"/>
      <rect x="86" y="90" width="62" height="40" rx="12" fill="#9ad7f2"/>
      ${eyes(117, 110, 0.92)}
      <path d="M148 92 h18 l46 28 v18 h-22 l-42-26z" fill="#f5c518"/>
      <path d="M206 132 h28 l10 28 h-34z" fill="#374151"/>
      <rect x="58" y="148" width="36" height="16" rx="6" fill="#f5c518"/>
    `,
    johndeere: `
      <ellipse cx="128" cy="214" rx="86" ry="16" fill="#000" opacity=".18"/>
      <circle cx="78" cy="176" r="34" fill="#1f2937"/>
      <circle cx="78" cy="176" r="16" fill="#f5c518"/>
      <circle cx="176" cy="184" r="24" fill="#1f2937"/>
      <circle cx="176" cy="184" r="11" fill="#f5c518"/>
      <path d="M70 108 h96 a20 20 0 0 1 20 20 v36 H58 v-28 a28 28 0 0 1 12-28z" fill="#15803d"/>
      <rect x="96" y="72" width="70" height="52" rx="16" fill="#166534"/>
      <rect x="106" y="82" width="50" height="32" rx="10" fill="#9ad7f2"/>
      ${eyes(131, 98, 0.86)}
      <rect x="58" y="128" width="28" height="18" rx="6" fill="#f5c518"/>
    `,
    manitou: `
      <ellipse cx="128" cy="214" rx="86" ry="16" fill="#000" opacity=".18"/>
      <circle cx="78" cy="184" r="22" fill="#1f2937"/>
      <circle cx="168" cy="184" r="22" fill="#1f2937"/>
      <circle cx="78" cy="184" r="9" fill="#f5c518"/>
      <circle cx="168" cy="184" r="9" fill="#f5c518"/>
      <rect x="48" y="128" width="120" height="42" rx="14" fill="#dc2626"/>
      <rect x="92" y="86" width="62" height="50" rx="14" fill="#b91c1c"/>
      <rect x="102" y="96" width="42" height="30" rx="8" fill="#9ad7f2"/>
      ${eyes(123, 111, 0.8)}
      <path d="M150 108 h58 v12 h-40 v46 h-16z" fill="#374151"/>
      <rect x="196" y="150" width="28" height="8" rx="2" fill="#111827"/>
    `,
    wirtgen: `
      <ellipse cx="128" cy="214" rx="90" ry="16" fill="#000" opacity=".18"/>
      <rect x="36" y="164" width="168" height="32" rx="12" fill="#1f2937"/>
      <rect x="48" y="112" width="120" height="52" rx="14" fill="#f8fafc"/>
      <rect x="150" y="124" width="46" height="36" rx="10" fill="#f97316"/>
      <rect x="78" y="78" width="64" height="46" rx="14" fill="#e5e7eb"/>
      <rect x="88" y="88" width="44" height="28" rx="8" fill="#9ad7f2"/>
      ${eyes(110, 102, 0.78)}
      <path d="M168 96 h52 l-8 28 h-36z" fill="#fb923c"/>
    `,
    voegle: `
      <ellipse cx="128" cy="214" rx="86" ry="16" fill="#000" opacity=".18"/>
      <rect x="40" y="168" width="150" height="30" rx="12" fill="#1f2937"/>
      <rect x="46" y="118" width="130" height="50" rx="14" fill="#0f766e"/>
      <rect x="168" y="132" width="40" height="28" rx="8" fill="#115e59"/>
      <rect x="78" y="80" width="66" height="48" rx="14" fill="#0d9488"/>
      <rect x="88" y="90" width="46" height="28" rx="8" fill="#9ad7f2"/>
      ${eyes(111, 104, 0.8)}
      <rect x="52" y="108" width="34" height="16" rx="6" fill="#f5c518"/>
    `,
    gehl: `
      <ellipse cx="128" cy="214" rx="80" ry="16" fill="#000" opacity=".18"/>
      <circle cx="84" cy="182" r="22" fill="#1f2937"/>
      <circle cx="164" cy="182" r="22" fill="#1f2937"/>
      <rect x="58" y="120" width="120" height="48" rx="16" fill="#eab308"/>
      <rect x="86" y="78" width="70" height="52" rx="16" fill="#ca8a04"/>
      <rect x="96" y="88" width="50" height="32" rx="10" fill="#9ad7f2"/>
      ${eyes(121, 104, 0.86)}
      <path d="M168 138 h40 l8 22 h-28z" fill="#374151"/>
    `,
    hamm: `
      <ellipse cx="128" cy="214" rx="86" ry="16" fill="#000" opacity=".18"/>
      <ellipse cx="86" cy="176" rx="34" ry="28" fill="#9a3412"/>
      <ellipse cx="86" cy="176" rx="22" ry="18" fill="#fdba74"/>
      <circle cx="168" cy="184" r="22" fill="#1f2937"/>
      <rect x="96" y="124" width="86" height="40" rx="14" fill="#ea580c"/>
      <rect x="108" y="82" width="64" height="50" rx="14" fill="#c2410c"/>
      <rect x="118" y="92" width="44" height="30" rx="8" fill="#9ad7f2"/>
      ${eyes(140, 107, 0.8)}
    `,
    kleemann: `
      <ellipse cx="128" cy="214" rx="90" ry="16" fill="#000" opacity=".18"/>
      <rect x="38" y="166" width="164" height="30" rx="12" fill="#1f2937"/>
      <rect x="48" y="112" width="118" height="54" rx="14" fill="#1d4ed8"/>
      <rect x="156" y="96" width="52" height="64" rx="10" fill="#1e40af"/>
      <rect x="78" y="76" width="64" height="48" rx="14" fill="#1e3a8a"/>
      <rect x="88" y="86" width="44" height="28" rx="8" fill="#9ad7f2"/>
      ${eyes(110, 100, 0.78)}
      <path d="M168 88 h50 l-6 36 h-30z" fill="#60a5fa"/>
    `,
    truck: `
      <ellipse cx="128" cy="214" rx="90" ry="16" fill="#000" opacity=".18"/>
      <circle cx="78" cy="186" r="18" fill="#1f2937"/>
      <circle cx="176" cy="186" r="18" fill="#1f2937"/>
      <rect x="46" y="108" width="92" height="58" rx="10" fill="#f5c518"/>
      <rect x="136" y="124" width="62" height="46" rx="12" fill="#f8fafc"/>
      <rect x="146" y="132" width="40" height="24" rx="8" fill="#9ad7f2"/>
      ${eyes(166, 144, 0.7)}
    `,
    van: `
      <ellipse cx="128" cy="210" rx="88" ry="14" fill="#000" opacity=".18"/>
      <circle cx="78" cy="180" r="16" fill="#1f2937"/>
      <circle cx="176" cy="180" r="16" fill="#1f2937"/>
      <rect x="40" y="112" width="168" height="56" rx="16" fill="#f8fafc"/>
      <rect x="48" y="120" width="70" height="28" rx="8" fill="#1d4ed8"/>
      <rect x="128" y="122" width="64" height="28" rx="8" fill="#9ad7f2"/>
      ${eyes(160, 136, 0.68)}
      <rect x="54" y="128" width="36" height="8" rx="3" fill="#fff"/>
    `,
  };

  return `<?xml version="1.0"?>
  <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    ${bodies[kind]}
  </svg>`;
}

function sceneSvg(kind) {
  if (kind === "yard") {
    return `<?xml version="1.0"?>
    <svg xmlns="http://www.w3.org/2000/svg" width="900" height="1400" viewBox="0 0 900 1400">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4ebaf5"/>
          <stop offset="1" stop-color="#b9e7fb"/>
        </linearGradient>
      </defs>
      <rect width="900" height="1400" fill="url(#sky)"/>
      <ellipse cx="180" cy="120" rx="90" ry="36" fill="#fff" opacity=".9"/>
      <ellipse cx="700" cy="90" rx="110" ry="40" fill="#fff" opacity=".85"/>
      <rect y="250" width="900" height="1150" fill="#8fd16a"/>
      <ellipse cx="450" cy="760" rx="340" ry="420" fill="#e2b56a"/>
      <ellipse cx="450" cy="760" rx="300" ry="380" fill="#efc984"/>
      <rect x="40" y="980" width="180" height="280" rx="40" fill="#79c45c" opacity=".55"/>
      <rect x="700" y="300" width="160" height="260" rx="40" fill="#79c45c" opacity=".45"/>
    </svg>`;
  }
  if (kind === "scoop") {
    return `<?xml version="1.0"?>
    <svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960">
      <rect width="720" height="960" fill="#7ec8f5"/>
      <ellipse cx="160" cy="90" rx="80" ry="30" fill="#fff"/>
      <rect y="280" width="720" height="680" fill="#8fd16a"/>
      <ellipse cx="360" cy="640" rx="280" ry="180" fill="#d7a15a"/>
      <ellipse cx="210" cy="700" rx="90" ry="36" fill="#b5813f"/>
    </svg>`;
  }
  if (kind === "puzzle") {
    return `<?xml version="1.0"?>
    <svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960">
      <rect width="720" height="960" fill="#7ec8f5"/>
      <rect y="220" width="720" height="740" fill="#93d36f"/>
      <rect x="70" y="250" width="520" height="520" rx="28" fill="#d9b06a"/>
      <rect x="590" y="430" width="90" height="120" rx="16" fill="#94a3b8"/>
    </svg>`;
  }
  if (kind === "farm") {
    return `<?xml version="1.0"?>
    <svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960">
      <rect width="720" height="960" fill="#79c7f2"/>
      <ellipse cx="140" cy="80" rx="70" ry="26" fill="#fff"/>
      <path d="M0 280 H720 V960 H0 Z" fill="#8dcc62"/>
      <path d="M250 280 L170 960 H550 L470 280 Z" fill="#c4a36a"/>
      <path d="M330 280 L300 960" stroke="#efe2b8" stroke-width="8"/>
      <path d="M390 280 L420 960" stroke="#efe2b8" stroke-width="8"/>
    </svg>`;
  }
  return `<?xml version="1.0"?>
  <svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 720 720">
    <rect width="720" height="720" fill="#86c96a"/>
    <path d="M40 120 H520 V240 H200 V420 H560 V540 H80 V640" fill="none" stroke="#c4a36a" stroke-width="78" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

async function writePng(name, svg, width, height) {
  const file = path.join(outDir, name);
  await sharp(Buffer.from(svg)).resize(width, height).png().toFile(file);
}

await mkdir(outDir, { recursive: true });
const machines = ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann", "truck", "van"];
for (const kind of machines) {
  await writePng(`${kind}.png`, machineSvg(kind), 512, 512);
}
await writePng("yard.png", sceneSvg("yard"), 900, 1400);
await writePng("scoop.png", sceneSvg("scoop"), 720, 960);
await writePng("puzzle.png", sceneSvg("puzzle"), 720, 960);
await writePng("farm.png", sceneSvg("farm"), 720, 960);
await writePng("defense.png", sceneSvg("defense"), 720, 720);
await writeFile(path.join(outDir, "README.txt"), "YK PLAY 2D sprites\n");
console.log("play art ready");
