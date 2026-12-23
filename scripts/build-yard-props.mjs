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
  const n00 = hash(x0, y0);
  const n10 = hash(x0 + 1, y0);
  const n01 = hash(x0, y0 + 1);
  const n11 = hash(x0 + 1, y0 + 1);
  return mix(mix(n00, n10, sx), mix(n01, n11, sx), sy);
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

function shadow(img, cx, cy, rx, ry, alpha = 0.34) {
  const x0 = Math.floor(cx - rx - 2);
  const x1 = Math.ceil(cx + rx + 2);
  const y0 = Math.floor(cy - ry - 2);
  const y1 = Math.ceil(cy + ry + 2);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d >= 1) continue;
      const fall = (1 - d) ** 1.35;
      img.blend(x, y, 22, 48, 28, alpha * fall);
    }
  }
}

function ellipse(img, cx, cy, rx, ry, color, alpha = 1) {
  const x0 = Math.floor(cx - rx - 2);
  const x1 = Math.ceil(cx + rx + 2);
  const y0 = Math.floor(cy - ry - 2);
  const y1 = Math.ceil(cy + ry + 2);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d = Math.sqrt(dx * dx + dy * dy);
      const cover = clamp(1.15 - d * 1.15);
      if (cover <= 0) continue;
      img.blend(x, y, color[0], color[1], color[2], alpha * cover);
    }
  }
}

function sphereCluster(img, spheres, dark, mid, light) {
  let minX = img.w;
  let minY = img.h;
  let maxX = 0;
  let maxY = 0;
  for (const [cx, cy, r] of spheres) {
    minX = Math.min(minX, cx - r - 3);
    minY = Math.min(minY, cy - r - 3);
    maxX = Math.max(maxX, cx + r + 3);
    maxY = Math.max(maxY, cy + r + 3);
  }
  minX = Math.max(0, Math.floor(minX));
  minY = Math.max(0, Math.floor(minY));
  maxX = Math.min(img.w - 1, Math.ceil(maxX));
  maxY = Math.min(img.h - 1, Math.ceil(maxY));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      let cover = 0;
      let nx = 0;
      let ny = 0;
      let nz = 1;
      let best = -1;
      for (const [cx, cy, r] of spheres) {
        const dx = (x + 0.5 - cx) / r;
        const dy = (y + 0.5 - cy) / r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= 1.04) continue;
        const edge = (1 - Math.sqrt(d2)) * r;
        const c = clamp(edge / 1.5);
        if (c > cover) cover = c;
        if (c > best) {
          best = c;
          nx = dx;
          ny = dy;
          nz = Math.sqrt(Math.max(0, 1 - Math.min(1, d2)));
        }
      }
      if (cover <= 0) continue;
      const lit = clamp(nx * -0.38 + ny * -0.52 + nz * 0.78);
      const grain = noise(x * 0.11, y * 0.11) * 0.08;
      const shade = clamp(lit + grain);
      let r = mix(dark[0], mid[0], shade);
      let g = mix(dark[1], mid[1], shade);
      let b = mix(dark[2], mid[2], shade);
      if (shade > 0.7) {
        const t = (shade - 0.7) / 0.3;
        r = mix(r, light[0], t * 0.85);
        g = mix(g, light[1], t * 0.85);
        b = mix(b, light[2], t * 0.7);
      }
      if (ny > 0.42) {
        r *= 0.82;
        g *= 0.86;
        b *= 0.8;
      }
      img.blend(x, y, r, g, b, cover);
    }
  }

  for (const [cx, cy, r] of spheres) {
    const count = Math.max(6, Math.round(r / 4));
    for (let i = 0; i < count; i++) {
      const ang = hash(cx + i, cy) * Math.PI * 2;
      const rad = hash(cy, cx + i * 3) * r * 0.62;
      const lx = cx + Math.cos(ang) * rad;
      const ly = cy + Math.sin(ang) * rad * 0.86;
      const dx = (lx - cx) / r;
      const dy = (ly - cy) / r;
      const lit = clamp(dx * -0.3 + dy * -0.45 + 0.55);
      const col = lit > 0.62 ? light : lit > 0.4 ? mid : dark;
      ellipse(img, lx, ly, 3.2 + hash(i, cx) * 2.4, 2.4 + hash(i, cy) * 1.6, col, 0.55);
    }
  }
}

