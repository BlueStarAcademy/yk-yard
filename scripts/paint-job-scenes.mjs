import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/images/play/plan";
fs.mkdirSync(OUT, { recursive: true });

const W = 544;
const H = 966;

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
    const ix = x | 0;
    const iy = y | 0;
    if (a <= 0.002 || ix < 0 || iy < 0 || ix >= W || iy >= H) return;
    const i = (iy * W + ix) * 4;
    const srcA = clamp(a);
    const dstA = this.data[i + 3] / 255;
    const outA = srcA + dstA * (1 - srcA);
    if (outA <= 0) return;
    this.data[i] = Math.round((r * srcA + this.data[i] * dstA * (1 - srcA)) / outA);
    this.data[i + 1] = Math.round((g * srcA + this.data[i + 1] * dstA * (1 - srcA)) / outA);
    this.data[i + 2] = Math.round((b * srcA + this.data[i + 2] * dstA * (1 - srcA)) / outA);
    this.data[i + 3] = Math.round(outA * 255);
  }

  fillRect(x0, y0, x1, y1, color, alpha = 1) {
    for (let y = Math.floor(y0); y < Math.ceil(y1); y++) {
      for (let x = Math.floor(x0); x < Math.ceil(x1); x++) this.blend(x, y, color[0], color[1], color[2], alpha);
    }
  }

  async save(file) {
    const dest = path.join(OUT, file);
    await sharp(this.data, { raw: { width: W, height: H, channels: 4 } })
      .jpeg({ quality: 90 })
      .toFile(dest);
    console.log(file);
  }
}

function sky(img, top, bot) {
  for (let y = 0; y < H; y++) {
    const t = clamp(y / 420);
    const r = mix(top[0], bot[0], t);
    const g = mix(top[1], bot[1], t);
    const b = mix(top[2], bot[2], t);
    for (let x = 0; x < W; x++) img.blend(x, y, r, g, b, 1);
  }
}

function ellipse(img, cx, cy, rx, ry, color, alpha = 1) {
  for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++) {
    for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d = Math.sqrt(dx * dx + dy * dy);
      const cover = clamp(1.12 - d * 1.12);
      if (cover <= 0) continue;
      img.blend(x, y, color[0], color[1], color[2], alpha * cover);
    }
  }
}

function cloud(img, x, y, s) {
  ellipse(img, x, y, 46 * s, 16 * s, [255, 255, 255], 0.88);
  ellipse(img, x - 28 * s, y + 4 * s, 26 * s, 13 * s, [255, 255, 255], 0.8);
  ellipse(img, x + 30 * s, y + 3 * s, 28 * s, 12 * s, [246, 250, 255], 0.78);
}

function hills(img, base, amp, color, seed) {
  for (let x = 0; x < W; x++) {
    const top =
      base +
      Math.sin(x * 0.018 + seed) * amp +
      Math.sin(x * 0.041 + seed * 1.7) * amp * 0.45 +
      Math.sin(x * 0.09 + seed * 0.4) * amp * 0.18;
    for (let y = Math.floor(top); y < H; y++) {
      const t = clamp((y - top) / 80);
      const n = (fbm(x * 0.03, y * 0.03) - 0.5) * 18;
      img.blend(x, y, color[0] + n, color[1] + n * 0.7, color[2] + n * 0.25, clamp((y - top) / 10));
      if (t > 0.98) break;
    }
  }
}

function ground(img, y0, top, bot) {
  for (let y = y0; y < H; y++) {
    const t = (y - y0) / (H - y0);
    for (let x = 0; x < W; x++) {
      const n = (fbm(x * 0.04, y * 0.05) - 0.5) * 22;
      img.blend(
        x,
        y,
        mix(top[0], bot[0], t) + n,
        mix(top[1], bot[1], t) + n * 0.7,
        mix(top[2], bot[2], t) + n * 0.35,
        1,
      );
    }
  }
}

function trunk(img, x, top, bot, half) {
  for (let y = top; y < bot; y++) {
    const t = (y - top) / Math.max(1, bot - top);
    const w = mix(half * 0.55, half, t);
    for (let px = x - w - 1; px <= x + w + 1; px++) {
      const dx = Math.abs(px - x) / w;
      if (dx > 1.1) continue;
      const lit = 0.55 - (px - x) / w * 0.3;
      img.blend(px, y, mix(78, 150, lit), mix(48, 96, lit), mix(28, 52, lit), clamp(1.15 - dx));
    }
  }
}

