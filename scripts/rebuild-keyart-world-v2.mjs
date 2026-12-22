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
const at = (x, y) => (y * w + x) * 3;

function rgb(x, y) {
  const i = at(x, y);
  return [src[i], src[i + 1], src[i + 2]];
}
function isSky(r, g, b) {
  return b > 168 && g > 110 && b > r + 22 && b + 12 >= g;
}
function isCloud(r, g, b) {
  return r > 214 && g > 220 && b > 220 && Math.abs(r - b) < 36;
}
function isGrass(r, g, b) {
  return g > 100 && g > r + 14 && g > b + 6;
}
function isDirt(r, g, b) {
  return r > 160 && g > 112 && b > 55 && b < 180 && r > b + 24 && g > b + 4 && Math.abs(r - g) < 70;
}
function isTree(r, g, b) {
  return g > 70 && g > r + 8 && g >= b && r < 150 && b < 140;
}

const machine = new Uint8Array(w * h);
for (const [name, place] of Object.entries(places)) {
  const size = Math.round(512 * place.scale);
  const sprite = await sharp(`public/images/play/${name}.png`).resize(size, size).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (sprite.data[(y * size + x) * 4 + 3] < 28) continue;
      const kx = place.x + x;
      const ky = place.y + y;
      if (kx < 0 || ky < 0 || kx >= w || ky >= h) continue;
      machine[ky * w + kx] = 1;
    }
  }
}

function dilate(mask, radius, down) {
  const next = new Uint8Array(mask);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let oy = -radius; oy <= radius + down; oy++) {
        for (let ox = -radius; ox <= radius; ox++) {
          if (ox * ox + Math.min(oy, 0) * Math.min(oy, 0) > radius * radius && oy <= radius) continue;
          const nx = x + ox;
          const ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          next[ny * w + nx] = 1;
        }
      }
    }
  }
  mask.set(next);
}
dilate(machine, 9, 12);

// keep side clouds and sky; drop title, hat, stars, confetti
const skyKeep = new Uint8Array(w * h);
const queue = [];
const pushSky = (x, y) => {
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const idx = y * w + x;
  if (skyKeep[idx]) return;
  const [r, g, b] = rgb(x, y);
  if (!isSky(r, g, b) && !isCloud(r, g, b)) return;
  skyKeep[idx] = 1;
  queue.push(idx);
};
for (let x = 0; x < w; x++) {
  pushSky(x, 0);
  pushSky(x, 40);
}
for (let y = 0; y < 530; y++) {
  pushSky(0, y);
  pushSky(w - 1, y);
}
let qh = 0;
while (qh < queue.length) {
  const idx = queue[qh++];
  const x = idx % w;
  const y = (idx / w) | 0;
  pushSky(x + 1, y);
  pushSky(x - 1, y);
  pushSky(x, y + 1);
  pushSky(x, y - 1);
}

const hole = new Uint8Array(w * h);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const idx = y * w + x;
    if (machine[idx]) hole[idx] = 1;
    if (y >= 58 && y < 505 && !skyKeep[idx]) hole[idx] = 1;
  }
}

// UI cards and button. Keep grass, bushes, cone, barrier, flowers, stars on the sides.
for (let y = 952; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const [r, g, b] = rgb(x, y);
    const side = x < 175 || x > 766;
    const foliage = isGrass(r, g, b) || isTree(r, g, b);
    const cone = x < 160 && y < 1135 && r > 165 && g > 55 && g < 195 && b < 125 && r > g;
    const barrier = x > 755 && y < 1155 && ((r > 165 && g > 60 && b < 135) || (r > 205 && g > 195 && b > 170) || (r > 70 && r < 160 && g > 35 && g < 120 && b < 80));
    const flower = foliage || (r > 220 && g > 200 && b < 120) || (r > 230 && g > 230 && b > 210);
    if (side && (foliage || cone || barrier || flower)) continue;
    if (side && y > 1480 && (foliage || isTree(r, g, b))) continue;
    hole[y * w + x] = 1;
  }
}

