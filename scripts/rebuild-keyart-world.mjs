import sharp from "sharp";

const src = "public/images/play/keyart.png";
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;
const px = (x, y) => (y * w + x) * 3;

const machines = {
  yanmar: {
    crop: { left: 8, top: 468, width: 286, height: 240 },
    poly: [
      [10, 176], [16, 138], [22, 108], [30, 96], [56, 94], [80, 114], [104, 78], [142, 38],
      [170, 10], [198, 8], [216, 30], [202, 72], [192, 98], [222, 104], [248, 122], [248, 150],
      [228, 168], [206, 168], [196, 152], [200, 188], [176, 226], [146, 236], [42, 236],
      [16, 214], [8, 192],
    ],
  },
  johndeere: {
    crop: { left: 248, top: 488, width: 252, height: 220 },
    poly: [
      [36, 112], [42, 82], [68, 60], [86, 34], [100, 16], [148, 8], [176, 20], [190, 50],
      [208, 72], [220, 102], [216, 152], [194, 182], [158, 206], [108, 210], [58, 196],
      [36, 170], [30, 140],
    ],
  },
  manitou: {
    crop: { left: 478, top: 468, width: 246, height: 240 },
    poly: [
      [16, 162], [20, 122], [36, 94], [58, 76], [84, 44], [122, 14], [164, 8], [190, 28],
      [186, 68], [206, 90], [222, 108], [216, 134], [176, 138], [158, 154], [168, 196],
      [146, 224], [96, 232], [46, 222], [20, 194],
    ],
  },
  wirtgen: {
    crop: { left: 688, top: 500, width: 250, height: 228 },
    poly: [
      [18, 48], [36, 22], [78, 10], [96, 34], [84, 74], [104, 52], [130, 40], [164, 38],
      [196, 50], [220, 70], [236, 98], [238, 136], [226, 176], [202, 202], [158, 216],
      [100, 218], [52, 206], [26, 188], [14, 158], [12, 116], [20, 82],
    ],
  },
  voegle: {
    crop: { left: 4, top: 718, width: 286, height: 214 },
    poly: [
      [22, 154], [34, 124], [56, 104], [78, 98], [94, 70], [108, 48], [156, 42], [180, 54],
      [190, 84], [206, 100], [224, 118], [230, 148], [212, 180], [176, 198], [116, 206],
      [58, 198], [26, 180], [16, 164],
    ],
  },
  gehl: {
    crop: { left: 268, top: 708, width: 236, height: 230 },
    poly: [
      [18, 158], [24, 114], [42, 84], [60, 62], [76, 40], [104, 28], [146, 24], [166, 44],
      [176, 76], [178, 112], [184, 140], [172, 176], [144, 204], [94, 216], [46, 208],
      [20, 186], [12, 168],
    ],
  },
  hamm: {
    crop: { left: 492, top: 718, width: 236, height: 214 },
    poly: [
      [12, 176], [16, 134], [26, 102], [14, 70], [28, 48], [52, 32], [76, 24], [136, 22],
      [158, 38], [168, 74], [170, 116], [182, 146], [170, 180], [144, 198], [94, 206],
      [46, 198], [18, 182],
    ],
  },
  kleemann: {
    crop: { left: 688, top: 718, width: 250, height: 214 },
    poly: [
      [10, 80], [20, 48], [48, 30], [94, 26], [124, 46], [154, 76], [194, 60], [228, 54],
      [240, 76], [224, 104], [184, 124], [166, 146], [172, 174], [146, 198], [86, 206],
      [38, 198], [16, 172], [8, 132], [12, 102],
    ],
  },
};

function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0001) + xi;
    if (intersect) hit = !hit;
  }
  return hit;
}

function isSky(r, g, b) {
  return b > 175 && g > 120 && b > r + 28 && b >= g - 8;
}
function isCloud(r, g, b) {
  return r > 228 && g > 228 && b > 228;
}
function isGrass(r, g, b) {
  return g > 105 && g > r + 16 && g > b + 8;
}
function isDirt(r, g, b) {
  return r > 168 && g > 118 && b > 60 && b < 175 && r > b + 28 && r >= g - 8 && g > b + 8;
}

const mask = new Uint8Array(w * h);

for (const spec of Object.values(machines)) {
  const { left, top, width, height } = spec.crop;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!inside(spec.poly, x + 0.5, y + 0.5)) continue;
      const gx = left + x;
      const gy = top + y;
      if (gx < 0 || gy < 0 || gx >= w || gy >= h) continue;
      mask[gy * w + gx] = 1;
    }
  }
}

for (let y = 56; y < 518; y++) {
  for (let x = 0; x < w; x++) {
    const i = px(x, y);
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (!isSky(r, g, b) && !isCloud(r, g, b)) mask[y * w + x] = 1;
  }
}

// start button and the UI stacked under the pad
for (let y = 956; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const i = px(x, y);
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const sideGrass = (x < 168 || x > 772) && (isGrass(r, g, b) || (r > 90 && g > 70 && b < 90));
    const cone = x < 150 && y < 1120 && r > 170 && g > 60 && g < 190 && b < 120;
    const barrier = x > 760 && y < 1140 && ((r > 170 && g > 70 && b < 130) || (r > 200 && g > 190));
    if (sideGrass || cone || barrier) continue;
    mask[y * w + x] = 1;
  }
}

function dilate(radius, downExtra) {
  const next = new Uint8Array(mask);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let oy = -radius; oy <= radius + downExtra; oy++) {
        for (let ox = -radius; ox <= radius; ox++) {
          const nx = x + ox;
          const ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (ox * ox + oy * oy > (radius + 1) * (radius + 1) && oy < radius) continue;
          next[ny * w + nx] = 1;
        }
      }
    }
  }
  mask.set(next);
}

