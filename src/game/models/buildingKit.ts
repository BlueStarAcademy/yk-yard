import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Shape,
  SphereGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type V = [number, number, number];
type Kind = "matte" | "gloss";

export const C = {
  cream: "#F8E8C4",
  ivory: "#FFF6DF",
  wall: "#F1D6A6",
  stone: "#CDBB9C",
  stoneDark: "#9D896D",
  stoneLight: "#E8DABB",
  red: "#D94B32",
  redDark: "#9F3027",
  redLight: "#EC6840",
  blue: "#2868B5",
  blueDark: "#19477F",
  blueLight: "#3D83CC",
  navy: "#173B68",
  wood: "#9A6037",
  woodDark: "#6E422A",
  woodLight: "#C1844C",
  gold: "#F2BE45",
  goldDark: "#C68B25",
  glass: "#3E9FC5",
  glassDark: "#287AAB",
  glassLight: "#8ED8E8",
  grass: "#78B94B",
  leaf: "#4E9D3D",
  leafLight: "#76BC48",
  leafDark: "#367D39",
  dark: "#34404A",
  pink: "#F28C91",
  water: "#55C5DF",
};

export class Builder {
  data = {
    matte: { p: [] as number[], n: [] as number[], c: [] as number[] },
    gloss: { p: [] as number[], n: [] as number[], c: [] as number[] },
  };
  matrix = new Matrix4();
  signs: { matrix: Matrix4; w: number; h: number; label?: string }[] = [];

  at(pos: V, ry: number, fn: () => void) {
    const prev = this.matrix;
    const local = new Matrix4().makeRotationY(ry);
    local.setPosition(pos[0], pos[1], pos[2]);
    this.matrix = prev.clone().multiply(local);
    fn();
    this.matrix = prev;
  }

  add(geo: BufferGeometry, color: string, pos: V, rot: V = [0, 0, 0], scale: V = [1, 1, 1], kind: Kind = "matte") {
    const local = new Matrix4().compose(
      new Vector3(...pos),
      new Quaternion().setFromEuler(new Euler(...rot)),
      new Vector3(...scale),
    );
    const m = this.matrix.clone().multiply(local);
    const nm = new Matrix3().getNormalMatrix(m);
    const p = geo.getAttribute("position");
    const n = geo.getAttribute("normal");
    const index = geo.getIndex();
    const count = index ? index.count : p.count;
    const out = this.data[kind];
    const col = new Color(color);
    const v = new Vector3();
    const nv = new Vector3();
    for (let i = 0; i < count; i++) {
      const j = index ? index.getX(i) : i;
      v.fromBufferAttribute(p, j).applyMatrix4(m);
      nv.fromBufferAttribute(n, j).applyMatrix3(nm).normalize();
      out.p.push(v.x, v.y, v.z);
      out.n.push(nv.x, nv.y, nv.z);
      out.c.push(col.r, col.g, col.b);
    }
    geo.dispose();
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, rot: V = [0, 0, 0], kind: Kind = "matte") {
    const min = Math.min(w, h, d);
    const geo = min >= 0.12 && w * h * d > 0.012
      ? new RoundedBoxGeometry(w, h, d, 1, Math.min(0.035, min * 0.22))
      : new BoxGeometry(w, h, d);
    this.add(geo, color, [x, y, z], rot, [1, 1, 1], kind);
  }

  cyl(x: number, y: number, z: number, rt: number, rb: number, h: number, color: string, seg = 16, rot: V = [0, 0, 0], kind: Kind = "matte") {
    this.add(new CylinderGeometry(rt, rb, h, seg), color, [x, y, z], rot, [1, 1, 1], kind);
  }

  ball(x: number, y: number, z: number, r: number, color: string, scale: V = [1, 1, 1], kind: Kind = "matte") {
    this.add(new SphereGeometry(r, 12, 8), color, [x, y, z], [0, 0, 0], scale, kind);
  }

  leaf(x: number, y: number, z: number, r: number, color: string, scale: V = [1, 1, 1]) {
    const g = new IcosahedronGeometry(r, 1);
    this.add(g, color, [x, y, z], [0.2, 0.4, 0], scale);
  }

