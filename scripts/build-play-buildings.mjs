import path from "node:path";
import sharp from "sharp";

const buildings = {
  office: ["#f8fafc", "#1d4ed8"],
  warehouse: ["#fde68a", "#b45309"],
  workshop: ["#fecaca", "#b91c1c"],
  hangar: ["#dbeafe", "#1e3a8a"],
};

for (const [id, [wall, roof]] of Object.entries(buildings)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <ellipse cx="128" cy="214" rx="78" ry="14" fill="#000" opacity=".16"/>
    <rect x="48" y="100" width="160" height="96" rx="16" fill="${wall}" stroke="#1f2937" stroke-width="6"/>
    <path d="M36 108 L128 46 L220 108 Z" fill="${roof}" stroke="#1f2937" stroke-width="6"/>
    <rect x="108" y="142" width="40" height="54" rx="8" fill="#1f2937"/>
    <circle cx="84" cy="136" r="12" fill="#9ad7f2"/>
    <circle cx="172" cy="136" r="12" fill="#9ad7f2"/>
  </svg>`;
  await sharp(Buffer.from(svg)).png().toFile(path.join("public", "images", "play", `${id}.png`));
}
console.log("buildings ready");
