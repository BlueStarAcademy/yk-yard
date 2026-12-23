import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/images/ui";
fs.mkdirSync(OUT, { recursive: true });

function clamp(v, a = 0, b = 1) {
  return Math.max(a, Math.min(b, v));
}

function mix(a, b, t) {
  return a + (b - a) * t;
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

function sdRoundRect(px, py, cx, cy, hw, hh, rad) {
  const dx = Math.abs(px - cx) - (hw - rad);
  const dy = Math.abs(py - cy) - (hh - rad);
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - rad;
}

function fillRoundRect(img, cx, cy, hw, hh, rad, colorAt) {
  const x0 = Math.floor(cx - hw - 2);
  const x1 = Math.ceil(cx + hw + 2);
  const y0 = Math.floor(cy - hh - 2);
  const y1 = Math.ceil(cy + hh + 2);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = sdRoundRect(x + 0.5, y + 0.5, cx, cy, hw, hh, rad);
      const cover = clamp(0.65 - d);
      if (cover <= 0) continue;
      const col = colorAt(x + 0.5, y + 0.5, d);
      img.blend(x, y, col[0], col[1], col[2], cover * (col[3] ?? 1));
    }
  }
}

function ellipse(img, cx, cy, rx, ry, colorAt) {
  const x0 = Math.floor(cx - rx - 2);
  const x1 = Math.ceil(cx + rx + 2);
  const y0 = Math.floor(cy - ry - 2);
  const y1 = Math.ceil(cy + ry + 2);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d = Math.hypot(dx, dy);
      const cover = clamp((1.02 - d) * Math.min(rx, ry));
      if (cover <= 0) continue;
      const col = colorAt(dx, dy, d);
      img.blend(x, y, col[0], col[1], col[2], cover * (col[3] ?? 1));
    }
  }
}

function chevron(img, cx, top, width, thick, colorAt) {
  const half = width / 2;
  for (let y = Math.floor(top); y <= Math.ceil(top + thick + half); y++) {
    for (let x = Math.floor(cx - half - 2); x <= Math.ceil(cx + half + 2); x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const dx = Math.abs(px - cx);
      const ridge = top + dx * 0.72;
      const inside = py >= ridge && py <= ridge + thick && dx <= half;
      const edge = Math.min(py - ridge, ridge + thick - py, half - dx);
      const cover = inside ? clamp(edge + 0.7) : clamp(0.7 - Math.max(ridge - py, py - (ridge + thick), dx - half));
      if (cover <= 0) continue;
      const col = colorAt(px, py, (py - ridge) / thick);
      img.blend(x, y, col[0], col[1], col[2], cover * (col[3] ?? 1));
    }
  }
}

async function paintUpgrade() {
  const w = 160;
  const h = 220;
  const img = new Img(w, h);
  fillRoundRect(img, 80, 118, 58, 86, 28, (x, y, d) => {
    const lit = clamp(0.55 - (x - 80) * 0.006 - (y - 118) * 0.004);
    return [mix(92, 168, lit), mix(58, 112, lit), mix(18, 42, lit), 0.28];
  });
  fillRoundRect(img, 80, 108, 54, 82, 26, (x, y) => {
    const t = clamp((y - 28) / 160);
    const side = clamp(0.5 - (x - 80) / 120);
    const r = mix(168, 255, side) * (1 - t * 0.18);
    const g = mix(112, 214, side) * (1 - t * 0.12);
    const b = mix(28, 92, side);
    return [r, g, b, 1];
  });
  fillRoundRect(img, 80, 108, 44, 70, 20, (x, y) => {
    const t = clamp((y - 40) / 130);
    const shine = clamp(1 - Math.hypot((x - 62) / 36, (y - 62) / 28));
    return [mix(18, 46, t) + shine * 40, mix(92, 168, 1 - t) + shine * 30, mix(42, 78, t) + shine * 16, 1];
  });
  fillRoundRect(img, 80, 78, 34, 10, 8, () => [255, 244, 196, 0.28]);
  const gold = (x, y, v) => {
    const lit = clamp(0.72 - v * 0.35 - (x - 80) * 0.004);
    return [mix(186, 255, lit), mix(132, 226, lit), mix(28, 120, lit), 1];
  };
  chevron(img, 80, 78, 52, 16, gold);
  chevron(img, 80, 112, 52, 16, gold);
  chevron(img, 80, 82, 40, 5, () => [255, 248, 214, 0.55]);
  chevron(img, 80, 116, 40, 5, () => [255, 248, 214, 0.45]);
  ellipse(img, 58, 52, 10, 5, () => [255, 252, 230, 0.55]);
  await img.save("upgrade-mark.png");
}