  tri(a: V, b: V, c: V, color: string, hint: V = [0, 1, 0]) {
    const ab = new Vector3(...b).sub(new Vector3(...a));
    const ac = new Vector3(...c).sub(new Vector3(...a));
    const normal = ab.cross(ac);
    if (normal.lengthSq() < 1e-12) return;
    let second = b;
    let third = c;
    if (normal.dot(new Vector3(...hint)) < 0) {
      second = c;
      third = b;
      normal.negate();
    }
    normal.normalize();
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute([...a, ...second, ...third], 3));
    g.setAttribute("normal", new Float32BufferAttribute([...normal.toArray(), ...normal.toArray(), ...normal.toArray()], 3));
    this.add(g, color, [0, 0, 0]);
  }

  quad(a: V, b: V, c: V, d: V, color: string, hint: V = [0, 1, 0]) {
    this.tri(a, b, c, color, hint);
    this.tri(a, c, d, color, hint);
  }

  beam(a: V, b: V, thickness: number, color: string, depth = thickness) {
    const start = new Vector3(...a);
    const end = new Vector3(...b);
    const dir = end.clone().sub(start);
    const len = dir.length();
    if (len < 0.0001) return;
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
    const e = new Euler().setFromQuaternion(q);
    const mid = start.add(end).multiplyScalar(0.5);
    this.box(mid.x, mid.y, mid.z, thickness, len, depth, color, [e.x, e.y, e.z]);
  }

  arch(x: number, y: number, z: number, w: number, h: number, d: number, color: string, kind: Kind = "matte") {
    const r = w / 2;
    const s = new Shape();
    s.moveTo(-r, -h / 2);
    s.lineTo(r, -h / 2);
    s.lineTo(r, h / 2 - r);
    s.absarc(0, h / 2 - r, r, 0, Math.PI, false);
    s.lineTo(-r, -h / 2);
    const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, -d / 2);
    this.add(g, color, [x, y, z], [0, 0, 0], [1, 1, 1], kind);
  }
}
export const WHITE = "#F4F5F1";
export const SILVER = "#C9D0D2";
export const CHAR = "#303B46";
export const GRANITE = "#777F83";
export const GLASS = ["#397F9F", "#438EAE", "#326F91", "#4C9BB8", "#3B86A8"];
export const WOOD = "#B98252";

export function pine(b: Builder, x: number, y: number, z: number, s = 1) {
  b.beam([x, y, z], [x + 0.06 * s, y + 0.32 * s, z], 0.075 * s, "#8A5B40");
  b.beam([x + 0.06 * s, y + 0.32 * s, z], [x - 0.03 * s, y + 0.62 * s, z + 0.02 * s], 0.055 * s, "#8A5B40");
  b.beam([x + 0.04 * s, y + 0.30 * s, z], [x + 0.22 * s, y + 0.43 * s, z], 0.04 * s, "#8A5B40");
  b.leaf(x - 0.12 * s, y + 0.43 * s, z, 0.22 * s, "#397D50", [1.25, 0.48, 0.95]);
  b.leaf(x + 0.17 * s, y + 0.49 * s, z + 0.02 * s, 0.20 * s, "#4C9256", [1.2, 0.48, 0.9]);
  b.leaf(x - 0.02 * s, y + 0.66 * s, z, 0.23 * s, "#5BA35D", [1.3, 0.50, 1]);
}

export function planter(b: Builder, x: number, y: number, z: number, w: number, d = 0.28, tree = false) {
  b.box(x, y + 0.08, z, w, 0.16, d, "#D9DCD7");
  b.box(x, y + 0.165, z, w - 0.07, 0.025, d - 0.07, "#668F4C");
  if (tree) {
    pine(b, x, y + 0.17, z, 0.72);
  } else {
    const n = Math.max(1, Math.round(w / 0.22));
    for (let i = 0; i < n; i++) {
      b.leaf(x - w / 2 + (i + 0.5) * w / n, y + 0.23, z, Math.min(0.12, d * 0.40), i % 2 ? "#5C9D4E" : "#438A49", [1.1, 0.75, 0.9]);
    }
  }
}

export function solar(b: Builder, x: number, y: number, z: number, cols: number, rows: number) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = x + (c - (cols - 1) / 2) * 0.31;
      const pz = z + (r - (rows - 1) / 2) * 0.30;
      b.box(px, y + 0.05, pz, 0.05, 0.10, 0.05, CHAR);
      b.box(px, y + 0.12, pz, 0.28, 0.035, 0.25, SILVER, [0.18, 0, 0]);
      b.box(px, y + 0.14, pz, 0.25, 0.015, 0.22, "#234F78", [0.18, 0, 0], "gloss");
      b.box(px, y + 0.151, pz, 0.012, 0.008, 0.22, "#79A9C5", [0.18, 0, 0]);
    }
  }
}

