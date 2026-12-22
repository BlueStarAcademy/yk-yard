import sharp from "sharp";
import fs from "node:fs";

fs.mkdirSync("art/plan/debug", { recursive: true });

async function load(name) {
  const { data, info } = await sharp(`art/plan/${name}.jpg`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

function rgb(img, x, y) {
  const i = (y * img.width + x) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2]];
}

async function crop(name, file, left, top, width, height) {
  await sharp(`art/plan/${name}.jpg`).extract({ left, top, width, height }).png().toFile(`art/plan/debug/${file}`);
}

const puzzle = await load("jpg-3");
const farm = await load("jpg-5");
const scoop = await load("jpg-1");

// white-ish dash pixels inside board
const dashes = [];
for (let y = 270; y < 740; y++) {
  for (let x = 10; x < 500; x++) {
    const [r, g, b] = rgb(puzzle, x, y);
    if (r > 210 && g > 215 && b > 220) dashes.push([x, y]);
  }
}
const xs = dashes.map((p) => p[0]);
const ys = dashes.map((p) => p[1]);
console.log("puzzle dashes", dashes.length, "x", Math.min(...xs), Math.max(...xs), "y", Math.min(...ys), Math.max(...ys));

function hist(values) {
  const map = new Map();
  for (const v of values) map.set(v, (map.get(v) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
}
console.log("dash x peaks", hist(xs));
console.log("dash y peaks", hist(ys));

// cream border
let minX = 999, minY = 999, maxX = 0, maxY = 0, n = 0;
for (let y = 260; y < 760; y++) {
  for (let x = 0; x < 544; x++) {
    const [r, g, b] = rgb(puzzle, x, y);
    if (r > 220 && g > 210 && b > 190 && r > b) {
      n++;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
}
console.log("cream border", { n, minX, minY, maxX, maxY });

await crop("jpg-3", "crop-puzzle-board.png", 10, 270, 500, 470);
await crop("jpg-1", "crop-scoop-cast.png", 0, 360, 543, 280);
await crop("jpg-5", "crop-farm-rig.png", 120, 400, 300, 400);
await crop("jpg-5", "crop-farm-road.png", 80, 180, 400, 280);

function sampleRow(img, y, xs) {
  return xs.map((x) => ({ x, y, rgb: rgb(img, x, y) }));
}
console.log("farm mid", sampleRow(farm, 420, [80, 140, 180, 220, 272, 320, 370, 430]));
console.log("farm lower", sampleRow(farm, 620, [160, 200, 240, 272, 310, 360]));
console.log("scoop dirt", sampleRow(scoop, 640, [40, 120, 200, 280, 360, 460]));
console.log("scoop behind exc", sampleRow(scoop, 430, [20, 60, 100, 160, 220]));
