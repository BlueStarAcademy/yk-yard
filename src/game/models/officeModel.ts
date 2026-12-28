import { Group, Matrix4, TorusGeometry } from "three";
import {
  Builder, C, CHAR, GLASS, GRANITE, SILVER, WHITE, WOOD,
  bollard, car, finishModel, hvac, pergola, pine, planter, solar,
  type V,
} from "./buildingKit";

export const OFFICE_LEVELS = [
  { level: 1, title: "소형 현장 사무소", detail: "단층으로 된 작은 현장 사무소입니다. 건물 옆에 주차 공간이 있습니다." },
  { level: 2, title: "2층 사무소", detail: "2층 유리창과 옥상 태양광 패널이 생긴 사무소입니다." },
  { level: 3, title: "3층 테라스 사무소", detail: "3층으로 높아지고 옥상에 휴게 테라스가 생깁니다." },
  { level: 4, title: "4층 사무 빌딩", detail: "본관이 4층으로 높아지고 옆에 별관이 추가됩니다." },
  { level: 5, title: "5층 비즈니스 빌딩", detail: "옥상 정원과 전면 광장이 있는 비즈니스 빌딩입니다." },
  { level: 6, title: "6층 비즈니스 센터", detail: "본관과 별관이 함께 높아지고 태양광 시설이 늘어납니다." },
  { level: 7, title: "7층 스카이가든 빌딩", detail: "중간층 정원과 3층 별관을 갖춘 오피스 빌딩입니다." },
  { level: 8, title: "8층 프리미엄 빌딩", detail: "수경 시설이 있는 광장과 4층 별관이 조성됩니다." },
  { level: 9, title: "9층 트윈 타워", detail: "본관과 별관이 공중 연결 통로로 이어지는 트윈 타워입니다." },
  { level: 10, title: "YK 본사 타워", detail: "10층 본관과 7층 별관, 옥상 헬리포트를 갖춘 YK건기 본사입니다." },
] as const;

export function officeLevelClamp(level: number) {
  return Math.max(1, Math.min(10, Math.floor(Number.isFinite(level) ? level : 1)));
}

/** 마당에서 사무소가 차지하는 크기. 모델 원본 비율은 유지한 채 자리만 넓힌다. */
export const OFFICE_YARD_SCALE = 1.45;
export const OFFICE_PAD = { w: 3.38, d: 2.88 } as const;
export const OFFICE_BLOCK_RADIUS = 2.02 * OFFICE_YARD_SCALE;


const GROUND_H = 0.70;
const UPPER_H = 0.44;

function floorBottom(f: number) {
  return f === 0 ? 0 : GROUND_H + (f - 1) * UPPER_H;
}
function floorHeight(f: number) {
  return f === 0 ? GROUND_H : UPPER_H;
}
function heightOf(floors: number) {
  return GROUND_H + (floors - 1) * UPPER_H;
}

function sign(b: Builder, x: number, y: number, z: number, w: number, h: number, tilt = 0) {
  const prev = b.matrix;
  const local = new Matrix4().makeRotationX(tilt);
  local.setPosition(x, y, z);
  b.matrix = prev.clone().multiply(local);
  b.box(0, 0, 0, w + 0.08, h + 0.07, 0.09, CHAR);
  b.box(0, -h / 2 - 0.025, 0.025, w + 0.08, 0.025, 0.10, C.red);
  b.signs.push({ matrix: b.matrix.clone().multiply(new Matrix4().makeTranslation(0, 0, 0.048)), w, h });
  b.matrix = prev;
}

function roofSign(b: Builder, x: number, y: number, z: number, w: number) {
  const h = w / 4;
  for (const side of [-1, 1]) {
    b.box(x + side * w * 0.32, y + 0.12, z - 0.03, 0.055, 0.24, 0.055, CHAR);
  }
  sign(b, x, y + 0.20 + h / 2, z, w, h, -0.30);
}

