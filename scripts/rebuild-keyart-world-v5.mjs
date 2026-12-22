import sharp from "sharp";

const places = {
  yanmar: { scale: 0.51, x: 14, y: 472 },
  johndeere: { scale: 0.49, x: 254, y: 472 },
  manitou: { scale: 0.45, x: 464, y: 472 },
  wirtgen: { scale: 0.47, x: 684, y: 512 },
  voegle: { scale: 0.46, x: 20, y: 722 },
  gehl: { scale: 0.43, x: 250, y: 730 },
  hamm: { scale: 0.44, x: 458, y: 726 },
  kleemann: { scale: 0.47, x: 686, y: 702 },
};

const key = await sharp("public/images/play/keyart.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = key.info.width;
const h = key.info.height;
const src = key.data;
const rgb = (buf, x, y) => {
  const i = (y * w + x) * 3;
  return [buf[i], buf[i + 1], buf[i + 2]];
};
const isSky = (r, g, b) => b > 176 && g > 125 && b > r + 30;
const isGrass = (r, g, b) => g > 108 && g > r + 16 && g > b + 8;
const isDirt = (r, g, b) => r > 168 && g > 118 && b > 62 && b < 176 && r > b + 26 && g > b + 6 && Math.abs(r - g) < 64;
const isTree = (r, g, b) => g > 78 && r < 150 && b < 135 && g > r + 10;
const isRock = (r, g, b) => Math.abs(r - g) < 22 && Math.abs(g - b) < 22 && r > 95 && r < 175;
const isWhite = (r, g, b) => r > 228 && g > 232 && b > 232;

const hole = new Uint8Array(w * h);
for (const [name, place] of Object.entries(places)) {
  const size = Math.round(512 * place.scale);
  const sprite = await sharp(`public/images/play/${name}.png`).resize(size, size).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (sprite.data[(y * size + x) * 4 + 3] < 18) continue;
      const kx = place.x + x;
      const ky = place.y + y;
      if (kx < 0 || ky < 0 || kx >= w || ky >= h) continue;
      hole[ky * w + kx] = 1;
    }
  }
}

const grown = Uint8Array.from(hole);
for (let y = 450; y < 990; y++) {
  for (let x = 0; x < w; x++) {
    if (!hole[y * w + x]) continue;
    for (let oy = -4; oy <= 7; oy++) {
      for (let ox = -4; ox <= 4; ox++) {
        const nx = x + ox;
        const ny = y + oy;
        if (nx < 0 || ny < 450 || nx >= w || ny >= h) continue;
        if (nx > 828 && ny > 835 && ny < 990) continue;
        grown[ny * w + nx] = 1;
      }
    }
  }
}
hole.set(grown);

// leftover non-ground pixels sitting on the pad
for (let y = 650; y < 980; y++) {
  for (let x = 40; x < 900; x++) {
    if (x > 828 && y > 835) continue;
    if (hole[y * w + x]) continue;
    const [r, g, b] = rgb(src, x, y);
    const ground = isDirt(r, g, b) || isGrass(r, g, b) || isRock(r, g, b) || isTree(r, g, b);
    const shadow = r < 160 && g < 130 && b < 100;
    if (!ground || shadow) hole[y * w + x] = 1;
  }
}

const cloud = new Uint8Array(w * h);
const cq = [];
const pushCloud = (x, y) => {
  if (x < 0 || y < 0 || x >= w || y > 500) return;
  const idx = y * w + x;
  if (cloud[idx]) return;
  if (!isWhite(...rgb(src, x, y))) return;
  cloud[idx] = 1;
  cq.push(idx);
};
for (let y = 30; y < 430; y++) {
  for (let x = 0; x < w; x++) {
    if (x > 190 && x < 750) continue;
    if (isWhite(...rgb(src, x, y))) pushCloud(x, y);
  }
}
for (let i = 0; i < cq.length; i++) {
  const x = cq[i] % w;
  const y = (cq[i] / w) | 0;
  pushCloud(x + 1, y);
  pushCloud(x - 1, y);
  pushCloud(x, y + 1);
  pushCloud(x, y - 1);
}
// keep soft cloud rims next to the white core
const cloudRim = Uint8Array.from(cloud);
for (let y = 1; y < 500; y++) {
  for (let x = 1; x < w - 1; x++) {
    if (!cloud[y * w + x]) continue;
    for (let oy = -2; oy <= 2; oy++) {
      for (let ox = -2; ox <= 2; ox++) {
        const nx = x + ox;
        const ny = y + oy;
        const [r, g, b] = rgb(src, nx, ny);
        if (r > 175 && g > 205 && b > 220) cloudRim[ny * w + nx] = 1;
      }
    }
  }
}

for (let y = 48; y < 512; y++) {
  for (let x = 0; x < w; x++) if (!cloudRim[y * w + x]) hole[y * w + x] = 1;
}

for (let y = 948; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const [r, g, b] = rgb(src, x, y);
    const corner = (x < 150 || x > w - 150) && y > 1510 && (isGrass(r, g, b) || isTree(r, g, b));
    const side = (x < 180 || x > 760) && y < 1165 && (isGrass(r, g, b) || isTree(r, g, b));
    const cone = x < 155 && y > 1000 && y < 1140 && r > 165 && g > 50 && b < 130;
    const barrier = x > 755 && y > 985 && y < 1155 && (r > 150 || g > 140);
    if (corner || side || cone || barrier) continue;
    hole[y * w + x] = 1;
  }
}