function roundTree(img, x, y, s, dark, mid, light) {
  trunk(img, x, y - 8 * s, y + 28 * s, 5.5 * s);
  const blobs = [
    [0, -36, 26],
    [-18, -24, 18],
    [18, -23, 18],
    [0, -18, 20],
    [-12, -44, 14],
    [13, -42, 14],
  ];
  for (const [ox, oy, r] of blobs) ellipse(img, x + ox * s, y + oy * s, r * s, r * 0.92 * s, mid, 1);
  ellipse(img, x - 6 * s, y - 42 * s, 11 * s, 9 * s, light, 0.6);
  ellipse(img, x + 9 * s, y - 22 * s, 13 * s, 10 * s, dark, 0.32);
}

function pineTree(img, x, y, s) {
  trunk(img, x, y - 10 * s, y + 26 * s, 4.2 * s);
  const layers = [
    [-62, 16],
    [-44, 24],
    [-24, 32],
    [-6, 36],
  ];
  for (const [oy, half] of layers) {
    for (let row = 0; row < 22 * s; row++) {
      const t = row / (22 * s);
      const w = mix(3, half, t) * s;
      const yy = y + oy * s + row;
      for (let px = x - w; px <= x + w; px++) {
        const dx = Math.abs(px - x) / Math.max(1, w);
        const col = dx < 0.45 ? [42, 124, 52] : [22, 86, 40];
        img.blend(px, yy, col[0], col[1], col[2], clamp(1.1 - dx));
      }
    }
  }
}

function cypressTree(img, x, y, s) {
  trunk(img, x, y + 8 * s, y + 26 * s, 3.4 * s);
  for (let i = 0; i < 9; i++) {
    const cy = y - 52 * s + i * 8 * s;
    const rx = (8 + i * 1.6) * s;
    ellipse(img, x, cy, rx, 7 * s, i % 2 ? [24, 92, 50] : [32, 108, 56], 1);
  }
}

function birchTree(img, x, y, s) {
  for (let yy = y - 36 * s; yy < y + 28 * s; yy++) {
    for (let px = x - 4 * s; px <= x + 4 * s; px++) img.blend(px, yy, 236, 232, 220, 1);
    if (Math.floor(yy) % 9 === 0) ellipse(img, x, yy, 4 * s, 1.2, [42, 38, 34], 0.8);
  }
  ellipse(img, x, y - 58 * s, 22 * s, 20 * s, [132, 176, 68], 1);
  ellipse(img, x - 14 * s, y - 48 * s, 13 * s, 12 * s, [112, 160, 58], 1);
  ellipse(img, x + 14 * s, y - 46 * s, 13 * s, 12 * s, [156, 190, 82], 1);
  ellipse(img, x, y - 70 * s, 12 * s, 11 * s, [168, 200, 96], 1);
}

function autumnTree(img, x, y, s) {
  roundTree(img, x, y, s, [156, 58, 24], [214, 104, 32], [242, 176, 70]);
}

function blossomTree(img, x, y, s) {
  roundTree(img, x, y, s, [186, 92, 128], [232, 140, 172], [255, 214, 228]);
}

function bush(img, x, y, s, color = [62, 132, 52]) {
  ellipse(img, x, y, 16 * s, 10 * s, color, 1);
  ellipse(img, x - 10 * s, y + 2 * s, 10 * s, 8 * s, [color[0] - 12, color[1] - 10, color[2]], 1);
  ellipse(img, x + 11 * s, y + 1 * s, 10 * s, 8 * s, [color[0] + 10, color[1] + 12, color[2] + 6], 1);
}

function cone(img, x, y, s = 1) {
  for (let row = 0; row < 22 * s; row++) {
    const t = row / (22 * s);
    const half = mix(2, 9, t) * s;
    for (let px = x - half; px <= x + half; px++) {
      const band = row > 8 * s && row < 12 * s;
      img.blend(px, y + row, band ? 245 : 232, band ? 245 : 92, band ? 245 : 28, 1);
    }
  }
}

function rock(img, x, y, s) {
  ellipse(img, x, y, 14 * s, 9 * s, [120, 112, 104], 1);
  ellipse(img, x - 4 * s, y - 2 * s, 7 * s, 5 * s, [168, 160, 150], 0.7);
}