type BlockOptions = {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  floors: number;
  level: number;
  simple?: boolean;
  hidden?: { left?: number; right?: number };
};

function modernBlock(b: Builder, o: BlockOptions) {
  const { x, y, z, w, d, floors, level } = o;
  const h = heightOf(floors);
  b.box(x, y + h / 2, z, w, h, d, o.simple ? "#E5E3D9" : "#DDE3E3");

  const faces = [
    { pos: [x, y, z + d / 2] as V, ry: 0, span: w, hidden: 0 },
    { pos: [x + w / 2, y, z] as V, ry: Math.PI / 2, span: d, hidden: o.hidden?.right ?? 0 },
    { pos: [x, y, z - d / 2] as V, ry: Math.PI, span: w, hidden: 0 },
    { pos: [x - w / 2, y, z] as V, ry: -Math.PI / 2, span: d, hidden: o.hidden?.left ?? 0 },
  ];

  faces.forEach((face, fi) => {
    b.at(face.pos, face.ry, () => {
      const cols = Math.max(2, Math.round((face.span - 0.16) / 0.32));
      const span = face.span - 0.18;
      const pw = span / cols;

      for (let f = face.hidden; f < floors; f++) {
        const fy = floorBottom(f);
        const fh = floorHeight(f);
        const wh = o.simple ? fh * 0.52 : fh - 0.10;
        const cy = fy + (o.simple ? fh * 0.55 : fh * 0.50);

        b.box(0, cy, 0.018, span + 0.035, wh + 0.025, 0.035, CHAR);
        for (let c = 0; c < cols; c++) {
          const px = -span / 2 + (c + 0.5) * pw;
          const warm = f === 0 && level >= 2;
          const color = warm
            ? (c % 2 ? "#D9C79D" : "#E8D9B5")
            : GLASS[(c * 3 + f * 2 + fi) % GLASS.length];
          b.box(px, cy, 0.041, pw - 0.025, wh - 0.015, 0.018, color, [0, 0, 0], "gloss");

          if (!warm && (c + f + fi) % 3 === 0) {
            const hw = (pw - 0.04) / 2;
            const hh = wh / 2 - 0.025;
            b.quad(
              [px - hw, cy - hh * 0.15, 0.052],
              [px - hw + hw * 0.55, cy - hh * 0.15 + hw * 0.4, 0.052],
              [px + hw, cy + hh, 0.052],
              [px + hw - hw * 0.55, cy + hh, 0.052],
              "#78B5CA",
              [0, 0, 1],
            );
          }
        }

        if (!o.simple) {
          b.box(0, fy + fh - 0.025, 0.055, face.span + 0.06, 0.065, 0.13, level >= 7 && f % 3 === 2 ? "#E8E2D5" : WHITE);
        } else {
          b.box(0, fy + 0.08, 0.025, face.span, 0.12, 0.05, "#B9BDB8");
        }
      }

      const start = face.hidden ? floorBottom(face.hidden) : 0;
      const visibleH = h - start;
      if (visibleH > 0) {
        for (const side of [-1, 1]) {
          b.box(side * (face.span / 2 - 0.045), start + visibleH / 2, 0.055, 0.11, visibleH, 0.14, o.simple ? "#F0EEE5" : WHITE);
        }
        if (!o.simple && level >= 3) {
          // Vertical fins give the curtain wall a contemporary Korean office rhythm.
          for (let c = 1; c < cols; c++) {
            if (c % 2 === 0 || level >= 6) {
              const px = -span / 2 + c * pw;
              b.box(px, start + visibleH / 2, 0.09, 0.028, visibleH, 0.10, level >= 8 ? "#C8B99D" : "#E5E9E7");
            }
          }
        }
        if (!o.simple && fi === 0 && level >= 2 && level <= 6) {
          b.box(-face.span / 2 + 0.13, start + visibleH / 2, 0.13, 0.16, visibleH, 0.08, WOOD);
          for (let i = 0; i < 3; i++) {
            b.box(-face.span / 2 + 0.08 + i * 0.05, start + visibleH / 2, 0.175, 0.018, visibleH, 0.025, "#D5A273");
          }
        }
      }
    });
  });

  const top = y + h;
  b.box(x, top + 0.025, z, w + 0.12, 0.09, d + 0.12, o.simple ? CHAR : WHITE);
  b.box(x, top + 0.078, z, w - 0.02, 0.025, d - 0.02, "#AEB6B6");
  if (!o.simple) {
    for (const side of [-1, 1]) {
      b.box(x, top + 0.13, z + side * (d / 2 + 0.015), w + 0.12, 0.16, 0.07, WHITE);
      b.box(x + side * (w / 2 + 0.015), top + 0.13, z, 0.07, 0.16, d + 0.12, WHITE);
    }
  }
  return top + 0.09;
}