export function hvac(b: Builder, x: number, y: number, z: number, s = 1) {
  b.box(x, y + 0.12 * s, z, 0.34 * s, 0.24 * s, 0.27 * s, "#D5D9D6");
  b.cyl(x, y + 0.25 * s, z, 0.10 * s, 0.10 * s, 0.025, CHAR, 12);
  b.cyl(x, y + 0.265 * s, z, 0.035 * s, 0.035 * s, 0.015, SILVER, 8);
  for (let i = 0; i < 3; i++) {
    b.box(x, y + (0.06 + i * 0.055) * s, z + 0.137 * s, 0.25 * s, 0.018 * s, 0.012, GRANITE);
  }
}

export function pergola(b: Builder, x: number, y: number, z: number, w: number, d: number) {
  b.box(x, y + 0.025, z, w, 0.05, d, WOOD);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box(x + sx * (w / 2 - 0.04), y + 0.23, z + sz * (d / 2 - 0.04), 0.045, 0.46, 0.045, CHAR);
  }
  for (let i = 0; i < 6; i++) {
    b.box(x - w / 2 + i * w / 5, y + 0.47, z, 0.055, 0.055, d + 0.06, WOOD);
  }
  b.box(x, y + 0.12, z, w * 0.55, 0.06, 0.15, WHITE);
}

export function car(b: Builder, x: number, y: number, z: number, color: string) {
  b.box(x, y + 0.12, z, 0.25, 0.13, 0.46, color, [0, 0, 0], "gloss");
  b.box(x, y + 0.23, z - 0.025, 0.21, 0.12, 0.25, "#36566A", [0, 0, 0], "gloss");
  b.box(x, y + 0.295, z - 0.035, 0.20, 0.025, 0.17, color);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.cyl(x + sx * 0.125, y + 0.075, z + sz * 0.14, 0.055, 0.055, 0.035, CHAR, 10, [0, 0, Math.PI / 2]);
  }
  for (const sx of [-1, 1]) {
    b.box(x + sx * 0.075, y + 0.13, z + 0.233, 0.055, 0.035, 0.012, "#FFF4CF");
  }
}


export function bollard(b: Builder, x: number, y: number, z: number) {
  b.box(x, y + 0.13, z, 0.065, 0.26, 0.065, CHAR);
  b.box(x, y + 0.22, z + 0.034, 0.04, 0.055, 0.008, "#FFE8AE", [0, 0, 0], "gloss");
}

let signTexture: CanvasTexture | null = null;
let materials: { matte: MeshStandardMaterial; gloss: MeshStandardMaterial; sign: MeshStandardMaterial } | null = null;

export function sharedMaterials() {
  if (materials) return materials;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = C.navy;
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = "#F2BE45";
    ctx.beginPath();
    ctx.moveTo(65, 22);
    ctx.lineTo(105, 64);
    ctx.lineTo(65, 106);
    ctx.lineTo(25, 64);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.navy;
    ctx.font = "900 30px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("YK", 65, 66);
    ctx.fillStyle = "#FFF8E7";
    ctx.font = '900 66px "Malgun Gothic", "Noto Sans KR", sans-serif';
    ctx.fillText("YK건기", 285, 67);
  }
  signTexture = new CanvasTexture(canvas);
  signTexture.colorSpace = SRGBColorSpace;
  signTexture.anisotropy = 4;
  materials = {
    matte: new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.02 }),
    gloss: new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.18 }),
    sign: new MeshStandardMaterial({ map: signTexture, roughness: 0.5, side: DoubleSide }),
  };
  return materials;
}

const labelMaterials = new Map<string, MeshStandardMaterial>();

function labelMaterial(label: string) {
  const hit = labelMaterials.get(label);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = C.navy;
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = "#F2BE45";
    ctx.fillRect(24, 48, 12, 32);
    ctx.fillStyle = "#FFF8E7";
    ctx.font = '900 64px "Malgun Gothic", "Noto Sans KR", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 270, 67, 430);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new MeshStandardMaterial({ map: texture, roughness: 0.5, side: DoubleSide });
  labelMaterials.set(label, material);
  return material;
}

export function finishModel(b: Builder, name: string) {
  const mats = sharedMaterials();
  const group = new Group();
  group.name = name;
  for (const kind of ["matte", "gloss"] as const) {
    const data = b.data[kind];
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(data.p, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(data.n, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(data.c, 3));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const mesh = new Mesh(geometry, mats[kind]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  for (const item of b.signs) {
    const mesh = new Mesh(new PlaneGeometry(item.w, item.h), item.label ? labelMaterial(item.label) : mats.sign);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(item.matrix);
    group.add(mesh);
  }
  return group;
}
/** 건물을 약간 돌려 정면과 측면이 함께 보이게 한다. */
export const BUILDING_YAW = -Math.PI / 7;
