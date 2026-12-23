import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/images/yard/backdrops";
fs.mkdirSync(OUT, { recursive: true });

const W = 2560;
const H = 680;
const GROUND_Y = 612;

function clamp(v, a = 0, b = 1) {
  return Math.max(a, Math.min(b, v));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function hash(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function noise(x, y) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  return mix(mix(hash(x0, y0), hash(x0 + 1, y0), sx), mix(hash(x0, y0 + 1), hash(x0 + 1, y0 + 1), sx), sy);
}

function fbm(x, y) {
  return noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3) * 0.17;
}

function wrapFbm(x, y, scale) {
  const a = (x / W) * Math.PI * 2;
  return fbm(Math.cos(a) * scale + 18, Math.sin(a) * scale + y * 0.018);
}

class Img {
  constructor() {
    this.data = Buffer.alloc(W * H * 4);
  }

  blend(x, y, r, g, b, a) {
    x = Math.round(x);
    y = Math.round(y);
    if (a <= 0.002 || y < 0 || y >= H) return;
    x = ((x % W) + W) % W;
    const i = (y * W + x) * 4;
    const srcA = clamp(a);
    const dstA = this.data[i + 3] / 255;
    const outA = srcA + dstA * (1 - srcA);
    if (outA <= 0) return;
    this.data[i] = Math.round((r * srcA + this.data[i] * dstA * (1 - srcA)) / outA);
    this.data[i + 1] = Math.round((g * srcA + this.data[i + 1] * dstA * (1 - srcA)) / outA);
    this.data[i + 2] = Math.round((b * srcA + this.data[i + 2] * dstA * (1 - srcA)) / outA);
    this.data[i + 3] = Math.round(outA * 255);
  }

  fillPoly(points, color) {
    let minY = H;
    let maxY = 0;
    for (const p of points) {
      minY = Math.min(minY, p[1]);
      maxY = Math.max(maxY, p[1]);
    }
    minY = Math.max(0, Math.floor(minY));
    maxY = Math.min(H - 1, Math.ceil(maxY));
    for (let y = minY; y <= maxY; y++) {
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
          const t = (y - a[1]) / (b[1] - a[1]);
          xs.push(a[0] + (b[0] - a[0]) * t);
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const x0 = Math.floor(xs[i]);
        const x1 = Math.ceil(xs[i + 1]);
        for (let x = x0; x <= x1; x++) this.blend(x, y, color[0], color[1], color[2], color[3] ?? 1);
      }
    }
  }
}

function ridge(x, base, amp, seed) {
  const t = (x / W) * Math.PI * 2;
  return (
    base +
    Math.sin(t * 2 + seed) * amp +
    Math.sin(t * 3 + seed * 1.7) * amp * 0.46 +
    Math.sin(t * 5 + seed * 0.6) * amp * 0.22 +
    Math.sin(t * 8 + seed * 2.1) * amp * 0.1
  );
}

function hills(img, layers) {
  for (const layer of layers) {
    for (let x = 0; x < W; x++) {
      const top = ridge(x, layer.base, layer.amp, layer.seed);
      const y0 = Math.floor(top);
      for (let y = y0; y < GROUND_Y; y++) {
        const t = clamp((y - top) / 210);
        const n = wrapFbm(x, y, 7) * 16;
        const shade = 1 - t * 0.15;
        const crest = clamp((y - top) / 16);
        img.blend(
          x,
          y,
          layer.color[0] * shade + n,
          layer.color[1] * shade + n * 0.7,
          layer.color[2] * shade + n * 0.25,
          crest,
        );
      }
    }
  }
}

function grassFoot(img) {
  for (let y = GROUND_Y - 42; y < H; y++) {
    const t = clamp((y - (GROUND_Y - 42)) / 90);
    for (let x = 0; x < W; x++) {
      const n = wrapFbm(x, y, 9);
      const blade = wrapFbm(x * 1.7, y, 14);
      const r = mix(108, 92, t) + n * 12 + blade * 5;
      const g = mix(196, 176, t) + n * 14 + blade * 6;
      const b = mix(58, 46, t) + n * 4;
      img.blend(x, y, r, g, b, 1);
    }
  }
}

function rect(img, x, y, w, h, color) {
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  for (let py = y0; py < y0 + h; py++) {
    for (let px = x0; px < x0 + w; px++) img.blend(px, py, color[0], color[1], color[2], color[3] ?? 1);
  }
}

function building(img, x, ground, w, h, wall, roof) {
  rect(img, x + 5, ground - 7, w, 7, [40, 70, 36, 0.28]);
  rect(img, x, ground - h, w, h, wall);
  for (let py = ground - h + 16; py < ground - 14; py += 20) {
    for (let px = x + 9; px < x + w - 12; px += 18) {
      rect(img, px, py, 8, 11, [186, 226, 246]);
      rect(img, px, py, 8, 3, [236, 248, 255, 0.65]);
    }
  }
  img.fillPoly(
    [
      [x - 6, ground - h],
      [x + w / 2, ground - h - 26],
      [x + w + 6, ground - h],
    ],
    roof,
  );
  rect(img, x, ground - h, w, 4, [roof[0] * 0.75, roof[1] * 0.75, roof[2] * 0.75]);
}

function crane(img, x, ground) {
  rect(img, x, ground - 228, 12, 228, [232, 176, 28]);
  for (let y = ground - 216; y < ground - 8; y += 16) rect(img, x - 7, y, 26, 3, [196, 138, 18]);
  rect(img, x - 128, ground - 238, 214, 10, [244, 196, 42]);
  rect(img, x - 128, ground - 228, 10, 16, [244, 196, 42]);
  rect(img, x + 66, ground - 228, 14, 32, [90, 98, 110]);
  rect(img, x - 74, ground - 196, 3, 58, [70, 78, 90]);
  rect(img, x - 90, ground - 142, 34, 18, [168, 176, 186]);
}