function trunk(img, x, top, bottom, topW, botW) {
  for (let y = Math.floor(top); y <= Math.ceil(bottom); y++) {
    const t = clamp((y - top) / (bottom - top));
    const half = mix(topW, botW, t) * 0.5;
    const cx = x + Math.sin(t * 2.4) * 1.4;
    for (let px = Math.floor(cx - half - 2); px <= Math.ceil(cx + half + 2); px++) {
      const dx = (px + 0.5 - cx) / half;
      const cover = clamp(1.2 - Math.abs(dx) * 1.2);
      if (cover <= 0) continue;
      const grain = noise(px * 0.18, y * 0.07);
      const side = clamp(0.55 - dx * 0.55);
      const r = mix(78, 156, side) + grain * 18;
      const g = mix(42, 98, side) + grain * 10;
      const b = mix(24, 52, side);
      img.blend(px, y, r, g, b, cover);
    }
  }
}

function paintTree(file, w, h, kind) {
  const img = new Img(w, h);
  shadow(img, w * 0.5, h * 0.93, w * 0.28, h * 0.035, 0.32);
  if (kind === "round") {
    trunk(img, w * 0.5, h * 0.56, h * 0.9, w * 0.08, w * 0.12);
    sphereCluster(
      img,
      [
        [w * 0.5, h * 0.36, w * 0.27],
        [w * 0.34, h * 0.43, w * 0.18],
        [w * 0.66, h * 0.42, w * 0.185],
        [w * 0.42, h * 0.25, w * 0.17],
        [w * 0.59, h * 0.24, w * 0.165],
        [w * 0.5, h * 0.48, w * 0.2],
        [w * 0.29, h * 0.34, w * 0.13],
        [w * 0.71, h * 0.33, w * 0.13],
        [w * 0.5, h * 0.18, w * 0.14],
        [w * 0.38, h * 0.52, w * 0.12],
        [w * 0.62, h * 0.51, w * 0.12],
      ],
      [28, 96, 38],
      [70, 162, 54],
      [176, 216, 92],
    );
  } else {
    trunk(img, w * 0.5, h * 0.6, h * 0.91, w * 0.07, w * 0.11);
    sphereCluster(
      img,
      [
        [w * 0.5, h * 0.48, w * 0.2],
        [w * 0.5, h * 0.36, w * 0.19],
        [w * 0.5, h * 0.24, w * 0.16],
        [w * 0.39, h * 0.42, w * 0.13],
        [w * 0.61, h * 0.4, w * 0.13],
        [w * 0.4, h * 0.3, w * 0.12],
        [w * 0.6, h * 0.28, w * 0.12],
        [w * 0.5, h * 0.15, w * 0.12],
        [w * 0.5, h * 0.55, w * 0.15],
        [w * 0.36, h * 0.5, w * 0.11],
        [w * 0.64, h * 0.49, w * 0.11],
      ],
      [24, 88, 42],
      [54, 146, 58],
      [156, 206, 96],
    );
  }
  return img.save(file);
}

function paintBush(file) {
  const w = 280;
  const h = 200;
  const img = new Img(w, h);
  shadow(img, 140, 176, 86, 12, 0.3);
  sphereCluster(
    img,
    [
      [140, 112, 58],
      [92, 122, 42],
      [190, 120, 44],
      [118, 92, 36],
      [164, 90, 34],
      [140, 136, 34],
    ],
    [26, 90, 36],
    [64, 154, 50],
    [168, 212, 88],
  );
  return img.save(file);
}

