import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const src = "public/images/play/keyart.png";
await mkdir("art/regions", { recursive: true });

const regions = {
  sky: { left: 0, top: 0, width: 220, height: 180 },
  skyRight: { left: 720, top: 0, width: 221, height: 180 },
  cityBand: { left: 0, top: 430, width: 941, height: 120 },
  leftEdge: { left: 0, top: 520, width: 90, height: 520 },
  rightEdge: { left: 860, top: 520, width: 81, height: 520 },
  dirtGap: { left: 430, top: 680, width: 80, height: 50 },
  grassBottom: { left: 0, top: 980, width: 180, height: 90 },
  cone: { left: 40, top: 1000, width: 140, height: 140 },
  barrier: { left: 760, top: 1000, width: 170, height: 140 },
  bushes: { left: 0, top: 1500, width: 220, height: 172 },
};

for (const [name, box] of Object.entries(regions)) {
  await sharp(src).extract(box).png().toFile(`art/regions/${name}.png`);
}

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const pts = [
  [20, 560],
  [20, 640],
  [20, 760],
  [20, 900],
  [470, 640],
  [470, 760],
  [470, 900],
  [900, 640],
  [900, 900],
  [120, 1040],
  [470, 1040],
  [30, 1520],
];
for (const [x, y] of pts) {
  const i = (y * info.width + x) * 4;
  console.log(x, y, data[i], data[i + 1], data[i + 2]);
}