dilate(7, 8);

const maskPreview = Buffer.alloc(w * h * 3);
for (let i = 0, p = 0; i < w * h; i++, p += 3) {
  if (mask[i]) {
    maskPreview[p] = 255;
    maskPreview[p + 1] = 0;
    maskPreview[p + 2] = 255;
  } else {
    maskPreview[p] = data[i * 3];
    maskPreview[p + 1] = data[i * 3 + 1];
    maskPreview[p + 2] = data[i * 3 + 2];
  }
}
await sharp(maskPreview, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-mask.png");

const dirtBank = [];
for (let y = 690; y < 950; y++) {
  for (let x = 180; x < 760; x++) {
    if (mask[y * w + x]) continue;
    const i = px(x, y);
    if (isDirt(data[i], data[i + 1], data[i + 2])) dirtBank.push(i);
  }
}
const grassBank = [];
for (let y = 980; y < 1120; y++) {
  for (const x of [...Array(150).keys(), ...Array(150).keys()].map((n, idx) => (idx < 150 ? n : w - 1 - (idx - 150)))) {
    if (mask[y * w + x]) continue;
    const i = px(x, y);
    if (isGrass(data[i], data[i + 1], data[i + 2])) grassBank.push([x, y]);
  }
}
console.log("dirt bank", dirtBank.length, "grass bank", grassBank.length);

const out = Buffer.from(data);
const filled = new Uint8Array(w * h);
for (let i = 0; i < w * h; i++) if (!mask[i]) filled[i] = 1;

function nearestKind(x, y) {
  let dirt = 0, grass = 0, sky = 0, other = 0;
  for (let oy = -18; oy <= 18; oy += 3) {
    for (let ox = -18; ox <= 18; ox += 3) {
      const nx = x + ox, ny = y + oy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (mask[ny * w + nx]) continue;
      const i = px(nx, ny);
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (isDirt(r, g, b)) dirt++;
      else if (isGrass(r, g, b)) grass++;
      else if (isSky(r, g, b) || isCloud(r, g, b)) sky++;
      else other++;
    }
  }
  if (dirt >= grass && dirt >= sky && dirt >= other) return "dirt";
  if (grass >= sky && grass >= other) return "grass";
  if (sky >= other) return "sky";
  return "other";
}

// nearest-known fill, then retexture dirt and grass holes
const srcX = new Int16Array(w * h);
const srcY = new Int16Array(w * h);
const queue = [];
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const idx = y * w + x;
    if (!filled[idx]) continue;
    srcX[idx] = x;
    srcY[idx] = y;
    if (
      (x > 0 && !filled[idx - 1]) ||
      (x + 1 < w && !filled[idx + 1]) ||
      (y > 0 && !filled[idx - w]) ||
      (y + 1 < h && !filled[idx + w])
    ) queue.push(idx);
  }
}
let qh = 0;
while (qh < queue.length) {
  const idx = queue[qh++];
  const x = idx % w;
  const y = (idx / w) | 0;
  for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
    const ni = ny * w + nx;
    if (filled[ni]) continue;
    filled[ni] = 1;
    srcX[ni] = srcX[idx];
    srcY[ni] = srcY[idx];
    queue.push(ni);
  }
}

for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const idx = y * w + x;
    if (!mask[idx]) continue;
    const kind = y < 540 ? "sky" : nearestKind(x, y);
    const o = idx * 3;
    if (kind === "dirt" && dirtBank.length) {
      const pick = dirtBank[(x * 17 + y * 31) % dirtBank.length];
      // blend a local dirt sample with a hashed sample so the hole keeps grain
      const local = px(srcX[idx], srcY[idx]);
      out[o] = Math.round(data[pick] * 0.72 + data[local] * 0.28);
      out[o + 1] = Math.round(data[pick + 1] * 0.72 + data[local + 1] * 0.28);
      out[o + 2] = Math.round(data[pick + 2] * 0.72 + data[local + 2] * 0.28);
    } else if (kind === "grass" && grassBank.length) {
      const [gx, gy] = grassBank[(x * 13 + y * 7) % grassBank.length];
      const gi = px(gx, gy);
      out[o] = data[gi];
      out[o + 1] = data[gi + 1];
      out[o + 2] = data[gi + 2];
    } else if (kind === "sky") {
      const sy = Math.min(48, Math.max(8, y < 540 ? 18 + ((y / 540) * 26) : 24));
      const si = px(Math.min(w - 1, Math.max(0, x)), Math.round(sy));
      // prefer a real sky pixel on this row if one survived
      let found = -1;
      for (let dx = 1; dx < w; dx++) {
        for (const sx of [x - dx, x + dx]) {
          if (sx < 0 || sx >= w) continue;
          if (mask[y * w + sx]) continue;
          const i = px(sx, y);
          if (isSky(data[i], data[i + 1], data[i + 2]) || isCloud(data[i], data[i + 1], data[i + 2])) {
            found = i;
            break;
          }
        }
        if (found >= 0) break;
      }
      const i = found >= 0 ? found : si;
      out[o] = data[i];
      out[o + 1] = data[i + 1];
      out[o + 2] = data[i + 2];
    } else {
      const i = px(srcX[idx], srcY[idx]);
      out[o] = data[i];
      out[o + 1] = data[i + 1];
      out[o + 2] = data[i + 2];
    }
  }
}

await sharp(out, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-full.png");
await sharp(out, { raw: { width: w, height: h, channels: 3 } })
  .extract({ left: 0, top: 0, width: w, height: 1180 })
  .resize(900, 1400, { fit: "cover" })
  .png()
  .toFile("art/world/rebuild-yard.png");
console.log("wrote rebuild");
