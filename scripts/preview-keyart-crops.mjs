import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const src = "public/images/play/keyart.png";
const outDir = "art/extracted";
const crops = {
  yanmar: { left: 8, top: 468, width: 286, height: 236 },
  johndeere: { left: 248, top: 488, width: 252, height: 220 },
  manitou: { left: 488, top: 468, width: 236, height: 240 },
  wirtgen: { left: 688, top: 508, width: 250, height: 220 },
  voegle: { left: 4, top: 718, width: 286, height: 214 },
  gehl: { left: 268, top: 708, width: 236, height: 230 },
  hamm: { left: 492, top: 718, width: 236, height: 214 },
  kleemann: { left: 688, top: 718, width: 250, height: 214 },
};

await mkdir(outDir, { recursive: true });
for (const [name, box] of Object.entries(crops)) {
  const lines = [];
  for (let x = 0; x < box.width; x += 20) {
    lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${box.height}" stroke="#ff00aa" stroke-width="1" opacity="0.55"/>`);
    lines.push(`<text x="${x + 1}" y="10" font-size="9" fill="#ff00aa">${x}</text>`);
  }
  for (let y = 0; y < box.height; y += 20) {
    lines.push(`<line x1="0" y1="${y}" x2="${box.width}" y2="${y}" stroke="#0044ff" stroke-width="1" opacity="0.45"/>`);
    lines.push(`<text x="1" y="${y + 10}" font-size="9" fill="#0033aa">${y}</text>`);
  }
  const svg = Buffer.from(
    `<svg width="${box.width}" height="${box.height}" xmlns="http://www.w3.org/2000/svg">${lines.join("")}</svg>`,
  );
  await sharp(src)
    .extract(box)
    .composite([{ input: svg }])
    .png()
    .toFile(path.join(outDir, `${name}-grid.png`));
}
console.log("crops");
