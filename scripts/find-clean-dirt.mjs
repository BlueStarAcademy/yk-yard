import sharp from "sharp";
import { mkdir } from "fs/promises";

const src = "public/images/play/keyart.png";
const { data, info } = await sharp(src).raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;

function px(x, y) {
  const i = (y * width + x) * channels;
  return [data[i], data[i + 1], data[i + 2]];
}

function isDirt(r, g, b) {
  return r > 175 && g > 140 && g < 210 && b > 80 && b < 165 && r > g && g > b && r - b > 40 && r - g < 55;
}

await mkdir("art/world/crops", { recursive: true });

const crops = [
  ["sky-left", 0, 0, 200, 170],
  ["sky-right", 740, 0, 201, 170],
  ["sky-mid-left", 0, 300, 160, 140],
  ["sky-mid-right", 780, 340, 161, 120],
  ["horizon-gap-l", 0, 430, 120, 160],
  ["horizon-gap-m", 430, 430, 80, 120],
  ["pad-gap-a", 250, 640, 70, 50],
  ["pad-gap-b", 430, 700, 60, 40],
  ["pad-gap-c", 620, 760, 70, 40],
  ["grass-bl", 0, 860, 180, 140],
  ["grass-br", 760, 860, 181, 140],
  ["cone-area", 0, 820, 160, 160],
  ["barrier-area", 780, 820, 161, 160],
  ["bottom-grass", 0, 1540, 200, 132],
  ["bottom-grass-r", 741, 1540, 200, 132],
];

for (const [name, left, top, w, h] of crops) {
  await sharp(src).extract({ left, top, width: w, height: h }).png().toFile(`art/world/crops/${name}.png`);
}

let dirt = 0;
const dirtRows = [];
for (let y = 560; y < 980; y += 2) {
  let count = 0;
  for (let x = 0; x < width; x += 2) {
    const [r, g, b] = px(x, y);
    if (isDirt(r, g, b)) count++;
  }
  dirtRows.push(`${y}:${count}`);
  dirt += count;
}
console.log("dirt samples", dirt);
console.log(dirtRows.join(" "));
