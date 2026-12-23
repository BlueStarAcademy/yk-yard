import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/images/ui";
const SIZE = 256;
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
      .resize(168, 168, { kernel: "lanczos3" })
      .png()
      .toFile(dest);
    console.log(file);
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
  for (let y = Math.floor(cy - hh - 3); y <= Math.ceil(cy + hh + 3); y++) {
    for (let x = Math.floor(cx - hw - 3); x <= Math.ceil(cx + hw + 3); x++) {
      const d = sdRoundRect(x + 0.5, y + 0.5, cx, cy, hw, hh, rad);
      const cover = clamp(0.85 - d);
      if (cover <= 0) continue;
      const col = colorAt(x + 0.5, y + 0.5, d);
      img.blend(x, y, col[0], col[1], col[2], cover * (col[3] ?? 1));
    }
  }
}

function ellipse(img, cx, cy, rx, ry, colorAt) {
  for (let y = Math.floor(cy - ry - 3); y <= Math.ceil(cy + ry + 3); y++) {
    for (let x = Math.floor(cx - rx - 3); x <= Math.ceil(cx + rx + 3); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d = Math.hypot(dx, dy);
      const cover = clamp((1.03 - d) * Math.min(rx, ry) * 0.85);
      if (cover <= 0) continue;
      const col = colorAt(dx, dy, d, x + 0.5, y + 0.5);
      img.blend(x, y, col[0], col[1], col[2], cover * (col[3] ?? 1));
    }
  }
}

function lit(base, dx, dy, lift = 0.28) {
  const shade = clamp(0.62 - dx * 0.22 - dy * 0.28 + lift);
  const spec = Math.pow(clamp(0.55 - Math.hypot(dx + 0.35, dy + 0.42)), 3) * 70;
  return [
    clamp(base[0] * shade + spec, 0, 255),
    clamp(base[1] * shade + spec, 0, 255),
    clamp(base[2] * shade + spec * 0.85, 0, 255),
    base[3] ?? 1,
  ];
}

function shadow(img) {
  ellipse(img, 128, 214, 62, 14, (dx, dy, d) => [28, 18, 8, 0.38 * (1 - d)]);
}

function rimRound(img, cx, cy, hw, hh, rad) {
  fillRoundRect(img, cx, cy, hw + 4, hh + 4, rad + 2.4, () => [48, 32, 14, 0.92]);
}

function rimEllipse(img, cx, cy, rx, ry) {
  ellipse(img, cx, cy, rx + 3.4, ry + 3.4, () => [48, 32, 14, 0.92]);
}

function outlineRound(img, cx, cy, hw, hh, rad, color) {
  fillRoundRect(img, cx, cy, hw + 3.2, hh + 3.2, rad + 2, () => color);
}

function paintMission() {
  const img = new Img(SIZE, SIZE);
  shadow(img);
  rimEllipse(img, 78, 150, 22, 34);
  rimEllipse(img, 178, 150, 22, 34);
  rimRound(img, 128, 148, 58, 46, 10);
  ellipse(img, 78, 150, 22, 34, (dx, dy) => lit([214, 176, 92], dx, dy));
  ellipse(img, 178, 150, 22, 34, (dx, dy) => lit([196, 148, 62], dx, dy));
  fillRoundRect(img, 128, 148, 58, 46, 10, (x, y) => {
    const t = clamp((y - 104) / 90);
    return lit([248, 236, 206], (x - 128) / 70, t - 0.4, 0.34);
  });
  fillRoundRect(img, 128, 118, 46, 8, 3, () => [232, 214, 168, 1]);
  fillRoundRect(img, 112, 142, 28, 3.2, 1.4, () => [176, 142, 86, 1]);
  fillRoundRect(img, 118, 156, 34, 3.2, 1.4, () => [176, 142, 86, 1]);
  fillRoundRect(img, 114, 170, 24, 3.2, 1.4, () => [176, 142, 86, 1]);
  ellipse(img, 162, 176, 20, 20, (dx, dy) => lit([196, 36, 46], dx, dy, 0.2));
  ellipse(img, 162, 176, 11, 11, (dx, dy) => lit([232, 72, 64], dx, dy, 0.35));
  fillRoundRect(img, 162, 176, 7, 2.4, 1, () => [255, 236, 210, 1]);
  return img;
}

