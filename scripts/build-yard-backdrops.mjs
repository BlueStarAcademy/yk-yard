import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/images/yard/backdrops";
fs.mkdirSync(OUT, { recursive: true });

const W = 2560;
const H = 1440;
/** Tree feet and the field seam sit on this row. */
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
  constructor() {
    this.data = Buffer.alloc(W * H * 4);
  }

  blend(x, y, r, g, b, a) {
    x = Math.round(x);
    y = Math.round(y);
    if (a <= 0.002 || x < 0 || y < 0 || x >= W || y >= H) return;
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
        const x0 = Math.max(0, Math.floor(xs[i]));
        const x1 = Math.min(W - 1, Math.ceil(xs[i + 1]));
        for (let x = x0; x <= x1; x++) this.blend(x, y, color[0], color[1], color[2], color[3] ?? 1);
      }
    }
  }
}

function ridge(x, base, amp, seed) {
  return (
    base +
    Math.sin(x * 0.0042 + seed) * amp +
    Math.sin(x * 0.011 + seed * 1.7) * amp * 0.42 +
    Math.sin(x * 0.023 + seed * 0.6) * amp * 0.18
  );
}

function hills(img, layers) {
  for (const layer of layers) {
    for (let x = 0; x < W; x++) {
      const top = ridge(x, layer.base, layer.amp, layer.seed);
      for (let y = Math.floor(top); y < GROUND_Y; y++) {
        const t = clamp((y - top) / 220);
        const n = fbm(x * 0.01, y * 0.012) * 16;
        const shade = 1 - t * 0.16;
        img.blend(
          x,
          y,
          layer.color[0] * shade + n,
          layer.color[1] * shade + n * 0.7,
          layer.color[2] * shade + n * 0.25,
          1,
        );
      }
    }
  }
}

function grass(img) {
  for (let y = GROUND_Y - 28; y < GROUND_Y + 70; y++) {
    const t = clamp((y - (GROUND_Y - 28)) / 98);
    for (let x = 0; x < W; x++) {
      const n = fbm(x * 0.012, y * 0.02);
      const blade = fbm(x * 0.08, y * 0.05);
      const r = mix(148, 132, t) + n * 12 + blade * 6;
      const g = mix(186, 168, t) + n * 14 + blade * 7;
      const b = mix(62, 52, t) + n * 5;
      const edge = y < GROUND_Y - 8 ? clamp((y - (GROUND_Y - 28)) / 20) : 1;
      img.blend(x, y, r, g, b, edge);
    }
  }
}

function cloud(img, cx, cy, scale) {
  const blobs = [
    [0, 0, 1],
    [-0.62, 0.08, 0.7],
    [0.58, 0.1, 0.66],
    [-0.18, -0.32, 0.52],
    [0.3, -0.26, 0.48],
  ];
  for (const [ox, oy, s] of blobs) {
    const rx = 92 * scale * s;
    const ry = 38 * scale * s;
    const px = cx + ox * 100 * scale;
    const py = cy + oy * 54 * scale;
    for (let y = Math.floor(py - ry - 2); y <= Math.ceil(py + ry + 2); y++) {
      for (let x = Math.floor(px - rx - 2); x <= Math.ceil(px + rx + 2); x++) {
        const dx = (x - px) / rx;
        const dy = (y - py) / ry;
        const d = dx * dx + dy * dy;
        if (d >= 1) continue;
        const cover = (1 - d) ** 1.35;
        const shade = dy > 0.2 ? 232 : 255;
        img.blend(x, y, shade, shade, 255, cover * 0.9);
      }
    }
  }
}

function rect(img, x, y, w, h, color) {
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) img.blend(px, py, color[0], color[1], color[2], color[3] ?? 1);
  }
}

function building(img, x, ground, w, h, wall, roof) {
  rect(img, x + 6, ground - 8, w, 8, [40, 70, 36, 0.28]);
  rect(img, x, ground - h, w, h, wall);
  for (let py = ground - h + 16; py < ground - 14; py += 22) {
    for (let px = x + 10; px < x + w - 12; px += 20) {
      rect(img, px, py, 9, 12, [186, 226, 246]);
      rect(img, px, py, 9, 3, [236, 248, 255, 0.7]);
    }
  }
  img.fillPoly(
    [
      [x - 6, ground - h],
      [x + w / 2, ground - h - 28],
      [x + w + 6, ground - h],
    ],
    roof,
  );
  rect(img, x, ground - h, w, 4, [roof[0] * 0.75, roof[1] * 0.75, roof[2] * 0.75]);
}

function crane(img, x, ground) {
  rect(img, x, ground - 250, 14, 250, [232, 176, 28]);
  for (let y = ground - 240; y < ground - 8; y += 18) rect(img, x - 8, y, 30, 3, [196, 138, 18]);
  rect(img, x - 150, ground - 262, 250, 12, [244, 196, 42]);
  rect(img, x - 150, ground - 250, 12, 18, [244, 196, 42]);
  rect(img, x + 78, ground - 250, 16, 36, [90, 98, 110]);
  rect(img, x - 86, ground - 210, 4, 70, [70, 78, 90]);
  rect(img, x - 104, ground - 146, 40, 22, [168, 176, 186]);
  rect(img, x - 8, ground - 292, 30, 30, [56, 64, 76]);
}

