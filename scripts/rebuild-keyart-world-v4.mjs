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
const rgb = (x, y) => {
  const i = (y * w + x) * 3;
  return [src[i], src[i + 1], src[i + 2]];
};
const isSky = (r, g, b) => b > 176 && g > 125 && b > r + 30;
const isCloudPix = (r, g, b) => (r > 205 && g > 214 && b > 214) || (r > 150 && g > 200 && b > 230 && r < 235);
const isGrass = (r, g, b) => g > 108 && g > r + 16 && g > b + 8;
const isDirt = (r, g, b) => r > 168 && g > 118 && b > 62 && b < 176 && r > b + 26 && g > b + 6 && Math.abs(r - g) < 64;
const isTree = (r, g, b) => g > 78 && r < 150 && b < 135 && g > r + 10;
const isRock = (r, g, b) => Math.abs(r - g) < 22 && Math.abs(g - b) < 22 && r > 95 && r < 175;
const isBackdrop = (r, g, b) => isSky(r, g, b) || isCloudPix(r, g, b) || isGrass(r, g, b) || isDirt(r, g, b) || isTree(r, g, b) || isRock(r, g, b);

const hole = new Uint8Array(w * h);
for (const [name, place] of Object.entries(places)) {
  const size = Math.round(512 * place.scale);
  const sprite = await sharp(`public/images/play/${name}.png`).resize(size, size).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (sprite.data[(y * size + x) * 4 + 3] < 20) continue;
      const kx = place.x + x;
      const ky = place.y + y;
      if (kx < 0 || ky < 0 || kx >= w || ky >= h) continue;
      hole[ky * w + kx] = 1;
    }
  }
  const left = Math.max(0, place.x - 6);
  const top = Math.max(place.y, 630);
  const right = Math.min(w - 1, place.x + size + 6);
  const bottom = Math.min(h - 1, place.y + size + 14);
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (x > 828 && y > 835 && y < 990) continue;
      const c = rgb(x, y);
      const shadow = c[0] < 155 && c[1] < 125 && c[2] < 95 && c[0] > 35;
      if (!isBackdrop(...c) || shadow) hole[y * w + x] = 1;
    }
  }
}

const grown = Uint8Array.from(hole);
for (let y = 460; y < 980; y++) {
  for (let x = 0; x < w; x++) {
    if (!hole[y * w + x]) continue;
    for (let oy = -5; oy <= 8; oy++) {
      for (let ox = -5; ox <= 5; ox++) {
        const nx = x + ox;
        const ny = y + oy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        if (nx > 828 && ny > 835 && ny < 990) continue;
        grown[ny * w + nx] = 1;
      }
    }
  }
}
hole.set(grown);

const cloud = new Uint8Array(w * h);
const cq = [];
const pushCloud = (x, y) => {
  if (x < 0 || y < 0 || x >= w || y > 520) return;
  const idx = y * w + x;
  if (cloud[idx]) return;
  if (!isCloudPix(...rgb(x, y))) return;
  cloud[idx] = 1;
  cq.push(idx);
};
for (let y = 40; y < 420; y++) {
  for (let x = 0; x < w; x++) {
    if (x > 180 && x < 760) continue;
    const c = rgb(x, y);
    if (c[0] > 230 && c[1] > 235 && c[2] > 235) pushCloud(x, y);
  }
}
for (let i = 0; i < cq.length; i++) {
  const idx = cq[i];
  const x = idx % w;
  const y = (idx / w) | 0;
  pushCloud(x + 1, y);
  pushCloud(x - 1, y);
  pushCloud(x, y + 1);
  pushCloud(x, y - 1);
}

for (let y = 48; y < 512; y++) {
  for (let x = 0; x < w; x++) if (!cloud[y * w + x]) hole[y * w + x] = 1;
}

for (let y = 948; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const c = rgb(x, y);
    const corner = (x < 140 || x > w - 140) && y > 1520 && (isGrass(...c) || isTree(...c));
    const side = (x < 175 || x > 766) && y < 1170 && (isGrass(...c) || isTree(...c) || isRock(...c));
    const cone = x < 150 && y > 1005 && y < 1135 && c[0] > 170 && c[1] > 55 && c[2] < 125;
    const barrier = x > 760 && y > 990 && y < 1150 && c[0] > 140;
    if (corner || side || cone || barrier) continue;
    hole[y * w + x] = 1;
  }
}

function skyRow(y) {
  let r = 0, g = 0, b = 0, n = 0;
  for (const x of [16, 28, 40, w - 17, w - 29, w - 41]) {
    const c = rgb(x, Math.min(24, y));
    r += c[0]; g += c[1]; b += c[2]; n++;
  }
  const t = Math.max(0, Math.min(1, (y - 40) / 470));
  return [Math.round(r / n + t * 70), Math.min(255, Math.round(g / n + t * 36)), Math.min(255, Math.round(b / n + t * 8))];
}