const maskPng = Buffer.alloc(w * h * 3);
for (let i = 0; i < w * h; i++) {
  if (hole[i]) {
    maskPng[i * 3] = 255;
    maskPng[i * 3 + 1] = 0;
    maskPng[i * 3 + 2] = 220;
  } else {
    maskPng[i * 3] = src[i * 3];
    maskPng[i * 3 + 1] = src[i * 3 + 1];
    maskPng[i * 3 + 2] = src[i * 3 + 2];
  }
}
await sharp(maskPng, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-mask-v2.png");

const out = Buffer.from(src);
const known = new Uint8Array(w * h);
for (let i = 0; i < w * h; i++) known[i] = hole[i] ? 0 : 1;

// sky fill from a clean vertical sample of the top band, blended across x
function skyAt(x, y) {
  const sy = 12 + Math.round((Math.min(y, 500) / 500) * 28);
  const sx = Math.max(0, Math.min(w - 1, x));
  // walk sideways until a kept sky pixel on a nearby clean row
  for (let dy = 0; dy < 40; dy++) {
    const yy = Math.max(0, sy - dy);
    const [r, g, b] = rgb(sx, yy);
    if (isSky(r, g, b)) return [r, g, b];
  }
  return [40, 160, 245];
}

// propagate nearest known pixel
const srcIndex = new Int32Array(w * h);
const qx = [];
for (let i = 0; i < w * h; i++) {
  if (!known[i]) continue;
  srcIndex[i] = i;
  const x = i % w;
  const y = (i / w) | 0;
  if ((x && !known[i - 1]) || (x + 1 < w && !known[i + 1]) || (y && !known[i - w]) || (y + 1 < h && !known[i + w])) qx.push(i);
}
qh = 0;
while (qh < qx.length) {
  const idx = qx[qh++];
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

const dirtTex = await sharp("art/regions/p-dirtB.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const grassTex = await sharp("art/regions/grass-found.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });

function texSample(tex, x, y) {
  const tw = tex.info.width;
  const th = tex.info.height;
  const i = ((y % th) * tw + (x % tw)) * 3;
  return [tex.data[i], tex.data[i + 1], tex.data[i + 2]];
}

for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const idx = y * w + x;
    if (!hole[idx]) continue;
    const o = idx * 3;
    if (y < 505) {
      const [r, g, b] = skyAt(x, y);
      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      continue;
    }
    const si = srcIndex[idx] * 3;
    const sr = src[si], sg = src[si + 1], sb = src[si + 2];
    const dirtish = isDirt(sr, sg, sb) || (y > 640 && y < 1120 && x > 90 && x < 850 && !isGrass(sr, sg, sb) && !isSky(sr, sg, sb));
    if (dirtish && y < 1145) {
      const [tr, tg, tb] = texSample(dirtTex, x * 2, y * 2);
      out[o] = Math.round(sr * 0.78 + tr * 0.22);
      out[o + 1] = Math.round(sg * 0.78 + tg * 0.22);
      out[o + 2] = Math.round(sb * 0.78 + tb * 0.22);
    } else if (isGrass(sr, sg, sb) || y >= 1120) {
      const [tr, tg, tb] = texSample(grassTex, x, y);
      const baseR = isGrass(sr, sg, sb) ? sr : 126;
      const baseG = isGrass(sr, sg, sb) ? sg : 176;
      const baseB = isGrass(sr, sg, sb) ? sb : 62;
      out[o] = Math.round(baseR * 0.72 + tr * 0.28);
      out[o + 1] = Math.round(baseG * 0.72 + tg * 0.28);
      out[o + 2] = Math.round(baseB * 0.72 + tb * 0.28);
    } else {
      out[o] = sr;
      out[o + 1] = sg;
      out[o + 2] = sb;
    }
  }
}

// soften only filled pixels so seams don't stay blocky
const soft = Buffer.from(out);
for (let y = 1; y < h - 1; y++) {
  for (let x = 1; x < w - 1; x++) {
    const idx = y * w + x;
    if (!hole[idx]) continue;
    let r = 0, g = 0, b = 0, n = 0;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const i = ((y + oy) * w + (x + ox)) * 3;
        r += out[i];
        g += out[i + 1];
        b += out[i + 2];
        n++;
      }
    }
    const o = idx * 3;
    soft[o] = Math.round(r / n);
    soft[o + 1] = Math.round(g / n);
    soft[o + 2] = Math.round(b / n);
  }
}

await sharp(soft, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-full-v2.png");
await sharp(soft, { raw: { width: w, height: h, channels: 3 } })
  .extract({ left: 0, top: 0, width: w, height: 1500 })
  .resize(900, 1400, { fit: "cover", position: "top" })
  .png()
  .toFile("art/world/rebuild-yard-v2.png");
console.log("v2 written");
