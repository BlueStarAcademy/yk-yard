import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const src = "public/images/play/keyart.png";
const outDir = "art/extracted";

const machines = {
  yanmar: {
    crop: { left: 0, top: 450, width: 280, height: 280 },
    kill: [[248, 155, 280, 280]],
  },
  johndeere: {
    crop: { left: 230, top: 470, width: 280, height: 250 },
    kill: [
      [0, 95, 30, 250],
      [250, 100, 280, 250],
    ],
  },
  manitou: {
    crop: { left: 455, top: 450, width: 290, height: 280 },
    kill: [
      [0, 80, 20, 280],
      [228, 48, 290, 188],
      [250, 200, 290, 280],
    ],
  },
  wirtgen: {
    crop: { left: 688, top: 488, width: 253, height: 252 },
    kill: [[0, 78, 28, 148]],
  },
  voegle: {
    crop: { left: 0, top: 700, width: 290, height: 250 },
    kill: [
      [0, 0, 290, 30],
      [252, 145, 290, 250],
    ],
  },
  gehl: {
    crop: { left: 250, top: 690, width: 260, height: 260 },
    kill: [
      [0, 145, 18, 260],
      [232, 130, 260, 260],
    ],
  },
  hamm: {
    crop: { left: 470, top: 700, width: 260, height: 250 },
    kill: [[218, 36, 260, 250]],
  },
  kleemann: {
    crop: { left: 690, top: 700, width: 251, height: 250 },
    kill: [[0, 0, 251, 28]],
    soilRight: 168,
  },
};

function lum(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function isSky(r, g, b) {
  const deep = b > 180 && b > r + 24 && g > 120 && r < 170;
  const pale = r > 175 && g > 210 && b > 220 && b >= g - 8 && g > r + 6 && r < 236;
  return deep || pale;
}

function isCloud(r, g, b) {
  return r > 228 && g > 232 && b > 228 && Math.max(r, g, b) - Math.min(r, g, b) < 26;
}

function isGrass(r, g, b) {
  return r >= 96 && g > 110 && g > r + 18 && g > b + 16 && b < 130;
}

function isDirt(r, g, b) {
  const mid = r > 205 && g > 160 && g < 236 && b > 100 && b < 190 && r > b + 30 && r >= g - 10;
  const light = r > 228 && g > 190 && b > 125 && b < 200 && r >= g - 4 && g > b + 10;
  return mid || light;
}

function isRock(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min < 28 && r > 95 && r < 175 && g > 85 && b > 70 && b < 150;
}

function isSoil(r, g, b) {
  return r > 70 && r < 180 && g > 45 && g < 140 && b < 110 && r > g + 6 && g >= b - 6 && r - b > 22;
}

function isBackdrop(r, g, b) {
  if (lum(r, g, b) < 42) return false;
  return isSky(r, g, b) || isGrass(r, g, b) || isDirt(r, g, b) || isRock(r, g, b);
}

function floodFromBorder(data, width, height, passable) {
  const seen = new Uint8Array(width * height);
  const queue = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * width + x;
    if (seen[i]) return;
    const p = i * 4;
    if (!passable(data[p], data[p + 1], data[p + 2], data[p + 3], x, y)) return;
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
  while (queue.length) {
    const i = queue.pop();
    const x = i % width;
    const y = (i / width) | 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  return seen;
}

function keepLargest(data, width, height) {
  const seen = new Uint8Array(width * height);
  let best = [];
  for (let start = 0; start < width * height; start++) {
    if (seen[start] || data[start * 4 + 3] === 0) continue;
    const stack = [start];
    const cells = [];
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop();
      cells.push(i);
      const x = i % width;
      const y = (i / width) | 0;
      for (const [nx, ny] of [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ]) {
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const ni = ny * width + nx;
        if (seen[ni] || data[ni * 4 + 3] === 0) continue;
        seen[ni] = 1;
        stack.push(ni);
      }
    }
    if (cells.length > best.length) best = cells;
  }
  const keep = new Uint8Array(width * height);
  for (const i of best) keep[i] = 1;
  for (let i = 0; i < width * height; i++) {
    if (!keep[i]) data[i * 4 + 3] = 0;
  }
}

function fillHoles(original, data, width, height) {
  const exterior = floodFromBorder(data, width, height, (_r, _g, _b, a) => a === 0);
  for (let i = 0; i < width * height; i++) {
    if (data[i * 4 + 3] !== 0 || exterior[i]) continue;
    const r = original[i * 4];
    const g = original[i * 4 + 1];
    const b = original[i * 4 + 2];
    if (isBackdrop(r, g, b) || isSoil(r, g, b)) continue;
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
}

function eatClouds(data, width, height) {
  const queue = [];
  const seen = new Uint8Array(width * height);
  const offer = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * width + x;
    if (seen[i] || data[i * 4 + 3] === 0) return;
    if (!isCloud(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])) return;
    seen[i] = 1;
    queue.push(i);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] !== 0) continue;
      offer(x + 1, y);
      offer(x - 1, y);
      offer(x, y + 1);
      offer(x, y - 1);
    }
  }
  while (queue.length) {
    const i = queue.pop();
    data[i * 4 + 3] = 0;
    const x = i % width;
    const y = (i / width) | 0;
    offer(x + 1, y);
    offer(x - 1, y);
    offer(x, y + 1);
    offer(x, y - 1);
  }
}