function shed(img, x, ground) {
  rect(img, x, ground - 54, 108, 54, [120, 132, 112]);
  img.fillPoly(
    [
      [x - 8, ground - 54],
      [x + 54, ground - 78],
      [x + 116, ground - 54],
    ],
    [86, 98, 78],
  );
  rect(img, x + 40, ground - 34, 26, 34, [62, 70, 64]);
}

function roadBand(img, y, h, color) {
  for (let py = y; py < y + h; py++) {
    for (let x = 0; x < W; x++) img.blend(x, py, color[0], color[1], color[2], 1);
  }
}

async function stampTrees(base, spots) {
  const composites = [];
  for (const spot of spots) {
    const src = spot.tall ? "public/images/yard/props/tree-tall.png" : "public/images/yard/props/tree-round.png";
    const height = Math.round(spot.h);
    const buf = await sharp(src).resize({ height }).png().toBuffer();
    const meta = await sharp(buf).metadata();
    const left = Math.round(spot.x - meta.width / 2);
    if (left < 12 || left + meta.width > W - 12) continue;
    composites.push({
      input: buf,
      left,
      top: Math.round(GROUND_Y - meta.height + 12),
    });
  }
  return sharp(base).composite(composites).png().toBuffer();
}

function treeRow(spots, step, height, skip) {
  for (let x = 70; x < W - 70; x += step) {
    if (skip?.(x)) continue;
    spots.push({ x: x + ((x * 3) % 17), h: height + (x % 5) * 7, tall: x % (step * 2) < step });
  }
}

async function paint(kind) {
  const img = new Img();
  if (kind === "north") {
    hills(img, [
      { base: 248, amp: 42, seed: 0.4, color: [156, 198, 176] },
      { base: 332, amp: 30, seed: 1.5, color: [112, 164, 108] },
      { base: 404, amp: 16, seed: 2.2, color: [86, 142, 84] },
    ]);
  } else if (kind === "west") {
    hills(img, [
      { base: 214, amp: 48, seed: 4.1, color: [138, 180, 148] },
      { base: 304, amp: 34, seed: 5.0, color: [92, 146, 90] },
      { base: 388, amp: 20, seed: 5.8, color: [72, 126, 74] },
    ]);
  } else if (kind === "south") {
    hills(img, [
      { base: 360, amp: 18, seed: 2.2, color: [132, 176, 108] },
      { base: 430, amp: 12, seed: 2.8, color: [108, 154, 86] },
    ]);
  } else {
    hills(img, [
      { base: 348, amp: 22, seed: 3.4, color: [124, 168, 104] },
      { base: 424, amp: 14, seed: 3.9, color: [98, 146, 82] },
    ]);
  }

  grassFoot(img);

  if (kind === "north") {
    for (const x of [180, 780, 1380, 1980]) {
      building(img, x, GROUND_Y - 6, 86, 132, [176, 196, 210], [92, 118, 142]);
      building(img, x + 98, GROUND_Y - 6, 68, 98, [196, 208, 216], [112, 132, 150]);
      crane(img, x + 246, GROUND_Y - 2);
      building(img, x + 330, GROUND_Y - 6, 92, 148, [164, 186, 202], [84, 110, 136]);
    }
  } else if (kind === "west") {
    for (const x of [260, 1040, 1820]) shed(img, x, GROUND_Y - 2);
  } else if (kind === "south") {
    roadBand(img, GROUND_Y - 34, 26, [92, 98, 108]);
    roadBand(img, GROUND_Y - 22, 4, [226, 196, 84]);
    for (const x of [240, 860, 1480, 2100]) {
      building(img, x, GROUND_Y - 40, 78, 58, [214, 186, 142], [166, 92, 62]);
    }
  } else {
    for (const x of [200, 780, 1360, 1940]) {
      building(img, x, GROUND_Y - 4, 104, 70, [206, 178, 132], [150, 84, 58]);
      building(img, x + 128, GROUND_Y - 4, 78, 52, [186, 196, 204], [96, 108, 120]);
    }
  }

  const raw = await sharp(img.data, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  const spots = [];
  if (kind === "north") treeRow(spots, 124, 86, (x) => x % 640 > 470 && x % 640 < 620);
  else if (kind === "west") treeRow(spots, 90, 96, (x) => x % 820 > 340 && x % 820 < 470);
  else if (kind === "south") treeRow(spots, 138, 76, (x) => x % 740 > 220 && x % 740 < 330);
  else treeRow(spots, 108, 82);

  const stamped = await stampTrees(raw, spots);
  const faded = Buffer.from(await sharp(stamped).ensureAlpha().raw().toBuffer());
  for (let y = GROUND_Y - 52; y < H; y++) {
    const t = clamp((y - (GROUND_Y - 52)) / 128);
    const keep = (1 - t) ** 1.2;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      faded[i + 3] = Math.round(faded[i + 3] * keep);
    }
  }

  let seam = 0;
  for (let y = 0; y < H; y++) {
    const left = y * W * 4;
    const right = (y * W + (W - 1)) * 4;
    seam +=
      Math.abs(faded[left] - faded[right]) +
      Math.abs(faded[left + 1] - faded[right + 1]) +
      Math.abs(faded[left + 2] - faded[right + 2]) +
      Math.abs(faded[left + 3] - faded[right + 3]);
  }
  seam /= H * 4;

  const dest = path.join(OUT, `${kind}-strip.png`);
  await sharp(faded, { raw: { width: W, height: H, channels: 4 } }).png().toFile(dest);
  console.log(kind, dest, "seam", seam.toFixed(2));
}

await paint("north");
await paint("west");
await paint("south");
await paint("east");
