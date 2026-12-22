import sharp from "sharp";

const places = [
  { name: "yanmar", scale: 0.51, x: 14, y: 472 },
  { name: "johndeere", scale: 0.49, x: 254, y: 472 },
  { name: "manitou", scale: 0.45, x: 464, y: 472 },
  { name: "wirtgen", scale: 0.47, x: 684, y: 512 },
  { name: "voegle", scale: 0.46, x: 20, y: 722 },
  { name: "gehl", scale: 0.43, x: 250, y: 730 },
  { name: "hamm", scale: 0.44, x: 458, y: 726 },
  { name: "kleemann", scale: 0.47, x: 686, y: 702 },
];

const key = await sharp("public/images/play/keyart.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = key.info.width;
const h = key.info.height;
const src = key.data;
const rgb = (buf, x, y) => {
  const i = (y * w + x) * 3;
  return [buf[i], buf[i + 1], buf[i + 2]];
};
const isSky = (r, g, b) => b > 170 && g > 120 && b > r + 24;
const isGrass = (r, g, b) => g > 108 && g > r + 16 && g > b + 8;
const isDirt = (r, g, b) => r > 168 && g > 118 && b > 62 && b < 176 && r > b + 26 && g > b + 6 && Math.abs(r - g) < 64;
const isTree = (r, g, b) => g > 78 && r < 155 && b < 140 && g > r + 8;
const isRock = (r, g, b) => Math.abs(r - g) < 22 && Math.abs(g - b) < 22 && r > 95 && r < 175;

const hole = new Uint8Array(w * h);
for (const place of places) {
  const size = Math.round(512 * place.scale);
  const sprite = await sharp(`public/images/play/${place.name}.png`).resize(size, size).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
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
    for (let oy = -7; oy <= 12; oy++) for (let ox = -7; ox <= 7; ox++) {
      const nx = x + ox, ny = y + oy;
      if (nx < 0 || ny < 450 || nx >= w || ny >= 990) continue;
      if (nx > 828 && ny > 835) continue;
      grown[ny * w + nx] = 1;
    }
  }
}
hole.set(grown);

for (let y = 58; y < 508; y++) for (let x = 150; x < 792; x++) hole[y * w + x] = 1;
for (let y = 40; y < 130; y++) for (let x = 400; x < 555; x++) hole[y * w + x] = 1;

function skySample(y, side) {
  const xs = side < 0 ? [18, 34, 50, 66, 82] : [w - 19, w - 35, w - 51, w - 67, w - 83];
  const acc = [0, 0, 0];
  let n = 0;
  for (const x of xs) {
    const c = rgb(src, x, y);
    if (!isSky(...c)) continue;
    acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2]; n++;
  }
  if (!n) return null;
  return acc.map((v) => v / n);
}

const dirtPatch = await sharp("public/images/play/keyart.png").extract({ left: 300, top: 900, width: 120, height: 48 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const grassL = await sharp("public/images/play/keyart.png").extract({ left: 0, top: 1000, width: 150, height: 120 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const grassR = await sharp("public/images/play/keyart.png").extract({ left: 791, top: 1000, width: 150, height: 120 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });

function patch(img, x, y) {
  const px = ((x % img.info.width) + img.info.width) % img.info.width;
  const py = ((y % img.info.height) + img.info.height) % img.info.height;
  const i = (py * img.info.width + px) * 3;
  return [img.data[i], img.data[i + 1], img.data[i + 2]];
}

// button and lower UI
for (let y = 952; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const [r, g, b] = rgb(src, x, y);
    const sideKeep = (x < 168 || x > 772) && y < 1168 && (isGrass(r, g, b) || isTree(r, g, b) || isRock(r, g, b) || (r > 150 && g < 200));
    const corner = (x < 160 || x > w - 160) && y > 1500 && (isGrass(r, g, b) || isTree(r, g, b));
    if (sideKeep || corner) continue;
    hole[y * w + x] = 1;
  }
}

const out = Buffer.from(src);
for (let y = 0; y < h; y++) {
  const left = y < 520 ? skySample(y, -1) : null;
  const right = y < 520 ? skySample(y, 1) : null;
  for (let x = 0; x < w; x++) {
    if (!hole[y * w + x]) continue;
    const o = (y * w + x) * 3;
    if (y < 512 && left && right) {
      const t = (x - 150) / (792 - 150);
      const u = Math.max(0, Math.min(1, t));
      out[o] = Math.round(left[0] * (1 - u) + right[0] * u);
      out[o + 1] = Math.round(left[1] * (1 - u) + right[1] * u);
      out[o + 2] = Math.round(left[2] * (1 - u) + right[2] * u);
      continue;
    }
    const [r, g, b] = rgb(src, x, Math.min(y, 940));
    const preferDirt = y > 640 && y < 1105 && x > 80 && x < 860;
    if (preferDirt) {
      const tex = patch(dirtPatch, x, y);
      // keep patch variation, bias toward local key-art dirt brightness
      out[o] = Math.round(tex[0] * 0.55 + 232 * 0.45);
      out[o + 1] = Math.round(tex[1] * 0.55 + 196 * 0.45);
      out[o + 2] = Math.round(tex[2] * 0.55 + 140 * 0.45);
    } else {
      const tex = x < w / 2 ? patch(grassL, x, y) : patch(grassR, x, y);
      out[o] = tex[0];
      out[o + 1] = tex[1];
      out[o + 2] = tex[2];
    }
  }
}

// feather hole edges
for (let pass = 0; pass < 2; pass++) {
  const soft = Buffer.from(out);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (!hole[y * w + x]) continue;
      let edge = false;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!hole[ny * w + nx]) edge = true;
      if (!edge && y > 512) continue;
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

await sharp(out, { raw: { width: w, height: h, channels: 3 } }).png().toFile("art/world/rebuild-full-v8.png");
await sharp("public/images/play/keyart.png").extract({ left: 300, top: 900, width: 120, height: 48 }).png().toFile("art/regions/dirt-gap.png");
console.log("v8");
