import sharp from "sharp";
import { mkdir } from "node:fs/promises";

await mkdir("art/extracted/zones", { recursive: true });

const zones = [
  ["yanmar", 0, 90, 50, 90],
  ["yanmar", 150, 140, 90, 80],
  ["yanmar", 150, 210, 110, 55],
  ["johndeere", 0, 0, 50, 70],
  ["johndeere", 40, 160, 220, 54],
  ["manitou", 0, 90, 55, 90],
  ["manitou", 40, 180, 160, 63],
  ["wirtgen", 0, 70, 60, 90],
  ["wirtgen", 40, 180, 200, 47],
  ["kleemann", 140, 130, 106, 74],
  ["kleemann", 60, 160, 140, 44],
  ["hamm", 20, 190, 190, 42],
  ["voegle", 20, 175, 200, 40],
  ["gehl", 10, 185, 180, 42],
];

for (const [name, left, top, width, height] of zones) {
  const meta = await sharp(`art/extracted/${name}-clean.png`).metadata();
  const w = Math.min(width, meta.width - left);
  const h = Math.min(height, meta.height - top);
  await sharp({
    create: { width: w, height: h, channels: 4, background: { r: 255, g: 0, b: 255, alpha: 1 } },
  })
    .composite([{ input: await sharp(`art/extracted/${name}-clean.png`).extract({ left, top, width: w, height: h }).png().toBuffer() }])
    .resize(w * 3, h * 3, { kernel: "nearest" })
    .png()
    .toFile(`art/extracted/zones/${name}-${left}-${top}.png`);
}
console.log("ok");