function paintRock(file) {
  const w = 240;
  const h = 180;
  const img = new Img(w, h);
  shadow(img, 120, 154, 78, 12, 0.3);
  const cx = 120;
  const cy = 96;
  for (let y = 28; y < 160; y++) {
    for (let x = 28; x < 214; x++) {
      const ang = Math.atan2(y - cy, x - cx);
      const rad = 62 + Math.sin(ang * 3.1) * 8 + Math.sin(ang * 5.4 + 1.1) * 5 + Math.sin(ang * 8.2) * 3;
      const dx = x - cx;
      const dy = (y - cy) * 1.18;
      const d = Math.hypot(dx, dy);
      const cover = clamp((rad - d) / 2.2);
      if (cover <= 0) continue;
      const nx = dx / rad;
      const ny = dy / rad;
      const lit = clamp(0.42 - nx * 0.38 - ny * 0.55);
      const grain = noise(x * 0.09, y * 0.09);
      let r = mix(92, 196, lit) + grain * 16;
      let g = mix(86, 186, lit) + grain * 12;
      let b = mix(78, 168, lit) + grain * 8;
      if (d > rad - 8 && ny > 0.15) {
        r *= 0.72;
        g *= 0.72;
        b *= 0.7;
      }
      if (noise(x * 0.04, y * 0.05) > 0.72 && lit > 0.4) {
        r = mix(r, 92, 0.25);
        g = mix(g, 120, 0.3);
        b = mix(b, 70, 0.2);
      }
      img.blend(x, y, r, g, b, cover);
    }
  }
  ellipse(img, 92, 78, 18, 7, [236, 232, 224], 0.28);
  return img.save(file);
}

function petal(img, cx, cy, rx, ry, rot, color) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  for (let y = Math.floor(cy - ry - rx); y <= Math.ceil(cy + ry + rx); y++) {
    for (let x = Math.floor(cx - rx - ry); x <= Math.ceil(cx + rx + ry); x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const lx = dx * c + dy * s;
      const ly = -dx * s + dy * c;
      const d = Math.hypot(lx / rx, ly / ry);
      const cover = clamp(1.2 - d * 1.2);
      if (cover <= 0) continue;
      const lit = clamp(0.55 - ly * 0.25);
      img.blend(x, y, color[0] * (0.75 + lit * 0.3), color[1] * (0.75 + lit * 0.3), color[2] * (0.75 + lit * 0.3), cover);
    }
  }
}

function paintFlower(file, petalColor, centerColor) {
  const w = 180;
  const h = 180;
  const img = new Img(w, h);
  shadow(img, 90, 158, 42, 9, 0.26);
  for (let y = 92; y < 154; y++) {
    const t = (y - 92) / 62;
    const cx = 90 + Math.sin(t * 3) * 3;
    for (let x = 82; x < 100; x++) {
      const cover = clamp(1.4 - Math.abs(x - cx) / 2.4);
      if (cover <= 0) continue;
      img.blend(x, y, 46, 130, 48, cover);
    }
  }
  petal(img, 72, 118, 16, 7, -0.7, [52, 140, 52]);
  petal(img, 110, 112, 15, 7, 0.6, [62, 154, 58]);
  const heads = [
    [90, 62, 1],
    [68, 78, 0.78],
    [114, 80, 0.74],
  ];
  for (const [hx, hy, sc] of heads) {
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 - 0.3;
      petal(img, hx + Math.cos(ang) * 14 * sc, hy + Math.sin(ang) * 12 * sc, 13 * sc, 9 * sc, ang, petalColor);
    }
    ellipse(img, hx, hy, 8 * sc, 8 * sc, centerColor, 1);
    ellipse(img, hx - 2, hy - 2, 3 * sc, 3 * sc, [255, 248, 210], 0.7);
  }
  return img.save(file);
}

function paintCone(file) {
  const w = 180;
  const h = 240;
  const img = new Img(w, h);
  shadow(img, 90, 214, 48, 11, 0.3);
  ellipse(img, 90, 196, 46, 14, [168, 62, 12], 1);
  ellipse(img, 90, 192, 40, 11, [214, 86, 18], 1);
  for (let y = 36; y < 196; y++) {
    const t = (y - 36) / 160;
    const half = mix(7, 38, t);
    const cx = 90;
    for (let x = Math.floor(cx - half - 2); x <= Math.ceil(cx + half + 2); x++) {
      const dx = (x + 0.5 - cx) / half;
      const cover = clamp(1.25 - Math.abs(dx) * 1.25);
      if (cover <= 0) continue;
      const band = y > 92 && y < 112 || y > 146 && y < 166;
      const lit = clamp(0.62 - dx * 0.38);
      let r;
      let g;
      let b;
      if (band) {
        r = mix(214, 255, lit);
        g = mix(206, 247, lit);
        b = mix(190, 232, lit);
      } else {
        r = mix(176, 255, lit);
        g = mix(62, 146, lit);
        b = mix(16, 58, lit);
      }
      img.blend(x, y, r, g, b, cover);
    }
  }
  ellipse(img, 90, 38, 8, 6, [255, 176, 96], 1);
  return img.save(file);
}

