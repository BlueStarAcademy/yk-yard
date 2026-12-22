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
const isGrass = (r, g, b) => g > 108 && g > r + 16 && g > b + 8;
const isDirt = (r, g, b) => r > 168 && g > 118 && b > 62 && b < 176 && r > b + 26 && g > b + 6 && Math.abs(r - g) < 64;
const isTree = (r, g, b) => g > 78 && r < 150 && b < 135 && g > r + 10;
const isRock = (r, g, b) => Math.abs(r - g) < 22 && Math.abs(g - b) < 22 && r > 95 && r < 175;

const hole = new Uint8Array(w * h);
for (const [name, place] of Object.entries(places)) {
  const size = Math.round(512 * place.scale);
  const sprite = await sharp(`public/images/play/${name}.png`).resize(size, size).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (sprite.data[(y * size + x) * 4 + 3] < 16) continue;
      const kx = place.x + x, ky = place.y + y;
      if (kx < 0 || ky < 0 || kx >= w || ky >= h) continue;
      hole[ky * w + kx] = 1;
    }
  }
}
const grown = Uint8Array.from(hole);
for (let y = 450; y < 990; y++) {
  for (let x = 0; x < w; x++) {
    if (!hole[y * w + x]) continue;
    for (let oy = -6; oy <= 10; oy++) for (let ox = -6; ox <= 6; ox++) {
      const nx = x + ox, ny = y + oy;
      if (nx < 0 || ny < 450 || nx >= w || ny >= 990) continue;
      if (nx > 828 && ny > 835) continue;
      grown[ny * w + nx] = 1;
    }
  }
}
hole.set(grown);

// dark leftovers and machine scraps on the horizon and pad
for (let y = 500; y < 980; y++) {
  for (let x = 0; x < w; x++) {
    if (x > 828 && y > 835) continue;
    const [r, g, b] = rgb(x, y);
    const dark = r < 70 && g < 70 && b < 70;
    const scrap = y > 640 && !isDirt(r, g, b) && !isGrass(r, g, b) && !isRock(r, g, b) && !isTree(r, g, b) && !isSky(r, g, b);
    if ((dark && y > 560) || scrap) hole[y * w + x] = 1;
  }
}

// title box only; keep side sky and clouds from the original
for (let y = 58; y < 508; y++) {
  for (let x = 118; x < 824; x++) hole[y * w + x] = 1;
}
// hard hat sits above the title
for (let y = 48; y < 120; y++) for (let x = 390; x < 560; x++) hole[y * w + x] = 1;

function inPad(x, y) {
  const cx = 470, cy = 860, rx = 390, ry = 230;
  const nx = (x - cx) / rx, ny = (y - cy) / ry;
  return nx * nx + ny * ny <= 1;
}
for (let y = 948; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const [r, g, b] = rgb(x, y);
    const corner = (x < 150 || x > w - 150) && y > 1510 && (isGrass(r, g, b) || isTree(r, g, b));
    const side = (x < 150 || x > 790) && y < 1120 && (isGrass(r, g, b) || isTree(r, g, b) || isRock(r, g, b) || inPad(x, y));
    const cone = x >= 18 && x <= 120 && y >= 1020 && y <= 1135 && r > 150 && b < 140;
    const barrier = x >= 785 && y >= 1000 && y <= 1145 && x <= 930;
    if (corner || side || cone || barrier) continue;
    hole[y * w + x] = 1;
  }
}

