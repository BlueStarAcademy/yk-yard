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
const rgb = (x, y) => {
  const i = at(x, y);
  return [src[i], src[i + 1], src[i + 2]];
};

const isSky = (r, g, b) => b > 176 && g > 125 && b > r + 30 && Math.abs(g - b) < 70;
const isCloud = (r, g, b) => r > 220 && g > 224 && b > 224;
const isGrass = (r, g, b) => g > 108 && g > r + 16 && g > b + 8;
const isDirt = (r, g, b) => r > 168 && g > 118 && b > 62 && b < 176 && r > b + 26 && g > b + 6 && Math.abs(r - g) < 64;
const isTree = (r, g, b) => g > 78 && r < 145 && b < 130 && g > r + 10 && g + 8 >= b;
const isRock = (r, g, b) => Math.abs(r - g) < 22 && Math.abs(g - b) < 22 && r > 95 && r < 175;
const isBackdrop = (r, g, b) => isSky(r, g, b) || isCloud(r, g, b) || isGrass(r, g, b) || isDirt(r, g, b) || isTree(r, g, b) || isRock(r, g, b);

const hole = new Uint8Array(w * h);
const boxes = [];
for (const [name, place] of Object.entries(places)) {
  const size = Math.round(512 * place.scale);
  boxes.push({ name, left: place.x, top: place.y, size });
  const sprite = await sharp(`public/images/play/${name}.png`).resize(size, size).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (sprite.data[(y * size + x) * 4 + 3] < 24) continue;
      const kx = place.x + x;
      const ky = place.y + y;
      if (kx < 0 || ky < 0 || kx >= w || ky >= h) continue;
      hole[ky * w + kx] = 1;
    }
  }
}

// leftover machine pixels and contact shadows inside each machine box
for (const box of boxes) {
  const left = Math.max(0, box.left - 8);
  const top = Math.max(0, box.top - 8);
  const right = Math.min(w - 1, box.left + box.size + 8);
  const bottom = Math.min(h - 1, box.top + box.size + 16);
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (box.name === "kleemann" && x > 830 && y > 840) continue;
      const [r, g, b] = rgb(x, y);
      if (isBackdrop(r, g, b)) {
        // dark contact shadow sitting on dirt
        const shadow = r < 150 && g < 120 && b < 90 && r > 40 && y > box.top + box.size * 0.55;
        if (!shadow) continue;
      }
      hole[y * w + x] = 1;
    }
  }
}

function dilate(mask, radius, down) {
  const next = Uint8Array.from(mask);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let oy = -radius; oy <= radius + down; oy++) {
        for (let ox = -radius; ox <= radius; ox++) {
          const nx = x + ox;
          const ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (nx > 830 && ny > 840 && ny < 980) continue;
          next[ny * w + nx] = 1;
        }
      }
    }
  }
  mask.set(next);
}
dilate(hole, 4, 6);

// title band: keep only sky and clouds that touch the border
const skyKeep = new Uint8Array(w * h);
const sq = [];
const pushSky = (x, y) => {
  if (x < 0 || y < 0 || x >= w || y > 530) return;
  const idx = y * w + x;
  if (skyKeep[idx]) return;
  const [r, g, b] = rgb(x, y);
  if (!isSky(r, g, b) && !isCloud(r, g, b)) return;
  skyKeep[idx] = 1;
  sq.push(idx);
};
for (let x = 0; x < w; x++) pushSky(x, 0);
for (let y = 0; y <= 530; y++) {
  pushSky(0, y);
  pushSky(w - 1, y);
}
for (let i = 0; i < sq.length; i++) {
  const idx = sq[i];
  const x = idx % w;
  const y = (idx / w) | 0;
  pushSky(x + 1, y);
  pushSky(x - 1, y);
  pushSky(x, y + 1);
  pushSky(x, y - 1);
}
for (let y = 52; y < 508; y++) {
  for (let x = 0; x < w; x++) {
    if (!skyKeep[y * w + x]) hole[y * w + x] = 1;
  }
}

// lower UI
for (let y = 948; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const [r, g, b] = rgb(x, y);
    const cornerBush = (x < 130 || x > w - 130) && y > 1500 && (isGrass(r, g, b) || isTree(r, g, b));
    const sideScene = (x < 168 || x > 772) && y < 1160 && (isGrass(r, g, b) || isTree(r, g, b) || isRock(r, g, b));
    const cone = x < 145 && y > 1000 && y < 1130 && r > 170 && g > 60 && b < 120;
    const barrier = x > 770 && y > 990 && y < 1145 && (r > 150 || (r > 210 && g > 200));
    const star = ((x < 120 && y > 1120 && y < 1240) || (x > 800 && y > 1120 && y < 1260)) && r > 210 && g > 170 && b < 120;
    if (cornerBush || sideScene || cone || barrier || star) continue;
    hole[y * w + x] = 1;
  }
}

const rowSky = [];
for (let y = 0; y < h; y++) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let x = 8; x < w - 8; x++) {
    if (y >= 52 && y < 508 && !skyKeep[y * w + x]) continue;
    const c = rgb(x, y);
    if (!isSky(...c)) continue;
    r += c[0]; g += c[1]; b += c[2]; n++;
  }
  rowSky[y] = n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)] : rowSky[y - 1] || [48, 164, 246];
}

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
  for (let x = 0; x < w; x++) {
    const idx = y * w + x;
    if (!hole[idx]) continue;
    const o = idx * 3;
    if (y < 508) {
      const c = rowSky[y];
      out[o] = c[0];
      out[o + 1] = c[1];
      out[o + 2] = c[2];
      continue;
    }
    const si = srcIndex[idx] * 3;
    out[o] = src[si];
    out[o + 1] = src[si + 1];
    out[o + 2] = src[si + 2];
  }
}

// soften filled regions, keeping original pixels locked
for (let pass = 0; pass < 3; pass++) {
  const next = Buffer.from(out);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (!hole[y * w + x] || y < 508) continue;
      let r = 0, g = 0, b = 0;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const i = ((y + oy) * w + (x + ox)) * 3;
          r += out[i]; g += out[i + 1]; b += out[i + 2];
        }
      }
      const o = (y * w + x) * 3;
      next[o] = Math.round(r / 9);
      next[o + 1] = Math.round(g / 9);
      next[o + 2] = Math.round(b / 9);
    }
  }
  next.copy(out);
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
await sharp(preview, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-mask-v3.png");
await sharp(out, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-full-v3.png");
console.log("v3");
