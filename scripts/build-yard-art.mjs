import sharp from "sharp";
import { mkdir } from "fs/promises";

const OUT = "public/images/yard";
const SIZE = 1024;
const EXPO = "public/images/play/expo/play-bg.jpg";
const SKY = [32, 187, 251];

await mkdir(OUT, { recursive: true });
await mkdir("art/yard-coc-upgrade/debug", { recursive: true });

function clamp(v, a = 0, b = 255) {
  return Math.max(a, Math.min(b, v));
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function hash(x, y, seed) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}
function periodicNoise(x, y, period, seed) {
  const wrap = (v) => ((v % period) + period) % period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);
  const v00 = hash(wrap(x0), wrap(y0), seed);
  const v10 = hash(wrap(x0 + 1), wrap(y0), seed);
  const v01 = hash(wrap(x0), wrap(y0 + 1), seed);
  const v11 = hash(wrap(x0 + 1), wrap(y0 + 1), seed);
  return lerp(lerp(v00, v10, fx), lerp(v01, v11, fx), fy);
}
function fbm(px, py, seed, octaves, basePeriod) {
  let amp = 0.5;
  let period = basePeriod;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    const x = (px / SIZE) * period;
    const y = (py / SIZE) * period;
    sum += periodicNoise(x, y, period, seed + i * 17) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}
function idx(w, x, y) {
  const xx = ((Math.round(x) % w) + w) % w;
  const yy = ((Math.round(y) % SIZE) + SIZE) % SIZE;
  return (yy * w + xx) * 4;
}
function setPx(buf, w, x, y, r, g, b, a = 255) {
  const i = idx(w, x, y);
  buf[i] = clamp(r);
  buf[i + 1] = clamp(g);
  buf[i + 2] = clamp(b);
  buf[i + 3] = clamp(a);
}
function blendPx(buf, w, h, x, y, r, g, b, a) {
  const xx = ((Math.round(x) % w) + w) % w;
  const yy = ((Math.round(y) % h) + h) % h;
  const i = (yy * w + xx) * 4;
  const t = clamp(a, 0, 255) / 255;
  buf[i] = clamp(lerp(buf[i], r, t));
  buf[i + 1] = clamp(lerp(buf[i + 1], g, t));
  buf[i + 2] = clamp(lerp(buf[i + 2], b, t));
  buf[i + 3] = 255;
}
function stampEllipse(buf, w, h, cx, cy, rx, ry, color, alpha) {
  const minX = Math.floor(cx - rx - 1);
  const maxX = Math.ceil(cx + rx + 1);
  const minY = Math.floor(cy - ry - 1);
  const maxY = Math.ceil(cy + ry + 1);
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      const d = nx * nx + ny * ny;
      if (d > 1) continue;
      const edge = 1 - d;
      blendPx(buf, w, h, x, y, color[0], color[1], color[2], alpha * edge);
    }
  }
}

function paintGrass(dark = false) {
  const w = SIZE;
  const h = SIZE;
  const buf = Buffer.alloc(w * h * 4);
  const deep = dark ? [46, 112, 42] : [78, 158, 48];
  const mid = dark ? [68, 142, 50] : [118, 188, 62];
  const lite = dark ? [96, 168, 58] : [164, 214, 78];
  const tip = dark ? [118, 182, 64] : [196, 226, 96];
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const n = fbm(x, y, dark ? 11 : 4, 5, 6);
      setPx(buf, w, x, y, lerp(deep[0], lite[0], n), lerp(deep[1], lite[1], n), lerp(deep[2], lite[2], n), 255);
    }
  }
  for (let i = 0; i < 160; i += 1) {
    const cx = hash(i, 2, 41) * w;
    const cy = hash(i, 5, 41) * h;
    const rx = 46 + hash(i, 7, 41) * 78;
    const ry = 36 + hash(i, 9, 41) * 58;
    const tone = hash(i, 11, 41);
    const color = tone > 0.66 ? tip : tone > 0.33 ? lite : mid;
    stampEllipse(buf, w, h, cx, cy, rx, ry, color, 92);
    stampEllipse(buf, w, h, cx - rx * 0.16, cy - ry * 0.2, rx * 0.42, ry * 0.34, tip, 58);
  }
  for (let i = 0; i < 420; i += 1) {
    const x = hash(i, 1, 77) * w;
    const y = hash(i, 3, 77) * h;
    const bladeH = 10 + hash(i, 4, 77) * 16;
    const lean = (hash(i, 6, 77) - 0.5) * 6;
    const color = hash(i, 8, 77) > 0.5 ? tip : deep;
    for (let k = 0; k < bladeH; k += 1) {
      blendPx(buf, w, h, x + lean * (k / bladeH), y - k, color[0], color[1], color[2], 78);
    }
  }
  if (!dark) {
    for (let i = 0; i < 22; i += 1) {
      const x = hash(i, 2, 91) * w;
      const y = hash(i, 4, 91) * h;
      stampEllipse(buf, w, h, x, y, 5.4, 5.4, [255, 252, 240], 210);
      stampEllipse(buf, w, h, x, y, 2.1, 2.1, [245, 197, 24], 230);
    }
  }
  return buf;
}

