/**
 * Painterly tileable yard terrain for the live 3D base.
 * Writes PNGs under public/images/yard. No extra image libraries.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "images", "yard");
const SIZE = 512;

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4);
  data.copy(out, 8);
  const crcBuf = Buffer.concat([Buffer.from(type), data]);
  out.writeUInt32BE(crc32(crcBuf), 8 + data.length);
  return out;
}

function encodePng(rgba, size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    rgba.copy(raw, row + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  return png;
}

function hash(x, y, seed) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function fade(t) {
  return t * t * (3 - 2 * t);
}

function valueNoise(x, y, seed) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);
  const v00 = hash(x0, y0, seed);
  const v10 = hash(x0 + 1, y0, seed);
  const v01 = hash(x0, y0 + 1, seed);
  const v11 = hash(x0 + 1, y0 + 1, seed);
  return v00 + (v10 - v00) * fx + (v01 - v00) * fy + (v00 - v10 - v01 + v11) * fx * fy;
}

function fbm(x, y, seed, octaves = 5) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += valueNoise(x * freq, y * freq, seed + i * 19) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function wrap(v, size) {
  return ((v % size) + size) % size;
}

function setPx(rgba, size, x, y, r, g, b, a = 255) {
  const i = (wrap(y, size) * size + wrap(x, size)) * 4;
  rgba[i] = Math.max(0, Math.min(255, r | 0));
  rgba[i + 1] = Math.max(0, Math.min(255, g | 0));
  rgba[i + 2] = Math.max(0, Math.min(255, b | 0));
  rgba[i + 3] = a;
}

function blendPx(rgba, size, x, y, r, g, b, t) {
  const i = (wrap(y, size) * size + wrap(x, size)) * 4;
  rgba[i] = rgba[i] + (r - rgba[i]) * t;
  rgba[i + 1] = rgba[i + 1] + (g - rgba[i + 1]) * t;
  rgba[i + 2] = rgba[i + 2] + (b - rgba[i + 2]) * t;
}

function paintGrass(dark = false) {
  const rgba = Buffer.alloc(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const n = fbm(x / 38, y / 38, dark ? 11 : 3);
      const n2 = fbm(x / 14, y / 14, dark ? 29 : 7, 4);
      const blade = fbm(x / 3.2, y / 9.5, 41, 3);
      const r = (dark ? 46 : 62) + n * 28 + n2 * 16;
      const g = (dark ? 92 : 138) + n * 42 + blade * 28;
      const b = (dark ? 38 : 48) + n * 18;
      setPx(rgba, SIZE, x, y, r, g, b);
    }
  }
  for (let i = 0; i < 4200; i += 1) {
    const x = hash(i, 2, 90) * SIZE;
    const y = hash(i, 5, 91) * SIZE;
    const h = 3 + hash(i, 8, 92) * 7;
    const lean = (hash(i, 11, 93) - 0.5) * 2.4;
    const tone = hash(i, 14, 94);
    const r = dark ? 38 + tone * 30 : 52 + tone * 40;
    const g = dark ? 110 + tone * 40 : 150 + tone * 50;
    const b = dark ? 36 + tone * 16 : 46 + tone * 20;
    for (let s = 0; s < h; s += 1) {
      blendPx(rgba, SIZE, x + lean * (s / h), y - s, r, g, b, 0.55);
    }
  }
  for (let i = 0; i < 180; i += 1) {
    const x = hash(i, 21, 12) * SIZE;
    const y = hash(i, 22, 13) * SIZE;
    const r = 210 + hash(i, 23, 14) * 40;
    blendPx(rgba, SIZE, x, y, r, 196, 70, 0.7);
    blendPx(rgba, SIZE, x + 1, y, r, 196, 70, 0.45);
  }
  return rgba;
}

function paintDirt(packed = false) {
  const rgba = Buffer.alloc(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const n = fbm(x / 28, y / 28, packed ? 17 : 5);
      const grain = fbm(x / 4.5, y / 4.5, 23, 3);
      const track = Math.sin((x + fbm(x / 20, y / 20, 8) * 18) / 18) * 0.5 + 0.5;
      const r = (packed ? 168 : 186) + n * 28 + grain * 14 - track * 8;
      const g = (packed ? 122 : 138) + n * 22 + grain * 10 - track * 6;
      const b = (packed ? 68 : 78) + n * 14;
      setPx(rgba, SIZE, x, y, r, g, b);
    }
  }
  for (let i = 0; i < 900; i += 1) {
    const x = hash(i, 31, 4) * SIZE;
    const y = hash(i, 32, 5) * SIZE;
    const rad = 1 + hash(i, 33, 6) * 2.4;
    const shade = 90 + hash(i, 34, 7) * 70;
    for (let oy = -3; oy <= 3; oy += 1) {
      for (let ox = -3; ox <= 3; ox += 1) {
        if (ox * ox + oy * oy > rad * rad) continue;
        blendPx(rgba, SIZE, x + ox, y + oy, shade + 20, shade + 8, shade - 10, 0.45);
      }
    }
  }
  return rgba;
}

function paintConcrete() {
  const rgba = Buffer.alloc(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const n = fbm(x / 22, y / 22, 15);
      const speck = hash(x, y, 44);
      const seamX = x % 128 < 2 || y % 128 < 2;
      const base = 168 + n * 22 + speck * 10;
      const r = seamX ? base - 28 : base;
      const g = seamX ? base - 30 : base - 4;
      const b = seamX ? base - 34 : base - 10;
      setPx(rgba, SIZE, x, y, r, g, b);
    }
  }
  for (let i = 0; i < 40; i += 1) {
    let x = hash(i, 51, 2) * SIZE;
    let y = hash(i, 52, 3) * SIZE;
    for (let s = 0; s < 70; s += 1) {
      blendPx(rgba, SIZE, x, y, 120, 116, 108, 0.35);
      x += (hash(i, s, 8) - 0.5) * 3;
      y += 1.2;
    }
  }
  return rgba;
}

function paintPave() {
  const rgba = Buffer.alloc(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const n = fbm(x / 18, y / 18, 27);
      const r = 176 + n * 20;
      const g = 164 + n * 16;
      const b = 140 + n * 12;
      setPx(rgba, SIZE, x, y, r, g, b);
    }
  }
  for (let i = 0; i < 1400; i += 1) {
    const x = hash(i, 61, 9) * SIZE;
    const y = hash(i, 62, 10) * SIZE;
    const rad = 1.2 + hash(i, 63, 11) * 2.8;
    const tone = 130 + hash(i, 64, 12) * 50;
    for (let oy = -4; oy <= 4; oy += 1) {
      for (let ox = -4; ox <= 4; ox += 1) {
        if (ox * ox + oy * oy > rad * rad) continue;
        blendPx(rgba, SIZE, x + ox, y + oy, tone, tone - 8, tone - 18, 0.5);
      }
    }
  }
  return rgba;
}

function paintGravel() {
  const rgba = Buffer.alloc(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const n = fbm(x / 10, y / 10, 33);
      setPx(rgba, SIZE, x, y, 150 + n * 24, 142 + n * 20, 128 + n * 16);
    }
  }
  for (let i = 0; i < 2200; i += 1) {
    const x = hash(i, 71, 1) * SIZE;
    const y = hash(i, 72, 2) * SIZE;
    const rad = 1.4 + hash(i, 73, 3) * 3.2;
    const tone = 110 + hash(i, 74, 4) * 80;
    for (let oy = -4; oy <= 4; oy += 1) {
      for (let ox = -4; ox <= 4; ox += 1) {
        const d = ox * ox + oy * oy;
        if (d > rad * rad) continue;
        const lit = d < rad * 0.35 ? 18 : 0;
        blendPx(rgba, SIZE, x + ox, y + oy, tone + lit, tone + lit - 4, tone + lit - 10, 0.7);
      }
    }
  }
  return rgba;
}

mkdirSync(OUT, { recursive: true });
const files = {
  "terrain-grass.png": paintGrass(false),
  "terrain-grass-dark.png": paintGrass(true),
  "terrain-dirt.png": paintDirt(false),
  "terrain-dirt-packed.png": paintDirt(true),
  "terrain-concrete.png": paintConcrete(),
  "terrain-pave.png": paintPave(),
  "terrain-gravel.png": paintGravel(),
};

for (const [name, rgba] of Object.entries(files)) {
  const png = encodePng(rgba, SIZE);
  writeFileSync(join(OUT, name), png);
  console.log("wrote", name, png.length);
}
