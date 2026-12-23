/**
 * Shorten the free-trial Yanmar counterweight so the rear body matches the
 * earlier compact excavator proportion. Cab, boom, paint, and eyes stay put.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "public/models/free-trial/cute-yanmar-excavator.glb");
const PIVOT_Z = -0.42;
const FACTOR = 0.58;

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

function accessorView(json, acc) {
  const view = json.bufferViews[acc.bufferView];
  return {
    start: (view.byteOffset ?? 0) + (acc.byteOffset ?? 0),
    stride: view.byteStride || 12,
  };
}

function compressRear(json, bin, meshIndex) {
  const mesh = json.meshes[meshIndex];
  let moved = 0;
  for (const prim of mesh.primitives) {
    const pos = json.accessors[prim.attributes.POSITION];
    const { start, stride } = accessorView(json, pos);
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < pos.count; i += 1) {
      const o = start + i * stride;
      let z = bin.readFloatLE(o + 8);
      if (z < PIVOT_Z) {
        z = PIVOT_Z + (z - PIVOT_Z) * FACTOR;
        bin.writeFloatLE(z, o + 8);
        moved += 1;
        if (prim.attributes.NORMAL != null) {
          const nrm = json.accessors[prim.attributes.NORMAL];
          const nv = accessorView(json, nrm);
          const no = nv.start + i * nv.stride;
          const nx = bin.readFloatLE(no);
          const ny = bin.readFloatLE(no + 4);
          let nz = bin.readFloatLE(no + 8) / FACTOR;
          const len = Math.hypot(nx, ny, nz) || 1;
          bin.writeFloatLE(nx / len, no);
          bin.writeFloatLE(ny / len, no + 4);
          bin.writeFloatLE(nz / len, no + 8);
        }
      }
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    pos.min[2] = minZ;
    pos.max[2] = maxZ;
  }
  return moved;
}

const { json, bin } = parseGlb(fs.readFileSync(FILE));
const upper = json.meshes.findIndex((mesh) => mesh.name === "excavator_upper");
if (upper < 0) throw new Error("excavator_upper mesh missing");
const already = json.meshes[upper].primitives[0];
const minZ = json.accessors[already.attributes.POSITION].min[2];
if (minZ > -1.7) {
  console.log("rear already shortened", minZ);
  process.exit(0);
}
const moved = compressRear(json, bin, upper);
fs.writeFileSync(FILE, writeGlb(json, bin));
console.log("shortened yanmar rear", { moved, pivot: PIVOT_Z, factor: FACTOR, bytes: fs.statSync(FILE).size });
