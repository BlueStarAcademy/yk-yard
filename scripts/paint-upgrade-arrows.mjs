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
    const ix = x | 0;
    const iy = y | 0;
    if (a <= 0.002 || ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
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
    await sharp(this.data, { raw: { width: this.w, height: this.h, channels: 4 } })
      .trim({ threshold: 8 })
      .extend({ top: 4, bottom: 4, left: 4, right: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(dest);
    console.log(file);
  }
}

function chevronCover(px, py, cx, tip, half, thick, slope) {
  const dx = Math.abs(px - cx);
  const ridge = tip + dx * slope;
  const inner = Math.min(py - ridge, ridge + thick - py, half - dx);
  if (dx > half + 1.2 || py < ridge - 1.2 || py > ridge + thick + 1.2) return 0;
  return clamp(inner + 0.85);
}

function paintChevron(img, cx, tip, half, thick, slope, colorAt) {
  const y0 = Math.floor(tip - 2);
  const y1 = Math.ceil(tip + thick + half * slope + 2);
  const x0 = Math.floor(cx - half - 2);
  const x1 = Math.ceil(cx + half + 2);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const cover = chevronCover(x + 0.5, y + 0.5, cx, tip, half, thick, slope);
      if (cover <= 0) continue;
      const col = colorAt(x + 0.5, y + 0.5);
      img.blend(x, y, col[0], col[1], col[2], cover * (col[3] ?? 1));
    }
  }
}

const img = new Img(128, 160);
const cx = 64;

function outline() {
  return [92, 52, 8, 1];
}
paintChevron(img, cx, 28, 42, 28, 0.78, outline);
paintChevron(img, cx, 70, 42, 28, 0.78, outline);

function gold(x, y, tip) {
  const along = clamp((y - tip) / 24);
  const side = clamp(0.55 - (x - cx) / 90);
  const shine = clamp(1 - Math.abs(x - (cx - 10)) / 18) * clamp(1 - (y - tip) / 16);
  return [
    mix(214, 255, side) + shine * 18,
    mix(148, 226, side) + shine * 16,
    mix(28, 92, side) + shine * 10,
    1,
  ];
}
paintChevron(img, cx, 34, 34, 18, 0.78, (x, y) => gold(x, y, 34));
paintChevron(img, cx, 76, 34, 18, 0.78, (x, y) => gold(x, y, 76));

paintChevron(img, cx, 37, 24, 4, 0.78, () => [255, 248, 214, 0.72]);
paintChevron(img, cx, 79, 24, 4, 0.78, () => [255, 248, 214, 0.58]);

await img.save("upgrade-arrows.png");
