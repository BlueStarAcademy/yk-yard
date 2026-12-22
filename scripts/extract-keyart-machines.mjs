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

function dist(a, b) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

async function cutout(name, box) {
  const { data, info } = await sharp(src).extract(box).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const seen = new Uint8Array(width * height);
  const queue = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * width + x;
    if (seen[i]) return;
    seen[i] = 1;
    queue.push(i);
  };
  for (let x = 0; x < width; x++) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    push(0, y);
    push(width - 1, y);
  }
  const px = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  while (queue.length) {
    const i = queue.pop();
    const x = i % width;
    const y = (i / width) | 0;
    const here = px(i);
    data[i * 4 + 3] = 0;
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const ni = ny * width + nx;
      if (seen[ni]) continue;
      if (dist(here, px(ni)) <= 16) {
        seen[ni] = 1;
        queue.push(ni);
      }
    }
  }
  const cut = await sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer();
  await sharp(cut).toFile(path.join(outDir, `${name}.png`));
  await sharp({
    create: { width, height, channels: 4, background: { r: 255, g: 0, b: 255, alpha: 1 } },
  })
    .composite([{ input: cut }])
    .png()
    .toFile(path.join(outDir, `${name}-preview.png`));
}

await mkdir(outDir, { recursive: true });
for (const [name, box] of Object.entries(crops)) {
  await cutout(name, box);
  console.log("cut", name);
}
