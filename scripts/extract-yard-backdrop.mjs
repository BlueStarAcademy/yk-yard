/**
 * Pull the painted skyline and site props from play-bg into live yard maps.
 * Does not copy art/world failure composites.
 */
import sharp from "sharp";
import { copyFile, mkdir } from "fs/promises";

const SRC = "public/images/play/expo/play-bg.jpg";
const OUT = "public/images/yard";
const DEBUG = "art/yard-coc-upgrade/debug";
const BACKUP = "art/yard-coc-upgrade/sprites";

await mkdir(OUT, { recursive: true });
await mkdir(DEBUG, { recursive: true });
await mkdir(BACKUP, { recursive: true });

await copyFile(`${OUT}/horizon-trees.png`, `${BACKUP}/horizon-trees-prev.png`).catch(() => {});

await sharp(SRC)
  .extract({ left: 0, top: 0, width: 1086, height: 628 })
  .png()
  .toFile(`${OUT}/horizon-trees.png`);

await sharp(SRC)
  .extract({ left: 620, top: 300, width: 466, height: 328 })
  .png()
  .toFile(`${OUT}/horizon-site.png`);

function dist2(a, b) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return dr * dr + dg * dg + db * db;
}

function keyDirt(data, width, height) {
  const corners = [
    [2, 2],
    [width - 3, 2],
    [2, height - 3],
    [width - 3, height - 3],
    [Math.floor(width / 2), height - 3],
  ].map(([x, y]) => {
    const i = (y * width + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  });
  const seen = new Uint8Array(width * height);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const idx = y * width + x;
    if (seen[idx]) return;
    seen[idx] = 1;
    stack.push(idx);
  };
  for (let x = 0; x < width; x += 1) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    push(0, y);
    push(width - 1, y);
  }
  while (stack.length) {
    const idx = stack.pop();
    const i = idx * 4;
    const px = [data[i], data[i + 1], data[i + 2]];
    const nearCorner = corners.some((c) => dist2(px, c) < 2800);
    const dirt =
      px[0] > 150 &&
      px[1] > 105 &&
      px[2] < 150 &&
      px[0] > px[2] + 35 &&
      px[1] > px[2] + 18 &&
      Math.abs(px[0] - px[1]) < 90;
    if (!nearCorner && !dirt) continue;
    data[i + 3] = 0;
    const x = idx % width;
    const y = (idx / width) | 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
}

async function extractSprite(name, box) {
  const { data, info } = await sharp(SRC)
    .extract(box)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  keyDirt(data, info.width, info.height);
  let minX = info.width;
  let minY = info.height;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (data[(y * info.width + x) * 4 + 3] < 16) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  const pad = 2;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(info.width - 1, maxX + pad);
  maxY = Math.min(info.height - 1, maxY + pad);
  const keyed = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 })
    .png()
    .toBuffer();
  await sharp(keyed).toFile(`${OUT}/${name}.png`);
  await sharp(keyed).toFile(`${BACKUP}/${name}.png`);
  const meta = await sharp(keyed).metadata();
  const magenta = await sharp({
    create: {
      width: meta.width,
      height: meta.height,
      channels: 4,
      background: { r: 255, g: 0, b: 255, alpha: 1 },
    },
  })
    .composite([{ input: keyed }])
    .png()
    .toFile(`${DEBUG}/preview-${name}.png`);
  console.log(name, meta.width + "x" + meta.height, magenta);
}

await extractSprite("cone-paint", { left: 18, top: 1068, width: 128, height: 128 });
await extractSprite("cone-paint-b", { left: 948, top: 1072, width: 128, height: 128 });
await extractSprite("rock-paint", { left: 500, top: 1048, width: 150, height: 78 });

const hz = await sharp(`${OUT}/horizon-trees.png`).metadata();
console.log("horizon", hz.width + "x" + hz.height);
