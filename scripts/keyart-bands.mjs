import sharp from "sharp";
import { mkdir } from "fs/promises";

const src = "public/images/play/keyart.png";
const { width, height } = await sharp(src).metadata();
await mkdir("art/world/bands", { recursive: true });

const image = sharp(src);
const raw = await image.raw().toBuffer({ resolveWithObject: true });
const { data, info } = raw;

function px(x, y) {
  const i = (y * info.width + x) * info.channels;
  return [data[i], data[i + 1], data[i + 2]];
}

function rowAvg(y) {
  let r = 0, g = 0, b = 0;
  for (let x = 0; x < width; x += 4) {
    const p = px(x, y);
    r += p[0]; g += p[1]; b += p[2];
  }
  const n = Math.ceil(width / 4);
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
}

console.log(`size ${width}x${height}`);
for (let y = 0; y < height; y += 40) {
  const [r, g, b] = rowAvg(y);
  console.log(String(y).padStart(4), r, g, b);
}

const bands = [
  [0, 220],
  [220, 420],
  [420, 620],
  [620, 820],
  [820, 1020],
  [1020, 1220],
  [1220, 1420],
  [1420, height],
];
for (const [top, bottom] of bands) {
  const h = Math.min(bottom, height) - top;
  await sharp(src).extract({ left: 0, top, width, height: h }).png().toFile(`art/world/bands/y${top}.png`);
}
