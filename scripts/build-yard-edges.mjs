import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const BACKDROP_OUT = "public/images/yard/backdrops";
const EDGE_OUT = "public/images/yard/edges";
fs.mkdirSync(BACKDROP_OUT, { recursive: true });
fs.mkdirSync(EDGE_OUT, { recursive: true });

const W = 2560;
const H = 1440;
export const GROUND_Y = 1048;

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

class Img {
  constructor(w = W, h = H) {
    this.w = w;
    this.h = h;
    this.data = Buffer.alloc(w * h * 4);
  }

  blend(x, y, r, g, b, a) {
    x = Math.round(x);
    y = Math.round(y);
    if (a <= 0.002 || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    const srcA = clamp(a);
    const dstA = this.data[i + 3] / 255;
    const outA = srcA + dstA * (1 - srcA);
    if (outA <= 0) return;
    this.data[i] = Math.round((r * srcA + this.data[i] * dstA * (1 - srcA)) / outA);
    this.data[i + 1] = Math.round((g * srcA + this.data[i + 1] * dstA * (1 - srcA)) / outA);
    this.data[i + 2] = Math.round((b * srcA + this.data[i + 2] * dstA * (1 - srcA)) / outA);
    this.data[i + 3] = Math.round(outA * 255);
  }

  rect(x, y, w, h, color) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    const x1 = Math.round(x + w);
    const y1 = Math.round(y + h);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) this.blend(px, py, color[0], color[1], color[2], color[3] ?? 1);
    }
  }

  ellipse(cx, cy, rx, ry, color) {
    const x0 = Math.floor(cx - rx - 1);
    const x1 = Math.ceil(cx + rx + 1);
    const y0 = Math.floor(cy - ry - 1);
    const y1 = Math.ceil(cy + ry + 1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d >= 1) continue;
        this.blend(x, y, color[0], color[1], color[2], (color[3] ?? 1) * (1 - d) ** 0.45);
      }
    }
  }

  fillPoly(points, color) {
    let minY = this.h;
    let maxY = 0;
    for (const p of points) {
      minY = Math.min(minY, p[1]);
      maxY = Math.max(maxY, p[1]);
    }
    minY = Math.max(0, Math.floor(minY));
    maxY = Math.min(this.h - 1, Math.ceil(maxY));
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
        const x0 = Math.max(0, Math.floor(xs[i]));
        const x1 = Math.min(this.w - 1, Math.ceil(xs[i + 1]));
        for (let x = x0; x <= x1; x++) this.blend(x, y, color[0], color[1], color[2], color[3] ?? 1);
      }
    }
  }
}

function ridge(x, base, amp, seed) {
  return (
    base +
    Math.sin(x * 0.0036 + seed) * amp +
    Math.sin(x * 0.0094 + seed * 1.7) * amp * 0.46 +
    Math.sin(x * 0.021 + seed * 0.55) * amp * 0.2 +
    (fbm(x * 0.004, seed) - 0.5) * amp * 0.35
  );
}

function hills(img, layers) {
  const fadeStart = GROUND_Y - 120;
  for (const layer of layers) {
    for (let x = 0; x < W; x++) {
      const top = ridge(x, layer.base, layer.amp, layer.seed);
      const bottom = Math.min(GROUND_Y - 18, fadeStart + 90);
      for (let y = Math.floor(top); y < bottom; y++) {
        const rise = clamp((y - top) / 180);
        const n = fbm(x * 0.012, y * 0.014);
        const shade = 0.92 + rise * 0.1 + (n - 0.5) * 0.12;
        let alpha = 1;
        if (y > fadeStart) alpha = 1 - (y - fadeStart) / (bottom - fadeStart);
        img.blend(
          x,
          y,
          layer.color[0] * shade,
          layer.color[1] * shade,
          layer.color[2] * shade,
          alpha,
        );
      }
    }
  }
}

function shadow(img, x, ground, w) {
  img.ellipse(x + w * 0.52, ground - 4, w * 0.62, 10, [36, 58, 28, 0.28]);
}

function windows(img, x, y, w, h, stepX, stepY) {
  for (let py = y + 16; py < y + h - 18; py += stepY) {
    for (let px = x + 12; px < x + w - 16; px += stepX) {
      img.rect(px, py, 11, 14, [78, 118, 148]);
      img.rect(px + 1, py + 1, 9, 8, [168, 220, 242]);
      img.rect(px + 1, py + 1, 9, 2, [236, 248, 255, 0.85]);
    }
  }
}