function paintBarrier(file) {
  const w = 320;
  const h = 200;
  const img = new Img(w, h);
  shadow(img, 160, 176, 108, 12, 0.28);
  const post = (x) => {
    for (let y = 78; y < 168; y++) {
      for (let px = x; px < x + 16; px++) {
        const lit = clamp(1 - (px - x) / 16);
        img.blend(px, y, mix(70, 210, lit), mix(78, 220, lit), mix(90, 230, lit), 1);
      }
    }
    ellipse(img, x + 8, 78, 9, 5, [226, 232, 240], 1);
  };
  post(62);
  post(242);
  const rail = (y0, y1, colorA, colorB, stripe) => {
    for (let y = y0; y < y1; y++) {
      for (let x = 34; x < 286; x++) {
        const edge = x < 40 || x > 280 || y < y0 + 2 || y > y1 - 3;
        let col = edge ? colorB : colorA;
        if (stripe && Math.floor((x + (y - y0) * 1.6) / 16) % 2 === 0) col = [28, 32, 40];
        const lit = y < y0 + 5 ? 1.12 : 1;
        img.blend(x, y, clamp(col[0] * lit, 0, 255), clamp(col[1] * lit, 0, 255), clamp(col[2] * lit, 0, 255), 1);
      }
    }
  };
  rail(58, 92, [245, 196, 28], [168, 120, 12], true);
  rail(100, 128, [36, 42, 54], [18, 22, 30], false);
  return img.save(file);
}

function paintDrum(file, top, body, dark) {
  const w = 180;
  const h = 220;
  const img = new Img(w, h);
  shadow(img, 90, 196, 46, 11, 0.3);
  for (let y = 62; y < 186; y++) {
    const t = (y - 62) / 124;
    const half = 40;
    for (let x = 46; x < 134; x++) {
      const dx = (x + 0.5 - 90) / half;
      if (Math.abs(dx) > 1) continue;
      const cover = clamp((1 - Math.abs(dx)) * 8);
      const lit = clamp(0.58 - dx * 0.42);
      const rib = (y > 96 && y < 104) || (y > 142 && y < 150);
      const shade = rib ? 0.72 : 1;
      img.blend(
        x,
        y,
        mix(dark[0], body[0], lit) * shade,
        mix(dark[1], body[1], lit) * shade,
        mix(dark[2], body[2], lit) * shade,
        Math.min(1, cover),
      );
    }
    if (t > 0.98) break;
  }
  ellipse(img, 90, 186, 40, 12, dark, 1);
  ellipse(img, 90, 64, 42, 16, top, 1);
  ellipse(img, 90, 64, 28, 10, [20, 24, 32], 0.35);
  ellipse(img, 78, 58, 12, 5, [255, 255, 255], 0.28);
  return img.save(file);
}

function paintLamp(file, on) {
  const w = 180;
  const h = 320;
  const img = new Img(w, h);
  shadow(img, 72, 292, 34, 9, 0.28);
  ellipse(img, 72, 286, 22, 8, [51, 65, 85], 1);
  for (let y = 72; y < 286; y++) {
    for (let x = 64; x < 82; x++) {
      const lit = clamp(1 - (x - 64) / 18);
      img.blend(x, y, mix(71, 226, lit), mix(85, 232, lit), mix(105, 240, lit), 1);
    }
  }
  for (let x = 72; x < 128; x++) {
    for (let y = 72; y < 84; y++) img.blend(x, y, 51, 65, 85, 1);
  }
  for (let y = 78; y < 108; y++) {
    for (let x = 112; x < 148; x++) {
      const lit = y < 86 ? 1.1 : 0.85;
      img.blend(x, y, 30 * lit, 36 * lit, 48 * lit, 1);
    }
  }
  ellipse(img, 130, 112, 16, 10, on ? [255, 214, 92] : [148, 163, 184], 1);
  if (on) {
    ellipse(img, 130, 122, 28, 16, [253, 224, 120], 0.28);
    ellipse(img, 130, 108, 8, 5, [255, 250, 220], 0.8);
  }
  return img.save(file);
}