function road(img) {
  for (let y = GROUND_Y - 210; y <= GROUND_Y + 4; y++) {
    const t = (GROUND_Y - y) / 210;
    const half = mix(78, 14, t);
    const cx = 1280 + Math.sin(t * 2.4) * 16;
    for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
      const edge = Math.abs(x - cx) > half - 7;
      img.blend(x, y, edge ? 132 : 176, edge ? 108 : 148, edge ? 74 : 104, 1);
    }
    if ((GROUND_Y - y) % 34 < 12) rect(img, cx - 4, y, 8, 10, [236, 220, 164]);
  }
}

function fadeSides(img) {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const edge = Math.min(x, W - 1 - x);
      if (edge > 70) continue;
      const i = (y * W + x) * 4;
      img.data[i + 3] = Math.round(img.data[i + 3] * (edge / 70));
    }
  }
}

function fadeNearGrass(img) {
  const start = GROUND_Y + 4;
  const end = GROUND_Y + 78;
  for (let y = start; y < H; y++) {
    const t = clamp((y - start) / (end - start));
    const keep = 1 - t * t;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      img.data[i + 3] = Math.round(img.data[i + 3] * keep);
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
      top: Math.round(GROUND_Y - meta.height + 8),
    });
  }
  return sharp(base).composite(composites).png().toBuffer();
}

async function paint(file, kind) {
  const img = new Img();
  if (kind === "north") {
    hills(img, [
      { base: 700, amp: 46, seed: 0.4, color: [150, 196, 168] },
      { base: 790, amp: 34, seed: 1.6, color: [112, 168, 108] },
    ]);
  } else if (kind === "south") {
    hills(img, [{ base: 900, amp: 16, seed: 3.2, color: [124, 168, 92] }]);
  } else if (kind === "west") {
    hills(img, [
      { base: 660, amp: 58, seed: 4.4, color: [132, 176, 140] },
      { base: 760, amp: 40, seed: 5.1, color: [96, 150, 92] },
      { base: 850, amp: 22, seed: 5.8, color: [78, 132, 78] },
    ]);
  }

  if (kind === "north") {
    building(img, 420, GROUND_Y - 8, 92, 168, [168, 198, 220], [92, 122, 150]);
    building(img, 530, GROUND_Y - 8, 70, 124, [196, 214, 228], [110, 136, 160]);
    building(img, 618, GROUND_Y - 8, 108, 210, [142, 180, 210], [78, 112, 146]);
    crane(img, 860, GROUND_Y - 4);
    building(img, 1080, GROUND_Y - 8, 86, 150, [176, 200, 216], [96, 124, 150]);
    building(img, 1184, GROUND_Y - 8, 120, 196, [150, 184, 208], [84, 116, 146]);
  } else if (kind === "east") {
    building(img, 520, GROUND_Y - 6, 210, 108, [214, 186, 142], [166, 92, 62]);
    building(img, 760, GROUND_Y - 6, 160, 86, [186, 196, 204], [96, 108, 120]);
    building(img, 1560, GROUND_Y - 6, 190, 98, [206, 170, 124], [150, 84, 58]);
  } else if (kind === "south") {
    road(img);
    building(img, 1760, GROUND_Y - 4, 120, 78, [222, 196, 150], [168, 96, 64]);
  } else {
    building(img, 1680, GROUND_Y - 10, 150, 72, [120, 132, 112], [86, 98, 78]);
  }

  const fadeFrom = GROUND_Y - 46;
  for (let y = fadeFrom; y < GROUND_Y; y++) {
    const keep = 1 - (y - fadeFrom) / 46;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      img.data[i + 3] = Math.round(img.data[i + 3] * keep);
    }
  }

  const raw = await sharp(img.data, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  const spots = [];
  if (kind === "north") {
    for (const x of [160, 260, 760, 980, 1360, 1500, 1760, 1980, 2200]) {
      spots.push({ x, h: 108 + (x % 5) * 10, tall: x % 2 === 0 });
    }
  } else if (kind === "east") {
    for (let x = 80; x < 2480; x += 155) spots.push({ x, h: 96 + (x % 4) * 10, tall: x % 310 < 155 });
  } else if (kind === "south") {
    for (const x of [180, 340, 500, 1960, 2140, 2320]) spots.push({ x, h: 100 + (x % 3) * 12, tall: x % 2 === 0 });
  } else {
    for (let x = 70; x < 2500; x += 128) spots.push({ x: x + (x % 40), h: 112 + (x % 5) * 8, tall: x % 256 < 128 });
  }

  const stamped = await stampTrees(raw, spots);
  const faded = new Img();
  const decoded = await sharp(stamped).ensureAlpha().raw().toBuffer();
  decoded.copy(faded.data);
  fadeSides(faded);
  if (kind === "south") road(faded);
  const dest = path.join(OUT, file);
  await sharp(faded.data, { raw: { width: W, height: H, channels: 4 } }).png().toFile(dest);
  console.log(file, W, H, "ground", GROUND_Y);
}

await paint("north.png", "north");
await paint("east.png", "east");
await paint("south.png", "south");
await paint("west.png", "west");