function building(img, x, ground, w, h, wall, roof) {
  shadow(img, x, ground, w);
  img.rect(x + w - 10, ground - h, 10, h, [wall[0] * 0.78, wall[1] * 0.78, wall[2] * 0.78]);
  img.rect(x, ground - h, w - 8, h, wall);
  img.rect(x, ground - h, 5, h, [Math.min(255, wall[0] + 22), Math.min(255, wall[1] + 22), Math.min(255, wall[2] + 18)]);
  windows(img, x, ground - h, w - 8, h, 22, 24);
  img.fillPoly(
    [
      [x - 8, ground - h + 2],
      [x + w * 0.5, ground - h - 34],
      [x + w + 8, ground - h + 2],
    ],
    roof,
  );
  img.fillPoly(
    [
      [x + w * 0.5, ground - h - 34],
      [x + w + 8, ground - h + 2],
      [x + w * 0.5, ground - h + 2],
    ],
    [roof[0] * 0.82, roof[1] * 0.82, roof[2] * 0.82],
  );
  img.rect(x - 4, ground - 8, w + 8, 8, [wall[0] * 0.7, wall[1] * 0.7, wall[2] * 0.68]);
}

function frame(img, x, ground, w, floors) {
  shadow(img, x, ground, w);
  const floorH = 36;
  const h = floors * floorH;
  for (let f = 0; f < floors; f++) {
    const y = ground - (f + 1) * floorH;
    img.rect(x, y, w, 8, [168, 172, 176]);
    img.rect(x, y + 8, 7, floorH - 8, [132, 138, 146]);
    img.rect(x + w - 7, y + 8, 7, floorH - 8, [112, 118, 126]);
    img.rect(x + 16, y + 10, w - 32, floorH - 16, [92, 104, 116, 0.35]);
  }
  for (let px = x - 8; px <= x + w + 4; px += 16) {
    img.rect(px, ground - h - 18, 3, h + 18, [214, 168, 42]);
  }
  for (let y = ground - h - 10; y < ground; y += 18) {
    img.rect(x - 10, y, w + 18, 3, [232, 188, 58]);
  }
  img.rect(x - 6, ground - h - 22, w + 12, 6, [196, 148, 36]);
}

function crane(img, x, ground) {
  shadow(img, x - 40, ground, 180);
  img.rect(x, ground - 292, 16, 292, [236, 178, 28]);
  img.rect(x + 10, ground - 292, 6, 292, [196, 138, 18]);
  for (let y = ground - 280; y < ground - 10; y += 16) {
    img.rect(x - 7, y, 30, 3, [168, 112, 16]);
    img.blend(x + 8, y + 8, 255, 220, 120, 0.35);
  }
  img.rect(x - 168, ground - 304, 268, 14, [246, 198, 46]);
  img.rect(x - 168, ground - 292, 268, 5, [196, 142, 22]);
  for (let px = x - 160; px < x + 88; px += 18) img.rect(px, ground - 318, 3, 16, [214, 160, 28]);
  img.rect(x - 168, ground - 322, 268, 4, [236, 178, 28]);
  img.rect(x + 78, ground - 292, 22, 42, [78, 86, 98]);
  img.rect(x + 84, ground - 284, 10, 12, [168, 214, 236]);
  img.rect(x - 150, ground - 286, 28, 22, [92, 98, 108]);
  img.rect(x - 78, ground - 286, 3, 78, [70, 76, 86]);
  img.rect(x - 96, ground - 210, 40, 26, [176, 184, 192]);
  img.rect(x - 92, ground - 206, 32, 8, [120, 128, 136]);
  img.rect(x - 4, ground - 328, 28, 28, [52, 60, 72]);
  img.rect(x + 2, ground - 322, 16, 10, [150, 206, 230]);
}

function fence(img, x0, x1, ground) {
  for (let x = x0; x < x1; x += 34) {
    img.rect(x, ground - 42, 3, 42, [122, 92, 48]);
    img.rect(x - 1, ground - 46, 5, 5, [242, 196, 48]);
  }
  img.rect(x0, ground - 30, x1 - x0, 2, [196, 154, 64, 0.9]);
  img.rect(x0, ground - 16, x1 - x0, 2, [176, 132, 52, 0.9]);
}