function paintDirt(kind = "loose") {
  const w = SIZE;
  const h = SIZE;
  const buf = Buffer.alloc(w * h * 4);
  const palettes = {
    loose: { lite: [236, 196, 118], mid: [220, 170, 92], dark: [186, 128, 58] },
    packed: { lite: [208, 156, 88], mid: [176, 124, 64], dark: [138, 92, 44] },
    gravel: { lite: [206, 196, 176], mid: [170, 160, 142], dark: [122, 114, 102] },
  };
  const p = palettes[kind];
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const n = fbm(x, y, kind === "gravel" ? 21 : 6, 5, 5);
      const grain = fbm(x, y, 14, 3, 18);
      const t = n * 0.78 + grain * 0.22;
      setPx(buf, w, x, y, lerp(p.dark[0], p.lite[0], t), lerp(p.dark[1], p.lite[1], t), lerp(p.dark[2], p.lite[2], t), 255);
    }
  }
  const blotches = kind === "gravel" ? 140 : 180;
  for (let i = 0; i < blotches; i += 1) {
    stampEllipse(
      buf,
      w,
      h,
      hash(i, 2, 51) * w,
      hash(i, 4, 51) * h,
      22 + hash(i, 6, 51) * 48,
      16 + hash(i, 8, 51) * 34,
      hash(i, 10, 51) > 0.5 ? p.lite : p.dark,
      42,
    );
  }
  const stones = kind === "gravel" ? 780 : kind === "packed" ? 90 : 140;
  for (let i = 0; i < stones; i += 1) {
    const cx = hash(i, 1, 63) * w;
    const cy = hash(i, 3, 63) * h;
    const r = kind === "gravel" ? 4 + hash(i, 5, 63) * 10 : 2.4 + hash(i, 5, 63) * 4.2;
    const shade = kind === "gravel" ? 118 + hash(i, 7, 63) * 62 : 148 + hash(i, 7, 63) * 36;
    const tint = kind === "gravel" ? [shade, shade - 6, shade - 14] : [shade + 18, shade - 4, shade - 42];
    stampEllipse(buf, w, h, cx, cy, r, r * 0.78, tint, 150);
    stampEllipse(buf, w, h, cx - r * 0.28, cy - r * 0.28, r * 0.36, r * 0.26, [Math.min(255, tint[0] + 36), Math.min(255, tint[1] + 28), Math.min(255, tint[2] + 18)], 90);
  }
  if (kind !== "gravel") {
    for (let lane = 0; lane < 2; lane += 1) {
      const y0 = 220 + lane * 420;
      for (let x = 0; x < w; x += 1) {
        const wobble = Math.sin((x / SIZE) * Math.PI * 6 + lane) * 9;
        for (let k = -10; k <= 10; k += 1) {
          blendPx(buf, w, h, x, y0 + k + wobble, p.dark[0], p.dark[1], p.dark[2], 22 - Math.abs(k));
        }
      }
    }
  }
  return buf;
}

function paintConcrete() {
  const w = SIZE;
  const h = SIZE;
  const buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const n = fbm(x, y, 17, 4, 6);
      const speck = hash(x, y, 4);
      let r = lerp(196, 222, n);
      let g = lerp(190, 216, n);
      let b = lerp(176, 202, n);
      if (speck > 0.982) {
        r -= 22;
        g -= 20;
        b -= 16;
      }
      const joint = x % 256 < 6 || y % 256 < 6;
      if (joint) {
        r -= 28;
        g -= 26;
        b -= 22;
      }
      setPx(buf, w, x, y, r, g, b, 255);
    }
  }
  return buf;
}

