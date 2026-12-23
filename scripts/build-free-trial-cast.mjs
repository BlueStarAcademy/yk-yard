/**
 * Rebuild free-trial machines whose downloaded CC0 meshes cannot match the
 * original/cast art. Yanmar is a compact red mini excavator with a short
 * counterweight, black roof, black tracks, and cab-glass eyes. Tractor wheels
 * are a yellow rim inside a black tire, with no extra sidewall ring. Vogele is
 * a freshly painted teal paver with a yellow roof, a wide low front hopper
 * whose side walls fold inward around the opening, and windshield eyes.
 * Hamm is deep orange with a transparent glass cab.
 * Wirtgen and Kleemann follow the original milling-machine and tracked-crusher
 * silhouettes. Gehl is a compact yellow skid steer rebuilt from separate parts
 * so the body, yellow rims, black tires, cab sides, and name panel stay clean.
 */
import { writeFileSync } from "node:fs";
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
  };
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "models", "free-trial");
const mats = new Map();

function cached(key, factory) {
  if (!mats.has(key)) mats.set(key, factory());
  return mats.get(key);
}

function gloss(color, roughness = 0.22, metalness = 0.14) {
  return cached(`g:${color}:${roughness}:${metalness}`, () => {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      clearcoat: 0.88,
      clearcoatRoughness: 0.16,
    });
    m.name = `gloss-${color}`;
    return m;
  });
}

function rubber(color = "#1c2128") {
  return cached(`r:${color}`, () => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.04 });
    m.name = `rubber-${color}`;
    return m;
  });
}

function steel(color = "#c5ccd4") {
  return cached(`s:${color}`, () => {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.28,
      metalness: 0.55,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
    });
    m.name = `steel-${color}`;
    return m;
  });
}

function glass() {
  return cached("glass", () => {
    const m = new THREE.MeshPhysicalMaterial({
      color: "#9adcf8",
      roughness: 0.06,
      metalness: 0.04,
      transparent: true,
      opacity: 0.4,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    m.name = "glass";
    return m;
  });
}

function lamp(color = "#fff4c2") {
  return cached(`l:${color}`, () => {
    const m = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.85,
      roughness: 0.28,
    });
    m.name = `lamp-${color}`;
    return m;
  });
}

function paint(color) {
  return cached(`p:${color}`, () => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.08 });
    m.name = `paint-${color}`;
    return m;
  });
}

function rbox(w, h, d, radius = 0.05, segments = 3) {
  const r = Math.max(0.006, Math.min(radius, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002));
  return new RoundedBoxGeometry(w, h, d, segments, r);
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

function hydro(parent, name, pos, rot, length = 0.42) {
  const g = grp(parent, name, pos, rot);
  add(g, `${name}-barrel`, new THREE.CylinderGeometry(0.028, 0.028, length, 12), steel("#6b7280"), [0, 0, 0]);
  add(g, `${name}-rod`, new THREE.CylinderGeometry(0.016, 0.016, length * 0.72, 10), steel("#e5e7eb"), [0, length * 0.28, 0]);
  return g;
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

function yanmarBoomGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.075, -0.05);
  s.quadraticCurveTo(-0.09, 0.18, -0.07, 0.46);
  s.lineTo(-0.055, 0.9);
  s.quadraticCurveTo(-0.02, 1.16, 0.16, 1.24);
  s.quadraticCurveTo(0.36, 1.28, 0.54, 1.2);
  s.quadraticCurveTo(0.6, 1.14, 0.56, 1.06);
  s.quadraticCurveTo(0.4, 1.1, 0.24, 1.08);
  s.quadraticCurveTo(0.1, 1.02, 0.06, 0.86);
  s.lineTo(0.075, 0.42);
  s.quadraticCurveTo(0.08, 0.16, 0.07, -0.05);
  s.closePath();
  const geo = extrudeShape(s, 0.14, 0.01);
  geo.translate(0, 0, -0.07);
  return geo;
}

function yanmarArmGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.048, 0.08);
  s.quadraticCurveTo(0.0, 0.12, 0.052, 0.07);
  s.lineTo(0.046, -0.58);
  s.quadraticCurveTo(0.04, -0.72, -0.004, -0.75);
  s.quadraticCurveTo(-0.05, -0.71, -0.046, -0.56);
  s.lineTo(-0.05, 0.04);
  s.closePath();
  const geo = extrudeShape(s, 0.11, 0.01);
  geo.translate(0, 0, -0.055);
  return geo;
}

function yanmarRamBetween(parent, name, start, end, z = -0.09) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const len = Math.max(0.12, Math.hypot(dx, dy));
  const barrel = len * 0.56;
  const rod = Math.max(0.08, len - barrel + 0.02);
  return yanmarRam(parent, name, [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, z], [0, 0, Math.atan2(-dx, dy)], barrel, rod);
}

function yanmarRam(parent, name, pos, rot, barrel = 0.32, rod = 0.22) {
  const g = grp(parent, name, pos, rot);
  const barrelMat = steel("#5c6772");
  const rodMat = steel("#e8eef3");
  add(g, `${name}-barrel`, new THREE.CylinderGeometry(0.03, 0.033, barrel, 14), barrelMat, [0, 0, 0]);
  add(g, `${name}-heel`, new THREE.CylinderGeometry(0.036, 0.036, 0.028, 12), barrelMat, [0, -barrel * 0.5, 0]);
  add(g, `${name}-gland`, new THREE.CylinderGeometry(0.034, 0.034, 0.024, 12), barrelMat, [0, barrel * 0.5, 0]);
  add(g, `${name}-rod`, new THREE.CylinderGeometry(0.015, 0.015, rod, 12), rodMat, [0, barrel * 0.5 + rod * 0.5 - 0.01, 0]);
  add(g, `${name}-eye`, new THREE.CylinderGeometry(0.02, 0.02, 0.046, 10), steel("#9aa3ad"), [
    0,
    barrel * 0.5 + rod - 0.012,
    0,
  ], [Math.PI / 2, 0, 0]);
  return g;
}

function excavatorArmGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.05, 0.06);
  s.lineTo(0.06, 0.06);
  s.lineTo(0.05, -0.72);
  s.quadraticCurveTo(0, -0.78, -0.06, -0.7);
  s.closePath();
  const geo = extrudeShape(s, 0.12);
  geo.translate(0, 0, -0.06);
  return geo;
}

function bucketGeo(w = 0.34, h = 0.22, d = 0.36) {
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

function addWheel(parent, name, pos, radius, width, rim, treads = 14) {
  const g = grp(parent, name, pos);
  add(g, `${name}-tire`, new THREE.CylinderGeometry(radius, radius, width, 28), rubber("#1a1f26"), [0, 0, 0], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(g, `${name}-rim`, new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width * 0.78, 24), gloss(rim, 0.24, 0.28), [
    0,
    0,
    0,
  ], [Math.PI / 2, 0, 0]);
  add(g, `${name}-hub`, new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, width * 0.82, 16), steel("#8b939c"), [
    0,
    0,
    0,
  ], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < treads; i += 1) {
    const a = (i / treads) * Math.PI * 2;
    add(
      g,
      `${name}-tread${i}`,
      rbox(radius * 0.16, radius * 0.1, width * 0.92, 0.012, 1),
      rubber("#11151b"),
      [Math.cos(a) * radius * 0.96, Math.sin(a) * radius * 0.96, 0],
      [0, 0, a],
    );
  }
  return g;
}