function entrance(b: Builder, x: number, base: number, front: number, level: number) {
  const w = level === 1 ? 0.38 : level >= 7 ? 0.78 : 0.58;
  b.box(x, base + 0.29, front + 0.065, w + 0.10, 0.58, 0.07, CHAR);
  for (const side of [-1, 1]) {
    b.box(x + side * w / 4, base + 0.28, front + 0.105, w / 2 - 0.025, 0.52, 0.025, "#6FA8B8", [0, 0, 0], "gloss");
    b.box(x + side * 0.055, base + 0.27, front + 0.13, 0.018, 0.15, 0.025, WHITE);
  }
  const cw = level === 1 ? 0.62 : level >= 7 ? 1.35 : 0.98;
  const cd = level === 1 ? 0.30 : 0.48;
  b.box(x, base + 0.64, front + cd / 2, cw, 0.075, cd, level === 1 ? CHAR : WHITE);
  b.box(x, base + 0.595, front + cd / 2, cw - 0.06, 0.018, cd - 0.04, CHAR);
  if (level >= 5) {
    for (const side of [-1, 1]) {
      b.box(x + side * (cw / 2 - 0.07), base + 0.30, front + cd - 0.06, 0.055, 0.60, 0.055, SILVER);
    }
  }
  b.box(x, base + 0.025, front + 0.25, cw + 0.08, 0.05, 0.50, "#E5E5DE");
  if (level === 1) {
    sign(b, x, base + 0.64, front + 0.31, 0.62, 0.16);
  }
}

function roofCore(b: Builder, x: number, y: number, z: number, w = 0.48, d = 0.40) {
  b.box(x, y + 0.20, z, w, 0.40, d, "#E3E5E0");
  b.box(x, y + 0.42, z, w + 0.07, 0.055, d + 0.07, CHAR);
  b.box(x, y + 0.16, z + d / 2 + 0.008, 0.18, 0.30, 0.018, GRANITE);
}

function helipad(b: Builder, x: number, y: number, z: number) {
  b.box(x, y + 0.08, z, 1.72, 0.12, 1.48, CHAR);
  b.cyl(x, y + 0.15, z, 0.68, 0.68, 0.035, "#46515B", 40);
  b.add(new TorusGeometry(0.53, 0.025, 6, 48), WHITE, [x, y + 0.173, z], [Math.PI / 2, 0, 0]);
  b.box(x - 0.16, y + 0.177, z, 0.075, 0.015, 0.48, "#F5C94C");
  b.box(x + 0.16, y + 0.177, z, 0.075, 0.015, 0.48, "#F5C94C");
  b.box(x, y + 0.177, z, 0.32, 0.015, 0.075, "#F5C94C");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box(x + sx * 0.77, y + 0.16, z + sz * 0.65, 0.07, 0.04, 0.07, "#FFE7A0", [0, 0, 0], "gloss");
  }
}


const cache = new Map<number, Group>();