function pile(img, x, y, rx, ry, color) {
  ellipse(img, x, y, rx, ry, color, 1);
  ellipse(img, x - rx * 0.2, y - ry * 0.25, rx * 0.55, ry * 0.45, [color[0] + 24, color[1] + 18, color[2] + 10], 0.55);
  for (let i = 0; i < 18; i++) {
    const px = x + (hash(i, x) - 0.5) * rx * 1.4;
    const py = y + (hash(y, i) - 0.5) * ry * 1.1;
    ellipse(img, px, py, 5 + hash(i, 2) * 6, 3 + hash(i, 4) * 4, [color[0] - 18, color[1] - 12, color[2] - 8], 0.45);
  }
}

function roadPersp(img, y0, nearHalf, farHalf, color, edge) {
  for (let y = y0; y < H; y++) {
    const t = (y - y0) / (H - y0);
    const half = mix(farHalf, nearHalf, t);
    const cx = W * 0.5;
    for (let x = Math.floor(cx - half - 8); x <= Math.ceil(cx + half + 8); x++) {
      const dx = Math.abs(x - cx);
      if (dx > half + 6) continue;
      const n = (fbm(x * 0.05, y * 0.04) - 0.5) * 16;
      if (dx > half) img.blend(x, y, edge[0], edge[1], edge[2], clamp(1 - (dx - half) / 6));
      else img.blend(x, y, color[0] + n, color[1] + n * 0.7, color[2] + n * 0.3, 1);
    }
  }
}

function dashLine(img, y0) {
  for (let y = y0 + 30; y < H - 20; y += 46) {
    const t = (y - y0) / (H - y0);
    const w = mix(4, 12, t);
    const h = mix(12, 28, t);
    img.fillRect(W * 0.5 - w, y, W * 0.5 + w, y + h, [236, 220, 176], 0.75);
  }
}

function fence(img, y, color = [236, 232, 220]) {
  img.fillRect(18, y, W - 18, y + 6, color, 0.95);
  for (let x = 24; x < W - 20; x += 28) img.fillRect(x, y - 16, x + 5, y + 10, [168, 132, 84], 1);
}

function barn(img, x, y) {
  img.fillRect(x, y, x + 92, y + 62, [176, 52, 42], 1);
  img.fillRect(x + 28, y + 22, x + 64, y + 62, [92, 48, 32], 1);
  for (let i = 0; i < 46; i++) {
    img.fillRect(x - 6 + i, y - i * 0.55, x + 98 - i, y + 2, [214, 214, 206], 1);
  }
  img.fillRect(x + 8, y + 10, x + 22, y + 24, [232, 214, 120], 1);
}

function garage(img) {
  img.fillRect(48, 168, 496, 286, [214, 218, 224], 1);
  img.fillRect(48, 156, 496, 176, [42, 92, 168], 1);
  img.fillRect(92, 196, 452, 286, [58, 68, 86], 1);
  img.fillRect(108, 210, 168, 250, [86, 150, 214], 1);
  img.fillRect(196, 210, 256, 250, [86, 150, 214], 1);
  img.fillRect(300, 214, 332, 286, [196, 164, 64], 1);
  img.fillRect(360, 214, 392, 286, [196, 164, 64], 1);
  img.fillRect(70, 188, 86, 250, [232, 196, 48], 1);
  img.fillRect(458, 188, 474, 250, [232, 196, 48], 1);
}

function board(img) {
  const left = 34;
  const top = 294;
  const right = 446;
  const bottom = 719;
  img.fillRect(left - 8, top - 8, right + 8, bottom + 8, [214, 206, 186], 1);
  img.fillRect(left, top, right, bottom, [78, 92, 112], 1);
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const n = (fbm(x * 0.08, y * 0.08) - 0.5) * 14;
      img.blend(x, y, 74 + n, 88 + n, 108 + n, 1);
    }
  }
  const xs = [34, 142, 244, 348, 446];
  const ys = [294, 398, 513, 609, 719];
  for (const x of xs) {
    for (let y = top; y < bottom; y++) {
      if (y % 10 < 6) img.blend(x, y, 230, 230, 226, 0.7);
    }
  }
  for (const y of ys) {
    for (let x = left; x < right; x++) {
      if (x % 10 < 6) img.blend(x, y, 230, 230, 226, 0.7);
    }
  }
  img.fillRect(right + 8, 470, 520, 548, [232, 220, 168], 1);
  for (let i = 0; i < 5; i++) {
    img.fillRect(456 + i * 12, 492, 466 + i * 12, 526, [214, 164, 36], 1);
  }
}

