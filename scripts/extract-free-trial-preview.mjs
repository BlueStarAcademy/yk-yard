import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "public/models/free-trial");
const ORIG = path.join(DIR, "original");
const OUT = path.join(ROOT, "tmp-free-trial-inspect");
fs.mkdirSync(OUT, { recursive: true });

function parseGlb(buf) {
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));
  const binLen = buf.readUInt32LE(20 + jsonLen);
  const bin = Buffer.from(buf.subarray(28 + jsonLen, 28 + jsonLen + binLen));
  return { json, bin };
}

function worldMatrix(nodes, index, parent = identity()) {
  const node = nodes[index];
  const local = trs(node);
  const world = mul(parent, local);
  return world;
}

function identity() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function trs(node) {
  if (node.matrix) return node.matrix;
  const t = node.translation ?? [0, 0, 0];
  const r = node.rotation ?? [0, 0, 0, 1];
  const s = node.scale ?? [1, 1, 1];
  const [x, y, z, w] = r;
  const x2 = x + x,
    y2 = y + y,
    z2 = z + z;
  const xx = x * x2,
    xy = x * y2,
    xz = x * z2;
  const yy = y * y2,
    yz = y * z2,
    zz = z * z2;
  const wx = w * x2,
    wy = w * y2,
    wz = w * z2;
  return [
    (1 - (yy + zz)) * s[0],
    (xy + wz) * s[0],
    (xz - wy) * s[0],
    0,
    (xy - wz) * s[1],
    (1 - (xx + zz)) * s[1],
    (yz + wx) * s[1],
    0,
    (xz + wy) * s[2],
    (yz - wx) * s[2],
    (1 - (xx + yy)) * s[2],
    0,
    t[0],
    t[1],
    t[2],
    1,
  ];
}

function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

function transformPoint(m, p) {
  return [
    m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  ];
}

function sceneRoots(json) {
  const scene = json.scenes?.[json.scene ?? 0] ?? json.scenes?.[0];
  return scene?.nodes ?? [];
}

function collectBounds(json, bin) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const visit = (index, parent) => {
    const node = json.nodes[index];
    const world = worldMatrix(json.nodes, index, parent);
    if (node.mesh != null) {
      const mesh = json.meshes[node.mesh];
      for (const prim of mesh.primitives ?? []) {
        const acc = json.accessors[prim.attributes.POSITION];
        if (!acc?.min || !acc?.max) continue;
        for (const x of [acc.min[0], acc.max[0]]) {
          for (const y of [acc.min[1], acc.max[1]]) {
            for (const z of [acc.min[2], acc.max[2]]) {
              const p = transformPoint(world, [x, y, z]);
              for (let a = 0; a < 3; a++) {
                min[a] = Math.min(min[a], p[a]);
                max[a] = Math.max(max[a], p[a]);
              }
            }
          }
        }
      }
    }
    for (const child of node.children ?? []) visit(child, world);
  };
  for (const root of sceneRoots(json)) visit(root, identity());
  return { min, max, size: max.map((v, i) => v - min[i]), center: max.map((v, i) => (v + min[i]) / 2) };
}

function findNode(json, name) {
  const parent = new Map();
  json.nodes.forEach((n, i) => (n.children ?? []).forEach((c) => parent.set(c, i)));
  const idx = json.nodes.findIndex((n) => n.name === name);
  if (idx < 0) return null;
  let i = idx;
  let world = identity();
  const chain = [];
  while (i != null) {
    chain.push(i);
    i = parent.get(i);
  }
  chain.reverse();
  for (const id of chain) world = worldMatrix(json.nodes, id, world);
  return { translation: json.nodes[idx].translation, scale: json.nodes[idx].scale, rotation: json.nodes[idx].rotation, worldPos: [world[12], world[13], world[14]] };
}

async function dumpImages(glbPath, prefix) {
  const { json, bin } = parseGlb(fs.readFileSync(glbPath));
  for (const img of json.images ?? []) {
    if (!/diffuse|basecolor|base_color|paint/i.test(img.name ?? "") && img.name !== "diffuse") continue;
    if (/normal|orm|rough|metal/i.test(img.name ?? "")) continue;
    const view = json.bufferViews[img.bufferView];
    const bytes = bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
    const out = path.join(OUT, `${prefix}-${(img.name || "img").replace(/[^\w.-]+/g, "_")}.png`);
    await sharp(bytes, { failOn: "none" }).resize(768, 768, { fit: "inside" }).png().toFile(out);
    console.log("wrote", out);
  }
}

function vertexStats(json, bin) {
  const buckets = { red: 0, orange: 0, yellow: 0, green: 0, cyan: 0, blue: 0, gray: 0, white: 0, black: 0, other: 0 };
  let n = 0;
  let r = 0,
    g = 0,
    b = 0;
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
      for (let i = 0; i < acc.count; i++) {
        const o = start + i * stride;
        const rr = bin.readFloatLE(o);
        const gg = bin.readFloatLE(o + 4);
        const bb = bin.readFloatLE(o + 8);
        r += rr;
        g += gg;
        b += bb;
        n++;
        const max = Math.max(rr, gg, bb);
        const min = Math.min(rr, gg, bb);
        const s = max === 0 ? 0 : (max - min) / max;
        if (max < 0.12) buckets.black++;
        else if (s < 0.12) buckets[max > 0.75 ? "white" : "gray"]++;
        else if (rr > gg && rr > bb && gg > 0.45 && bb < 0.35) buckets.orange++;
        else if (rr > 0.45 && gg > 0.45 && bb < 0.35) buckets.yellow++;
        else if (rr > gg && rr > bb) buckets.red++;
        else if (gg > rr && gg > bb) buckets.green++;
        else if (bb > rr && bb > gg) buckets.blue++;
        else buckets.other++;
      }
    }
  }
  if (!n) return null;
  return { n, avg: [r / n, g / n, b / n], buckets };
}

const cute = fs.readdirSync(DIR).filter((f) => f.endsWith(".glb"));
for (const file of cute) {
  const { json, bin } = parseGlb(fs.readFileSync(path.join(DIR, file)));
  const bounds = collectBounds(json, bin);
  const eyes = findNode(json, "cute_eyes");
  const verts = vertexStats(json, bin);
  console.log(
    JSON.stringify({
      file,
      bounds,
      eyes,
      verts,
    }),
  );
  await dumpImages(path.join(DIR, file), `cute-${file.replace(".glb", "")}`);
}

await dumpImages(path.join(ORIG, "excavator.glb"), "orig-excavator");
await dumpImages(path.join(ORIG, "cartoon-dump-truck.glb"), "orig-dump");
await dumpImages(path.join(ORIG, "skid-steer-loader.glb"), "orig-gehl");
await dumpImages(path.join(ORIG, "asphalt-paver.glb"), "orig-voegle");
await dumpImages(path.join(ORIG, "road-roller.glb"), "orig-hamm");
await dumpImages(path.join(ORIG, "telescopic-handler.glb"), "orig-manitou");
await dumpImages(path.join(ORIG, "cartoon-farm-tractor.glb"), "orig-deere");