function skyRow(y) {
  let r = 0, g = 0, b = 0, n = 0;
  const sy = Math.min(y, 500);
  for (const x of [12, 24, 36, w - 13, w - 25, w - 37]) {
    const c = rgb(src, x, sy);
    if (isSky(...c)) {
      r += c[0]; g += c[1]; b += c[2]; n++;
    }
  }
  if (!n) {
    for (const x of [12, 24, w - 13, w - 25]) {
      const c = rgb(src, x, 20);
      r += c[0]; g += c[1]; b += c[2]; n++;
    }
    const t = Math.max(0, (y - 30) / 480);
    return [Math.round(r / n + t * 78), Math.min(255, Math.round(g / n + t * 40)), Math.min(255, Math.round(b / n + 4))];
  }
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
}

function integral(kind) {
  const stride = w + 1;
  const sumR = new Float64Array(stride * (h + 1));
  const sumG = new Float64Array(stride * (h + 1));
  const sumB = new Float64Array(stride * (h + 1));
  const sumN = new Float64Array(stride * (h + 1));
  for (let y = 1; y <= h; y++) {
    for (let x = 1; x <= w; x++) {
      const c = rgb(src, x - 1, y - 1);
      const use = !hole[(y - 1) * w + (x - 1)] && kind(c[0], c[1], c[2]) ? 1 : 0;
      const i = y * stride + x;
      sumR[i] = c[0] * use + sumR[i - 1] + sumR[i - stride] - sumR[i - stride - 1];
      sumG[i] = c[1] * use + sumG[i - 1] + sumG[i - stride] - sumG[i - stride - 1];
      sumB[i] = c[2] * use + sumB[i - 1] + sumB[i - stride] - sumB[i - stride - 1];
      sumN[i] = use + sumN[i - 1] + sumN[i - stride] - sumN[i - stride - 1];
    }
  }
  return { sumR, sumG, sumB, sumN, stride };
}
function windowAvg(integ, x, y, rad) {
  const x0 = Math.max(0, x - rad), y0 = Math.max(0, y - rad);
  const x1 = Math.min(w - 1, x + rad), y1 = Math.min(h - 1, y + rad);
  const { sumR, sumG, sumB, sumN, stride } = integ;
  const at = (xx, yy) => yy * stride + xx;
  const n = sumN[at(x1 + 1, y1 + 1)] - sumN[at(x0, y1 + 1)] - sumN[at(x1 + 1, y0)] + sumN[at(x0, y0)];
  if (n < 10) return null;
  const grab = (sum) => (sum[at(x1 + 1, y1 + 1)] - sum[at(x0, y1 + 1)] - sum[at(x1 + 1, y0)] + sum[at(x0, y0)]) / n;
  return [grab(sumR), grab(sumG), grab(sumB), n];
}
const dirtI = integral(isDirt);
const grassI = integral(isGrass);

const known = new Uint8Array(w * h);
const srcIndex = new Int32Array(w * h);
const qx = [];
for (let i = 0; i < w * h; i++) {
  if (hole[i]) continue;
  known[i] = 1;
  srcIndex[i] = i;
  const x = i % w, y = (i / w) | 0;
  if ((x && hole[i - 1]) || (x + 1 < w && hole[i + 1]) || (y && hole[i - w]) || (y + 1 < h && hole[i + w])) qx.push(i);
}
for (let qi = 0; qi < qx.length; qi++) {
  const idx = qx[qi];
  const x = idx % w, y = (idx / w) | 0;
  for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
    const ni = ny * w + nx;
    if (known[ni]) continue;
    known[ni] = 1;
    srcIndex[ni] = srcIndex[idx];
    qx.push(ni);
  }
}

const out = Buffer.from(src);
for (let y = 0; y < h; y++) {
  const sky = y >= 48 && y < 512 ? skyRow(y) : null;
  for (let x = 0; x < w; x++) {
    if (!hole[y * w + x]) continue;
    const o = (y * w + x) * 3;
    if (y < 512) {
      const c = sky || skyRow(y);
      out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2];
      continue;
    }
    const dirt = windowAvg(dirtI, x, y, 38);
    const grass = windowAvg(grassI, x, y, 46);
    let c = null;
    if (dirt && (!grass || dirt[3] >= grass[3])) c = dirt;
    else if (grass) c = grass;
    if (c) {
      const grain = ((x * 13 + y * 7) % 7) - 3;
      out[o] = Math.max(0, Math.min(255, Math.round(c[0] + grain)));
      out[o + 1] = Math.max(0, Math.min(255, Math.round(c[1] + grain * 0.6)));
      out[o + 2] = Math.max(0, Math.min(255, Math.round(c[2] + grain * 0.3)));
    } else {
      const si = srcIndex[y * w + x] * 3;
      out[o] = src[si]; out[o + 1] = src[si + 1]; out[o + 2] = src[si + 2];
    }
  }
}

for (let pass = 0; pass < 2; pass++) {
  const soft = Buffer.from(out);
  for (let y = 513; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (!hole[y * w + x]) continue;
      let r = 0, g = 0, b = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const i = ((y + oy) * w + (x + ox)) * 3;
        r += out[i]; g += out[i + 1]; b += out[i + 2];
      }
      const o = (y * w + x) * 3;
      soft[o] = Math.round(r / 9);
      soft[o + 1] = Math.round(g / 9);
      soft[o + 2] = Math.round(b / 9);
    }
  }
  soft.copy(out);
}

await sharp(out, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-full-v5.png");
const preview = Buffer.alloc(w * h * 3);
for (let i = 0; i < w * h; i++) {
  preview[i * 3] = hole[i] ? 255 : src[i * 3];
  preview[i * 3 + 1] = hole[i] ? 0 : src[i * 3 + 1];
  preview[i * 3 + 2] = hole[i] ? 220 : src[i * 3 + 2];
}
await sharp(preview, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-mask-v5.png");
console.log("v5 clouds", cloud.reduce((s, v) => s + v, 0));