function paintGear() {
  const img = new Img(SIZE, SIZE);
  shadow(img);
  rimEllipse(img, 178, 86, 36, 36);
  ellipse(img, 178, 86, 36, 36, (dx, dy) => lit([222, 176, 58], dx, dy, 0.3));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const tx = 178 + Math.cos(a) * 34;
    const ty = 86 + Math.sin(a) * 34;
    rimRound(img, tx, ty, 8, 8, 2);
    fillRoundRect(img, tx, ty, 7, 7, 2, (x, y) => lit([236, 192, 70], (x - tx) / 12, (y - ty) / 12));
  }
  ellipse(img, 178, 86, 36, 36, (dx, dy) => lit([222, 176, 58], dx, dy, 0.3));
  ellipse(img, 178, 86, 14, 14, (dx, dy) => lit([86, 64, 28], dx, dy));
  rimRound(img, 104, 176, 58, 16, 8);
  fillRoundRect(img, 104, 176, 56, 14, 7, (x, y) => lit([46, 50, 58], (x - 104) / 64, (y - 176) / 18));
  for (const x of [62, 104, 146]) {
    rimEllipse(img, x, 184, 15, 15);
    ellipse(img, x, 184, 14, 14, (dx, dy) => lit([30, 32, 38], dx, dy));
    ellipse(img, x, 184, 5, 5, () => [214, 218, 224, 1]);
  }
  rimRound(img, 108, 146, 44, 24, 8);
  fillRoundRect(img, 108, 146, 42, 22, 7, (x, y) => lit([244, 188, 44], (x - 108) / 50, (y - 146) / 28));
  rimRound(img, 88, 118, 24, 22, 6);
  fillRoundRect(img, 88, 118, 22, 20, 5, (x, y) => lit([238, 178, 36], (x - 88) / 28, (y - 118) / 24));
  fillRoundRect(img, 86, 114, 14, 11, 3, (x, y) => lit([118, 196, 230], (x - 86) / 18, (y - 114) / 14, 0.42));
  rimRound(img, 156, 112, 30, 8, 3);
  fillRoundRect(img, 156, 112, 28, 6, 3, (x, y) => lit([232, 176, 40], (x - 156) / 32, (y - 112) / 10));
  rimRound(img, 186, 136, 8, 26, 3);
  fillRoundRect(img, 186, 136, 6, 24, 3, (x, y) => lit([188, 124, 28], (x - 186) / 10, (y - 136) / 28));
  rimRound(img, 172, 162, 24, 12, 4);
  fillRoundRect(img, 172, 162, 22, 10, 3, (x, y) => lit([112, 72, 26], (x - 172) / 26, (y - 162) / 14));
  return img;
}

function paintCollect() {
  const img = new Img(SIZE, SIZE);
  shadow(img);
  rimRound(img, 128, 168, 62, 36, 8);
  fillRoundRect(img, 128, 168, 62, 36, 8, (x, y) => lit([156, 98, 42], (x - 128) / 70, (y - 168) / 42));
  fillRoundRect(img, 128, 138, 66, 10, 4, (x, y) => lit([196, 138, 64], (x - 128) / 74, (y - 138) / 14));
  fillRoundRect(img, 78, 112, 18, 28, 4, (x, y) => lit([132, 82, 36], (x - 78) / 22, (y - 112) / 32));
  fillRoundRect(img, 178, 112, 18, 28, 4, (x, y) => lit([132, 82, 36], (x - 178) / 22, (y - 112) / 32));
  ellipse(img, 104, 128, 24, 16, (dx, dy) => lit([168, 112, 52], dx, dy));
  ellipse(img, 132, 118, 26, 18, (dx, dy) => lit([154, 160, 168], dx, dy, 0.32));
  ellipse(img, 156, 128, 18, 13, (dx, dy) => lit([112, 118, 128], dx, dy));
  fillRoundRect(img, 150, 108, 16, 8, 2, (x, y) => lit([196, 204, 214], (x - 150) / 20, (y - 108) / 12, 0.4));
  ellipse(img, 118, 108, 14, 10, (dx, dy) => lit([232, 184, 58], dx, dy, 0.4));
  return img;
}