function addGehlWheel(parent, name, pos, radius, width) {
  const g = grp(parent, name, pos);
  const tube = radius * 0.3;
  const ring = radius - tube;
  add(g, `${name}-tire`, new THREE.TorusGeometry(ring, tube, 16, 28), rubber("#1a1f26"));
  add(
    g,
    `${name}-rim`,
    new THREE.CylinderGeometry(ring * 0.92, ring * 0.92, width * 0.62, 24),
    gloss("#f5c400", 0.24, 0.28),
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
  );
  add(
    g,
    `${name}-hub`,
    new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, width * 0.7, 16),
    steel("#8b939c"),
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
  );
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    add(
      g,
      `${name}-tread${i}`,
      rbox(radius * 0.16, radius * 0.1, width * 0.7, 0.012, 1),
      rubber("#11151b"),
      [Math.cos(a) * radius * 0.96, Math.sin(a) * radius * 0.96, 0],
      [0, 0, a],
    );
  }
  return g;
}

function addTrack(parent, name, pos, length, width = 0.28, height = 0.28) {
  const t = grp(parent, name, pos);
  add(t, `${name}-belt`, rbox(length, height, width, 0.1, 2), rubber("#1a1f26"), [0, 0, 0]);
  add(t, `${name}-inner`, rbox(length * 0.78, height * 0.56, width * 0.64, 0.05, 2), rubber("#111827"), [0, 0, 0]);
  const grousers = 8;
  for (let i = 0; i < grousers; i += 1) {
    const x = -length * 0.42 + (i * (length * 0.84)) / (grousers - 1);
    add(t, `${name}-gB${i}`, rbox(0.07, 0.04, width + 0.02, 0.01, 1), rubber("#111827"), [x, -height * 0.52, 0]);
    add(t, `${name}-gT${i}`, rbox(0.07, 0.04, width + 0.02, 0.01, 1), rubber("#111827"), [x, height * 0.52, 0]);
  }
  for (const [i, x] of [-length * 0.32, length * 0.32].entries()) {
    add(t, `${name}-s${i}`, new THREE.CylinderGeometry(height * 0.28, height * 0.28, width + 0.02, 16), steel("#4b5563"), [
      x,
      0,
      0,
    ], [Math.PI / 2, 0, 0]);
    add(t, `${name}-h${i}`, new THREE.CylinderGeometry(height * 0.1, height * 0.1, width + 0.04, 12), steel("#d1d5db"), [
      x,
      0,
      0,
    ], [Math.PI / 2, 0, 0]);
  }
  return t;
}

function addTracks(parent, { length = 1.36, z = 0.4, y = 0.16, width = 0.28 } = {}) {
  addTrack(parent, "trackL", [0, y, z], length, width);
  addTrack(parent, "trackR", [0, y, -z], length, width);
}

function addFrontFace(parent, { pos, scale = 1.08, panel = "#f8fafc", w = 0.46, h = 0.42 }) {
  const face = grp(parent, "frontFace", pos);
  add(face, "panel", rbox(0.05, h, w, 0.04, 2), gloss(panel, 0.28, 0.08), [0, 0, 0]);
  const eyes = addEyes(face, { scale, face: "+x" });
  eyes.position.set(0.04, 0.02, 0);
  return face;
}

function addEyes(parent, { scale = 1, face = "+x", mouth = false } = {}) {
  const eyes = grp(parent, "cute_eyes", [0, 0.02, 0]);
  eyes.scale.setScalar(scale);
  if (face === "+x") eyes.rotation.y = Math.PI / 2;
  if (face === "-x") eyes.rotation.y = -Math.PI / 2;
  if (face === "-z") eyes.rotation.y = Math.PI;
  for (const side of [-1, 1]) {
    const eye = grp(eyes, side < 0 ? "cute_eye_l" : "cute_eye_r", [side * 0.118, 0.02, 0]);
    add(eye, "sclera", new THREE.SphereGeometry(0.112, 22, 16), paint("#ffffff"), [0, 0, 0], undefined, [0.92, 1.48, 0.5]);
    add(eye, "pupil", new THREE.SphereGeometry(0.046, 14, 12), paint("#111111"), [0.012, -0.016, 0.052], undefined, [
      0.92,
      1.18,
      0.55,
    ]);
    add(eye, "highlight", new THREE.SphereGeometry(0.018, 10, 8), paint("#ffffff"), [0.028, 0.03, 0.068]);
  }
  if (mouth) {
    add(
      eyes,
      "cute_smile",
      new THREE.TorusGeometry(0.052, 0.01, 8, 16, Math.PI),
      paint("#243044"),
      [0, -0.12, 0.028],
      [0.1, 0, Math.PI],
    );
  }
  return eyes;
}

function addGlassCab(parent, { pos, w, h, d, roof, eyeScale = 1.18, face = "+x" }) {
  const cab = grp(parent, "cab", pos);
  add(cab, "cabGlass", rbox(w, h, d, 0.07, 3), glass(), [0, 0, 0]);
  const frame = paint("#1b1f27");
  const t = 0.028;
  add(cab, "frameFrontTop", rbox(t, t, d + 0.02, 0.008, 1), frame, [w / 2, h / 2, 0]);
  add(cab, "frameFrontBot", rbox(t, t, d + 0.02, 0.008, 1), frame, [w / 2, -h / 2, 0]);
  add(cab, "frameFrontL", rbox(t, h, t, 0.008, 1), frame, [w / 2, 0, d / 2]);
  add(cab, "frameFrontR", rbox(t, h, t, 0.008, 1), frame, [w / 2, 0, -d / 2]);
  add(cab, "frameRearL", rbox(t, h, t, 0.008, 1), frame, [-w / 2, 0, d / 2]);
  add(cab, "frameRearR", rbox(t, h, t, 0.008, 1), frame, [-w / 2, 0, -d / 2]);
  add(cab, "roof", rbox(w + 0.14, 0.08, d + 0.14, 0.03, 2), gloss(roof, 0.26, 0.16), [0, h * 0.56, 0]);
  add(cab, "roofLip", rbox(w + 0.18, 0.028, d + 0.18, 0.01, 1), gloss(roof, 0.28, 0.12), [0, h * 0.48, 0]);
  if (eyeScale > 0.05) {
    const eyes = addEyes(cab, { scale: eyeScale, face });
    eyes.position.set(w * 0.42, 0.03, 0);
  }
  return cab;
}

