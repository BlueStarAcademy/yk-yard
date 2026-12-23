import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "public/models/free-trial");

const EYES = {
  "cute-dump-truck.glb": { pos: [0, 0.372, 0.655], face: "+z", scale: 0.6 },
};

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

function sphere(radius, widthSeg, heightSeg) {
  const positions = [];
  const normals = [];
  const indices = [];
  for (let y = 0; y <= heightSeg; y++) {
    const v = y / heightSeg;
    const phi = v * Math.PI;
    for (let x = 0; x <= widthSeg; x++) {
      const u = x / widthSeg;
      const theta = u * Math.PI * 2;
      const nx = -Math.cos(theta) * Math.sin(phi);
      const ny = Math.cos(phi);
      const nz = Math.sin(theta) * Math.sin(phi);
      positions.push(nx * radius, ny * radius, nz * radius);
      normals.push(nx, ny, nz);
    }
  }
  for (let y = 0; y < heightSeg; y++) {
    for (let x = 0; x < widthSeg; x++) {
      const a = y * (widthSeg + 1) + x;
      const b = a + widthSeg + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { positions, normals, indices };
}

function smileArc() {
  const positions = [];
  const normals = [];
  const indices = [];
  const tubular = 14;
  const radial = 6;
  const radius = 0.05;
  const tube = 0.009;
  const arc = Math.PI;
  for (let i = 0; i <= tubular; i++) {
    const u = (i / tubular) * arc + Math.PI;
    const cx = Math.cos(u) * radius;
    const cy = Math.sin(u) * radius;
    for (let j = 0; j <= radial; j++) {
      const v = (j / radial) * Math.PI * 2;
      const nx = Math.cos(u) * Math.cos(v);
      const ny = Math.sin(u) * Math.cos(v);
      const nz = Math.sin(v);
      positions.push(cx + tube * nx, cy + tube * ny, tube * nz);
      normals.push(nx, ny, nz);
    }
  }
  for (let i = 0; i < tubular; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = (i + 1) * (radial + 1) + j;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { positions, normals, indices };
}

function yawQuat(face) {
  const yaw = face === "+x" ? Math.PI / 2 : face === "-x" ? -Math.PI / 2 : face === "-z" ? Math.PI : 0;
  return [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
}

function appendGeometry(json, chunks, geom) {
  const pos = Buffer.alloc(geom.positions.length * 4);
  const nrm = Buffer.alloc(geom.normals.length * 4);
  geom.positions.forEach((v, i) => pos.writeFloatLE(v, i * 4));
  geom.normals.forEach((v, i) => nrm.writeFloatLE(v, i * 4));
  const idx = Buffer.alloc(geom.indices.length * 2);
  geom.indices.forEach((v, i) => idx.writeUInt16LE(v, i * 2));

  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < geom.positions.length; i += 3) {
    for (let a = 0; a < 3; a++) {
      min[a] = Math.min(min[a], geom.positions[i + a]);
      max[a] = Math.max(max[a], geom.positions[i + a]);
    }
  }

  const posView = json.bufferViews.length;
  chunks.push(pos);
  const nrmView = json.bufferViews.length + 1;
  chunks.push(nrm);
  const idxView = json.bufferViews.length + 2;
  chunks.push(idx);

  json.bufferViews.push(
    { buffer: 0, byteOffset: 0, byteLength: pos.length, target: 34962 },
    { buffer: 0, byteOffset: 0, byteLength: nrm.length, target: 34962 },
    { buffer: 0, byteOffset: 0, byteLength: idx.length, target: 34963 },
  );
  const posAcc = json.accessors.length;
  json.accessors.push(
    { bufferView: posView, componentType: 5126, count: geom.positions.length / 3, type: "VEC3", min, max },
    { bufferView: nrmView, componentType: 5126, count: geom.normals.length / 3, type: "VEC3" },
    { bufferView: idxView, componentType: 5123, count: geom.indices.length, type: "SCALAR" },
  );
  return { position: posAcc, normal: posAcc + 1, indices: posAcc + 2 };
}

function addMaterial(json, name, color, roughness) {
  const index = json.materials.length;
  json.materials.push({
    name,
    pbrMetallicRoughness: {
      baseColorFactor: [...color, 1],
      metallicFactor: 0.02,
      roughnessFactor: roughness,
    },
  });
  return index;
}

function bake(file, spec) {
  const src = path.join(DIR, file);
  const { json, bin } = parseGlb(fs.readFileSync(src));
  json.materials ??= [];
  json.meshes ??= [];
  json.nodes ??= [];
  json.accessors ??= [];
  json.bufferViews ??= [];
  json.scenes ??= [{ nodes: [] }];

  const chunks = [bin];
  const white = addMaterial(json, "cute_eye_white", [1, 1, 1], 0.28);
  const iris = addMaterial(json, "cute_eye_iris", [0.184, 0.435, 0.878], 0.24);
  const pupil = addMaterial(json, "cute_eye_pupil", [0.086, 0.192, 0.373], 0.3);
  const smileMat = addMaterial(json, "cute_eye_smile", [0.141, 0.188, 0.267], 0.4);

  const sclera = appendGeometry(json, chunks, sphere(0.112, 18, 14));
  const irisGeom = appendGeometry(json, chunks, sphere(0.058, 16, 12));
  const pupilGeom = appendGeometry(json, chunks, sphere(0.028, 12, 10));
  const highlight = appendGeometry(json, chunks, sphere(0.016, 10, 8));
  const smile = appendGeometry(json, chunks, smileArc());

  const meshOf = (geom, material) => {
    const index = json.meshes.length;
    json.meshes.push({
      primitives: [{ attributes: { POSITION: geom.position, NORMAL: geom.normal }, indices: geom.indices, material }],
    });
    return index;
  };
  const scleraMesh = meshOf(sclera, white);
  const irisMesh = meshOf(irisGeom, iris);
  const pupilMesh = meshOf(pupilGeom, pupil);
  const highlightMesh = meshOf(highlight, white);
  const smileMesh = meshOf(smile, smileMat);

  const childIds = [];
  const addNode = (node) => {
    const id = json.nodes.length;
    json.nodes.push(node);
    return id;
  };

  for (const side of [-1, 1]) {
    const eye = addNode({
      name: side < 0 ? "cute_eye_l" : "cute_eye_r",
      translation: [side * 0.125, 0.02, 0],
      children: [
        addNode({ name: "sclera", mesh: scleraMesh, scale: [1, 1.22, 0.46] }),
        addNode({ name: "iris", mesh: irisMesh, translation: [0, -0.012, 0.034], scale: [1, 1.08, 0.5] }),
        addNode({ name: "pupil", mesh: pupilMesh, translation: [0, -0.016, 0.054], scale: [1, 1, 0.45] }),
        addNode({ name: "highlight", mesh: highlightMesh, translation: [0.018, 0.024, 0.06] }),
      ],
    });
    childIds.push(eye);
  }
  childIds.push(
    addNode({
      name: "cute_smile",
      mesh: smileMesh,
      translation: [0, -0.1, 0.024],
      rotation: [0, 0, 0, 1],
    }),
  );

  const root = addNode({
    name: "cute_eyes",
    translation: spec.pos,
    rotation: yawQuat(spec.face),
    scale: [spec.scale, spec.scale, spec.scale],
    children: childIds,
  });
  json.scenes[0].nodes.push(root);

  const packed = [bin];
  let offset = bin.length;
  const firstNewView = json.bufferViews.length - (chunks.length - 1);
  for (let i = 1; i < chunks.length; i++) {
    const aligned = pad4(offset);
    if (aligned > offset) packed.push(Buffer.alloc(aligned - offset));
    offset = aligned;
    const view = json.bufferViews[firstNewView + i - 1];
    view.byteOffset = offset;
    view.byteLength = chunks[i].length;
    packed.push(chunks[i]);
    offset += chunks[i].length;
  }
  const nextBin = Buffer.concat(packed);
  json.buffers = [{ byteLength: pad4(nextBin.length) }];
  fs.writeFileSync(src, writeGlb(json, nextBin));
  console.log("baked eyes", file, spec.face, spec.pos.join(","), "scale", spec.scale);
}

const only = process.argv[2];
for (const [file, spec] of Object.entries(EYES)) {
  if (only && file !== only) continue;
  bake(file, spec);
}