function integral(kind) {
  const sumR = new Float64Array((w + 1) * (h + 1));
  const sumG = new Float64Array((w + 1) * (h + 1));
  const sumB = new Float64Array((w + 1) * (h + 1));
  const sumN = new Float64Array((w + 1) * (h + 1));
  const stride = w + 1;
  for (let y = 1; y <= h; y++) {
    for (let x = 1; x <= w; x++) {
      const c = rgb(x - 1, y - 1);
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
  const x0 = Math.max(0, x - rad);
  const y0 = Math.max(0, y - rad);
  const x1 = Math.min(w - 1, x + rad);
  const y1 = Math.min(h - 1, y + rad);
  const { sumR, sumG, sumB, sumN, stride } = integ;
  const at = (xx, yy) => yy * stride + xx;
  const n = sumN[at(x1 + 1, y1 + 1)] - sumN[at(x0, y1 + 1)] - sumN[at(x1 + 1, y0)] + sumN[at(x0, y0)];
  if (n < 8) return null;
  return [
    (sumR[at(x1 + 1, y1 + 1)] - sumR[at(x0, y1 + 1)] - sumR[at(x1 + 1, y0)] + sumR[at(x0, y0)]) / n,
    (sumG[at(x1 + 1, y1 + 1)] - sumG[at(x0, y1 + 1)] - sumG[at(x1 + 1, y0)] + sumG[at(x0, y0)]) / n,
    (sumB[at(x1 + 1, y1 + 1)] - sumB[at(x0, y1 + 1)] - sumB[at(x1 + 1, y0)] + sumB[at(x0, y0)]) / n,
  ];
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
  const x = i % w;
  const y = (i / w) | 0;
  if ((x && hole[i - 1]) || (x + 1 < w && hole[i + 1]) || (y && hole[i - w]) || (y + 1 < h && hole[i + w])) qx.push(i);
}
for (let i = 0; i < qx.length; i++) {
  const idx = qx[i];
  const x = idx % w;
  const y = (idx / w) | 0;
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
  const sky = y < 512 ? skyRow(y) : null;
  for (let x = 0; x < w; x++) {
    if (!hole[y * w + x]) continue;
    const o = (y * w + x) * 3;
    if (sky) {
      out[o] = sky[0];
      out[o + 1] = sky[1];
      out[o + 2] = sky[2];
      continue;
    }
    const dirt = y > 630 && y < 1130 && x > 60 && x < 880 ? windowAvg(dirtI, x, y, 42) : null;
    const grass = dirt ? null : windowAvg(grassI, x, Math.min(y, 1120), 56);
    const c = dirt || grass;
    if (c) {
      const grain = ((x * 13 + y * 7) % 9) - 4;
      out[o] = Math.max(0, Math.min(255, Math.round(c[0] + grain)));
      out[o + 1] = Math.max(0, Math.min(255, Math.round(c[1] + grain * 0.6)));
      out[o + 2] = Math.max(0, Math.min(255, Math.round(c[2] + grain * 0.3)));
    } else {
      const si = srcIndex[y * w + x] * 3;
      out[o] = src[si];
      out[o + 1] = src[si + 1];
      out[o + 2] = src[si + 2];
    }
  }
}

const soft = Buffer.from(out);
for (let y = 513; y < h - 1; y++) {
  for (let x = 1; x < w - 1; x++) {
    if (!hole[y * w + x]) continue;
    let r = 0, g = 0, b = 0;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const i = ((y + oy) * w + (x + ox)) * 3;
        r += out[i];
        g += out[i + 1];
        b += out[i + 2];
      }
    }
    const o = (y * w + x) * 3;
    soft[o] = Math.round(out[o] * 0.4 + (r / 9) * 0.6);
    soft[o + 1] = Math.round(out[o + 1] * 0.4 + (g / 9) * 0.6);
    soft[o + 2] = Math.round(out[o + 2] * 0.4 + (b / 9) * 0.6);
  }
}

const preview = Buffer.alloc(w * h * 3);
for (let i = 0; i < w * h; i++) {
  if (hole[i]) {
    preview[i * 3] = 255;
    preview[i * 3 + 1] = 0;
    preview[i * 3 + 2] = 220;
  } else {
    preview[i * 3] = src[i * 3];
    preview[i * 3 + 1] = src[i * 3 + 1];
    preview[i * 3 + 2] = src[i * 3 + 2];
  }
}
await sharp(preview, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-mask-v4.png");
await sharp(soft, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-full-v4.png");
console.log("v4", "clouds", cloud.reduce((s, v) => s + v, 0));