export function getOfficeModel(input: number): Group {
  const level = officeLevelClamp(input);
  const cached = cache.get(level);
  if (cached) return cached;
  const b = new Builder();
  const base = 0.22;

  b.box(0, 0.065, 0, 3.38, 0.13, 2.88, level === 1 ? "#8D9188" : CHAR);
  b.box(0, 0.15, 0, 3.32, 0.12, 2.82, level === 1 ? "#C5C5B8" : "#D8DAD4");
  b.box(0, 0.215, 0, 3.20, 0.025, 2.70, level <= 2 ? "#C9C8B9" : "#E5E4DB");

  for (let i = 0; i < 8; i++) {
    b.box(-1.40 + i * 0.40, 0.231, 1.30, 0.015, 0.008, 0.12, "#B8BDB8");
  }
  for (let row = 0; row < 4; row++) {
    b.box(0, 0.232, 0.62 + row * 0.20, 3.12, 0.008, 0.012, "#C6C9C2");
  }

  let x = 0;
  let z = -0.30;
  let w = 1.60;
  let d = 1.16;
  const floors = level;
  let rightFloors = 0;

  if (level === 1) {
    x = -0.28;
    z = -0.25;
  } else if (level === 2) {
    w = 1.95; d = 1.35;
  } else if (level === 3) {
    w = 2.15; d = 1.45;
  } else if (level <= 6) {
    x = -0.43;
    w = 1.95; d = 1.52;
    rightFloors = level - 3;
  } else {
    x = -0.62;
    w = 1.65; d = 1.58;
    rightFloors = level === 7 ? 3 : level === 8 ? 4 : level === 9 ? 5 : 7;
  }

  // Keep the annex separated at higher levels to create a twin-tower headquarters.
  const rightX = level <= 6 ? 1.00 : 0.99;
  const rightW = level <= 6 ? 0.91 : 1.02;
  const rightZ = level <= 6 ? -0.22 : -0.25;
  const rightD = level <= 6 ? 1.30 : 1.35;

  if (level >= 7) {
    // Low shared lobby connects the two towers.
    b.box(0.30, base + 0.30, -0.25, 0.65, 0.60, 1.05, "#438EAE", [0, 0, 0], "gloss");
    b.box(0.30, base + 0.63, -0.25, 0.72, 0.08, 1.15, WHITE);
  }

  const top = modernBlock(b, {
    x, y: base, z, w, d, floors, level,
    simple: level === 1,
    hidden: { left: 0, right: level >= 4 && level <= 6 ? rightFloors : 0 },
  });
  const front = z + d / 2;
  entrance(b, x, base, front, level);

  if (level === 1) {
    hvac(b, x - 0.35, top, z - 0.20, 0.85);
    b.box(x + 0.35, top + 0.025, z + 0.10, 0.38, 0.04, 0.32, SILVER);
    // Outdoor unit beside the starter office.
    hvac(b, x + w / 2 + 0.25, base, z + 0.10, 0.8);
    b.box(1.05, base + 0.015, 0.65, 0.75, 0.025, 1.10, "#A9ADAA");
    for (const side of [-1, 1]) {
      b.box(1.05 + side * 0.34, base + 0.032, 0.65, 0.025, 0.012, 1.0, WHITE);
    }
    planter(b, -1.15, base, 0.95, 0.60);
    b.box(-0.28, base + 0.012, 0.91, 0.48, 0.02, 0.80, "#DDDCD0");
  } else if (level === 2) {
    roofCore(b, x - 0.48, top, z - 0.30);
    solar(b, x + 0.35, top, z - 0.12, 2, 2);
    roofSign(b, x, top, front - 0.12, 0.90);
  } else if (level === 3) {
    roofCore(b, x - 0.60, top, z - 0.32);
    pergola(b, x + 0.40, top, z - 0.15, 0.85, 0.72);
    planter(b, x - 0.48, top, z + 0.30, 0.65, 0.23);
    roofSign(b, x + 0.30, top, front - 0.10, 1.00);
  } else if (level < 10) {
    if (level % 2 === 0) {
      roofCore(b, x - w * 0.25, top, z - 0.36);
      solar(b, x + 0.25, top, z - 0.25, 2, 2);
      planter(b, x - 0.40, top, z + 0.25, 0.55, 0.24);
    } else {
      b.box(x, top + 0.015, z - 0.12, w - 0.25, 0.03, d - 0.42, "#79A85B");
      pergola(b, x - 0.25, top + 0.03, z - 0.22, 0.78, 0.65);
      planter(b, x + w * 0.30, top + 0.03, z - 0.15, 0.30, 0.65, true);
    }
    roofSign(b, x, top, front - 0.10, Math.min(1.25, w - 0.30));
  }

  if (rightFloors > 0) {
    const rt = modernBlock(b, {
      x: rightX, y: base, z: rightZ, w: rightW, d: rightD,
      floors: rightFloors, level,
    });
    if (level <= 5) {
      solar(b, rightX, rt, rightZ, 2, 2);
    } else if (level < 9) {
      b.box(rightX, rt + 0.015, rightZ, rightW - 0.16, 0.03, rightD - 0.16, "#78A957");
      planter(b, rightX + 0.18, rt + 0.03, rightZ - 0.25, 0.36, 0.36, true);
      b.box(rightX - 0.15, rt + 0.10, rightZ + 0.25, 0.40, 0.08, 0.16, WOOD);
    } else {
      roofCore(b, rightX, rt, rightZ - 0.25, 0.42, 0.38);
      solar(b, rightX, rt, rightZ + 0.28, 2, 1);
    }
  }

  if (level >= 9) {
    const bridgeY = base + floorBottom(4);
    const leftEdge = x + w / 2;
    const rightEdge = rightX - rightW / 2;
    const bw = rightEdge - leftEdge + 0.10;
    const bx = (leftEdge + rightEdge) / 2;
    b.box(bx, bridgeY, z, bw, 0.08, 0.48, WHITE);
    b.box(bx, bridgeY + 0.20, z, bw, 0.32, 0.42, "#579FB9", [0, 0, 0], "gloss");
    b.box(bx, bridgeY + 0.39, z, bw, 0.07, 0.48, WHITE);
    for (const side of [-1, 1]) {
      b.box(bx, bridgeY + 0.20, z + side * 0.22, 0.035, 0.34, 0.035, CHAR);
    }
  }

  if (level >= 7 && level < 10) {
    // Recessed sky-garden band on the main tower.
    const gy = base + floorBottom(level >= 8 ? 5 : 4);
    b.box(x, gy, front + 0.17, w - 0.20, 0.07, 0.34, WHITE);
    planter(b, x, gy + 0.035, front + 0.20, w - 0.36, 0.18);
  }

  if (level === 10) {
    // Tall architectural crown and rooftop helipad.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.box(x + sx * (w / 2 - 0.03), top + 0.20, z + sz * (d / 2 - 0.03), 0.10, 0.48, 0.10, WHITE);
      }
    }
    b.box(x, top + 0.20, z, w - 0.20, 0.40, d - 0.20, "#326F91", [0, 0, 0], "gloss");
    helipad(b, x, top + 0.40, z);
    sign(b, x, top - 0.25, front + 0.16, 1.35, 0.34);
    sign(b, x, base + 0.91, front + 0.14, 1.20, 0.28);

    // Champagne-colored structural fins distinguish the final headquarters.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.box(
          x + sx * (w / 2 + 0.015),
          base + heightOf(floors) / 2,
          z + sz * (d / 2 + 0.015),
          0.10, heightOf(floors), 0.10,
          "#C9AA72", [0, 0, 0], "gloss",
        );
      }
    }
    for (const f of [3, 5, 7]) {
      const gy = base + floorBottom(f);
      b.box(x, gy, front + 0.17, w - 0.16, 0.07, 0.34, WHITE);
      planter(b, x, gy + 0.035, front + 0.20, w - 0.32, 0.18);
    }
    const upperBridge = base + floorBottom(6);
    const bridgeLeft = x + w / 2;
    const bridgeRight = rightX - rightW / 2;
    b.box((bridgeLeft + bridgeRight) / 2, upperBridge + 0.18, z, bridgeRight - bridgeLeft + 0.10, 0.36, 0.44, "#438EAE", [0, 0, 0], "gloss");
    b.box((bridgeLeft + bridgeRight) / 2, upperBridge + 0.38, z, bridgeRight - bridgeLeft + 0.14, 0.06, 0.50, "#C9AA72");
    b.cyl(rightX + 0.28, base + heightOf(rightFloors) + 0.65, rightZ - 0.35, 0.018, 0.035, 1.10, SILVER, 8);
    b.ball(rightX + 0.28, base + heightOf(rightFloors) + 1.22, rightZ - 0.35, 0.045, C.red, [1, 1, 1], "gloss");
  } else if (level >= 4) {
    // Corporate sign above the entrance canopy.
    sign(b, x, base + 0.91, front + 0.14, Math.min(1.05, w - 0.35), 0.25);
  }

  // Front plaza and landscaping.
  if (level >= 2 && level <= 4) {
    const px = 1.05;
    b.box(px, base + 0.012, 0.91, 0.95, 0.025, 0.85, "#777F83");
    for (const dx of [-0.44, 0, 0.44]) {
      b.box(px + dx, base + 0.029, 0.91, 0.022, 0.012, 0.76, WHITE);
    }
    car(b, px - 0.22, base + 0.025, 0.91, "#F1F1EB");
    if (level >= 3) car(b, px + 0.22, base + 0.025, 0.91, "#344F70");
    planter(b, -1.10, base, 1.02, 0.72, 0.30, level >= 3);
  }

  if (level >= 5) {
    for (const side of [-1, 1]) {
      const px = side * 1.16;
      b.box(px, base + 0.018, 1.02, 0.82, 0.035, 0.62, "#83AD60");
      pine(b, px + side * 0.12, base + 0.035, 1.00, level >= 8 ? 0.95 : 0.78);
      planter(b, px - side * 0.20, base + 0.035, 1.25, 0.36, 0.18);
    }
    // Monument sign in the front plaza.
    const mx = level <= 6 ? 0.48 : 0.43;
    b.box(mx, base + 0.20, 1.20, 0.72, 0.40, 0.13, CHAR);
    sign(b, mx, base + 0.23, 1.28, 0.64, 0.18);
  }

  if (level >= 8) {
    // Linear reflecting pool beside the entrance path.
    b.box(0.44, base + 0.055, 0.78, 0.62, 0.11, 0.38, WHITE);
    b.box(0.44, base + 0.116, 0.78, 0.52, 0.018, 0.28, "#55B8CF", [0, 0, 0], "gloss");
    for (let i = 0; i < 3; i++) {
      b.cyl(0.28 + i * 0.16, base + 0.20, 0.78, 0.018, 0.035, 0.17, "#BDEAF0", 8, [0, 0, 0], "gloss");
    }
  }

  if (level >= 3) {
    for (const bx of [-1.52, -0.05, 1.52]) bollard(b, bx, base, 1.34);
  }

  if (level >= 6) {
    // Company flags at the sides of the front plaza.
    const flagPositions = [[-1.60, 0.65], [1.35, 0.65]];
    for (let i = 0; i < flagPositions.length; i++) {
      const [fx, fz] = flagPositions[i];
      b.cyl(fx, base + 0.55, fz, 0.018, 0.025, 1.10, SILVER, 8);
      const color = i === 1 ? C.red : C.navy;
      b.box(fx + 0.12, base + 0.96, fz, 0.23, 0.15, 0.018, color);
    }
  }
  const group = finishModel(b, `YK-office-lv${level}`);
  cache.set(level, group);
  return group;
}