function applyKill(data, width, height, boxes) {
  for (const [x0, y0, x1, y1] of boxes) {
    for (let y = Math.max(0, y0); y < Math.min(height, y1); y++) {
      for (let x = Math.max(0, x0); x < Math.min(width, x1); x++) {
        data[(y * width + x) * 4 + 3] = 0;
      }
    }
  }
}

function touchesClear(data, width, height, x, y) {
  for (const [nx, ny] of [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1],
  ]) {
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) return true;
    if (data[(ny * width + nx) * 4 + 3] === 0) return true;
  }
  return false;
}

function cleanFringe(data, width, height, soilRight) {
  for (let pass = 0; pass < 5; pass++) {
    const kill = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (data[i + 3] === 0) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const ground = isDirt(r, g, b) || isGrass(r, g, b) || isSky(r, g, b) || (soilRight != null && x >= soilRight && (isSoil(r, g, b) || isRock(r, g, b) || isDirt(r, g, b)));
        if (ground && touchesClear(data, width, height, x, y)) kill.push(i);
      }
    }
    for (const i of kill) data[i + 3] = 0;
  }
}

async function extractOne(name, spec) {
  const { data, info } = await sharp(src).extract(spec.crop).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const original = Buffer.from(data);
  const { width, height } = info;
  const backdrop = floodFromBorder(data, width, height, (r, g, b) => isBackdrop(r, g, b));
  for (let i = 0; i < width * height; i++) {
    if (backdrop[i]) data[i * 4 + 3] = 0;
  }
  eatClouds(data, width, height);
  fillHoles(original, data, width, height);
  applyKill(data, width, height, spec.kill);
  cleanFringe(data, width, height, spec.soilRight);
  keepLargest(data, width, height);
  cleanFringe(data, width, height, spec.soilRight);
  keepLargest(data, width, height);
  const cut = await sharp(data, { raw: { width, height, channels: 4 } }).trim({ threshold: 6 }).png().toBuffer();
  const padded = await sharp(cut)
    .extend({ top: 8, bottom: 8, left: 8, right: 8, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await sharp(padded).toFile(path.join(outDir, `${name}-v2.png`));
  const meta = await sharp(padded).metadata();
  await sharp({
    create: {
      width: meta.width,
      height: meta.height,
      channels: 4,
      background: { r: 255, g: 0, b: 255, alpha: 1 },
    },
  })
    .composite([{ input: padded }])
    .png()
    .toFile(path.join(outDir, `${name}-v2-preview.png`));
  console.log(name, meta.width, meta.height);
}

await mkdir(outDir, { recursive: true });
for (const [name, spec] of Object.entries(machines)) {
  await extractOne(name, spec);
}
