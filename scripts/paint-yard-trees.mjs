import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/images/yard/props";
fs.mkdirSync(OUT, { recursive: true });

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

class Img {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = Buffer.alloc(w * h * 4);
  }

  blend(x, y, r, g, b, a) {
    if (a <= 0.002) return;
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const i = (iy * this.w + ix) * 4;
    const srcA = clamp(a);
    const dstA = this.data[i + 3] / 255;
    const outA = srcA + dstA * (1 - srcA);
    if (outA <= 0) return;
    this.data[i] = Math.round((r * srcA + this.data[i] * dstA * (1 - srcA)) / outA);
    this.data[i + 1] = Math.round((g * srcA + this.data[i + 1] * dstA * (1 - srcA)) / outA);
    this.data[i + 2] = Math.round((b * srcA + this.data[i + 2] * dstA * (1 - srcA)) / outA);
    this.data[i + 3] = Math.round(outA * 255);
  }

  async save(file) {
    const dest = path.join(OUT, file);
    await sharp(this.data, { raw: { width: this.w, height: this.h, channels: 4 } }).png().toFile(dest);
    console.log(file, this.w, this.h);
  }
}

function shadow(img, cx, cy, rx, ry, alpha = 0.32) {
  for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++) {
    for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d >= 1) continue;
      img.blend(x, y, 22, 48, 28, alpha * (1 - d) ** 1.35);
    }
  }
}

function ellipse(img, cx, cy, rx, ry, color, alpha = 1) {
  for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++) {
    for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d = Math.sqrt(dx * dx + dy * dy);
      const cover = clamp(1.18 - d * 1.18);
      if (cover <= 0) continue;
      img.blend(x, y, color[0], color[1], color[2], alpha * cover);
    }
  }
}

function sphereCluster(img, spheres, dark, mid, light) {
  for (const [cx, cy, r] of spheres) {
    for (let y = Math.floor(cy - r - 2); y <= Math.ceil(cy + r + 2); y++) {
      for (let x = Math.floor(cx - r - 2); x <= Math.ceil(cx + r + 2); x++) {
        const nx = (x + 0.5 - cx) / r;
        const ny = (y + 0.5 - cy) / (r * 0.92);
        const d = Math.sqrt(nx * nx + ny * ny);
        const cover = clamp(1.12 - d * 1.12);
        if (cover <= 0) continue;
        const grain = (noise(x * 0.08, y * 0.08) - 0.5) * 0.18;
        const lit = clamp(nx * -0.28 + ny * -0.42 + 0.58 + grain);
        let cr = mix(dark[0], mid[0], lit);
        let cg = mix(dark[1], mid[1], lit);
        let cb = mix(dark[2], mid[2], lit);
        if (lit > 0.68) {
          const t = (lit - 0.68) / 0.32;
          cr = mix(cr, light[0], t * 0.82);
          cg = mix(cg, light[1], t * 0.82);
          cb = mix(cb, light[2], t * 0.7);
        }
        if (ny > 0.38) {
          cr *= 0.84;
          cg *= 0.88;
          cb *= 0.82;
        }
        img.blend(x, y, cr, cg, cb, cover);
      }
    }
  }
}

function trunk(img, x, top, bottom, topW, botW, bark = [92, 58, 32], light = [168, 112, 62]) {
  for (let y = Math.floor(top); y <= Math.ceil(bottom); y++) {
    const t = clamp((y - top) / Math.max(1, bottom - top));
    const half = mix(topW, botW, t) * 0.5;
    const cx = x + Math.sin(t * 2.2) * 1.2;
    for (let px = Math.floor(cx - half - 2); px <= Math.ceil(cx + half + 2); px++) {
      const dx = (px + 0.5 - cx) / Math.max(0.4, half);
      const cover = clamp(1.2 - Math.abs(dx) * 1.2);
      if (cover <= 0) continue;
      const side = clamp(0.58 - dx * 0.52);
      const grain = noise(px * 0.2, y * 0.08);
      img.blend(
        px,
        y,
        mix(bark[0], light[0], side) + grain * 14,
        mix(bark[1], light[1], side) + grain * 8,
        mix(bark[2], light[2], side),
        cover,
      );
    }
  }
}