function paintPave() {
  const w = SIZE;
  const h = SIZE;
  const buf = Buffer.alloc(w * h * 4);
  const tile = 72;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const tx = Math.floor(x / tile);
      const ty = Math.floor(y / tile);
      const ox = x % tile;
      const oy = y % tile;
      const grout = ox < 5 || oy < 5;
      const n = hash(tx, ty, 8);
      const grain = fbm(x, y, 22, 3, 18);
      let r = lerp(184, 216, n * 0.55 + grain * 0.45);
      let g = lerp(172, 204, n * 0.55 + grain * 0.45);
      let b = lerp(150, 182, n * 0.55 + grain * 0.45);
      if (grout) {
        r = 128;
        g = 118;
        b = 102;
      } else if (ox < 8 || oy < 8) {
        r += 12;
        g += 11;
        b += 8;
      }
      setPx(buf, w, x, y, r, g, b, 255);
    }
  }
  return buf;
}

function paintRoad() {
  const w = 1024;
  const h = 256;
  const buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const edge = Math.min(y, h - 1 - y) / 38;
      const alpha = clamp(edge, 0, 1);
      const n = fbm(x, y + 40, 31, 4, 8);
      const i = (y * w + x) * 4;
      buf[i] = lerp(156, 196, n);
      buf[i + 1] = lerp(112, 146, n);
      buf[i + 2] = lerp(62, 84, n);
      buf[i + 3] = Math.round(alpha * 240);
    }
  }
  for (let x = 0; x < w; x += 1) {
    for (const y of [86, 170]) {
      for (let k = -9; k <= 9; k += 1) {
        const yy = y + k;
        if (yy < 0 || yy >= h) continue;
        const i = (yy * w + x) * 4;
        if (buf[i + 3] < 24) continue;
        buf[i] = Math.max(78, buf[i] - 28);
        buf[i + 1] = Math.max(54, buf[i + 1] - 20);
        buf[i + 2] = Math.max(28, buf[i + 2] - 10);
      }
    }
  }
  return { buf, w, h };
}

function paintYardEdge(grass, dirt) {
  const w = 1024;
  const h = 256;
  const buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const gi = ((y % SIZE) * SIZE + (x % SIZE)) * 4;
      const t = y / (h - 1);
      const jag = (fbm(x, 8, 44, 3, 10) - 0.5) * 0.28;
      const mix = clamp(t + jag, 0, 1);
      const i = (y * w + x) * 4;
      buf[i] = lerp(grass[gi], dirt[gi], mix);
      buf[i + 1] = lerp(grass[gi + 1], dirt[gi + 1], mix);
      buf[i + 2] = lerp(grass[gi + 2], dirt[gi + 2], mix);
      buf[i + 3] = 255;
    }
  }
  return { buf, w, h };
}

function paintFacade(kind) {
  const w = SIZE;
  const h = SIZE;
  const buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const n = fbm(x, y, kind.length * 9, 4, 7);
      let r;
      let g;
      let b;
      if (kind === "plaster") {
        r = lerp(232, 248, n);
        g = lerp(214, 234, n);
        b = lerp(176, 204, n);
        if (x % 128 < 3) {
          r -= 18;
          g -= 16;
          b -= 12;
        }
      } else if (kind === "corrugated-blue") {
        const ridge = Math.sin((x / 18) * Math.PI) * 18;
        r = lerp(28, 52, n) + ridge;
        g = lerp(78, 118, n) + ridge;
        b = lerp(168, 214, n) + ridge * 0.6;
      } else if (kind === "corrugated-gray") {
        const ridge = Math.sin((x / 16) * Math.PI) * 16;
        r = lerp(168, 210, n) + ridge;
        g = lerp(176, 216, n) + ridge;
        b = lerp(184, 220, n) + ridge;
      } else if (kind === "stucco-orange") {
        r = lerp(214, 242, n);
        g = lerp(128, 168, n);
        b = lerp(36, 62, n);
      } else {
        const row = Math.floor(y / 28);
        const col = Math.floor((x + (row % 2) * 18) / 36);
        const tileN = hash(col, row, 3);
        r = lerp(156, 196, tileN * 0.6 + n * 0.4);
        g = lerp(28, 52, tileN * 0.6 + n * 0.4);
        b = lerp(22, 40, tileN * 0.6 + n * 0.4);
        if (y % 28 < 3 || (x + (row % 2) * 18) % 36 < 3) {
          r -= 28;
          g -= 8;
          b -= 6;
        }
      }
      setPx(buf, w, x, y, r, g, b, 255);
    }
  }
  return buf;
}