function paintIconBase(img) {
  ellipse(img, 64, 108, 40, 10, () => [20, 16, 10, 0.22]);
}

async function paintDirt() {
  const img = new Img(128, 128);
  paintIconBase(img);
  ellipse(img, 64, 78, 42, 26, (dx, dy, d) => {
    const lit = clamp(0.62 - dx * 0.28 - dy * 0.4);
    return [mix(122, 214, lit), mix(74, 156, lit), mix(32, 78, lit), 1];
  });
  ellipse(img, 48, 66, 16, 10, () => [232, 184, 106, 0.9]);
  ellipse(img, 78, 74, 12, 8, () => [168, 104, 48, 0.7]);
  ellipse(img, 54, 58, 7, 4, () => [255, 226, 170, 0.55]);
  await img.save("icon-dirt.png");
}

async function paintGravel() {
  const img = new Img(128, 128);
  paintIconBase(img);
  const stones = [
    [46, 78, 18, 14, 150],
    [70, 70, 22, 16, 196],
    [86, 84, 14, 12, 132],
    [58, 88, 13, 10, 214],
  ];
  for (const [cx, cy, rx, ry, tone] of stones) {
    ellipse(img, cx, cy, rx, ry, (dx, dy) => {
      const lit = clamp(0.58 - dx * 0.3 - dy * 0.42);
      const v = tone + lit * 40;
      return [v, v - 4, v - 10, 1];
    });
  }
  ellipse(img, 64, 62, 6, 4, () => [248, 250, 252, 0.7]);
  await img.save("icon-gravel.png");
}

async function paintSteel() {
  const img = new Img(128, 128);
  paintIconBase(img);
  for (let i = 0; i < 3; i++) {
    const y = 52 + i * 16;
    fillRoundRect(img, 64, y, 42, 6, 5, (x, py) => {
      const lit = clamp(0.7 - (py - y) * 0.08);
      const tone = i === 1 ? 168 : 110;
      return [tone * lit + 40, tone * lit + 48, tone * lit + 58, 1];
    });
    ellipse(img, 28, y, 5, 5, () => [226, 232, 240, 1]);
  }
  await img.save("icon-steel.png");
}

async function paintTruck() {
  const img = new Img(128, 128);
  paintIconBase(img);
  fillRoundRect(img, 46, 70, 22, 20, 6, (x, y) => {
    const lit = clamp(0.65 - (y - 70) * 0.02);
    return [mix(24, 70, lit), mix(70, 140, lit), mix(150, 230, lit), 1];
  });
  fillRoundRect(img, 78, 74, 28, 16, 5, (x, y) => {
    const lit = clamp(0.7 - (y - 74) * 0.02);
    return [mix(180, 250, lit), mix(140, 210, lit), mix(20, 70, lit), 1];
  });
  fillRoundRect(img, 40, 64, 10, 7, 3, () => [125, 211, 252, 1]);
  ellipse(img, 42, 92, 10, 10, () => [28, 32, 40, 1]);
  ellipse(img, 86, 92, 10, 10, () => [28, 32, 40, 1]);
  ellipse(img, 42, 92, 4, 4, () => [203, 213, 225, 1]);
  ellipse(img, 86, 92, 4, 4, () => [203, 213, 225, 1]);
  await img.save("icon-truck.png");
}

async function paintPart() {
  const img = new Img(128, 128);
  paintIconBase(img);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const cx = 64 + Math.cos(ang) * 28;
    const cy = 68 + Math.sin(ang) * 28;
    fillRoundRect(img, cx, cy, 8, 8, 3, () => [148, 163, 184, 1]);
  }
  ellipse(img, 64, 68, 26, 26, (dx, dy) => {
    const lit = clamp(0.55 - dx * 0.25 - dy * 0.35);
    return [mix(70, 160, lit), mix(82, 176, lit), mix(98, 196, lit), 1];
  });
  ellipse(img, 64, 68, 12, 12, () => [226, 232, 240, 1]);
  ellipse(img, 64, 68, 6, 6, () => [51, 65, 85, 1]);
  await img.save("icon-part.png");
}

await paintUpgrade();
await paintDirt();
await paintGravel();
await paintSteel();
await paintTruck();
await paintPart();
