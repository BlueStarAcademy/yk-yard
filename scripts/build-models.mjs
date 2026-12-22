/**
 * Original YK BASE construction-machine GLB builder.
 * Blender is not required: meshes are authored in Three.js and exported as real .glb files.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

if (typeof globalThis.FileReader === "undefined") {
  globalThis.FileReader = class FileReader {
    result = null;
    onloadend = null;
    onerror = null;
    onload = null;
    readAsArrayBuffer(blob) {
      Promise.resolve(blob.arrayBuffer())
        .then((buf) => {
          this.result = buf;
          this.onload?.({ target: this });
          this.onloadend?.({ target: this });
        })
        .catch((err) => this.onerror?.(err));
    }
    readAsDataURL(blob) {
      Promise.resolve(blob.arrayBuffer())
        .then((buf) => {
          const b64 = Buffer.from(buf).toString("base64");
          this.result = `data:${blob.type || "application/octet-stream"};base64,${b64}`;
          this.onload?.({ target: this });
          this.onloadend?.({ target: this });
        })
        .catch((err) => this.onerror?.(err));
    }
  };
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "models");

const mats = new Map();

function cached(key, factory) {
  if (!mats.has(key)) mats.set(key, factory());
  return mats.get(key);
}

function gloss(color, roughness = 0.2, metalness = 0.16) {
  return cached(`g:${color}:${roughness}:${metalness}`, () => {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      clearcoat: 0.92,
      clearcoatRoughness: 0.14,
    });
    m.name = `gloss-${color}`;
    return m;
  });
}

function rubber(color = "#1c2128") {
  return cached(`r:${color}`, () => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.04 });
    m.name = `rubber-${color}`;
    return m;
  });
}

function steel(color = "#9aa3ad") {
  return cached(`s:${color}`, () => {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.26,
      metalness: 0.64,
      clearcoat: 0.42,
      clearcoatRoughness: 0.2,
    });
    m.name = `steel-${color}`;
    return m;
  });
}

function glass() {
  return cached("glass", () => {
    const m = new THREE.MeshPhysicalMaterial({
      color: "#8fd4f7",
      roughness: 0.06,
      metalness: 0.04,
      transparent: true,
      opacity: 0.38,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    m.name = "glass";
    return m;
  });
}

function lamp(color = "#fde68a") {
  return cached(`l:${color}`, () => {
    const m = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.9,
      roughness: 0.28,
    });
    m.name = `lamp-${color}`;
    return m;
  });
}

function paint(color) {
  return cached(`p:${color}`, () => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.08 });
    m.name = `paint-${color}`;
    return m;
  });
}

function rbox(w, h, d, radius = 0.05, segments = 2) {
  const r = Math.max(0.006, Math.min(radius, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002));
  return new RoundedBoxGeometry(w, h, d, segments, r);
}

function add(parent, name, geometry, material, pos, rot, scl) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  if (scl) mesh.scale.set(scl[0], scl[1], scl[2]);
  parent.add(mesh);
  return mesh;
}

function grp(parent, name, pos, rot) {
  const g = new THREE.Group();
  g.name = name;
  if (pos) g.position.set(pos[0], pos[1], pos[2]);
  if (rot) g.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(g);
  return g;
}

function eye(parent, name, x) {
  const g = grp(parent, name, [x, 0, 0]);
  add(g, `${name}-white`, new THREE.SphereGeometry(0.128, 16, 12), paint("#ffffff"), [0, 0, 0]);
  add(g, `${name}-iris`, new THREE.SphereGeometry(0.062, 12, 10), paint("#16324f"), [0.02, -0.014, 0.086]);
  add(g, `${name}-shine`, new THREE.SphereGeometry(0.024, 8, 6), paint("#ffffff"), [0.044, 0.034, 0.114]);
  add(g, `${name}-lid`, rbox(0.24, 0.05, 0.09, 0.018, 1), paint("#1f2937"), [0, 0.112, 0.05]);
  return g;
}

function addCab(parent, { pos = [0, 0, 0], w = 0.56, h = 0.5, d = 0.52, roof = "#1f2937", eyeScale = 1.05 } = {}) {
  const cab = grp(parent, "cab", pos);
  add(cab, "cabGlass", rbox(w, h, d, 0.11, 2), glass(), [0, 0, 0]);
  add(cab, "cabCheekL", new THREE.SphereGeometry(h * 0.42, 12, 10), glass(), [-w * 0.42, 0, 0], undefined, [0.55, 1, 1]);
  add(cab, "cabCheekR", new THREE.SphereGeometry(h * 0.42, 12, 10), glass(), [w * 0.42, 0, 0], undefined, [0.55, 1, 1]);
  const t = 0.028;
  const ink = paint("#1f2937");
  add(cab, "frameTop", rbox(w + 0.02, t, t, 0.01, 1), ink, [0, h / 2, d / 2]);
  add(cab, "frameBot", rbox(w + 0.02, t, t, 0.01, 1), ink, [0, -h / 2, d / 2]);
  add(cab, "frameL", rbox(t, h, t, 0.01, 1), ink, [-w / 2, 0, d / 2]);
  add(cab, "frameR", rbox(t, h, t, 0.01, 1), ink, [w / 2, 0, d / 2]);
  add(cab, "roof", rbox(w + 0.16, 0.09, d + 0.16, 0.04, 2), gloss(roof, 0.26, 0.18), [0, h * 0.58, 0]);
  add(cab, "roofLip", rbox(w + 0.2, 0.03, d + 0.2, 0.012, 1), gloss(roof, 0.3, 0.12), [0, h * 0.5, 0]);
  add(cab, "beacon", new THREE.SphereGeometry(0.038, 12, 10), lamp("#f97316"), [0.12, h * 0.74, 0.1]);
  const eyes = grp(cab, "eyes", [0, 0.04, d * 0.28]);
  eyes.scale.setScalar(eyeScale);
  eye(eyes, "eyeL", -0.138);
  eye(eyes, "eyeR", 0.138);
  add(
    eyes,
    "smile",
    new THREE.TorusGeometry(0.058, 0.012, 8, 16, Math.PI),
    paint("#16324f"),
    [0, -0.11, 0.06],
    [Math.PI / 2, 0, Math.PI],
  );
  return cab;
}

function addTracks(parent, { length = 1.18, z = 0.36, y = 0.16 } = {}) {
  const tracks = grp(parent, "tracks");
  for (const side of [-1, 1]) {
    const name = side < 0 ? "trackL" : "trackR";
    const t = grp(tracks, name, [0, y, side * z]);
    add(t, `${name}-belt`, rbox(length, 0.28, 0.28, 0.12, 2), rubber(), [0, 0, 0]);
    add(t, `${name}-inner`, rbox(length * 0.78, 0.16, 0.18, 0.06, 2), rubber("#111827"), [0, 0, 0]);
    const grousers = 8;
    for (let i = 0; i < grousers; i += 1) {
      const x = -length * 0.42 + (i * (length * 0.84)) / (grousers - 1);
      add(t, `${name}-gB${i}`, rbox(0.07, 0.045, 0.3, 0.012, 1), rubber("#111827"), [x, -0.145, 0]);
      add(t, `${name}-gT${i}`, rbox(0.07, 0.045, 0.3, 0.012, 1), rubber("#111827"), [x, 0.145, 0]);
    }
    for (const [i, x] of [-length * 0.34, 0, length * 0.34].entries()) {
      const sprocket = grp(t, `${name}-sprocket${i}`, [x, 0, 0]);
      add(sprocket, `${name}-s${i}`, new THREE.CylinderGeometry(0.095, 0.095, 0.3, 18), steel("#4b5563"), [0, 0, 0], [
        Math.PI / 2,
        0,
        0,
      ]);
      add(sprocket, `${name}-h${i}`, new THREE.CylinderGeometry(0.035, 0.035, 0.32, 12), steel("#d1d5db"), [0, 0, 0], [
        Math.PI / 2,
        0,
        0,
      ]);
    }
  }
  return tracks;
}

function addWheel(parent, name, pos, radius, width, rim = "#d1d5db") {
  const g = grp(parent, name, pos);
  add(g, `${name}-tire`, new THREE.CylinderGeometry(radius, radius, width, 18), rubber(), [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(g, `${name}-tread`, new THREE.TorusGeometry(radius * 0.9, radius * 0.08, 6, 18), rubber("#111827"), [0, 0, 0], [
    0,
    Math.PI / 2,
    0,
  ]);
  add(
    g,
    `${name}-rim`,
    new THREE.CylinderGeometry(radius * 0.5, radius * 0.5, width + 0.025, 14),
    gloss(rim, 0.22, 0.32),
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
  );
  add(g, `${name}-hub`, new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, width + 0.05, 12), steel("#6b7280"), [
    0, 0, 0,
  ], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    add(
      g,
      `${name}-spoke${i}`,
      rbox(radius * 0.34, 0.028, 0.028, 0.008, 2),
      steel("#e5e7eb"),
      [Math.cos(a) * radius * 0.28, Math.sin(a) * radius * 0.28, width * 0.18],
      [0, 0, a],
    );
  }
  return g;
}

function hydro(parent, name, pos, rot, length = 0.42) {
  const g = grp(parent, name, pos, rot);
  add(g, `${name}-barrel`, new THREE.CylinderGeometry(0.028, 0.028, length, 12), steel("#6b7280"), [0, 0, 0]);
  add(g, `${name}-rod`, new THREE.CylinderGeometry(0.016, 0.016, length * 0.72, 10), steel("#e5e7eb"), [0, length * 0.28, 0]);
  return g;
}

function extrudeShape(shape, depth, bevel = 0.014) {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 12,
  });
}

function excavatorBoomGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.06, -0.08);
  s.quadraticCurveTo(0.22, 0.28, 0.62, 0.5);
  s.lineTo(0.84, 0.42);
  s.quadraticCurveTo(0.5, 0.2, 0.12, -0.14);
  s.closePath();
  const geo = extrudeShape(s, 0.16);
  geo.translate(0, 0, -0.08);
  return geo;
}

function excavatorArmGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.05, 0.06);
  s.lineTo(0.06, 0.06);
  s.lineTo(0.05, -0.72);
  s.quadraticCurveTo(0, -0.78, -0.06, -0.7);
  s.closePath();
  const geo = extrudeShape(s, 0.11);
  geo.translate(0, 0, -0.055);
  return geo;
}

function bucketGeo(w = 0.32, h = 0.2, d = 0.34) {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.45, h * 0.4);
  s.lineTo(w * 0.5, h * 0.35);
  s.quadraticCurveTo(w * 0.62, -h * 0.1, w * 0.28, -h * 0.55);
  s.lineTo(-w * 0.4, -h * 0.5);
  s.quadraticCurveTo(-w * 0.58, -h * 0.05, -w * 0.45, h * 0.4);
  const geo = extrudeShape(s, d, 0.012);
  geo.translate(0, 0, -d / 2);
  return geo;
}

function buildYanmar() {
  const root = new THREE.Group();
  root.name = "yanmar";
  addTracks(root, { length: 1.2, z: 0.36, y: 0.16 });
  add(root, "undercarriage", rbox(0.92, 0.16, 0.7, 0.05), gloss("#7f1d1d", 0.28, 0.2), [-0.02, 0.3, 0]);
  add(root, "body", rbox(0.88, 0.3, 0.68, 0.1), gloss("#e11d2e"), [-0.04, 0.52, 0]);
  add(root, "belly", new THREE.SphereGeometry(0.28, 14, 10), gloss("#e11d2e"), [-0.02, 0.5, 0], undefined, [1.45, 0.7, 1.15]);
  add(root, "counterweight", rbox(0.36, 0.3, 0.64, 0.1), gloss("#b91c1c"), [-0.44, 0.54, 0]);
  add(root, "engineHood", rbox(0.36, 0.22, 0.5, 0.08), gloss("#991b1b"), [0.22, 0.64, 0]);
  add(root, "stripe", rbox(0.7, 0.04, 0.7, 0.01, 2), gloss("#f5c518"), [-0.02, 0.4, 0]);
  addCab(root, { pos: [-0.16, 0.92, 0], w: 0.58, h: 0.54, d: 0.56, roof: "#f5c518", eyeScale: 1.18 });
  add(root, "exhaust", new THREE.CylinderGeometry(0.028, 0.034, 0.16, 12), steel("#374151"), [0.1, 1.18, 0.16]);
  add(root, "lampL", new THREE.SphereGeometry(0.03, 10, 8), lamp(), [0.18, 0.7, 0.28]);
  add(root, "lampR", new THREE.SphereGeometry(0.03, 10, 8), lamp(), [0.18, 0.7, -0.28]);

  const boom = grp(root, "boom", [0.3, 0.66, 0], [0, 0, -0.58]);
  add(boom, "boomMesh", excavatorBoomGeo(), gloss("#e11d2e"), [0, 0, 0]);
  hydro(boom, "boomRam", [0.12, 0.08, 0.14], [0, 0, 0.7], 0.54);
  add(boom, "boomPin", new THREE.CylinderGeometry(0.04, 0.04, 0.2, 12), steel(), [0, 0, 0], [Math.PI / 2, 0, 0]);

  const arm = grp(boom, "arm", [0.74, 0.4, 0], [0, 0, 1.08]);
  add(arm, "armMesh", excavatorArmGeo(), gloss("#1f2937"), [0, 0, 0]);
  hydro(arm, "armRam", [0.08, -0.12, 0.1], [0, 0, 0.15], 0.46);

  const bucket = grp(arm, "bucket", [0.02, -0.78, 0], [0, 0, 0.25]);
  add(bucket, "bucketMesh", bucketGeo(0.34, 0.22, 0.34), rubber("#1f2937"), [0.08, 0, 0]);
  for (const z of [-0.1, 0, 0.1]) {
    add(bucket, `tooth${z}`, rbox(0.1, 0.03, 0.03, 0.008, 2), steel("#d1d5db"), [0.24, -0.1, z]);
  }
  return root;
}

function buildJohnDeere() {
  const root = new THREE.Group();
  root.name = "johndeere";
  addWheel(root, "wheelRL", [-0.4, 0.38, 0.44], 0.38, 0.24, "#f5c518");
  addWheel(root, "wheelRR", [-0.4, 0.38, -0.44], 0.38, 0.24, "#f5c518");
  addWheel(root, "wheelFL", [0.52, 0.24, 0.36], 0.24, 0.16, "#f5c518");
  addWheel(root, "wheelFR", [0.52, 0.24, -0.36], 0.24, 0.16, "#f5c518");
  add(root, "chassis", rbox(1.22, 0.22, 0.58, 0.06), gloss("#14532d"), [0.02, 0.42, 0]);
  add(root, "body", rbox(1.12, 0.3, 0.62, 0.1), gloss("#2f9e44"), [0.04, 0.58, 0]);
  add(root, "hood", rbox(0.66, 0.28, 0.5, 0.1), gloss("#248a38"), [0.34, 0.8, 0]);
  add(root, "hoodNose", new THREE.SphereGeometry(0.2, 12, 10), gloss("#248a38"), [0.58, 0.74, 0], undefined, [0.7, 0.85, 1.15]);
  add(root, "grille", rbox(0.08, 0.22, 0.4, 0.02), rubber("#14532d"), [0.64, 0.66, 0]);
  for (let i = 0; i < 4; i += 1) {
    add(root, `slat${i}`, rbox(0.02, 0.16, 0.34, 0.004, 2), steel("#86efac"), [0.68, 0.58 + i * 0.04, 0]);
  }
  add(root, "exhaust", new THREE.CylinderGeometry(0.032, 0.038, 0.32, 12), rubber("#14532d"), [0.18, 1.0, 0.18]);
  add(root, "exhaustTip", new THREE.CylinderGeometry(0.04, 0.03, 0.06, 12), steel(), [0.18, 1.18, 0.18]);
  add(root, "fenderL", rbox(0.42, 0.08, 0.16, 0.03), gloss("#1f7a32"), [-0.38, 0.62, 0.42]);
  add(root, "fenderR", rbox(0.42, 0.08, 0.16, 0.03), gloss("#1f7a32"), [-0.38, 0.62, -0.42]);
  addCab(root, { pos: [-0.12, 1.04, 0], w: 0.58, h: 0.52, d: 0.56, roof: "#1f7a32", eyeScale: 1.2 });
  add(root, "lampL", new THREE.SphereGeometry(0.035, 10, 8), lamp("#f97316"), [0.58, 0.78, 0.16]);
  add(root, "lampR", new THREE.SphereGeometry(0.035, 10, 8), lamp("#f97316"), [0.58, 0.78, -0.16]);
  add(root, "step", rbox(0.18, 0.04, 0.22, 0.01, 2), steel(), [-0.12, 0.28, 0.38]);
  return root;
}

function buildManitou() {
  const root = new THREE.Group();
  root.name = "manitou";
  addWheel(root, "wheelRL", [-0.4, 0.23, 0.38], 0.23, 0.17, "#d1d5db");
  addWheel(root, "wheelRR", [-0.4, 0.23, -0.38], 0.23, 0.17, "#d1d5db");
  addWheel(root, "wheelFL", [0.42, 0.23, 0.38], 0.23, 0.17, "#d1d5db");
  addWheel(root, "wheelFR", [0.42, 0.23, -0.38], 0.23, 0.17, "#d1d5db");
  add(root, "body", rbox(1.16, 0.32, 0.68, 0.1), gloss("#e10600"), [0, 0.5, 0]);
  add(root, "belly", new THREE.SphereGeometry(0.26, 12, 10), gloss("#e10600"), [0.02, 0.5, 0], undefined, [1.7, 0.7, 1.2]);
  add(root, "rearWeight", rbox(0.4, 0.24, 0.6, 0.07), gloss("#b91c1c"), [-0.4, 0.7, 0]);
  add(root, "hood", rbox(0.38, 0.18, 0.52, 0.05), gloss("#991b1b"), [0.32, 0.7, 0]);
  add(root, "stripe", rbox(1.0, 0.05, 0.7, 0.01, 2), gloss("#1f2937"), [0, 0.4, 0]);
  addCab(root, { pos: [-0.06, 0.9, 0], w: 0.54, h: 0.5, d: 0.52, roof: "#1f2937", eyeScale: 1.16 });
  add(root, "lampL", new THREE.SphereGeometry(0.03, 10, 8), lamp(), [0.5, 0.62, 0.26]);
  add(root, "lampR", new THREE.SphereGeometry(0.03, 10, 8), lamp(), [0.5, 0.62, -0.26]);

  const boom = grp(root, "boom", [0.16, 0.72, 0], [0, 0, -0.46]);
  add(boom, "boomOuter", rbox(1.48, 0.15, 0.18, 0.05), gloss("#1f2937"), [0.7, 0.3, 0], [0, 0, -0.08]);
  add(boom, "boomInner", rbox(1.02, 0.1, 0.13, 0.03), steel("#4b5563"), [1.16, 0.24, 0], [0, 0, -0.08]);
  hydro(boom, "liftRam", [0.28, 0.08, 0.12], [0, 0, 0.85], 0.55);
  const forks = grp(boom, "bucket", [1.42, 0.02, 0]);
  add(forks, "carriage", rbox(0.1, 0.28, 0.46, 0.02), steel(), [0, 0, 0]);
  add(forks, "forkL", rbox(0.42, 0.04, 0.06, 0.01, 2), steel("#e5e7eb"), [0.24, -0.1, 0.16]);
  add(forks, "forkR", rbox(0.42, 0.04, 0.06, 0.01, 2), steel("#e5e7eb"), [0.24, -0.1, -0.16]);
  return root;
}

function buildWirtgen() {
  const root = new THREE.Group();
  root.name = "wirtgen";
  addTracks(root, { length: 1.44, z: 0.38, y: 0.16 });
  add(root, "body", rbox(1.3, 0.36, 0.74, 0.1), gloss("#f8fafc", 0.18, 0.12), [0.04, 0.54, 0]);
  add(root, "belly", new THREE.SphereGeometry(0.28, 12, 10), gloss("#f8fafc", 0.2, 0.1), [0.02, 0.52, 0], undefined, [1.8, 0.7, 1.2]);
  add(root, "stripeL", rbox(1.22, 0.08, 0.03, 0.01, 2), gloss("#f97316"), [0.04, 0.44, 0.38]);
  add(root, "stripeR", rbox(1.22, 0.08, 0.03, 0.01, 2), gloss("#f97316"), [0.04, 0.44, -0.38]);
  add(root, "nose", rbox(0.34, 0.26, 0.58, 0.06), gloss("#e5e7eb"), [0.58, 0.7, 0]);
  add(root, "cutterGuard", rbox(0.1, 0.24, 0.42, 0.03), rubber("#111827"), [0.76, 0.58, 0]);
  const drum = grp(root, "drum", [0.62, 0.22, 0]);
  add(drum, "drumMesh", new THREE.CylinderGeometry(0.18, 0.18, 0.7, 20), steel("#6b7280"), [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    add(drum, `pick${i}`, rbox(0.04, 0.04, 0.06, 0.008, 2), steel("#d1d5db"), [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0]);
  }
  addCab(root, { pos: [0.2, 0.96, 0], w: 0.54, h: 0.48, d: 0.52, roof: "#1f2937", eyeScale: 1.16 });
  add(root, "railL", rbox(0.7, 0.04, 0.04, 0.01, 2), steel(), [0.18, 0.82, 0.32]);
  add(root, "railR", rbox(0.7, 0.04, 0.04, 0.01, 2), steel(), [0.18, 0.82, -0.32]);

  const conveyor = grp(root, "conveyor", [-0.42, 0.72, 0], [0, 0, -0.42]);
  add(conveyor, "beltFrame", rbox(1.24, 0.08, 0.36, 0.03), gloss("#d1d5db"), [-0.58, 0.28, 0], [0, 0, -0.12]);
  add(conveyor, "belt", rbox(1.18, 0.03, 0.28, 0.01, 2), rubber("#374151"), [-0.58, 0.34, 0], [0, 0, -0.12]);
  add(conveyor, "beltSideL", rbox(1.18, 0.08, 0.03, 0.01, 2), gloss("#f97316"), [-0.58, 0.36, 0.16], [0, 0, -0.12]);
  add(conveyor, "beltSideR", rbox(1.18, 0.08, 0.03, 0.01, 2), gloss("#f97316"), [-0.58, 0.36, -0.16], [0, 0, -0.12]);
  return root;
}

function buildVoegle() {
  const root = new THREE.Group();
  root.name = "voegle";
  addTracks(root, { length: 1.3, z: 0.38, y: 0.16 });
  add(root, "body", rbox(1.2, 0.34, 0.8, 0.1), gloss("#0f9b8e"), [0.02, 0.54, 0]);
  add(root, "belly", new THREE.SphereGeometry(0.28, 12, 10), gloss("#0f9b8e"), [0, 0.52, 0], undefined, [1.7, 0.7, 1.25]);
  add(root, "sideL", rbox(0.9, 0.16, 0.04, 0.02), gloss("#0f766e"), [0, 0.5, 0.42]);
  add(root, "sideR", rbox(0.9, 0.16, 0.04, 0.02), gloss("#0f766e"), [0, 0.5, -0.42]);
  const hopper = grp(root, "hopper", [0.64, 0.52, 0]);
  add(hopper, "hopperBox", rbox(0.3, 0.3, 0.88, 0.06), gloss("#0f766e"), [0, 0, 0]);
  add(hopper, "hopperLip", rbox(0.08, 0.18, 0.8, 0.02), steel(), [0.14, 0.08, 0]);
  add(root, "screed", rbox(0.16, 0.12, 0.96, 0.03), steel("#64748b"), [-0.62, 0.26, 0]);
  add(root, "postFL", new THREE.CylinderGeometry(0.025, 0.025, 0.44, 10), gloss("#1f2937"), [0.22, 0.94, 0.28]);
  add(root, "postFR", new THREE.CylinderGeometry(0.025, 0.025, 0.44, 10), gloss("#1f2937"), [0.22, 0.94, -0.28]);
  add(root, "postBL", new THREE.CylinderGeometry(0.025, 0.025, 0.44, 10), gloss("#1f2937"), [-0.38, 0.94, 0.28]);
  add(root, "postBR", new THREE.CylinderGeometry(0.025, 0.025, 0.44, 10), gloss("#1f2937"), [-0.38, 0.94, -0.28]);
  add(root, "canopy", rbox(0.74, 0.1, 0.74, 0.04), gloss("#f5c518"), [-0.08, 1.2, 0]);
  addCab(root, { pos: [-0.06, 0.96, 0], w: 0.54, h: 0.48, d: 0.52, roof: "#f5c518", eyeScale: 1.18 });
  add(root, "lamp", new THREE.SphereGeometry(0.03, 10, 8), lamp(), [0.28, 0.78, 0.3]);
  return root;
}

function buildGehl() {
  const root = new THREE.Group();
  root.name = "gehl";
  addWheel(root, "wheelRL", [-0.28, 0.2, 0.36], 0.2, 0.15, "#374151");
  addWheel(root, "wheelRR", [-0.28, 0.2, -0.36], 0.2, 0.15, "#374151");
  addWheel(root, "wheelFL", [0.3, 0.2, 0.36], 0.2, 0.15, "#374151");
  addWheel(root, "wheelFR", [0.3, 0.2, -0.36], 0.2, 0.15, "#374151");
  add(root, "body", rbox(0.88, 0.36, 0.66, 0.1), gloss("#f5c518"), [0, 0.52, 0]);
  add(root, "belly", new THREE.SphereGeometry(0.26, 12, 10), gloss("#f5c518"), [0, 0.5, 0], undefined, [1.4, 0.75, 1.15]);
  add(root, "rear", rbox(0.28, 0.28, 0.58, 0.06), gloss("#eab308"), [-0.34, 0.58, 0]);
  add(root, "cageL", rbox(0.7, 0.04, 0.04, 0.01, 2), gloss("#1f2937"), [-0.04, 0.78, 0.3]);
  add(root, "cageR", rbox(0.7, 0.04, 0.04, 0.01, 2), gloss("#1f2937"), [-0.04, 0.78, -0.3]);
  addCab(root, { pos: [-0.08, 0.9, 0], w: 0.54, h: 0.48, d: 0.52, roof: "#1f2937", eyeScale: 1.16 });

  const arms = grp(root, "boom", [0.18, 0.64, 0], [0, 0, -0.1]);
  add(arms, "armL", rbox(0.66, 0.08, 0.08, 0.025), gloss("#eab308"), [0.28, -0.06, 0.3], [0, 0, -0.38]);
  add(arms, "armR", rbox(0.66, 0.08, 0.08, 0.025), gloss("#eab308"), [0.28, -0.06, -0.3], [0, 0, -0.38]);
  add(arms, "cross", rbox(0.08, 0.06, 0.62, 0.02), steel(), [0.52, -0.18, 0]);
  const bucket = grp(arms, "bucket", [0.58, -0.24, 0]);
  add(bucket, "bucketMesh", bucketGeo(0.3, 0.18, 0.64), rubber("#1f2937"), [0.04, 0, 0]);
  add(bucket, "bucketLip", rbox(0.06, 0.04, 0.64, 0.01, 2), steel("#d1d5db"), [0.2, -0.08, 0]);
  return root;
}

function buildHamm() {
  const root = new THREE.Group();
  root.name = "hamm";
  const drum = grp(root, "drum", [0.5, 0.31, 0]);
  add(drum, "drumMesh", new THREE.CylinderGeometry(0.31, 0.31, 0.8, 20), steel("#d1d5db"), [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(drum, "drumCore", new THREE.CylinderGeometry(0.12, 0.12, 0.84, 16), gloss("#f97316"), [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(drum, "drumCapL", new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16), gloss("#ea580c"), [0, 0, 0.42], [Math.PI / 2, 0, 0]);
  add(drum, "drumCapR", new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16), gloss("#ea580c"), [0, 0, -0.42], [Math.PI / 2, 0, 0]);
  addWheel(root, "wheelRL", [-0.4, 0.22, 0.28], 0.22, 0.16, "#f97316");
  addWheel(root, "wheelRR", [-0.4, 0.22, -0.28], 0.22, 0.16, "#f97316");
  add(root, "body", rbox(0.88, 0.34, 0.64, 0.1), gloss("#f97316"), [-0.12, 0.54, 0]);
  add(root, "belly", new THREE.SphereGeometry(0.26, 12, 10), gloss("#f97316"), [-0.1, 0.52, 0], undefined, [1.4, 0.72, 1.15]);
  add(root, "yoke", rbox(0.28, 0.16, 0.7, 0.04), gloss("#ea580c"), [0.18, 0.5, 0]);
  add(root, "hood", rbox(0.34, 0.2, 0.5, 0.05), gloss("#c2410c"), [0.2, 0.66, 0]);
  addCab(root, { pos: [-0.16, 0.94, 0], w: 0.54, h: 0.5, d: 0.52, roof: "#1f2937", eyeScale: 1.16 });
  add(root, "scraper", rbox(0.08, 0.1, 0.78, 0.02), steel(), [0.5, 0.12, 0]);
  add(root, "lampL", new THREE.SphereGeometry(0.03, 10, 8), lamp(), [-0.48, 0.68, 0.22]);
  add(root, "lampR", new THREE.SphereGeometry(0.03, 10, 8), lamp(), [-0.48, 0.68, -0.22]);
  return root;
}

function buildKleemann() {
  const root = new THREE.Group();
  root.name = "kleemann";
  addTracks(root, { length: 1.42, z: 0.38, y: 0.16 });
  add(root, "body", rbox(1.24, 0.36, 0.76, 0.1), gloss("#2563eb"), [0, 0.54, 0]);
  add(root, "belly", new THREE.SphereGeometry(0.28, 12, 10), gloss("#2563eb"), [0, 0.52, 0], undefined, [1.75, 0.7, 1.2]);
  add(root, "crusher", rbox(0.52, 0.28, 0.68, 0.06), gloss("#1d4ed8"), [0.18, 0.86, 0]);
  add(root, "jaw", rbox(0.4, 0.08, 0.62, 0.02), steel("#64748b"), [0.18, 1.02, 0], [0.18, 0, 0]);
  add(root, "hopper", rbox(0.46, 0.22, 0.7, 0.05), gloss("#1e40af"), [0.18, 1.12, 0]);
  addCab(root, { pos: [-0.3, 0.96, 0], w: 0.52, h: 0.48, d: 0.5, roof: "#1e3a8a", eyeScale: 1.14 });
  add(root, "walk", rbox(0.7, 0.04, 0.18, 0.01, 2), steel(), [-0.1, 0.78, 0.42]);

  const conveyor = grp(root, "conveyor", [0.3, 0.78, 0], [0, 0, 0.4]);
  add(conveyor, "beltFrame", rbox(1.18, 0.08, 0.34, 0.03), gloss("#1e40af"), [0.58, 0.22, 0]);
  add(conveyor, "belt", rbox(1.12, 0.03, 0.26, 0.01, 2), rubber("#1e293b"), [0.58, 0.28, 0]);
  add(conveyor, "beltSideL", rbox(1.12, 0.08, 0.03, 0.01, 2), gloss("#93c5fd"), [0.58, 0.3, 0.16]);
  add(conveyor, "beltSideR", rbox(1.12, 0.08, 0.03, 0.01, 2), gloss("#93c5fd"), [0.58, 0.3, -0.16]);
  add(root, "sideConveyor", rbox(0.7, 0.07, 0.22, 0.02), gloss("#1d4ed8"), [-0.42, 0.7, 0.28], [0, 0.4, 0.15]);
  return root;
}

function addWindows(parent, spots, color = "#7dd3fc") {
  spots.forEach(([x, y, z, w, h], i) => {
    add(parent, `window${i}`, rbox(w, h, 0.04, 0.015, 2), gloss(color, 0.12, 0.08), [x, y, z]);
    add(parent, `windowFrame${i}`, rbox(w + 0.04, h + 0.04, 0.02, 0.01, 2), paint("#1f2937"), [x, y, z - 0.01]);
  });
}

function buildOffice() {
  const root = new THREE.Group();
  root.name = "office";
  add(root, "plinth", rbox(2.2, 0.12, 1.9, 0.04), paint("#c4bba8"), [0, 0.06, 0]);
  add(root, "walls", rbox(1.9, 1.15, 1.55, 0.08), gloss("#fff7e8", 0.35, 0.06), [0, 0.7, 0]);
  add(root, "roof", rbox(2.15, 0.18, 1.8, 0.05), gloss("#e11d2e"), [0, 1.38, 0], [0, 0, 0]);
  add(root, "roofPeak", rbox(2.05, 0.28, 0.18, 0.04), gloss("#b91c1c"), [0, 1.55, 0]);
  add(root, "sign", rbox(0.7, 0.18, 0.06, 0.03), gloss("#f5c518"), [0, 1.18, 0.8]);
  add(root, "door", rbox(0.32, 0.58, 0.05, 0.03), gloss("#1d4ed8"), [0, 0.42, 0.8]);
  addWindows(root, [
    [-0.55, 0.82, 0.8, 0.28, 0.24],
    [0.55, 0.82, 0.8, 0.28, 0.24],
  ]);
  add(root, "flagPole", new THREE.CylinderGeometry(0.02, 0.02, 0.7, 8), paint("#1f2937"), [0.95, 1.15, 0.6]);
  add(root, "flag", rbox(0.28, 0.16, 0.02, 0.01, 2), gloss("#e11d2e"), [1.1, 1.4, 0.6]);
  return root;
}

function buildWarehouse() {
  const root = new THREE.Group();
  root.name = "warehouse";
  add(root, "plinth", rbox(2.3, 0.12, 2.0, 0.04), paint("#c4bba8"), [0, 0.06, 0]);
  add(root, "walls", rbox(2.05, 1.28, 1.7, 0.06), gloss("#2563eb", 0.32, 0.1), [0, 0.76, 0]);
  add(root, "roof", rbox(2.22, 0.12, 1.88, 0.04), gloss("#e11d2e"), [0, 1.46, 0]);
  add(root, "roofCap", rbox(2.1, 0.1, 1.74, 0.03), gloss("#b91c1c"), [0, 1.56, 0]);
  for (let i = -2; i <= 2; i += 1) {
    add(root, `rib${i}`, rbox(0.04, 1.2, 0.03, 0.008, 2), gloss("#1e40af"), [i * 0.35, 0.76, 0.86]);
  }
  add(root, "door", rbox(0.7, 0.9, 0.05, 0.02), paint("#0f172a"), [0, 0.58, 0.87]);
  add(root, "barrelA", new THREE.CylinderGeometry(0.14, 0.15, 0.36, 12), gloss("#f5c518"), [-0.7, 0.24, 0.95]);
  add(root, "barrelB", new THREE.CylinderGeometry(0.14, 0.15, 0.36, 12), gloss("#93c5fd"), [0.7, 0.24, 0.95]);
  return root;
}

function buildWorkshop() {
  const root = new THREE.Group();
  root.name = "workshop";
  add(root, "plinth", rbox(2.15, 0.12, 1.85, 0.04), paint("#c4bba8"), [0, 0.06, 0]);
  add(root, "walls", rbox(1.85, 1.12, 1.5, 0.07), gloss("#f59e0b", 0.34, 0.08), [0, 0.68, 0]);
  add(root, "roof", rbox(2.05, 0.16, 1.7, 0.05), gloss("#78350f"), [0, 1.34, 0]);
  add(root, "roofPeak", rbox(1.95, 0.24, 0.16, 0.04), gloss("#92400e"), [0, 1.5, 0]);
  add(root, "door", rbox(0.55, 0.72, 0.05, 0.03), gloss("#78350f"), [0.08, 0.48, 0.77]);
  addWindows(root, [[-0.52, 0.82, 0.77, 0.26, 0.22]]);
  add(root, "chimney", new THREE.CylinderGeometry(0.1, 0.12, 0.55, 12), paint("#57534e"), [0.58, 1.62, -0.28]);
  add(root, "chimneyCap", new THREE.CylinderGeometry(0.14, 0.1, 0.08, 12), paint("#44403c"), [0.58, 1.92, -0.28]);
  add(root, "tank", new THREE.CylinderGeometry(0.14, 0.15, 0.32, 12), steel(), [0.7, 0.22, 0.88]);
  return root;
}

function buildHangar() {
  const root = new THREE.Group();
  root.name = "hangar";
  add(root, "plinth", rbox(2.7, 0.12, 2.3, 0.04), paint("#c4bba8"), [0, 0.06, 0]);
  add(root, "walls", rbox(2.35, 1.28, 1.95, 0.07), gloss("#dbeafe", 0.3, 0.08), [0, 0.76, 0]);
  const roof = new THREE.CylinderGeometry(0.98, 0.98, 2.42, 20, 1, false, 0, Math.PI);
  add(root, "archRoof", roof, gloss("#1d4ed8", 0.28, 0.12), [0, 1.4, 0], [0, 0, Math.PI / 2]);
  add(root, "door", rbox(1.15, 1.0, 0.05, 0.02), paint("#334155"), [0, 0.64, 1.0]);
  add(root, "doorBar", rbox(1.22, 0.1, 0.05, 0.02), gloss("#f5c518"), [0, 1.18, 1.0]);
  addWindows(root, [[-0.9, 0.95, 1.0, 0.22, 0.2]]);
  return root;
}

function exportGlb(object, file) {
  const scene = new THREE.Scene();
  scene.add(object);
  const exporter = new GLTFExporter();
  return new Promise((resolve, reject) => {
    exporter.parse(
      scene,
      (result) => {
        if (!(result instanceof ArrayBuffer)) {
          reject(new Error(`${file} export was not binary`));
          return;
        }
        writeFileSync(file, Buffer.from(result));
        resolve(result.byteLength);
      },
      (err) => reject(err),
      { binary: true, onlyVisible: true },
    );
  });
}

const BUILDERS = {
  yanmar: buildYanmar,
  johndeere: buildJohnDeere,
  manitou: buildManitou,
  wirtgen: buildWirtgen,
  voegle: buildVoegle,
  gehl: buildGehl,
  hamm: buildHamm,
  kleemann: buildKleemann,
  office: buildOffice,
  warehouse: buildWarehouse,
  workshop: buildWorkshop,
  hangar: buildHangar,
};

function listNames(object, acc = []) {
  acc.push(object.name || object.type);
  object.children.forEach((child) => listNames(child, acc));
  return acc;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  for (const [id, build] of Object.entries(BUILDERS)) {
    mats.clear();
    const model = build();
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    if (Number.isFinite(box.min.y)) model.position.y -= box.min.y;
    const file = join(OUT, `${id}.glb`);
    const bytes = await exportGlb(model, file);
    const names = listNames(model);
    const needed = ["cab", "eyes"].filter((n) => names.includes(n));
    console.log(`${id}.glb  ${bytes} bytes  nodes=${names.length}  ${needed.join(",")}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