async function saveRaw(buf, w, h, file) {
  await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).png().toFile(file);
  console.log("wrote", file, `${w}x${h}`);
}

function distSky(r, g, b) {
  return Math.hypot(r - SKY[0], g - SKY[1], b - SKY[2]);
}

async function keySky(src, extract, file, { keepGreen = true } = {}) {
  const { data, info } = await sharp(src).extract(extract).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const seen = new Uint8Array(width * height);
  const stack = [];
  const isSky = (i) => {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (keepGreen && g > r + 18 && g > b - 8) return false;
    return distSky(r, g, b) < 34 || (b > 210 && g > 170 && r < 90 && b > r + 90);
  };
  const tryPush = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (seen[p]) return;
    if (!isSky(p * 4)) return;
    seen[p] = 1;
    stack.push(p);
  };
  for (let x = 0; x < width; x += 1) {
    tryPush(x, 0);
    tryPush(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    tryPush(0, y);
    tryPush(width - 1, y);
  }
  while (stack.length) {
    const p = stack.pop();
    const x = p % width;
    const y = (p / width) | 0;
    data[p * 4 + 3] = 0;
    tryPush(x + 1, y);
    tryPush(x - 1, y);
    tryPush(x, y + 1);
    tryPush(x, y - 1);
  }
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = (y * width + x) * 4;
      if (data[i + 3] === 0) continue;
      let near = 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (data[((y + dy) * width + (x + dx)) * 4 + 3] === 0) near += 1;
      }
      if (near && distSky(data[i], data[i + 1], data[i + 2]) < 48) data[i + 3] = 90;
    }
  }
  await sharp(data, { raw: { width, height, channels: 4 } }).trim({ threshold: 8 }).png().toFile(file);
  console.log("wrote", file);
}

async function extractCloud(extract, file) {
  const { data, info } = await sharp(EXPO).extract(extract).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const white = r > 228 && g > 228 && b > 228;
    const soft = r > 196 && g > 210 && b > 220 && r + 20 > b - 30;
    if (white) data[i + 3] = 255;
    else if (soft) data[i + 3] = 140;
    else data[i + 3] = 0;
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ threshold: 10 })
    .png()
    .toFile(file);
  console.log("wrote", file);
}

async function flattenCheck(file, out) {
  await sharp({
    create: { width: 360, height: 240, channels: 4, background: { r: 32, g: 187, b: 251, alpha: 1 } },
  })
    .composite([{ input: await sharp(file).resize({ width: 320, height: 200, fit: "inside" }).png().toBuffer(), gravity: "centre" }])
    .png()
    .toFile(out);
}

const grass = paintGrass(false);
const grassDark = paintGrass(true);
const dirt = paintDirt("loose");
const packed = paintDirt("packed");
const gravel = paintDirt("gravel");
await saveRaw(grass, SIZE, SIZE, `${OUT}/terrain-grass.png`);
await saveRaw(grassDark, SIZE, SIZE, `${OUT}/terrain-grass-dark.png`);
await saveRaw(dirt, SIZE, SIZE, `${OUT}/terrain-dirt.png`);
await saveRaw(packed, SIZE, SIZE, `${OUT}/terrain-dirt-packed.png`);
await saveRaw(paintConcrete(), SIZE, SIZE, `${OUT}/terrain-concrete.png`);
await saveRaw(paintPave(), SIZE, SIZE, `${OUT}/terrain-pave.png`);
await saveRaw(gravel, SIZE, SIZE, `${OUT}/terrain-gravel.png`);
const road = paintRoad();
await saveRaw(road.buf, road.w, road.h, `${OUT}/decal-road.png`);
const edge = paintYardEdge(grass, dirt);
await saveRaw(edge.buf, edge.w, edge.h, `${OUT}/decal-yard-edge.png`);
await saveRaw(paintFacade("plaster"), SIZE, SIZE, `${OUT}/facade-plaster.png`);
await saveRaw(paintFacade("corrugated-blue"), SIZE, SIZE, `${OUT}/facade-corrugated-blue.png`);
await saveRaw(paintFacade("corrugated-gray"), SIZE, SIZE, `${OUT}/facade-corrugated-gray.png`);
await saveRaw(paintFacade("stucco-orange"), SIZE, SIZE, `${OUT}/facade-stucco-orange.png`);
await saveRaw(paintFacade("roof"), SIZE, SIZE, `${OUT}/facade-roof-tile.png`);