function city(img, y) {
  const blocks = [
    [36, 48, 28],
    [78, 70, 22],
    [118, 40, 34],
    [168, 62, 26],
    [214, 36, 30],
    [268, 78, 24],
    [318, 50, 32],
    [368, 66, 22],
    [412, 42, 28],
    [462, 58, 24],
  ];
  for (const [x, h, w] of blocks) {
    img.fillRect(x, y - h, x + w, y, [92, 128, 168], 0.55);
    img.fillRect(x + 4, y - h + 8, x + 8, y - h + 14, [214, 230, 246], 0.5);
  }
}

async function paintScoop() {
  const img = new Img();
  sky(img, [64, 168, 236], [186, 226, 250]);
  cloud(img, 90, 78, 1.1);
  cloud(img, 280, 58, 0.9);
  cloud(img, 460, 96, 1);
  city(img, 248);
  hills(img, 236, 18, [92, 156, 78], 0.4);
  hills(img, 268, 14, [74, 138, 64], 1.6);
  ground(img, 300, [214, 176, 112], [168, 122, 68]);
  pineTree(img, 48, 292, 1.15);
  roundTree(img, 118, 300, 1.05, [28, 96, 38], [70, 150, 54], [176, 210, 92]);
  cypressTree(img, 500, 296, 1.05);
  birchTree(img, 430, 304, 0.95);
  autumnTree(img, 86, 330, 0.72);
  pile(img, 292, 478, 118, 64, [112, 68, 32]);
  pile(img, 286, 458, 86, 44, [156, 98, 46]);
  pile(img, 278, 444, 52, 26, [184, 124, 62]);
  rock(img, 198, 500, 1.2);
  rock(img, 392, 508, 1);
  rock(img, 248, 516, 0.8);
  cone(img, 52, 560, 1.15);
  cone(img, 492, 548, 1.05);
  bush(img, 40, 620, 1.2);
  bush(img, 500, 640, 1.1, [74, 140, 58]);
  img.fillRect(70, 700, 150, 716, [232, 196, 64], 1);
  img.fillRect(400, 708, 486, 722, [232, 196, 64], 1);
  return img.save("scoop-field.jpg");
}

async function paintFarm() {
  const img = new Img();
  sky(img, [78, 176, 236], [198, 228, 246]);
  cloud(img, 120, 70, 1);
  cloud(img, 400, 86, 1.15);
  hills(img, 168, 22, [96, 158, 72], 0.8);
  hills(img, 198, 16, [78, 140, 60], 2.1);
  ground(img, 220, [214, 176, 72], [168, 132, 52]);
  for (let y = 230; y < H; y++) {
    const t = (y - 220) / (H - 220);
    const left = mix(168, 8, t);
    const right = mix(376, 536, t);
    for (let x = 0; x < left; x++) {
      const n = (fbm(x * 0.05, y * 0.04) - 0.5) * 18;
      img.blend(x, y, 214 + n, 176 + n * 0.6, 58, 1);
    }
    for (let x = right; x < W; x++) {
      const n = (fbm(x * 0.05, y * 0.04) - 0.5) * 18;
      img.blend(x, y, 206 + n, 168 + n * 0.6, 52, 1);
    }
  }
  roadPersp(img, 220, 210, 78, [176, 132, 78], [92, 140, 62]);
  dashLine(img, 220);
  barn(img, 28, 188);
  pineTree(img, 500, 214, 0.9);
  blossomTree(img, 40, 250, 0.7);
  roundTree(img, 508, 268, 0.72, [28, 96, 38], [70, 150, 54], [176, 210, 92]);
  fence(img, 248);
  bush(img, 36, 700, 1.3, [86, 150, 48]);
  bush(img, 508, 720, 1.2, [72, 138, 52]);
  return img.save("farm-field.jpg");
}

async function paintPuzzle() {
  const img = new Img();
  sky(img, [70, 168, 232], [186, 222, 246]);
  cloud(img, 80, 64, 0.9);
  cloud(img, 430, 78, 1);
  hills(img, 148, 16, [86, 150, 70], 1.2);
  ground(img, 168, [92, 108, 96], [62, 74, 68]);
  garage(img);
  pineTree(img, 28, 196, 0.85);
  cypressTree(img, 516, 200, 0.9);
  roundTree(img, 70, 250, 0.62, [28, 96, 38], [70, 150, 54], [176, 210, 92]);
  board(img);
  cone(img, 470, 640, 1);
  cone(img, 500, 700, 0.9);
  bush(img, 36, 820, 1.2);
  bush(img, 500, 840, 1.15, [68, 132, 54]);
  blossomTree(img, 48, 880, 0.55);
  return img.save("puzzle-field.jpg");
}