function paintPallet(file) {
  const w = 260;
  const h = 160;
  const img = new Img(w, h);
  shadow(img, 130, 132, 92, 12, 0.28);
  const board = (x0, y0, x1, y1, color) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const grain = noise(x * 0.08, y * 0.2);
        img.blend(x, y, color[0] + grain * 18, color[1] + grain * 12, color[2] + grain * 6, 1);
      }
    }
  };
  board(42, 78, 218, 96, [122, 74, 34]);
  board(42, 104, 218, 122, [104, 62, 28]);
  for (let i = 0; i < 5; i++) {
    const x = 48 + i * 34;
    board(x, 58, x + 26, 124, [186, 128, 68]);
    for (let y = 62; y < 78; y++) {
      for (let px = x + 2; px < x + 24; px++) img.blend(px, y, 214, 164, 98, 0.55);
    }
  }
  return img.save(file);
}

function paintSign(file, board, accent, ready) {
  const w = 280;
  const h = 260;
  const img = new Img(w, h);
  shadow(img, 140, 236, 28, 8, 0.26);
  for (let y = 108; y < 232; y++) {
    for (let x = 130; x < 150; x++) {
      const lit = clamp(1 - (x - 130) / 20);
      img.blend(x, y, mix(68, 120, lit), mix(52, 92, lit), mix(36, 64, lit), 1);
    }
  }
  for (let y = 42; y < 122; y++) {
    for (let x = 36; x < 244; x++) {
      const border = x < 44 || x > 236 || y < 50 || y > 114;
      const col = border ? [28, 24, 22] : board;
      img.blend(x, y, col[0], col[1], col[2], 1);
    }
  }
  for (let y = 62; y < 102; y++) {
    for (let x = 54; x < 226; x++) img.blend(x, y, accent[0], accent[1], accent[2], 1);
  }
  if (ready) {
    for (let i = 0; i < 22; i++) {
      const x = 112 + i;
      const y = i < 8 ? 84 + i : 92 - (i - 8);
      for (let t = -2; t <= 2; t++) img.blend(x, y + t, 20, 64, 32, 1);
    }
  } else {
    ellipse(img, 140, 78, 10, 10, [40, 28, 16], 1);
    for (let y = 78; y < 96; y++) {
      for (let x = 132; x < 148; x++) img.blend(x, y, 40, 28, 16, 1);
    }
    ellipse(img, 140, 82, 4, 4, accent, 1);
  }
  return img.save(file);
}

await paintTree("tree-round.png", 320, 420, "round");
await paintTree("tree-tall.png", 280, 460, "tall");
await paintBush("bush.png");
await paintRock("rock.png");
await paintFlower("flower-pink.png", [244, 114, 182], [254, 240, 180]);
await paintFlower("flower-yellow.png", [250, 204, 21], [255, 247, 200]);
await paintFlower("flower-rose.png", [249, 168, 212], [255, 228, 236]);
await paintCone("cone.png");
await paintBarrier("barrier.png");
await paintDrum("drum-blue.png", [96, 165, 250], [37, 99, 235], [29, 78, 216]);
await paintDrum("drum-red.png", [248, 113, 113], [220, 38, 38], [153, 27, 27]);
await paintDrum("drum-yellow.png", [253, 224, 71], [234, 179, 8], [161, 98, 7]);
await paintLamp("lamp-on.png", true);
await paintLamp("lamp-off.png", false);
await paintPallet("pallet.png");
await paintSign("sign-locked.png", [153, 27, 27], [245, 196, 28], false);
await paintSign("sign-ready.png", [29, 78, 216], [253, 224, 71], true);