function pipes(img, x, ground) {
  for (let i = 0; i < 4; i++) {
    img.ellipse(x + i * 28, ground - 16, 13, 13, [150, 156, 162]);
    img.ellipse(x + i * 28, ground - 16, 7, 7, [78, 84, 92]);
  }
  for (let i = 0; i < 3; i++) {
    img.ellipse(x + 14 + i * 28, ground - 38, 13, 13, [164, 170, 176]);
    img.ellipse(x + 14 + i * 28, ground - 38, 7, 7, [78, 84, 92]);
  }
}

function shed(img, x, ground) {
  shadow(img, x, ground, 210);
  img.rect(x, ground - 108, 210, 108, [124, 138, 116]);
  img.rect(x + 184, ground - 108, 26, 108, [94, 106, 90]);
  img.fillPoly(
    [
      [x - 14, ground - 108],
      [x + 105, ground - 156],
      [x + 224, ground - 108],
    ],
    [78, 92, 74],
  );
  img.rect(x + 78, ground - 72, 48, 72, [72, 64, 48]);
  img.rect(x + 22, ground - 78, 30, 22, [168, 214, 230]);
  img.rect(x + 148, ground - 78, 30, 22, [168, 214, 230]);
}

function excavator(img, x, ground) {
  shadow(img, x, ground, 190);
  img.rect(x + 28, ground - 46, 118, 34, [232, 176, 36]);
  img.rect(x + 10, ground - 24, 150, 20, [48, 52, 58]);
  img.rect(x + 42, ground - 82, 52, 38, [244, 196, 52]);
  img.rect(x + 52, ground - 74, 24, 18, [150, 206, 230]);
  img.fillPoly(
    [
      [x + 96, ground - 72],
      [x + 176, ground - 124],
      [x + 190, ground - 108],
      [x + 112, ground - 56],
    ],
    [214, 158, 28],
  );
  img.fillPoly(
    [
      [x + 176, ground - 116],
      [x + 214, ground - 42],
      [x + 198, ground - 34],
      [x + 162, ground - 102],
    ],
    [196, 142, 24],
  );
  img.fillPoly(
    [
      [x + 196, ground - 44],
      [x + 236, ground - 26],
      [x + 224, ground - 10],
      [x + 186, ground - 26],
    ],
    [92, 98, 106],
  );
}

function fadeSides(img) {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const edge = Math.min(x, W - 1 - x);
      if (edge > 90) continue;
      const i = (y * W + x) * 4;
      img.data[i + 3] = Math.round(img.data[i + 3] * (edge / 90));
    }
  }
}

function clearBelowGround(img) {
  for (let y = GROUND_Y + 1; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      img.data[i + 3] = 0;
    }
  }
  for (let y = GROUND_Y - 10; y <= GROUND_Y; y++) {
    const fade = 1 - (y - (GROUND_Y - 10)) / 12;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (img.data[i + 3] === 0) continue;
      img.data[i + 3] = Math.round(img.data[i + 3] * fade);
    }
  }
}

async function stampTrees(base, spots) {
  const composites = [];
  for (const spot of spots) {
    const src = spot.tall ? "public/images/yard/props/tree-tall.png" : "public/images/yard/props/tree-round.png";
    const height = Math.round(spot.h);
    const buf = await sharp(src).resize({ height }).png().toBuffer();
    const meta = await sharp(buf).metadata();
    composites.push({
      input: buf,
      left: Math.round(spot.x - meta.width / 2),
      top: Math.round(GROUND_Y - meta.height + 6),
    });
  }
  return sharp(base).composite(composites).png().toBuffer();
}