async function paintCompact() {
  const img = new Img();
  sky(img, [72, 170, 234], [190, 224, 246]);
  cloud(img, 100, 72, 1);
  cloud(img, 420, 88, 1);
  hills(img, 210, 18, [90, 152, 74], 0.6);
  ground(img, 250, [176, 168, 148], [128, 118, 98]);
  roadPersp(img, 250, 180, 70, [150, 142, 126], [96, 132, 70]);
  pineTree(img, 52, 268, 1);
  oakish(img, 488, 292, 1.15);
  cone(img, 70, 520, 1);
  cone(img, 474, 540, 1);
  rock(img, 90, 640, 1.2);
  bush(img, 40, 760, 1.2);
  return img.save("compact-field.jpg");
}

function oakish(img, x, y, s) {
  roundTree(img, x, y, s, [32, 78, 28], [62, 128, 42], [156, 196, 78]);
}

async function paintMill() {
  const img = new Img();
  sky(img, [68, 160, 220], [180, 214, 236]);
  cloud(img, 140, 70, 1);
  hills(img, 200, 16, [84, 132, 70], 1.4);
  ground(img, 240, [92, 96, 102], [54, 58, 64]);
  roadPersp(img, 240, 190, 72, [64, 68, 74], [48, 52, 56]);
  for (let y = 320; y < H; y += 36) {
    img.fillRect(250, y, 294, y + 8, [214, 196, 72], 0.35);
  }
  cypressTree(img, 48, 262, 1);
  birchTree(img, 498, 292, 1.05);
  cone(img, 78, 500, 1);
  cone(img, 466, 520, 1);
  return img.save("mill-field.jpg");
}

async function paintPave() {
  const img = new Img();
  sky(img, [80, 176, 236], [200, 228, 246]);
  cloud(img, 90, 68, 1);
  cloud(img, 400, 80, 0.9);
  hills(img, 206, 18, [92, 154, 72], 0.3);
  ground(img, 246, [168, 150, 112], [120, 102, 72]);
  roadPersp(img, 246, 186, 68, [48, 50, 54], [214, 176, 72]);
  dashLine(img, 250);
  autumnTree(img, 56, 268, 1);
  blossomTree(img, 492, 272, 0.95);
  cone(img, 64, 510, 1.05);
  cone(img, 480, 530, 1);
  img.fillRect(40, 620, 110, 636, [232, 196, 64], 1);
  return img.save("pave-field.jpg");
}

async function paintHaul() {
  const img = new Img();
  sky(img, [74, 168, 228], [188, 220, 240]);
  cloud(img, 110, 74, 1);
  hills(img, 208, 16, [88, 146, 70], 1.8);
  ground(img, 248, [186, 150, 96], [132, 98, 58]);
  oakish(img, 52, 292, 1.15);
  pineTree(img, 500, 286, 1.05);
  pile(img, 120, 430, 62, 34, [150, 108, 62]);
  pile(img, 272, 410, 66, 36, [138, 136, 128]);
  pile(img, 424, 436, 60, 32, [108, 92, 76]);
  rock(img, 180, 520, 1.3);
  rock(img, 360, 540, 1.1);
  bush(img, 42, 760, 1.2);
  bush(img, 500, 780, 1.15);
  return img.save("haul-field.jpg");
}

async function paintCrush() {
  const img = new Img();
  sky(img, [92, 168, 214], [206, 214, 206]);
  cloud(img, 160, 70, 0.9);
  hills(img, 190, 28, [120, 112, 96], 0.5);
  hills(img, 230, 18, [96, 90, 78], 1.7);
  ground(img, 270, [150, 132, 104], [96, 82, 64]);
  cypressTree(img, 46, 286, 0.9);
  roundTree(img, 500, 290, 0.85, [48, 86, 40], [78, 120, 52], [140, 168, 78]);
  pile(img, 150, 400, 58, 32, [118, 110, 100]);
  pile(img, 400, 392, 62, 34, [104, 98, 90]);
  rock(img, 120, 500, 1.8);
  rock(img, 280, 470, 1.4);
  rock(img, 430, 520, 1.7);
  rock(img, 200, 560, 1.1);
  rock(img, 340, 548, 1.2);
  cone(img, 70, 620, 1);
  return img.save("crush-field.jpg");
}

await paintScoop();
await paintFarm();
await paintPuzzle();
await paintCompact();
await paintMill();
await paintPave();
await paintHaul();
await paintCrush();