const sky = Buffer.alloc(16 * 512 * 4);
for (let y = 0; y < 512; y += 1) {
  const t = y / 511;
  for (let x = 0; x < 16; x += 1) {
    const i = (y * 16 + x) * 4;
    sky[i] = lerp(32, 120, t);
    sky[i + 1] = lerp(187, 214, t);
    sky[i + 2] = lerp(251, 252, t);
    sky[i + 3] = 255;
  }
}
await saveRaw(sky, 16, 512, `${OUT}/sky-gradient.png`);

await sharp(EXPO).extract({ left: 0, top: 0, width: 1086, height: 624 }).png().toFile(`${OUT}/horizon-skyline.png`);
await sharp(`${OUT}/horizon-skyline.png`).png().toFile(`${OUT}/horizon-trees.png`);
await sharp(EXPO).extract({ left: 680, top: 360, width: 406, height: 280 }).png().toFile(`${OUT}/horizon-site.png`);
console.log("wrote horizon crops");

await keySky(EXPO, { left: 0, top: 500, width: 150, height: 175 }, `${OUT}/tree-a.png`);
await keySky(EXPO, { left: 980, top: 575, width: 106, height: 175 }, `${OUT}/tree-b.png`);
await extractCloud({ left: 40, top: 40, width: 240, height: 140 }, `${OUT}/cloud-a.png`);
await extractCloud({ left: 760, top: 30, width: 260, height: 140 }, `${OUT}/cloud-b.png`);

await flattenCheck(`${OUT}/tree-a.png`, "art/yard-coc-upgrade/debug/qa-tree-a.png");
await flattenCheck(`${OUT}/tree-b.png`, "art/yard-coc-upgrade/debug/qa-tree-b.png");
await flattenCheck(`${OUT}/cloud-a.png`, "art/yard-coc-upgrade/debug/qa-cloud-a.png");
await flattenCheck(`${OUT}/cloud-b.png`, "art/yard-coc-upgrade/debug/qa-cloud-b.png");
await sharp(`${OUT}/horizon-trees.png`).png().toFile("art/yard-coc-upgrade/debug/qa-horizon.png");

await sharp({
  create: { width: 512, height: 512, channels: 4, background: { r: 20, g: 20, b: 20, alpha: 1 } },
})
  .composite([
    { input: await sharp(`${OUT}/terrain-grass.png`).resize(256, 256).png().toBuffer(), left: 0, top: 0 },
    { input: await sharp(`${OUT}/terrain-grass.png`).resize(256, 256).png().toBuffer(), left: 256, top: 0 },
    { input: await sharp(`${OUT}/terrain-grass.png`).resize(256, 256).png().toBuffer(), left: 0, top: 256 },
    { input: await sharp(`${OUT}/terrain-grass.png`).resize(256, 256).png().toBuffer(), left: 256, top: 256 },
  ])
  .png()
  .toFile("art/yard-coc-upgrade/debug/preview-grass-tile.png");
await sharp({
  create: { width: 512, height: 512, channels: 4, background: { r: 20, g: 20, b: 20, alpha: 1 } },
})
  .composite([
    { input: await sharp(`${OUT}/terrain-dirt.png`).resize(256, 256).png().toBuffer(), left: 0, top: 0 },
    { input: await sharp(`${OUT}/terrain-dirt.png`).resize(256, 256).png().toBuffer(), left: 256, top: 0 },
    { input: await sharp(`${OUT}/terrain-dirt.png`).resize(256, 256).png().toBuffer(), left: 0, top: 256 },
    { input: await sharp(`${OUT}/terrain-dirt.png`).resize(256, 256).png().toBuffer(), left: 256, top: 256 },
  ])
  .png()
  .toFile("art/yard-coc-upgrade/debug/preview-dirt-tile.png");

console.log("yard art build complete");
