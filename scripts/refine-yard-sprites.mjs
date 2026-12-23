import sharp from "sharp";
import { mkdir } from "fs/promises";

const SRC = "public/images/play/expo/play-bg.jpg";
const OUT = "public/images/yard";
const DEBUG = "art/yard-coc-upgrade/debug";

await mkdir(OUT, { recursive: true });
await mkdir(DEBUG, { recursive: true });

function isSky(r, g, b) {
  if (b > 200 && g > 165 && r < 175 && b > r + 55 && b >= g - 6) return true;
  if (b > 230 && g > 210 && r > 190) return true;
  return false;
}

function isFoliage(r, g, b) {
  return g > r + 16 && g > b + 6 && g > 80;
}

function isTrunk(r, g, b) {
  return r > 60 && r > g + 4 && g >= b - 8 && r < 200 && b < 140 && g < 160;
}

function dilateAlpha(data, width, height) {
  const next = Buffer.from(data);
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = (y * width + x) * 4;
      if (data[i + 3] >= 20) continue;
      let hit = -1;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const ni = ((y + dy) * width + (x + dx)) * 4;
        if (data[ni + 3] >= 20) {
          hit = ni;
          break;
        }
      }
      if (hit < 0) continue;
      next[i] = data[hit];
      next[i + 1] = data[hit + 1];
      next[i + 2] = data[hit + 2];
      next[i + 3] = 180;
    }
  }
  next.copy(data);
}

async function loadExtract(extract) {
  return sharp(SRC).extract(extract).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

function keySky(data, width, height) {
  const seen = new Uint8Array(width * height);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (seen[p]) return;
    const i = p * 4;
    if (!isSky(data[i], data[i + 1], data[i + 2])) return;
    seen[p] = 1;
    stack.push(p);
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
    const p = stack.pop();
    data[p * 4 + 3] = 0;
    const x = p % width;
    const y = (p / width) | 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  for (let p = 0; p < width * height; p += 1) {
    const i = p * 4;
    if (data[i + 3] && isSky(data[i], data[i + 1], data[i + 2])) data[i + 3] = 0;
  }
}

function keepTreePixels(data, width, height) {
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (data[i + 3] === 0) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (!(isFoliage(r, g, b) || isTrunk(r, g, b))) data[i + 3] = 0;
    }
  }
}

function keepLargest(data, width, height) {
  const seen = new Uint8Array(width * height);
  let best = [];
  for (let start = 0; start < width * height; start += 1) {
    if (seen[start] || data[start * 4 + 3] < 20) continue;
    const stack = [start];
    const cells = [];
    seen[start] = 1;
    while (stack.length) {
      const p = stack.pop();
      cells.push(p);
      const x = p % width;
      const y = (p / width) | 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const np = ny * width + nx;
        if (seen[np] || data[np * 4 + 3] < 20) continue;
        seen[np] = 1;
        stack.push(np);
      }
    }
    if (cells.length > best.length) best = cells;
  }
  const keep = new Uint8Array(width * height);
  for (const p of best) keep[p] = 1;
  for (let p = 0; p < width * height; p += 1) {
    if (!keep[p]) data[p * 4 + 3] = 0;
  }
}

async function writeTrimmed(data, width, height, file) {
  await sharp(data, { raw: { width, height, channels: 4 } }).trim({ threshold: 12 }).png().toFile(file);
  const meta = await sharp(file).metadata();
  console.log("wrote", file, `${meta.width}x${meta.height}`);
}

async function preview(file) {
  const meta = await sharp(file).metadata();
  const out = `${DEBUG}/preview-${file.split("/").pop()}`;
  await sharp({
    create: {
      width: meta.width,
      height: meta.height,
      channels: 4,
      background: { r: 255, g: 0, b: 255, alpha: 1 },
    },
  })
    .composite([{ input: file }])
    .png()
    .toFile(out);
}

async function extractTree(extract, file) {
  const { data, info } = await loadExtract(extract);
  keySky(data, info.width, info.height);
  keepTreePixels(data, info.width, info.height);
  keepLargest(data, info.width, info.height);
  const cut = Math.floor(info.height * 0.86);
  for (let y = cut; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const i = (y * info.width + x) * 4;
      if (data[i + 3] < 20) continue;
      if (!isTrunk(data[i], data[i + 1], data[i + 2])) data[i + 3] = 0;
    }
  }
  await writeTrimmed(data, info.width, info.height, file);
  await preview(file);
}

async function extractCloud(extract, file) {
  const { data, info } = await loadExtract(extract);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const white = r > 232 && g > 232 && b > 232;
    const soft = r > 200 && g > 214 && b > 224 && r + g + b > 660;
    data[i + 3] = white ? 255 : soft ? 150 : 0;
  }
  await writeTrimmed(data, info.width, info.height, file);
  await preview(file);
}

await extractTree({ left: 0, top: 500, width: 158, height: 195 }, `${OUT}/tree-a.png`);
await extractTree({ left: 958, top: 600, width: 128, height: 168 }, `${OUT}/tree-b.png`);
await extractCloud({ left: 70, top: 48, width: 240, height: 130 }, `${OUT}/cloud-a.png`);
await extractCloud({ left: 742, top: 36, width: 270, height: 140 }, `${OUT}/cloud-b.png`);

await sharp(SRC).extract({ left: 0, top: 0, width: 1086, height: 608 }).png().toFile(`${OUT}/horizon-trees.png`);
await sharp(SRC).extract({ left: 700, top: 390, width: 386, height: 218 }).png().toFile(`${OUT}/horizon-site.png`);
console.log("wrote horizon plates");

function hash(x, y, seed) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
const SIZE = 1024;
function paintPad(kind) {
  const buf = Buffer.alloc(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const n = hash(x >> 2, y >> 2, kind === "pave" ? 19 : 7);
      const grain = hash(x, y, 3);
      const crack =
        Math.abs(Math.sin(x * 0.031 + y * 0.017)) < 0.012 || Math.abs(Math.sin(x * 0.011 - y * 0.027)) < 0.01;
      let r;
      let g;
      let b;
      if (kind === "pave") {
        r = lerp(168, 206, n * 0.6 + grain * 0.4);
        g = lerp(156, 194, n * 0.6 + grain * 0.4);
        b = lerp(132, 168, n * 0.6 + grain * 0.4);
      } else {
        r = lerp(176, 214, n * 0.55 + grain * 0.45);
        g = lerp(170, 208, n * 0.55 + grain * 0.45);
        b = lerp(156, 192, n * 0.55 + grain * 0.45);
      }
      if (crack) {
        r -= 28;
        g -= 26;
        b -= 22;
      }
      const i = (y * SIZE + x) * 4;
      buf[i] = r;
      buf[i + 1] = g;
      buf[i + 2] = b;
      buf[i + 3] = 255;
    }
  }
  return buf;
}
await sharp(paintPad("concrete"), { raw: { width: SIZE, height: SIZE, channels: 4 } })
  .png()
  .toFile(`${OUT}/terrain-concrete.png`);
await sharp(paintPad("pave"), { raw: { width: SIZE, height: SIZE, channels: 4 } }).png().toFile(`${OUT}/terrain-pave.png`);
console.log("wrote terrain pads");