function triangleCanopy(img, cx, top, bottom, half, dark, mid, light) {
  for (let y = Math.floor(top); y <= Math.ceil(bottom); y++) {
    const t = clamp((y - top) / Math.max(1, bottom - top));
    const jag = (noise(cx * 0.04, y * 0.12) - 0.5) * half * 0.18;
    const width = mix(half * 0.08, half, t) + jag;
    for (let x = Math.floor(cx - width - 2); x <= Math.ceil(cx + width + 2); x++) {
      const dx = (x + 0.5 - cx) / Math.max(0.5, width);
      const cover = clamp(1.15 - Math.abs(dx) * 1.15);
      if (cover <= 0) continue;
      const lit = clamp(0.62 - dx * 0.28 - t * 0.18 + noise(x * 0.07, y * 0.07) * 0.12);
      const col = lit > 0.62 ? light : lit > 0.38 ? mid : dark;
      img.blend(x, y, col[0], col[1], col[2], cover * 0.96);
    }
  }
}

async function paintPine() {
  const w = 280;
  const h = 480;
  const img = new Img(w, h);
  shadow(img, w * 0.5, h * 0.94, w * 0.26, h * 0.03);
  trunk(img, w * 0.5, h * 0.62, h * 0.93, w * 0.06, w * 0.1, [78, 48, 28], [140, 92, 48]);
  const layers = [
    [0.08, 0.28, 0.22],
    [0.2, 0.44, 0.3],
    [0.34, 0.58, 0.38],
    [0.48, 0.7, 0.42],
  ];
  for (const [top, bot, half] of layers) {
    triangleCanopy(img, w * 0.5, h * top, h * bot, w * half, [18, 72, 36], [34, 118, 48], [92, 168, 72]);
  }
  return img.save("tree-pine.png");
}

async function paintOak() {
  const w = 360;
  const h = 400;
  const img = new Img(w, h);
  shadow(img, w * 0.5, h * 0.94, w * 0.3, h * 0.035);
  trunk(img, w * 0.5, h * 0.52, h * 0.92, w * 0.1, w * 0.16, [86, 52, 28], [150, 96, 52]);
  sphereCluster(
    img,
    [
      [w * 0.5, h * 0.4, w * 0.28],
      [w * 0.3, h * 0.46, w * 0.2],
      [w * 0.7, h * 0.45, w * 0.21],
      [w * 0.4, h * 0.28, w * 0.18],
      [w * 0.62, h * 0.27, w * 0.17],
      [w * 0.22, h * 0.38, w * 0.13],
      [w * 0.78, h * 0.36, w * 0.13],
      [w * 0.5, h * 0.2, w * 0.15],
      [w * 0.36, h * 0.52, w * 0.14],
      [w * 0.64, h * 0.51, w * 0.14],
    ],
    [32, 78, 28],
    [62, 128, 42],
    [156, 196, 78],
  );
  return img.save("tree-oak.png");
}

async function paintBirch() {
  const w = 240;
  const h = 460;
  const img = new Img(w, h);
  shadow(img, w * 0.5, h * 0.94, w * 0.22, h * 0.028);
  trunk(img, w * 0.5, h * 0.42, h * 0.93, w * 0.055, w * 0.08, [214, 210, 198], [246, 244, 236]);
  for (let i = 0; i < 9; i++) {
    const y = h * (0.5 + i * 0.045);
    const x = w * 0.5 + Math.sin(i * 1.7) * 3;
    ellipse(img, x, y, 6.2, 1.8, [36, 32, 30], 0.82);
  }
  sphereCluster(
    img,
    [
      [w * 0.5, h * 0.28, w * 0.22],
      [w * 0.36, h * 0.34, w * 0.14],
      [w * 0.64, h * 0.33, w * 0.14],
      [w * 0.44, h * 0.2, w * 0.13],
      [w * 0.58, h * 0.18, w * 0.12],
      [w * 0.5, h * 0.38, w * 0.16],
      [w * 0.32, h * 0.26, w * 0.1],
      [w * 0.68, h * 0.25, w * 0.1],
    ],
    [86, 132, 48],
    [146, 186, 72],
    [214, 228, 120],
  );
  return img.save("tree-birch.png");
}