async function paintFar(kind) {
  const img = new Img();
  if (kind === "north") {
    hills(img, [
      { base: 690, amp: 42, seed: 0.5, color: [156, 198, 168] },
      { base: 790, amp: 30, seed: 1.8, color: [108, 162, 104] },
    ]);
    building(img, 250, GROUND_Y - 8, 108, 168, [176, 196, 210], [92, 118, 142]);
    building(img, 378, GROUND_Y - 8, 86, 128, [196, 208, 216], [112, 132, 150]);
    frame(img, 530, GROUND_Y - 6, 156, 7);
    crane(img, 860, GROUND_Y - 4);
    building(img, 1120, GROUND_Y - 8, 112, 184, [164, 186, 202], [84, 110, 136]);
    building(img, 1254, GROUND_Y - 8, 90, 136, [188, 200, 208], [104, 124, 144]);
    pipes(img, 700, GROUND_Y - 6);
    fence(img, 220, 1380, GROUND_Y - 1);
  } else {
    hills(img, [
      { base: 640, amp: 54, seed: 4.2, color: [138, 178, 142] },
      { base: 740, amp: 38, seed: 5.0, color: [92, 146, 90] },
      { base: 830, amp: 20, seed: 5.7, color: [74, 128, 76] },
    ]);
    excavator(img, 1380, GROUND_Y - 4);
    shed(img, 1620, GROUND_Y - 6);
    pipes(img, 1820, GROUND_Y - 6);
    fence(img, 1320, 1980, GROUND_Y - 1);
  }

  const raw = await sharp(img.data, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  const spots = [];
  if (kind === "north") {
    for (const x of [120, 210, 980, 1360, 1500, 1660, 1840, 2040, 2220, 2380]) {
      spots.push({ x, h: 118 + (x % 5) * 8, tall: x % 2 === 0 });
    }
  } else {
    for (let x = 60; x < 2500; x += 118) {
      if (x > 1320 && x < 2000) continue;
      spots.push({ x: x + (x % 36), h: 124 + (x % 5) * 7, tall: x % 236 < 118 });
    }
  }
  const stamped = await stampTrees(raw, spots);
  const faded = new Img();
  const decoded = await sharp(stamped).ensureAlpha().raw().toBuffer();
  decoded.copy(faded.data);
  fadeSides(faded);
  clearBelowGround(faded);
  const dest = path.join(BACKDROP_OUT, `${kind}.png`);
  await sharp(faded.data, { raw: { width: W, height: H, channels: 4 } }).png().toFile(dest);
  console.log("backdrop", kind);
}

async function paintCliff() {
  const w = 1024;
  const h = 512;
  const img = new Img(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = fbm(x * 0.02, y * 0.03);
      const grit = fbm(x * 0.08, y * 0.07);
      if (y < 46) {
        const t = y / 46;
        img.blend(x, y, mix(118, 150, t) + n * 14, mix(172, 150, t) + n * 12, mix(54, 64, t), 1);
      } else {
        const t = (y - 46) / (h - 46);
        const band = Math.floor((y - 46) / 28);
        const shade = 1 - t * 0.22 - (band % 2) * 0.05;
        img.blend(
          x,
          y,
          (146 + n * 18 + grit * 8) * shade,
          (98 + n * 12 + grit * 5) * shade,
          (54 + n * 7) * shade,
          1,
        );
      }
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = hash(i, 2) * w;
    const y = 90 + hash(i, 5) * 360;
    img.ellipse(x, y, 10 + hash(i, 8) * 16, 7 + hash(i, 9) * 10, [118, 112, 104, 0.9]);
    img.ellipse(x - 3, y - 2, 6, 4, [168, 162, 152, 0.55]);
  }
  for (let i = 0; i < 14; i++) {
    const x = 40 + hash(i, 11) * (w - 80);
    for (let y = 44; y < 118; y++) {
      const sway = Math.sin(y * 0.05 + i) * 3;
      img.blend(x + sway, y, 86, 62, 34, 0.42);
      img.blend(x + sway + 1, y, 64, 46, 26, 0.28);
    }
  }
  await sharp(img.data, { raw: { width: w, height: h, channels: 4 } }).png().toFile(path.join(EDGE_OUT, "cliff.png"));
  console.log("cliff");
}

async function paintApron(file, kind) {
  const w = 1024;
  const h = 512;
  const img = new Img(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = fbm(x * 0.03, y * 0.03);
      if (kind === "road") {
        if (y < 70) img.blend(x, y, 168 + n * 16, 160 + n * 12, 132 + n * 8, 1);
        else if (y < 250) {
          const line = Math.abs(y - 160) < 4 && (x % 46) < 26;
          img.blend(x, y, line ? 214 : 62 + n * 10, line ? 176 : 64 + n * 10, line ? 72 : 68 + n * 8, 1);
        } else img.blend(x, y, 150 + n * 18, 118 + n * 12, 68 + n * 8, 1);
      } else if (y < 80) img.blend(x, y, 150 + n * 14, 142 + n * 12, 112 + n * 8, 1);
      else img.blend(x, y, 122 + n * 16, 128 + n * 12, 86 + n * 8, 1);
    }
  }
  await sharp(img.data, { raw: { width: w, height: h, channels: 4 } }).png().toFile(path.join(EDGE_OUT, file));
  console.log(file);
}

await paintFar("north");
await paintFar("west");
await paintCliff();
await paintApron("apron-road.png", "road");
await paintApron("apron-yard.png", "yard");