function buildYanmar() {
  const root = new THREE.Group();
  root.name = "yanmar";
  const red = gloss("#fd130a", 0.2, 0.1);
  const redDeep = gloss("#e01008", 0.22, 0.1);
  const black = gloss("#12151a", 0.34, 0.08);
  const frame = paint("#0b0d10");

  addTracks(root, { length: 1.12, z: 0.28, y: 0.15, width: 0.34 });
  add(root, "undercarriage", rbox(0.86, 0.12, 0.7, 0.035), black, [-0.02, 0.28, 0]);
  add(root, "slew", new THREE.CylinderGeometry(0.22, 0.24, 0.08, 20), black, [0.0, 0.36, 0]);
  add(root, "body", rbox(0.78, 0.28, 0.7, 0.09), red, [-0.04, 0.52, 0]);
  add(root, "counterweight", rbox(0.26, 0.3, 0.64, 0.11), redDeep, [-0.38, 0.56, 0]);
  add(root, "engineHood", rbox(0.28, 0.16, 0.34, 0.06), red, [0.08, 0.66, -0.16]);
  add(root, "ventRear", rbox(0.02, 0.12, 0.18, 0.006, 1), rubber("#1f2937"), [-0.51, 0.56, 0]);

  const cab = grp(root, "cab", [0.02, 0.98, 0.18]);
  add(cab, "cabGlass", rbox(0.52, 0.56, 0.5, 0.05, 3), glass(), [0, 0, 0]);
  const t = 0.058;
  add(cab, "frameFrontTop", rbox(t, t, 0.54, 0.012, 1), frame, [0.26, 0.28, 0]);
  add(cab, "frameFrontBot", rbox(t, t, 0.54, 0.012, 1), frame, [0.26, -0.28, 0]);
  add(cab, "frameFrontL", rbox(t, 0.56, t, 0.012, 1), frame, [0.26, 0, 0.25]);
  add(cab, "frameFrontR", rbox(t, 0.56, t, 0.012, 1), frame, [0.26, 0, -0.25]);
  add(cab, "frameRearTop", rbox(t, t, 0.54, 0.012, 1), frame, [-0.26, 0.28, 0]);
  add(cab, "frameRearBot", rbox(t, t, 0.54, 0.012, 1), frame, [-0.26, -0.28, 0]);
  add(cab, "frameRearL", rbox(t, 0.56, t, 0.012, 1), frame, [-0.26, 0, 0.25]);
  add(cab, "frameRearR", rbox(t, 0.56, t, 0.012, 1), frame, [-0.26, 0, -0.25]);
  add(cab, "frameSideTopL", rbox(0.52, t, t, 0.012, 1), frame, [0, 0.28, 0.25]);
  add(cab, "frameSideBotL", rbox(0.52, t, t, 0.012, 1), frame, [0, -0.28, 0.25]);
  add(cab, "frameSideTopR", rbox(0.52, t, t, 0.012, 1), frame, [0, 0.28, -0.25]);
  add(cab, "frameSideBotR", rbox(0.52, t, t, 0.012, 1), frame, [0, -0.28, -0.25]);
  add(cab, "roof", rbox(0.64, 0.09, 0.62, 0.03, 2), black, [0, 0.34, 0]);
  add(cab, "roofLip", rbox(0.68, 0.03, 0.66, 0.01, 1), black, [0, 0.29, 0]);
  add(cab, "redBlockL", rbox(0.36, 0.2, 0.08, 0.02, 1), red, [0.0, -0.1, 0.3]);
  add(cab, "redBlockR", rbox(0.36, 0.2, 0.08, 0.02, 1), red, [0.0, -0.1, -0.3]);
  add(cab, "seat", rbox(0.16, 0.18, 0.18, 0.03, 1), black, [-0.06, -0.12, 0]);
  const eyes = addEyes(cab, { scale: 1.22, face: "+x", mouth: true });
  eyes.position.set(0.28, 0.02, 0);

  add(root, "beacon", new THREE.SphereGeometry(0.032, 12, 10), lamp("#f97316"), [0.02, 1.42, 0.18]);
  add(root, "lampL", new THREE.SphereGeometry(0.026, 10, 8), lamp("#fff4c2"), [0.3, 0.68, 0.28]);
  add(root, "lampR", new THREE.SphereGeometry(0.026, 10, 8), lamp("#fff4c2"), [0.3, 0.68, -0.28]);

  const boom = grp(root, "boom", [0.26, 0.62, -0.44]);
  add(boom, "boomMesh", yanmarBoomGeo(), red, [0, 0, 0]);
  add(boom, "boomPin", new THREE.CylinderGeometry(0.042, 0.042, 0.2, 14), steel("#6b7280"), [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(boom, "boomBossL", new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14), redDeep, [0, 0, 0.08], [Math.PI / 2, 0, 0]);
  add(boom, "boomBossR", new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14), redDeep, [0, 0, -0.08], [Math.PI / 2, 0, 0]);

  const arm = grp(boom, "arm", [0.54, 1.12, 0], [0, 0, 0.42]);
  add(boom, "boomKnuckle", new THREE.CylinderGeometry(0.046, 0.046, 0.18, 14), steel("#6b7280"), [0.54, 1.12, 0], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(arm, "armMesh", yanmarArmGeo(), red, [0, 0, 0]);

  const bucket = grp(arm, "bucket", [0.0, -0.74, 0], [0, 0, -0.55]);
  add(arm, "bucketPin", new THREE.CylinderGeometry(0.034, 0.034, 0.16, 12), steel("#6b7280"), [0.0, -0.74, 0], [
    Math.PI / 2,
    0,
    0,
  ]);
  const bucketBlack = rubber("#15191f");
  add(bucket, "bucketBack", rbox(0.08, 0.2, 0.36, 0.02, 1), bucketBlack, [0.1, 0.02, 0]);
  add(bucket, "bucketFloor", rbox(0.26, 0.05, 0.36, 0.016, 1), bucketBlack, [-0.04, -0.1, 0], [0, 0, 0.18]);
  add(bucket, "bucketSideL", rbox(0.28, 0.2, 0.03, 0.012, 1), bucketBlack, [-0.02, 0.0, 0.175]);
  add(bucket, "bucketSideR", rbox(0.28, 0.2, 0.03, 0.012, 1), bucketBlack, [-0.02, 0.0, -0.175]);
  add(bucket, "bucketLip", rbox(0.06, 0.035, 0.36, 0.01, 1), bucketBlack, [-0.18, -0.08, 0], [0, 0, 0.35]);
  for (const [i, z] of [-0.135, -0.045, 0.045, 0.135].entries()) {
    add(bucket, `tooth${i}`, rbox(0.09, 0.028, 0.028, 0.006, 1), steel("#d1d5db"), [-0.24, -0.1, z], [0, 0, 0.2]);
  }
  return root;
}

function buildJohnDeere() {
  const root = new THREE.Group();
  root.name = "johndeere";
  addWheel(root, "wheelRL", [-0.46, 0.42, 0.5], 0.42, 0.28, "#f5c400", 16);
  addWheel(root, "wheelRR", [-0.46, 0.42, -0.5], 0.42, 0.28, "#f5c400", 16);
  addWheel(root, "wheelFL", [0.56, 0.28, 0.4], 0.28, 0.2, "#f5c400", 12);
  addWheel(root, "wheelFR", [0.56, 0.28, -0.4], 0.28, 0.2, "#f5c400", 12);

  add(root, "chassis", rbox(1.28, 0.2, 0.56, 0.05), gloss("#14532d"), [0.04, 0.4, 0]);
  add(root, "body", rbox(1.18, 0.3, 0.62, 0.09), gloss("#2f9e34"), [0.02, 0.58, 0]);
  add(root, "hood", rbox(0.78, 0.3, 0.5, 0.1), gloss("#34a33a"), [0.38, 0.82, 0]);
  add(root, "hoodNose", new THREE.SphereGeometry(0.2, 16, 12), gloss("#34a33a"), [0.7, 0.76, 0], undefined, [0.72, 0.82, 1.12]);
  add(root, "stripeL", rbox(0.7, 0.045, 0.03, 0.01, 1), gloss("#f5c400"), [0.36, 0.9, 0.255]);
  add(root, "stripeR", rbox(0.7, 0.045, 0.03, 0.01, 1), gloss("#f5c400"), [0.36, 0.9, -0.255]);
  add(root, "stripeTop", rbox(0.62, 0.03, 0.42, 0.01, 1), gloss("#f5c400"), [0.34, 0.98, 0]);
  add(root, "grille", rbox(0.08, 0.26, 0.4, 0.02), rubber("#111827"), [0.8, 0.66, 0]);
  for (let i = 0; i < 5; i += 1) {
    add(root, `slat${i}`, rbox(0.016, 0.18, 0.34, 0.004, 1), steel("#4b5563"), [0.845, 0.57 + i * 0.04, 0]);
  }
  add(root, "lampHousingL", rbox(0.08, 0.11, 0.13, 0.02), gloss("#14532d"), [0.78, 0.82, 0.17]);
  add(root, "lampHousingR", rbox(0.08, 0.11, 0.13, 0.02), gloss("#14532d"), [0.78, 0.82, -0.17]);
  add(root, "lampL", new THREE.SphereGeometry(0.042, 12, 10), lamp("#fff7cc"), [0.83, 0.82, 0.17]);
  add(root, "lampR", new THREE.SphereGeometry(0.042, 12, 10), lamp("#fff7cc"), [0.83, 0.82, -0.17]);
  add(root, "exhaust", new THREE.CylinderGeometry(0.03, 0.036, 0.72, 14), rubber("#111827"), [0.22, 1.28, 0.22]);
  add(root, "exhaustTip", new THREE.CylinderGeometry(0.038, 0.028, 0.06, 12), steel("#374151"), [0.22, 1.66, 0.22]);
  add(root, "fenderL", rbox(0.5, 0.1, 0.18, 0.04), gloss("#1f7a32"), [-0.44, 0.78, 0.48]);
  add(root, "fenderR", rbox(0.5, 0.1, 0.18, 0.04), gloss("#1f7a32"), [-0.44, 0.78, -0.48]);
  add(root, "fenderLipL", rbox(0.46, 0.04, 0.2, 0.016, 1), gloss("#166534"), [-0.44, 0.72, 0.5]);
  add(root, "fenderLipR", rbox(0.46, 0.04, 0.2, 0.016, 1), gloss("#166534"), [-0.44, 0.72, -0.5]);
  add(root, "stepL", rbox(0.2, 0.035, 0.16, 0.01, 1), steel("#9aa3ad"), [-0.08, 0.3, 0.4]);
  add(root, "hitch", rbox(0.22, 0.12, 0.34, 0.03), gloss("#248a32"), [-0.7, 0.4, 0]);
  addGlassCab(root, {
    pos: [-0.14, 1.12, 0],
    w: 0.62,
    h: 0.62,
    d: 0.6,
    roof: "#1f7a32",
    eyeScale: 1.22,
    face: "+x",
  });
  add(root, "roofLampL", new THREE.SphereGeometry(0.032, 10, 8), lamp("#f97316"), [-0.02, 1.5, 0.2]);
  add(root, "roofLampR", new THREE.SphereGeometry(0.032, 10, 8), lamp("#f97316"), [-0.02, 1.5, -0.2]);
  add(root, "beacon", new THREE.SphereGeometry(0.038, 12, 10), lamp("#f97316"), [-0.14, 1.52, 0]);
  return root;
}

function buildManitou() {
  const root = new THREE.Group();
  root.name = "manitou";
  addWheel(root, "wheelRL", [-0.46, 0.34, 0.5], 0.34, 0.24, "#d1d5db", 14);
  addWheel(root, "wheelRR", [-0.46, 0.34, -0.5], 0.34, 0.24, "#d1d5db", 14);
  addWheel(root, "wheelFL", [0.5, 0.34, 0.5], 0.34, 0.24, "#d1d5db", 14);
  addWheel(root, "wheelFR", [0.5, 0.34, -0.5], 0.34, 0.24, "#d1d5db", 14);

  add(root, "chassis", rbox(1.28, 0.18, 0.7, 0.05), gloss("#1f2937"), [0.02, 0.4, 0]);
  add(root, "body", rbox(1.22, 0.32, 0.78, 0.09), gloss("#e1262c"), [0.04, 0.58, 0]);
  add(root, "skirt", rbox(1.16, 0.08, 0.8, 0.02, 1), gloss("#1f2937"), [0.02, 0.42, 0]);
  add(root, "rearTower", rbox(0.46, 0.72, 0.74, 0.08), gloss("#c81e1e"), [-0.5, 0.98, 0]);
  add(root, "rearCap", rbox(0.4, 0.12, 0.68, 0.04), gloss("#b91c1c"), [-0.5, 1.36, 0]);
  add(root, "hood", rbox(0.4, 0.18, 0.5, 0.06), gloss("#c81e1e"), [0.44, 0.76, 0]);
  add(root, "lampL", new THREE.SphereGeometry(0.04, 12, 10), lamp("#fff4c2"), [0.66, 0.68, 0.26]);
  add(root, "lampR", new THREE.SphereGeometry(0.04, 12, 10), lamp("#fff4c2"), [0.66, 0.68, -0.26]);
  add(root, "fenderRL", rbox(0.42, 0.08, 0.16, 0.03), gloss("#b91c1c"), [-0.46, 0.64, 0.48]);
  add(root, "fenderRR", rbox(0.42, 0.08, 0.16, 0.03), gloss("#b91c1c"), [-0.46, 0.64, -0.48]);
  add(root, "fenderFL", rbox(0.42, 0.08, 0.16, 0.03), gloss("#b91c1c"), [0.5, 0.64, 0.48]);
  add(root, "fenderFR", rbox(0.42, 0.08, 0.16, 0.03), gloss("#b91c1c"), [0.5, 0.64, -0.48]);

  addGlassCab(root, {
    pos: [0.02, 1.08, 0],
    w: 0.6,
    h: 0.62,
    d: 0.56,
    roof: "#1f2937",
    eyeScale: 1.2,
    face: "+x",
  });
  add(root, "beacon", new THREE.SphereGeometry(0.036, 12, 10), lamp("#f97316"), [0.02, 1.48, 0]);
  add(root, "mirrorL", rbox(0.04, 0.1, 0.08, 0.015, 1), paint("#1f2937"), [0.28, 1.18, 0.32]);
  add(root, "mirrorR", rbox(0.04, 0.1, 0.08, 0.015, 1), paint("#1f2937"), [0.28, 1.18, -0.32]);

  add(root, "boomMountL", rbox(0.16, 0.22, 0.08, 0.03), gloss("#1c1f24"), [-0.42, 1.28, 0.16]);
  add(root, "boomMountR", rbox(0.16, 0.22, 0.08, 0.03), gloss("#1c1f24"), [-0.42, 1.28, -0.16]);

  const boom = grp(root, "boom", [-0.44, 1.36, 0], [0, 0, 1.02]);
  add(boom, "boomPivot", new THREE.CylinderGeometry(0.09, 0.09, 0.24, 14), steel("#4b5563"), [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(boom, "boomOuter", rbox(0.92, 0.18, 0.2, 0.04), gloss("#1c1f24"), [0.48, 0.02, 0]);
  add(boom, "liftRam", new THREE.CylinderGeometry(0.028, 0.028, 0.58, 10), steel("#9aa3ad"), [0.22, -0.22, 0.12], [
    0,
    0,
    0.42,
  ]);

  const knuckle = grp(boom, "knuckle", [0.94, 0.02, 0], [0, 0, -1.38]);
  add(knuckle, "knucklePin", new THREE.CylinderGeometry(0.07, 0.07, 0.22, 12), steel("#4b5563"), [0, 0, 0], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(knuckle, "boomInner", rbox(0.92, 0.14, 0.16, 0.03), gloss("#1c1f24"), [0.48, 0, 0]);
  add(knuckle, "boomHead", rbox(0.16, 0.2, 0.18, 0.03), gloss("#111827"), [0.96, -0.02, 0]);

  const forks = grp(knuckle, "forks", [1.08, -0.08, 0], [0, 0, 0.36]);
  add(forks, "carriage", rbox(0.1, 0.4, 0.54, 0.02), gloss("#1c1f24"), [0, 0.02, 0]);
  add(forks, "forkBar", rbox(0.08, 0.06, 0.52, 0.012, 1), gloss("#1c1f24"), [0.06, -0.16, 0]);
  add(forks, "forkL", rbox(0.7, 0.045, 0.07, 0.012, 1), gloss("#ef2b32"), [0.4, -0.2, 0.17]);
  add(forks, "forkR", rbox(0.7, 0.045, 0.07, 0.012, 1), gloss("#ef2b32"), [0.4, -0.2, -0.17]);
  add(forks, "forkTipL", rbox(0.1, 0.03, 0.07, 0.008, 1), gloss("#ef2b32"), [0.78, -0.2, 0.17]);
  add(forks, "forkTipR", rbox(0.1, 0.03, 0.07, 0.008, 1), gloss("#ef2b32"), [0.78, -0.2, -0.17]);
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

async function writeModel(build, file) {
  mats.clear();
  const model = build();
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  if (Number.isFinite(box.min.y)) model.position.y -= box.min.y;
  const bytes = await exportGlb(model, file);
  console.log("wrote", file, bytes);
}

function buildVoegle() {
  const root = new THREE.Group();
  root.name = "voegle";
  const teal = gloss("#1aa38c", 0.18, 0.12);
  const tealDark = gloss("#178f7a", 0.2, 0.12);
  const tealDeep = gloss("#147a6b", 0.22, 0.12);
  const yellow = gloss("#f0c419", 0.2, 0.14);

  addTracks(root, { length: 1.28, z: 0.4, y: 0.15, width: 0.28 });
  add(root, "body", rbox(1.02, 0.3, 0.78, 0.09), teal, [-0.18, 0.5, 0]);
  add(root, "belly", rbox(0.94, 0.1, 0.72, 0.03, 1), tealDark, [-0.18, 0.36, 0]);
  add(root, "sideL", rbox(0.78, 0.12, 0.04, 0.02, 1), tealDeep, [-0.16, 0.48, 0.4]);
  add(root, "sideR", rbox(0.78, 0.12, 0.04, 0.02, 1), tealDeep, [-0.16, 0.48, -0.4]);
  add(root, "hood", rbox(0.48, 0.26, 0.74, 0.1), teal, [0.18, 0.6, 0]);
  add(root, "hoodCap", rbox(0.32, 0.12, 0.56, 0.06), tealDark, [0.26, 0.74, 0]);
  add(root, "hoodNose", rbox(0.16, 0.16, 0.5, 0.06), teal, [0.42, 0.56, 0]);
  add(root, "lampL", new THREE.SphereGeometry(0.028, 10, 8), lamp("#fff4c2"), [0.48, 0.64, 0.3]);
  add(root, "lampR", new THREE.SphereGeometry(0.028, 10, 8), lamp("#fff4c2"), [0.48, 0.64, -0.3]);
  add(root, "markL", rbox(0.04, 0.03, 0.05, 0.008, 1), yellow, [0.46, 0.54, 0.34]);
  add(root, "markR", rbox(0.04, 0.03, 0.05, 0.008, 1), yellow, [0.46, 0.54, -0.34]);

  const hopper = grp(root, "hopper", [0.7, 0.1, 0]);
  add(hopper, "floor", rbox(0.78, 0.04, 1.34, 0.018, 2), rubber("#1c2128"), [0.04, 0.02, 0]);
  add(hopper, "innerFloor", rbox(0.64, 0.018, 1.16, 0.01, 1), rubber("#111827"), [0.06, 0.045, 0]);
  add(hopper, "frontLip", rbox(0.1, 0.06, 1.4, 0.018, 2), tealDark, [0.42, 0.0, 0]);
  add(hopper, "frontBar", rbox(0.055, 0.045, 1.44, 0.012, 1), rubber("#1f2937"), [0.48, -0.015, 0]);
  add(hopper, "backWall", rbox(0.08, 0.34, 1.22, 0.02, 2), tealDeep, [-0.34, 0.18, 0]);
  add(hopper, "wingL", rbox(0.72, 0.52, 0.055, 0.02, 2), teal, [0.04, 0.26, 0.7], [0.42, 0, 0.02]);
  add(hopper, "wingR", rbox(0.72, 0.52, 0.055, 0.02, 2), teal, [0.04, 0.26, -0.7], [-0.42, 0, -0.02]);
  add(hopper, "wingTipL", rbox(0.58, 0.1, 0.05, 0.012, 1), tealDark, [0.1, 0.5, 0.82], [0.72, 0, 0]);
  add(hopper, "wingTipR", rbox(0.58, 0.1, 0.05, 0.012, 1), tealDark, [0.1, 0.5, -0.82], [-0.72, 0, 0]);
  add(hopper, "sideWallL", rbox(0.62, 0.22, 0.05, 0.016, 1), tealDark, [0.06, 0.12, 0.62]);
  add(hopper, "sideWallR", rbox(0.62, 0.22, 0.05, 0.016, 1), tealDark, [0.06, 0.12, -0.62]);
  add(hopper, "roller", new THREE.CylinderGeometry(0.04, 0.04, 1.16, 12), rubber("#1f2937"), [0.34, 0.05, 0], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(hopper, "pushRollL", new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), rubber("#111827"), [0.46, 0.055, 0.42], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(hopper, "pushRollR", new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), rubber("#111827"), [0.46, 0.055, -0.42], [
    Math.PI / 2,
    0,
    0,
  ]);

  add(root, "screed", rbox(0.16, 0.1, 1.02, 0.025), steel("#64748b"), [-0.74, 0.18, 0]);
  add(root, "screedBar", rbox(0.08, 0.06, 1.08, 0.015, 1), rubber("#1f2937"), [-0.84, 0.14, 0]);
  add(root, "rearWheelL", new THREE.CylinderGeometry(0.1, 0.1, 0.1, 16), rubber("#1a1f26"), [-0.58, 0.12, 0.46], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(root, "rearWheelR", new THREE.CylinderGeometry(0.1, 0.1, 0.1, 16), rubber("#1a1f26"), [-0.58, 0.12, -0.46], [
    Math.PI / 2,
    0,
    0,
  ]);

  add(root, "postFL", new THREE.CylinderGeometry(0.022, 0.022, 0.4, 10), gloss("#1f2937"), [0.16, 0.94, 0.26]);
  add(root, "postFR", new THREE.CylinderGeometry(0.022, 0.022, 0.4, 10), gloss("#1f2937"), [0.16, 0.94, -0.26]);
  add(root, "postBL", new THREE.CylinderGeometry(0.022, 0.022, 0.4, 10), gloss("#1f2937"), [-0.4, 0.94, 0.26]);
  add(root, "postBR", new THREE.CylinderGeometry(0.022, 0.022, 0.4, 10), gloss("#1f2937"), [-0.4, 0.94, -0.26]);
  add(root, "canopy", rbox(0.76, 0.08, 0.78, 0.03, 2), yellow, [-0.12, 1.18, 0]);
  addGlassCab(root, {
    pos: [-0.12, 0.96, 0],
    w: 0.58,
    h: 0.56,
    d: 0.58,
    roof: "#f0c419",
    eyeScale: 1.3,
    face: "+x",
  });
  add(root, "beacon", new THREE.SphereGeometry(0.034, 12, 10), lamp("#f97316"), [-0.12, 1.48, 0]);
  return root;
}

function buildHamm() {
  const root = new THREE.Group();
  root.name = "hamm";
  const orange = gloss("#e2650c", 0.18, 0.12);
  const orangeDeep = gloss("#c44e08", 0.2, 0.12);
  const black = gloss("#1b1f27", 0.28, 0.1);

  add(root, "frontDrum", new THREE.CylinderGeometry(0.3, 0.3, 0.92, 28), steel("#c5ccd4"), [0.58, 0.3, 0], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(root, "frontDrumCapL", new THREE.CylinderGeometry(0.22, 0.22, 0.04, 20), orange, [0.58, 0.3, 0.48], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(root, "frontDrumCapR", new THREE.CylinderGeometry(0.22, 0.22, 0.04, 20), orange, [0.58, 0.3, -0.48], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(root, "forkL", rbox(0.42, 0.28, 0.08, 0.03), orange, [0.42, 0.38, 0.48]);
  add(root, "forkR", rbox(0.42, 0.28, 0.08, 0.03), orange, [0.42, 0.38, -0.48]);
  add(root, "scraper", rbox(0.08, 0.06, 0.88, 0.015, 1), rubber("#1f2937"), [0.3, 0.18, 0]);

  add(root, "body", rbox(0.78, 0.28, 0.7, 0.08), orange, [-0.02, 0.52, 0]);
  add(root, "belly", rbox(0.7, 0.1, 0.62, 0.03, 1), orangeDeep, [-0.02, 0.36, 0]);
  add(root, "hood", rbox(0.32, 0.18, 0.54, 0.06), orange, [0.22, 0.68, 0]);
  add(root, "sideL", rbox(0.5, 0.16, 0.05, 0.02, 1), orangeDeep, [-0.04, 0.52, 0.36]);
  add(root, "sideR", rbox(0.5, 0.16, 0.05, 0.02, 1), orangeDeep, [-0.04, 0.52, -0.36]);

  add(root, "rearDrum", new THREE.CylinderGeometry(0.28, 0.28, 0.86, 28), rubber("#1a1f26"), [-0.58, 0.28, 0], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(root, "rearHubL", new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16), steel("#6b7280"), [-0.58, 0.28, 0.45], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(root, "rearHubR", new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16), steel("#6b7280"), [-0.58, 0.28, -0.45], [
    Math.PI / 2,
    0,
    0,
  ]);
  add(root, "rearFenderL", rbox(0.28, 0.18, 0.08, 0.03), orange, [-0.5, 0.42, 0.46]);
  add(root, "rearFenderR", rbox(0.28, 0.18, 0.08, 0.03), orange, [-0.5, 0.42, -0.46]);

  addGlassCab(root, {
    pos: [-0.04, 1.0, 0],
    w: 0.56,
    h: 0.58,
    d: 0.56,
    roof: "#1b1f27",
    eyeScale: 1.24,
    face: "+x",
  });
  add(root, "canopy", rbox(0.7, 0.07, 0.7, 0.03, 2), black, [-0.04, 1.34, 0]);
  add(root, "lampL", new THREE.SphereGeometry(0.03, 10, 8), lamp("#fff4c2"), [0.26, 0.78, 0.22]);
  add(root, "lampR", new THREE.SphereGeometry(0.03, 10, 8), lamp("#fff4c2"), [0.26, 0.78, -0.22]);
  add(root, "beacon", new THREE.SphereGeometry(0.03, 10, 8), lamp("#f97316"), [-0.04, 1.44, 0]);
  return root;
}

function buildGehl() {
  const root = new THREE.Group();
  root.name = "gehl";
  const yellow = gloss("#f5c400", 0.2, 0.14);
  const yellowDeep = gloss("#e0b000", 0.22, 0.12);
  const yellowSoft = gloss("#f0c419", 0.2, 0.14);
  const dark = gloss("#1f2937", 0.28, 0.1);
  const darkDeep = gloss("#171b22", 0.3, 0.08);
  const frame = paint("#1b1f27");

  addGehlWheel(root, "wheelRL", [-0.46, 0.24, 0.48], 0.24, 0.18);
  addGehlWheel(root, "wheelRR", [-0.46, 0.24, -0.48], 0.24, 0.18);
  addGehlWheel(root, "wheelFL", [0.46, 0.24, 0.48], 0.24, 0.18);
  addGehlWheel(root, "wheelFR", [0.46, 0.24, -0.48], 0.24, 0.18);

  add(root, "chassis", rbox(1.28, 0.14, 0.6, 0.04), dark, [0.0, 0.32, 0]);
  add(root, "body", rbox(1.36, 0.34, 0.74, 0.08), yellow, [0.0, 0.52, 0]);
  add(root, "belly", rbox(1.2, 0.1, 0.66, 0.03, 1), yellowDeep, [0.0, 0.36, 0]);
  add(root, "sideL", rbox(1.08, 0.22, 0.05, 0.02, 1), yellowDeep, [-0.02, 0.52, 0.395]);
  add(root, "sideR", rbox(1.08, 0.22, 0.05, 0.02, 1), yellowDeep, [-0.02, 0.52, -0.395]);
  add(root, "rearDeck", rbox(0.48, 0.28, 0.7, 0.06), yellow, [-0.5, 0.74, 0]);
  add(root, "rearPanel", rbox(0.05, 0.32, 0.62, 0.02, 1), yellowSoft, [-0.74, 0.62, 0]);
  add(root, "namePanel", rbox(0.02, 0.1, 0.3, 0.008, 1), yellowSoft, [-0.772, 0.62, 0]);
  add(root, "engineVentL", rbox(0.2, 0.1, 0.02, 0.006, 1), dark, [-0.52, 0.74, 0.36]);
  add(root, "engineVentR", rbox(0.2, 0.1, 0.02, 0.006, 1), dark, [-0.52, 0.74, -0.36]);
  add(root, "exhaust", new THREE.CylinderGeometry(0.028, 0.034, 0.42, 12), rubber("#111827"), [-0.58, 1.06, 0.24]);
  add(root, "exhaustTip", new THREE.CylinderGeometry(0.036, 0.026, 0.05, 10), steel("#4b5563"), [-0.58, 1.28, 0.24]);
  add(root, "towerL", rbox(0.18, 0.44, 0.1, 0.03), yellow, [-0.5, 0.88, 0.37]);
  add(root, "towerR", rbox(0.18, 0.44, 0.1, 0.03), yellow, [-0.5, 0.88, -0.37]);
  add(root, "lampL", new THREE.SphereGeometry(0.03, 10, 8), lamp("#fff4c2"), [0.66, 0.68, 0.26]);
  add(root, "lampR", new THREE.SphereGeometry(0.03, 10, 8), lamp("#fff4c2"), [0.66, 0.68, -0.26]);

  const cab = grp(root, "cab", [-0.12, 1.0, 0]);
  add(cab, "cabGlass", rbox(0.58, 0.52, 0.54, 0.06, 3), glass(), [0, 0.02, 0]);
  add(cab, "cabSideL", rbox(0.52, 0.48, 0.04, 0.02, 1), dark, [-0.02, 0.0, 0.3]);
  add(cab, "cabSideR", rbox(0.52, 0.48, 0.04, 0.02, 1), dark, [-0.02, 0.0, -0.3]);
  add(cab, "sideGlassL", rbox(0.32, 0.26, 0.02, 0.012, 1), glass(), [0.0, 0.04, 0.328]);
  add(cab, "sideGlassR", rbox(0.32, 0.26, 0.02, 0.012, 1), glass(), [0.0, 0.04, -0.328]);
  add(cab, "cabRear", rbox(0.04, 0.48, 0.54, 0.02, 1), dark, [-0.31, 0.0, 0]);
  add(cab, "frameFrontTop", rbox(0.03, 0.03, 0.56, 0.008, 1), frame, [0.29, 0.27, 0]);
  add(cab, "frameFrontBot", rbox(0.03, 0.03, 0.56, 0.008, 1), frame, [0.29, -0.23, 0]);
  add(cab, "frameFrontL", rbox(0.03, 0.52, 0.03, 0.008, 1), frame, [0.29, 0.02, 0.27]);
  add(cab, "frameFrontR", rbox(0.03, 0.52, 0.03, 0.008, 1), frame, [0.29, 0.02, -0.27]);
  add(cab, "roof", rbox(0.72, 0.08, 0.7, 0.03, 2), darkDeep, [0, 0.33, 0]);
  add(cab, "roofLip", rbox(0.76, 0.028, 0.74, 0.01, 1), dark, [0, 0.28, 0]);
  const eyes = addEyes(cab, { scale: 1.16, face: "+x" });
  eyes.position.set(0.33, 0.04, 0);
  add(root, "beacon", new THREE.SphereGeometry(0.032, 10, 8), lamp("#f97316"), [-0.12, 1.41, 0]);

  const boom = grp(root, "boom", [-0.46, 0.82, 0], [0, 0, -0.12]);
  add(boom, "armL", rbox(1.12, 0.12, 0.09, 0.03), yellow, [0.56, 0.0, 0.39]);
  add(boom, "armR", rbox(1.12, 0.12, 0.09, 0.03), yellow, [0.56, 0.0, -0.39]);
  add(boom, "linkL", rbox(0.32, 0.08, 0.07, 0.02), yellowDeep, [1.02, -0.14, 0.39], [0, 0, -0.72]);
  add(boom, "linkR", rbox(0.32, 0.08, 0.07, 0.02), yellowDeep, [1.02, -0.14, -0.39], [0, 0, -0.72]);
  add(boom, "cross", rbox(0.08, 0.06, 0.8, 0.02), steel("#6b7280"), [1.1, -0.1, 0]);
  hydro(boom, "ramL", [0.32, -0.18, 0.3], [0, 0, 1.15], 0.5);
  hydro(boom, "ramR", [0.32, -0.18, -0.3], [0, 0, 1.15], 0.5);

  const bucket = grp(boom, "bucket", [1.22, -0.26, 0], [0, 0, 0.22]);
  add(bucket, "bucketBack", rbox(0.08, 0.28, 0.9, 0.02), rubber("#1f2937"), [-0.16, 0.04, 0]);
  add(bucket, "bucketFloor", rbox(0.42, 0.06, 0.9, 0.02), rubber("#1f2937"), [0.06, -0.12, 0]);
  add(bucket, "bucketSideL", rbox(0.4, 0.24, 0.05, 0.015), rubber("#1f2937"), [0.04, -0.02, 0.43]);
  add(bucket, "bucketSideR", rbox(0.4, 0.24, 0.05, 0.015), rubber("#1f2937"), [0.04, -0.02, -0.43]);
  add(bucket, "bucketInner", rbox(0.04, 0.16, 0.78, 0.012, 1), yellowDeep, [-0.11, 0.04, 0]);
  add(bucket, "bucketLip", rbox(0.08, 0.04, 0.9, 0.01, 1), steel("#d1d5db"), [0.28, -0.13, 0]);
  return root;
}

function buildWirtgen() {
  const root = new THREE.Group();
  root.name = "wirtgen";
  addTrack(root, "trackFL", [0.42, 0.15, 0.4], 0.62, 0.26, 0.26);
  addTrack(root, "trackFR", [0.42, 0.15, -0.4], 0.62, 0.26, 0.26);
  addTrack(root, "trackRL", [-0.42, 0.15, 0.4], 0.62, 0.26, 0.26);
  addTrack(root, "trackRR", [-0.42, 0.15, -0.4], 0.62, 0.26, 0.26);

  add(root, "body", rbox(1.28, 0.4, 0.76, 0.09), gloss("#f4f1ea"), [0.02, 0.56, 0]);
  add(root, "stripeL", rbox(1.18, 0.07, 0.03, 0.012, 1), gloss("#f08a1c"), [0.02, 0.46, 0.385]);
  add(root, "stripeR", rbox(1.18, 0.07, 0.03, 0.012, 1), gloss("#f08a1c"), [0.02, 0.46, -0.385]);
  add(root, "chevronL", rbox(0.22, 0.16, 0.03, 0.012, 1), gloss("#f08a1c"), [0.28, 0.62, 0.385], [0, 0, 0.7]);
  add(root, "chevronR", rbox(0.22, 0.16, 0.03, 0.012, 1), gloss("#f08a1c"), [0.28, 0.62, -0.385], [0, 0, 0.7]);
  add(root, "nose", rbox(0.28, 0.28, 0.62, 0.06), gloss("#2a3038"), [0.7, 0.5, 0]);
  add(root, "grille", rbox(0.06, 0.16, 0.42, 0.02, 1), rubber("#111827"), [0.86, 0.46, 0]);
  for (let i = 0; i < 4; i += 1) {
    add(root, `slat${i}`, rbox(0.014, 0.1, 0.36, 0.004, 1), steel("#4b5563"), [0.895, 0.42 + i * 0.03, 0]);
  }
  add(root, "lampL", new THREE.SphereGeometry(0.034, 12, 10), lamp("#fff4c2"), [0.86, 0.62, 0.24]);
  add(root, "lampR", new THREE.SphereGeometry(0.034, 12, 10), lamp("#fff4c2"), [0.86, 0.62, -0.24]);

  add(root, "cutterGuard", rbox(0.12, 0.22, 0.5, 0.03), rubber("#111827"), [0.62, 0.28, 0]);
  add(root, "drum", new THREE.CylinderGeometry(0.16, 0.16, 0.64, 18), steel("#6b7280"), [0.58, 0.2, 0], [Math.PI / 2, 0, 0]);

  addGlassCab(root, {
    pos: [0.08, 1.04, 0],
    w: 0.58,
    h: 0.56,
    d: 0.58,
    roof: "#f08a1c",
    eyeScale: 1.18,
    face: "+x",
  });
  add(root, "canopy", rbox(0.7, 0.07, 0.7, 0.03, 2), gloss("#f08a1c"), [0.02, 1.34, 0]);
  add(root, "railL", rbox(0.66, 0.035, 0.035, 0.01, 1), steel("#9aa3ad"), [0.12, 0.84, 0.34]);
  add(root, "railR", rbox(0.66, 0.035, 0.035, 0.01, 1), steel("#9aa3ad"), [0.12, 0.84, -0.34]);

  const conveyor = grp(root, "conveyor", [-0.58, 0.74, 0], [0, 0, -0.72]);
  add(conveyor, "beltFrame", rbox(1.28, 0.1, 0.38, 0.03), gloss("#ece7dc"), [-0.62, 0.18, 0]);
  add(conveyor, "belt", rbox(1.18, 0.03, 0.28, 0.01, 2), rubber("#4b5563"), [-0.62, 0.25, 0]);
  add(conveyor, "beltSideL", rbox(1.18, 0.08, 0.03, 0.01, 1), gloss("#f08a1c"), [-0.62, 0.26, 0.18]);
  add(conveyor, "beltSideR", rbox(1.18, 0.08, 0.03, 0.01, 1), gloss("#f08a1c"), [-0.62, 0.26, -0.18]);
  return root;
}

function buildKleemann() {
  const root = new THREE.Group();
  root.name = "kleemann";
  addTrack(root, "trackL", [-0.18, 0.16, 0.4], 1.96, 0.3);
  addTrack(root, "trackR", [-0.18, 0.16, -0.4], 1.96, 0.3);
  add(root, "body", rbox(1.52, 0.38, 0.78, 0.09), gloss("#1f62c4"), [-0.26, 0.56, 0]);
  add(root, "rearBody", rbox(0.52, 0.36, 0.74, 0.08), gloss("#1f62c4"), [-1.16, 0.57, 0]);
  add(root, "rearCap", rbox(0.16, 0.32, 0.68, 0.06), gloss("#1b56b8"), [-1.42, 0.56, 0]);
  add(root, "deck", rbox(0.68, 0.12, 0.62, 0.04), gloss("#184e9e"), [0.08, 0.8, 0]);

  const hopperX = -1.08;
  add(root, "hopperFloor", rbox(0.7, 0.08, 0.7, 0.03, 2), gloss("#184e9e"), [hopperX, 0.84, 0]);
  add(root, "hopperInner", rbox(0.5, 0.05, 0.5, 0.02, 1), rubber("#172033"), [hopperX, 0.9, 0]);
  add(root, "hopperWallL", rbox(0.72, 0.5, 0.07, 0.025, 2), gloss("#1d4ed8"), [hopperX, 1.12, 0.34], [0.28, 0, 0]);
  add(root, "hopperWallR", rbox(0.72, 0.5, 0.07, 0.025, 2), gloss("#1d4ed8"), [hopperX, 1.12, -0.34], [-0.28, 0, 0]);
  add(root, "hopperWallRear", rbox(0.08, 0.52, 0.8, 0.025, 2), gloss("#1b4fbf"), [hopperX - 0.34, 1.14, 0], [0, 0, 0.12]);
  add(root, "hopperWallFront", rbox(0.07, 0.22, 0.66, 0.02, 2), gloss("#1f62c4"), [hopperX + 0.34, 0.98, 0]);
  add(root, "hopperLipL", rbox(0.7, 0.04, 0.16, 0.014, 1), gloss("#2563eb"), [hopperX, 1.34, 0.38], [0.62, 0, 0]);
  add(root, "hopperLipR", rbox(0.7, 0.04, 0.16, 0.014, 1), gloss("#2563eb"), [hopperX, 1.34, -0.38], [-0.62, 0, 0]);
  add(root, "railL", rbox(0.8, 0.026, 0.026, 0.008, 1), gloss("#f5c400"), [hopperX, 1.4, 0.44]);
  add(root, "railR", rbox(0.8, 0.026, 0.026, 0.008, 1), gloss("#f5c400"), [hopperX, 1.4, -0.44]);
  add(root, "railRear", rbox(0.026, 0.026, 0.9, 0.008, 1), gloss("#f5c400"), [hopperX - 0.39, 1.4, 0]);
  add(root, "railFront", rbox(0.026, 0.026, 0.9, 0.008, 1), gloss("#f5c400"), [hopperX + 0.39, 1.4, 0]);
  for (const [i, x] of [hopperX - 0.34, hopperX, hopperX + 0.34].entries()) {
    add(root, `railPostL${i}`, rbox(0.024, 0.16, 0.024, 0.007, 1), gloss("#f5c400"), [x, 1.31, 0.44]);
    add(root, `railPostR${i}`, rbox(0.024, 0.16, 0.024, 0.007, 1), gloss("#f5c400"), [x, 1.31, -0.44]);
  }

  addFrontFace(root, { pos: [0.56, 0.74, 0], scale: 1.12, panel: "#f4f7fb", w: 0.52, h: 0.46 });
  add(root, "lampL", new THREE.SphereGeometry(0.03, 10, 8), lamp("#fff4c2"), [0.52, 0.58, 0.3]);
  add(root, "lampR", new THREE.SphereGeometry(0.03, 10, 8), lamp("#fff4c2"), [0.52, 0.58, -0.3]);
  add(root, "dot1", new THREE.SphereGeometry(0.018, 8, 6), gloss("#f5c400"), [-0.12, 0.52, 0.4]);
  add(root, "dot2", new THREE.SphereGeometry(0.018, 8, 6), gloss("#f5c400"), [0.04, 0.52, 0.4]);
  add(root, "dot3", new THREE.SphereGeometry(0.018, 8, 6), gloss("#f5c400"), [-0.12, 0.52, -0.4]);
  add(root, "dot4", new THREE.SphereGeometry(0.018, 8, 6), gloss("#f5c400"), [0.04, 0.52, -0.4]);

  const conveyor = grp(root, "conveyor", [0.22, 0.74, 0], [0, 0, 0.58]);
  add(conveyor, "beltFrame", rbox(1.22, 0.1, 0.36, 0.03), gloss("#1d4f9c"), [0.58, 0.14, 0]);
  add(conveyor, "belt", rbox(1.12, 0.03, 0.26, 0.01, 2), rubber("#111827"), [0.58, 0.21, 0]);
  add(conveyor, "beltSideL", rbox(1.12, 0.08, 0.03, 0.01, 1), gloss("#93c5fd"), [0.58, 0.22, 0.17]);
  add(conveyor, "beltSideR", rbox(1.12, 0.08, 0.03, 0.01, 1), gloss("#93c5fd"), [0.58, 0.22, -0.17]);
  for (const [i, x] of [-0.28, -0.08, 0.12, 0.32].entries()) {
    add(conveyor, `roller${i}`, new THREE.CylinderGeometry(0.038, 0.038, 0.22, 10), gloss("#f5c400"), [0.58 + x, 0.23, 0], [
      Math.PI / 2,
      0,
      0,
    ]);
  }
  return root;
}

const MODELS = {
  yanmar: [buildYanmar, "cute-yanmar-excavator.glb"],
  johndeere: [buildJohnDeere, "cute-johndeere-tractor.glb"],
  manitou: [buildManitou, "cute-manitou-telehandler.glb"],
  voegle: [buildVoegle, "cute-voegle-paver.glb"],
  wirtgen: [buildWirtgen, "cute-wirtgen-planer.glb"],
  kleemann: [buildKleemann, "cute-kleemann-crusher.glb"],
  hamm: [buildHamm, "cute-hamm-roller.glb"],
  gehl: [buildGehl, "cute-gehl-skid.glb"],
};

const only = process.argv[2];
for (const [id, [build, file]] of Object.entries(MODELS)) {
  if (only && only !== id && only !== file) continue;
  await writeModel(build, join(OUT, file));
}