async function paintAutumn() {
  const w = 320;
  const h = 420;
  const img = new Img(w, h);
  shadow(img, w * 0.5, h * 0.94, w * 0.28, h * 0.032);
  trunk(img, w * 0.5, h * 0.54, h * 0.92, w * 0.08, w * 0.12);
  sphereCluster(
    img,
    [
      [w * 0.5, h * 0.36, w * 0.26],
      [w * 0.34, h * 0.42, w * 0.17],
      [w * 0.66, h * 0.41, w * 0.175],
      [w * 0.42, h * 0.24, w * 0.16],
      [w * 0.6, h * 0.23, w * 0.155],
      [w * 0.5, h * 0.18, w * 0.13],
      [w * 0.28, h * 0.34, w * 0.12],
      [w * 0.72, h * 0.33, w * 0.12],
      [w * 0.5, h * 0.48, w * 0.18],
    ],
    [148, 52, 22],
    [214, 96, 28],
    [244, 176, 64],
  );
  return img.save("tree-autumn.png");
}

async function paintCypress() {
  const w = 200;
  const h = 500;
  const img = new Img(w, h);
  shadow(img, w * 0.5, h * 0.95, w * 0.24, h * 0.026);
  trunk(img, w * 0.5, h * 0.78, h * 0.94, w * 0.07, w * 0.1, [70, 46, 28], [120, 82, 46]);
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const cy = h * (0.12 + t * 0.64);
    const rx = w * (0.1 + t * 0.22);
    const ry = h * 0.07;
    const dark = [16, 62, 40];
    const mid = [28, 98, 52];
    const light = [78, 148, 78];
    ellipse(img, w * 0.5, cy, rx, ry, mid, 1);
    ellipse(img, w * 0.46, cy - ry * 0.2, rx * 0.62, ry * 0.7, light, 0.45);
    ellipse(img, w * 0.56, cy + ry * 0.18, rx * 0.7, ry * 0.62, dark, 0.35);
  }
  return img.save("tree-cypress.png");
}

async function paintBlossom() {
  const w = 320;
  const h = 410;
  const img = new Img(w, h);
  shadow(img, w * 0.5, h * 0.94, w * 0.28, h * 0.032);
  trunk(img, w * 0.5, h * 0.55, h * 0.92, w * 0.07, w * 0.11, [108, 72, 58], [176, 126, 104]);
  sphereCluster(
    img,
    [
      [w * 0.5, h * 0.36, w * 0.25],
      [w * 0.34, h * 0.42, w * 0.16],
      [w * 0.66, h * 0.41, w * 0.165],
      [w * 0.42, h * 0.24, w * 0.155],
      [w * 0.6, h * 0.23, w * 0.15],
      [w * 0.5, h * 0.18, w * 0.13],
      [w * 0.28, h * 0.33, w * 0.12],
      [w * 0.72, h * 0.32, w * 0.12],
      [w * 0.5, h * 0.48, w * 0.17],
    ],
    [176, 78, 118],
    [232, 132, 168],
    [255, 214, 228],
  );
  for (let i = 0; i < 18; i++) {
    const x = w * (0.28 + hash(i, 3) * 0.44);
    const y = h * (0.16 + hash(i, 8) * 0.34);
    ellipse(img, x, y, 3.2, 2.4, [255, 236, 244], 0.8);
  }
  return img.save("tree-blossom.png");
}

async function paintWillow() {
  const w = 340;
  const h = 430;
  const img = new Img(w, h);
  shadow(img, w * 0.5, h * 0.94, w * 0.3, h * 0.032);
  trunk(img, w * 0.5, h * 0.4, h * 0.92, w * 0.07, w * 0.12, [96, 70, 40], [156, 118, 68]);
  sphereCluster(
    img,
    [
      [w * 0.5, h * 0.24, w * 0.22],
      [w * 0.34, h * 0.28, w * 0.16],
      [w * 0.66, h * 0.27, w * 0.16],
      [w * 0.5, h * 0.16, w * 0.13],
      [w * 0.42, h * 0.32, w * 0.12],
      [w * 0.58, h * 0.31, w * 0.12],
    ],
    [54, 112, 42],
    [92, 158, 58],
    [168, 206, 92],
  );
  for (let i = 0; i < 22; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x0 = w * 0.5 + side * (8 + (i % 11) * 6.2);
    const len = 16 + (i % 5);
    for (let k = 0; k < len; k++) {
      const y = h * 0.3 + k * 7.2;
      const x = x0 + side * k * 0.55 + Math.sin(k * 0.45 + i) * 1.6;
      ellipse(img, x, y, 7.2, 8.4, k % 2 ? [58, 124, 46] : [96, 158, 64], 0.88);
    }
  }
  return img.save("tree-willow.png");
}

await paintPine();
await paintOak();
await paintBirch();
await paintAutumn();
await paintCypress();
await paintBlossom();
await paintWillow();
