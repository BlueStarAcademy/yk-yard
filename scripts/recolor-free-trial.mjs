import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "public/models/free-trial/original");
const OUT = path.join(ROOT, "public/models/free-trial");

function hexToRgb(hex) {
  const n = hex.replace("#", "");
  return [parseInt(n.slice(0, 2), 16) / 255, parseInt(n.slice(2, 4), 16) / 255, parseInt(n.slice(4, 6), 16) / 255];
}

function rgbToHsv(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max === 0 ? 0 : d / max, max];
}

function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (h < 60) [rp, gp, bp] = [c, x, 0];
  else if (h < 120) [rp, gp, bp] = [x, c, 0];
  else if (h < 180) [rp, gp, bp] = [0, c, x];
  else if (h < 240) [rp, gp, bp] = [0, x, c];
  else if (h < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return [rp + m, gp + m, bp + m];
}

function hueDist(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function shadeToward(r, g, b, targetHex, amount) {
  const [tr, tg, tb] = hexToRgb(targetHex);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const tLum = Math.max(0.08, 0.2126 * tr + 0.7152 * tg + 0.0722 * tb);
  const scale = Math.min(1.35, Math.max(0.28, lum / tLum));
  return [mix(r, Math.min(1, tr * scale), amount), mix(g, Math.min(1, tg * scale), amount), mix(b, Math.min(1, tb * scale), amount)];
}

function parseGlb(buf) {
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));
  const binLen = buf.readUInt32LE(20 + jsonLen);
  const bin = Buffer.from(buf.subarray(28 + jsonLen, 28 + jsonLen + binLen));
  return { json, bin };
}

function pad4(n) {
  return (n + 3) & ~3;
}

function writeGlb(json, bin) {
  const jsonBuf = Buffer.from(JSON.stringify(json));
  const jsonPad = pad4(jsonBuf.length) - jsonBuf.length;
  const binPad = pad4(bin.length) - bin.length;
  const jsonChunk = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  const binChunk = Buffer.concat([bin, Buffer.alloc(binPad, 0)]);
  const total = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
  const out = Buffer.alloc(total);
  out.writeUInt32LE(0x46546c67, 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(total, 8);
  out.writeUInt32LE(jsonChunk.length, 12);
  out.writeUInt32LE(0x4e4f534a, 16);
  jsonChunk.copy(out, 20);
  const binHeader = 20 + jsonChunk.length;
  out.writeUInt32LE(binChunk.length, binHeader);
  out.writeUInt32LE(0x004e4942, binHeader + 4);
  binChunk.copy(out, binHeader + 8);
  return out;
}

function rebuildBin(json, oldBin, replacements) {
  const views = json.bufferViews ?? [];
  const pieces = [];
  let offset = 0;
  for (let i = 0; i < views.length; i++) {
    const view = views[i];
    const start = view.byteOffset ?? 0;
    const data = replacements.get(i) ?? oldBin.subarray(start, start + view.byteLength);
    const aligned = pad4(offset);
    if (aligned > offset) pieces.push(Buffer.alloc(aligned - offset, 0));
    offset = aligned;
    view.byteOffset = offset;
    view.byteLength = data.length;
    pieces.push(data);
    offset += data.length;
  }
  json.buffers = [{ byteLength: pad4(offset) }];
  return Buffer.concat(pieces);
}

async function recolorImage(bytes, mime, rules) {
  const image = sharp(bytes, { failOn: "none" });
  const { data, info } = await image.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    let r = data[i] / 255;
    let g = data[i + 1] / 255;
    let b = data[i + 2] / 255;
    const [h, s, v] = rgbToHsv(r, g, b);
    if (v < 0.1 || s < 0.08) continue;
    for (const rule of rules) {
      if (hueDist(h, rule.hue) <= rule.span && s >= (rule.minSat ?? 0.16) && v >= (rule.minVal ?? 0.16)) {
        [r, g, b] = shadeToward(r, g, b, rule.color, rule.amount ?? 0.82);
        break;
      }
    }
    data[i] = Math.round(r * 255);
    data[i + 1] = Math.round(g * 255);
    data[i + 2] = Math.round(b * 255);
  }
  const pipeline = sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } });
  if (mime === "image/png") return pipeline.png().toBuffer();
  if (mime === "image/webp") return pipeline.webp({ quality: 90 }).toBuffer();
  return pipeline.jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}