function paintEmergency() {
  const img = new Img(SIZE, SIZE);
  shadow(img);
  ellipse(img, 128, 78, 28, 28, (dx, dy, d) => [255, 92, 64, 0.22 * (1 - d)]);
  rimRound(img, 118, 156, 54, 22, 8);
  fillRoundRect(img, 118, 156, 54, 22, 8, (x, y) => lit([242, 186, 42], (x - 118) / 62, (y - 156) / 28));
  fillRoundRect(img, 86, 140, 22, 20, 6, (x, y) => lit([236, 176, 36], (x - 86) / 28, (y - 140) / 24));
  fillRoundRect(img, 84, 138, 13, 10, 3, (x, y) => lit([70, 92, 120], (x - 84) / 16, (y - 138) / 14));
  fillRoundRect(img, 150, 124, 26, 7, 3, (x, y) => lit([232, 176, 40], (x - 150) / 30, (y - 124) / 10));
  fillRoundRect(img, 176, 140, 7, 20, 3, (x, y) => lit([176, 116, 28], (x - 176) / 10, (y - 140) / 24));
  ellipse(img, 86, 176, 13, 13, (dx, dy) => lit([32, 34, 40], dx, dy));
  ellipse(img, 132, 176, 13, 13, (dx, dy) => lit([32, 34, 40], dx, dy));
  ellipse(img, 86, 176, 5, 5, () => [214, 218, 224, 1]);
  ellipse(img, 132, 176, 5, 5, () => [214, 218, 224, 1]);
  ellipse(img, 128, 96, 18, 18, (dx, dy) => lit([255, 214, 72], dx, dy, 0.45));
  ellipse(img, 128, 96, 8, 8, () => [255, 252, 240, 1]);
  fillRoundRect(img, 128, 118, 4, 12, 2, () => [255, 196, 64, 1]);
  return img;
}

function paintShop() {
  const img = new Img(SIZE, SIZE);
  shadow(img);
  rimRound(img, 128, 168, 58, 32, 6);
  fillRoundRect(img, 128, 168, 58, 32, 6, (x, y) => lit([255, 244, 220], (x - 128) / 66, (y - 168) / 38));
  fillRoundRect(img, 128, 128, 68, 16, 5, (x, y) => lit([196, 42, 48], (x - 128) / 76, (y - 128) / 20));
  for (let i = 0; i < 5; i++) {
    fillRoundRect(img, 78 + i * 25, 128, 8, 16, 2, () => [255, 236, 186, 1]);
  }
  fillRoundRect(img, 104, 164, 16, 18, 3, (x, y) => lit([92, 164, 214], (x - 104) / 20, (y - 164) / 22));
  fillRoundRect(img, 146, 168, 16, 14, 3, (x, y) => lit([232, 184, 58], (x - 146) / 20, (y - 168) / 18));
  ellipse(img, 176, 150, 12, 12, (dx, dy) => lit([242, 196, 64], dx, dy, 0.4));
  ellipse(img, 176, 150, 6, 6, () => [255, 236, 160, 1]);
  fillRoundRect(img, 128, 104, 8, 16, 2, () => [120, 78, 36, 1]);
  return img;
}

await paintMission().save("dock-mission.png");
await paintGear().save("dock-gear.png");
await paintCollect().save("dock-collect.png");
await paintEmergency().save("dock-emergency.png");
await paintShop().save("dock-shop.png");