function skyAt(y) {
  const samples = [];
  for (const x of [20, 36, 52, 70, w - 21, w - 37, w - 53, w - 71]) {
    const c = rgb(x, Math.max(0, Math.min(h - 1, y)));
    if (isSky(...c)) samples.push(c);
  }
  if (!samples.length) return null;
  const avg = [0, 0, 0];
  for (const c of samples) { avg[0] += c[0]; avg[1] += c[1]; avg[2] += c[2]; }
  return avg.map((v) => Math.round(v / samples.length));
}
const skyRows = [];
let last = [24, 156, 248];
for (let y = 0; y < h; y++) {
  skyRows[y] = skyAt(y) || last;
  last = skyRows[y];
}
// smooth row colors
for (let pass = 0; pass < 8; pass++) {
  const next = skyRows.map((c) => c.slice());
  for (let y = 1; y < 520; y++) {
    for (let k = 0; k < 3; k++) next[y][k] = Math.round((skyRows[y - 1][k] + skyRows[y][k] * 2 + skyRows[Math.min(519, y + 1)][k]) / 4);
  }
  for (let y = 0; y < 520; y++) skyRows[y] = next[y];
}

function integral(kind) {
  const stride = w + 1;
  const sumR = new Float64Array(stride * (h + 1));
  const sumG = new Float64Array(stride * (h + 1));
  const sumB = new Float64Array(stride * (h + 1));
  const sumN = new Float64Array(stride * (h + 1));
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
  const x0 = Math.max(0, x - rad), y0 = Math.max(0, y - rad);
  const x1 = Math.min(w - 1, x + rad), y1 = Math.min(h - 1, y + rad);
  const { sumR, sumG, sumB, sumN, stride } = integ;
  const at = (xx, yy) => yy * stride + xx;
  const n = sumN[at(x1 + 1, y1 + 1)] - sumN[at(x0, y1 + 1)] - sumN[at(x1 + 1, y0)] + sumN[at(x0, y0)];
  if (n < 12) return null;
  const grab = (sum) => (sum[at(x1 + 1, y1 + 1)] - sum[at(x0, y1 + 1)] - sum[at(x1 + 1, y0)] + sum[at(x0, y0)]) / n;
  return [grab(sumR), grab(sumG), grab(sumB)];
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
  const idx = qx[qi], x = idx % w, y = (idx / w) | 0;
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
  for (let x = 0; x < w; x++) {
    if (!hole[y * w + x]) continue;
    const o = (y * w + x) * 3;
    if (y < 512) {
      const c = skyRows[y];
      out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2];
      continue;
    }
    if (y < 648) {
      const si = srcIndex[y * w + x] * 3;
      out[o] = src[si]; out[o + 1] = src[si + 1]; out[o + 2] = src[si + 2];
      continue;
    }
    const dirt = windowAvg(dirtI, x, Math.min(y, 940), 52);
    const grass = windowAvg(grassI, Math.min(140, Math.max(8, x < w / 2 ? 40 : w - 40)), Math.min(Math.max(y, 1000), 1100), 36);
    const c = inPad(x, y) && dirt ? dirt : grass || dirt;
    const grain = ((x * 13 + y * 7) % 7) - 3;
    out[o] = Math.max(0, Math.min(255, Math.round(c[0] + grain)));
    out[o + 1] = Math.max(0, Math.min(255, Math.round(c[1] + grain * 0.6)));
    out[o + 2] = Math.max(0, Math.min(255, Math.round(c[2] + grain * 0.3)));
  }
}

for (let pass = 0; pass < 3; pass++) {
  const soft = Buffer.from(out);
  for (let y = 512; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (!hole[y * w + x]) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
        const i = ((y + oy) * w + (x + ox)) * 3;
        r += out[i]; g += out[i + 1]; b += out[i + 2]; n++;
      }
      const o = (y * w + x) * 3;
      soft[o] = Math.round(r / n);
      soft[o + 1] = Math.round(g / n);
      soft[o + 2] = Math.round(b / n);
    }
  }
  soft.copy(out);
}

await sharp(out, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-full-v7.png");
let white = 0;
for (let y = 180; y < 420; y++) for (let x = 160; x < 780; x++) {
  const i = (y * w + x) * 3;
  if (out[i] > 230 && out[i + 1] > 230 && out[i + 2] > 230) white++;
}
console.log("v7 center white", white);