async function freshenOrangePaint(bytes, mime) {
  const image = sharp(bytes, { failOn: "none" });
  const { data, info } = await image.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const [tr, tg, tb] = hexToRgb("#e2650c");
  for (let i = 0; i < data.length; i += 3) {
    let r = data[i] / 255;
    let g = data[i + 1] / 255;
    let b = data[i + 2] / 255;
    const [h, s, v] = rgbToHsv(r, g, b);
    const orange = hueDist(h, 28) <= 28 && s >= 0.18 && v >= 0.12;
    const dirtyPaint = hueDist(h, 30) <= 32 && s >= 0.08 && s < 0.28 && v >= 0.18 && v <= 0.62;
    if (!orange && !dirtyPaint) continue;
    const shade = Math.min(1.08, Math.max(0.62, v / 0.78));
    r = mix(r, Math.min(1, tr * shade), 0.88);
    g = mix(g, Math.min(1, tg * shade), 0.88);
    b = mix(b, Math.min(1, tb * shade), 0.88);
    data[i] = Math.round(r * 255);
    data[i + 1] = Math.round(g * 255);
    data[i + 2] = Math.round(b * 255);
  }
  const pipeline = sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } });
  if (mime === "image/png") return pipeline.png().toBuffer();
  if (mime === "image/webp") return pipeline.webp({ quality: 90 }).toBuffer();
  return pipeline.jpeg({ quality: 92, mozjpeg: true }).toBuffer();
}

function setMaterialColor(mat, hex) {
  const [r, g, b] = hexToRgb(hex);
  mat.pbrMetallicRoughness ??= {};
  const a = mat.pbrMetallicRoughness.baseColorFactor?.[3] ?? 1;
  mat.pbrMetallicRoughness.baseColorFactor = [r, g, b, a];
}

function recolorVertexColors(json, bin, mapColor) {
  const replacements = new Map();
  const seen = new Set();
  for (const mesh of json.meshes ?? []) {
    for (const prim of mesh.primitives ?? []) {
      const accIndex = prim.attributes?.COLOR_0;
      if (accIndex == null || seen.has(accIndex)) continue;
      seen.add(accIndex);
      const acc = json.accessors[accIndex];
      const view = json.bufferViews[acc.bufferView];
      const start = (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
      const stride = view.byteStride ?? (acc.type === "VEC4" ? 16 : 12);
      const copy = Buffer.from(bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength));
      for (let i = 0; i < acc.count; i++) {
        const o = (acc.byteOffset ?? 0) + i * stride;
        const r = copy.readFloatLE(o);
        const g = copy.readFloatLE(o + 4);
        const b = copy.readFloatLE(o + 8);
        const [nr, ng, nb] = mapColor(r, g, b);
        copy.writeFloatLE(nr, o);
        copy.writeFloatLE(ng, o + 4);
        copy.writeFloatLE(nb, o + 8);
      }
      replacements.set(acc.bufferView, copy);
    }
  }
  return replacements;
}

const JOBS = [
  {
    src: "cartoon-dump-truck.glb",
    out: "cute-dump-truck.glb",
    images: {
      diffuse: [
        { hue: 200, span: 36, color: "#1d4ed8", amount: 0.62, minSat: 0.12 },
        { hue: 38, span: 26, color: "#f5c518", amount: 0.58 },
        { hue: 12, span: 16, color: "#e11d2e", amount: 0.4 },
      ],
    },
  },
];

async function processJob(job) {
  const srcPath = path.join(SRC, job.src);
  const { json, bin } = parseGlb(fs.readFileSync(srcPath));
  const replacements = new Map();

  if (job.materials) {
    for (const mat of json.materials ?? []) {
      if (mat.name && job.materials[mat.name]) setMaterialColor(mat, job.materials[mat.name]);
    }
  }

  if (job.images) {
    for (let i = 0; i < (json.images ?? []).length; i++) {
      const img = json.images[i];
      const rules = job.images[img.name];
      if (!rules) continue;
      const view = json.bufferViews[img.bufferView];
      const start = view.byteOffset ?? 0;
      const bytes = bin.subarray(start, start + view.byteLength);
      let next = await recolorImage(bytes, img.mimeType, rules);
      if (job.freshOrange) next = await freshenOrangePaint(next, img.mimeType);
      replacements.set(img.bufferView, next);
    }
  }

  if (job.vertex) {
    const vertexRepl = recolorVertexColors(json, bin, job.vertex);
    for (const [k, v] of vertexRepl) replacements.set(k, v);
  }

  const nextBin = replacements.size ? rebuildBin(json, bin, replacements) : bin;
  const outPath = path.join(OUT, job.out);
  fs.writeFileSync(outPath, writeGlb(json, nextBin));
  console.log("wrote", job.out, fs.statSync(outPath).size);
}

const only = process.argv[2];
for (const job of JOBS) {
  if (only && job.out !== only) continue;
  await processJob(job);
}
