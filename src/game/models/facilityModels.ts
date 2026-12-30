import { Group, LatheGeometry, Matrix4, OctahedronGeometry, TorusGeometry, Vector2 } from "three";
import type { BuildingId } from "@/src/lib/balance";
import {
  Builder, C, CHAR, GLASS, GRANITE, SILVER, WHITE, WOOD,
  car, finishModel, hvac, pergola, pine, planter, solar, type V,
} from "./buildingKit";

export type FacilityId = Exclude<BuildingId, "office">;

const Y = 0.22;
const YELLOW = "#F2BE45";
const GOLD = "#E8B640";
const BLUE = "#2868B5";
const NAVY = "#173B68";

export function facilityMaxLevel(id: BuildingId) {
  return id === "exchange" ? 1 : id === "diamondPlant" ? 5 : id === "parking" ? 8 : 10;
}

export function facilityLevel(id: BuildingId, level: number) {
  return Math.max(1, Math.min(facilityMaxLevel(id), Math.floor(Number.isFinite(level) ? level : 1)));
}

const LABELS: Record<FacilityId, string> = {
  hangar: "브랜드 격납고",
  workshop: "YK 정비동",
  warehouse: "흙 창고",
  gravelWarehouse: "골재 창고",
  steelWarehouse: "철근 창고",
  goldPlant: "골드 생산소",
  diamondPlant: "다이아 생산소",
  exchange: "YK 교환소",
  cafe: "YK갤러리 Cafe",
  parking: "주차장",
  dirtWarehouse2: "흙 창고 2",
  dirtWarehouse3: "흙 창고 3",
  gravelWarehouse2: "골재 창고 2",
  gravelWarehouse3: "골재 창고 3",
  steelWarehouse2: "철근 창고 2",
  steelWarehouse3: "철근 창고 3",
  yanmarYard: "얀마 일터",
  hammYard: "햄 일터",
  manitouYard: "마니또 일터",
  johndeereYard: "존디어 일터",
  wirtgenYard: "빌트겐 일터",
  voegleYard: "보겔 일터",
  gehlYard: "겔 일터",
  kleemannYard: "클래만 일터",
};

const ACCENTS: Record<FacilityId, string> = {
  hangar: "#2868B5",
  workshop: "#E99A32",
  warehouse: "#C95B40",
  gravelWarehouse: "#4D8B78",
  steelWarehouse: "#365F86",
  goldPlant: "#D6A735",
  diamondPlant: "#3D9FC2",
  exchange: "#D97745",
  cafe: "#A8754C",
  parking: "#4A5560",
  dirtWarehouse2: "#C95B40",
  dirtWarehouse3: "#C95B40",
  gravelWarehouse2: "#4D8B78",
  gravelWarehouse3: "#4D8B78",
  steelWarehouse2: "#365F86",
  steelWarehouse3: "#365F86",
  yanmarYard: "#C95B40",
  hammYard: "#4D8B78",
  manitouYard: "#365F86",
  johndeereYard: "#3E7A3A",
  wirtgenYard: "#C47A2A",
  voegleYard: "#C9A227",
  gehlYard: "#C45A32",
  kleemannYard: "#6B7280",
};

const DESCRIPTIONS: Record<FacilityId, string[]> = {
  hangar: [
    "장비 한 대를 보관하는 작은 격납고입니다.",
    "격납고가 넓어지고 보관하는 장비가 늘어납니다.",
    "여러 대의 장비를 수용하는 격납고와 유리 전시관이 있습니다.",
    "대형 이중 격납고와 옥상 태양광 시설을 갖췄습니다.",
    "대형 격납고와 브랜드 전시관, 관제탑을 갖춘 종합 장비 센터입니다.",
  ],
  workshop: [
    "정비 공간 하나가 있는 작은 정비소입니다.",
    "정비 공간이 늘어나고 옥상에 설비가 추가됩니다.",
    "여러 정비 베이와 외부 크레인이 있는 정비 센터입니다.",
    "2층 정비동과 태양광 시설을 갖춘 정비 센터입니다.",
    "대형 크레인과 다층 정비동을 갖춘 종합 정비 센터입니다.",
  ],
  warehouse: [
    "작은 창고와 흙 보관함이 있습니다.",
    "창고와 흙 보관 공간이 넓어집니다.",
    "컨베이어와 여러 보관함이 있는 흙 저장 시설입니다.",
    "대형 창고와 자동화 이송 설비를 갖췄습니다.",
    "대형 물류 창고와 저장탑, 이송 설비를 갖춘 흙 저장 센터입니다.",
  ],
  gravelWarehouse: [
    "작은 창고와 골재 보관함이 있습니다.",
    "골재 보관 공간이 넓어지고 사일로가 생깁니다.",
    "여러 사일로와 컨베이어가 있는 골재 저장 시설입니다.",
    "높은 저장 사일로와 대형 창고를 갖췄습니다.",
    "대형 사일로 단지와 이송 설비를 갖춘 골재 저장 센터입니다.",
  ],
  steelWarehouse: [
    "작은 창고와 철근 적치대가 있습니다.",
    "철근 적치 공간과 창고가 넓어집니다.",
    "갠트리 크레인과 철근 적치장이 있는 창고입니다.",
    "대형 크레인과 다층 철근 보관 시설을 갖췄습니다.",
    "대형 갠트리 크레인과 자동화 창고를 갖춘 철근 물류 센터입니다.",
  ],
  goldPlant: [
    "작은 정제 설비와 작업실이 있습니다.",
    "정제 탱크가 추가되고 작업 공간이 넓어집니다.",
    "여러 정제 탱크와 연결 배관을 갖춘 생산소입니다.",
    "높은 정제탑과 대형 생산 시설을 갖췄습니다.",
    "고층 정제탑과 유리 관리동을 갖춘 대형 골드 정제 센터입니다.",
  ],
  diamondPlant: [
    "작은 채굴 작업실과 다이아몬드 보관함이 있습니다.",
    "다이아몬드 가공 설비와 보관 공간이 늘어납니다.",
    "유리 가공실과 다이아몬드 전시 공간이 있는 생산소입니다.",
    "대형 유리 가공동과 채굴 설비를 갖췄습니다.",
    "높은 결정형 유리탑과 대형 가공동을 갖춘 다이아몬드 센터입니다.",
  ],
  exchange: ["유리 로비와 교환 창구, 물류 보관 공간이 있는 현대식 교환소입니다."],
  cafe: [
    "작은 테라스가 있는 단층 카페입니다.",
    "카페가 넓어지고 야외 좌석이 늘어납니다.",
    "2층 테라스와 정원이 있는 카페입니다.",
    "3층 카페와 옥상 정원을 갖췄습니다.",
    "4층 유리 갤러리와 옥상 정원, 넓은 테라스를 갖춘 YK갤러리 Cafe입니다.",
  ],
  parking: [
    "시작 장비 한 대가 서는 작은 주차 칸입니다.",
    "주차 칸이 늘어 중장비를 더 들일 수 있습니다.",
    "여러 대의 중장비가 서는 넓은 주차장입니다.",
    "대형 주차 구역과 관제 부스를 갖췄습니다.",
    "여덟 칸을 모두 갖춘 기지 주차 센터입니다.",
  ],
  dirtWarehouse2: [
    "흙을 나눠 담는 두 번째 창고입니다.",
    "보관함이 늘고 반출 공간이 넓어집니다.",
    "컨베이어와 보관함이 있는 흙 창고입니다.",
    "대형 흙 창고와 이송 설비를 갖췄습니다.",
    "흙 저장 센터로 커진 두 번째 창고입니다.",
  ],
  dirtWarehouse3: [
    "후반 현장을 위한 세 번째 흙 창고입니다.",
    "보관 공간이 넓어집니다.",
    "여러 보관함이 있는 흙 창고입니다.",
    "대형 흙 창고를 갖췄습니다.",
    "흙 저장 센터로 커진 세 번째 창고입니다.",
  ],
  gravelWarehouse2: [
    "골재를 나눠 담는 두 번째 창고입니다.",
    "사일로가 생기고 보관이 늘어납니다.",
    "여러 사일로가 있는 골재 창고입니다.",
    "높은 사일로와 대형 창고를 갖췄습니다.",
    "골재 저장 센터로 커진 두 번째 창고입니다.",
  ],
  gravelWarehouse3: [
    "후반 현장을 위한 세 번째 골재 창고입니다.",
    "보관 공간이 넓어집니다.",
    "여러 사일로가 있는 골재 창고입니다.",
    "대형 사일로를 갖췄습니다.",
    "골재 저장 센터로 커진 세 번째 창고입니다.",
  ],
  steelWarehouse2: [
    "철근을 나눠 두는 두 번째 창고입니다.",
    "적치 공간이 넓어집니다.",
    "갠트리와 적치장이 있는 철근 창고입니다.",
    "대형 크레인을 갖췄습니다.",
    "철근 물류 센터로 커진 두 번째 창고입니다.",
  ],
  steelWarehouse3: [
    "후반 현장을 위한 세 번째 철근 창고입니다.",
    "적치 공간이 넓어집니다.",
    "갠트리와 적치장이 있는 철근 창고입니다.",
    "대형 크레인을 갖췄습니다.",
    "철근 물류 센터로 커진 세 번째 창고입니다.",
  ],
  yanmarYard: ["얀마가 흙을 파는 작업 자리입니다.", "굴착 자리가 넓어집니다.", "흙 반출 동선이 생깁니다.", "굴착 작업대가 커집니다.", "얀마 굴착 현장입니다."],
  hammYard: ["햄이 골재를 다지는 작업 자리입니다.", "다짐 면이 넓어집니다.", "골재 더미가 늘어납니다.", "다짐 작업대가 커집니다.", "햄 다짐 현장입니다."],
  manitouYard: ["마니또가 철근을 다루는 작업 자리입니다.", "적재 자리가 넓어집니다.", "철근 거치대가 늘어납니다.", "적재 작업대가 커집니다.", "마니또 적재 현장입니다."],
  johndeereYard: ["존디어가 부지를 고르는 작업 자리입니다.", "정지 면이 넓어집니다.", "정지 장비가 늘어납니다.", "부지 정리대가 커집니다.", "존디어 정지 현장입니다."],
  wirtgenYard: ["빌트겐이 노면을 걷는 작업 자리입니다.", "절삭 면이 넓어집니다.", "절삭 잔재 칸이 생깁니다.", "절삭 작업대가 커집니다.", "빌트겐 절삭 현장입니다."],
  voegleYard: ["보겔이 포장을 까는 작업 자리입니다.", "포설 면이 넓어집니다.", "아스팔트 칸이 생깁니다.", "포설 작업대가 커집니다.", "보겔 포설 현장입니다."],
  gehlYard: ["겔이 잔해를 옮기는 작업 자리입니다.", "운반 자리가 넓어집니다.", "잔해 더미가 늘어납니다.", "운반 작업대가 커집니다.", "겔 운반 현장입니다."],
  kleemannYard: ["클래만이 암석을 부수는 작업 자리입니다.", "파쇄 자리가 넓어집니다.", "골재 배출 칸이 생깁니다.", "파쇄 작업대가 커집니다.", "클래만 파쇄 현장입니다."],
};

function stageOf(id: FacilityId, level: number) {
  const max = facilityMaxLevel(id);
  if (max === 1) return 2;
  if (level >= max) return 4;
  const t = (level - 1) / (max - 1);
  if (t >= 0.66) return 3;
  if (t >= 0.33) return 2;
  if (t > 0) return 1;
  return 0;
}

export function facilityInfo(id: FacilityId, input: number) {
  const level = facilityLevel(id, input);
  const stage = stageOf(id, level);
  const name = LABELS[id];
  const prefix = ["소형 ", "", "", "대형 ", ""][stage];
  const title = id === "exchange" ? name
    : stage === 4 ? `${name} · 최대 레벨`
    : `${prefix}${name}`;
  return { level, title, detail: DESCRIPTIONS[id][stage] };
}

function sign(b: Builder, label: string, x: number, y: number, z: number, w: number, tilt = 0) {
  const h = w / 4;
  const prev = b.matrix;
  const local = new Matrix4().makeRotationX(tilt);
  local.setPosition(x, y, z);
  b.matrix = prev.clone().multiply(local);
  b.box(0, 0, 0, w + 0.07, h + 0.06, 0.08, CHAR);
  b.signs.push({ matrix: b.matrix.clone().multiply(new Matrix4().makeTranslation(0, 0, 0.043)), w, h, label });
  b.matrix = prev;
}

function roofSign(b: Builder, id: FacilityId, x: number, y: number, z: number, w: number) {
  for (const s of [-1, 1]) b.box(x + s * w * 0.32, y + 0.10, z - 0.02, 0.045, 0.20, 0.045, CHAR);
  sign(b, LABELS[id], x, y + 0.18 + w / 8, z, w, -0.32);
}

function windows(b: Builder, x: number, y: number, z: number, w: number, h: number, warm = false) {
  const n = Math.max(1, Math.round(w / 0.30));
  b.box(x, y, z, w + 0.05, h + 0.05, 0.035, CHAR);
  for (let i = 0; i < n; i++) {
    const pw = w / n;
    b.box(x - w / 2 + (i + 0.5) * pw, y, z + 0.022, pw - 0.025, h, 0.018,
      warm ? (i % 2 ? "#E6C995" : "#F0D9AC") : GLASS[i % GLASS.length], [0, 0, 0], "gloss");
  }
}

function hall(
  b: Builder, x: number, z: number, w: number, d: number, h: number,
  accent: string, opts: { y?: number; wall?: string; floors?: number; roof?: boolean } = {},
) {
  const y = opts.y ?? Y;
  const wall = opts.wall ?? "#EEF0EA";
  b.box(x, y + h / 2, z, w, h, d, wall);
  b.box(x, y + 0.07, z, w + 0.025, 0.14, d + 0.025, CHAR);
  const floors = opts.floors ?? 1;
  const fh = h / floors;

  const faces: [V, number, number][] = [
    [[x, y, z + d / 2], 0, w],
    [[x + w / 2, y, z], Math.PI / 2, d],
    [[x, y, z - d / 2], Math.PI, w],
    [[x - w / 2, y, z], -Math.PI / 2, d],
  ];
  faces.forEach(([pos, ry, span], fi) => {
    b.at(pos, ry, () => {
      for (let f = 0; f < floors; f++) {
        const cy = f * fh + fh * 0.62;
        windows(b, 0, cy, 0.018, span - 0.28, Math.min(0.30, fh * 0.32));
        if (f > 0) b.box(0, f * fh, 0.035, span + 0.04, 0.055, 0.09, WHITE);
      }
      for (const s of [-1, 1]) {
        b.box(s * (span / 2 - 0.045), h / 2, 0.045, 0.09, h, 0.10, WHITE);
      }
      if (fi !== 0) {
        const n = Math.max(2, Math.floor(span / 0.42));
        for (let i = 1; i < n; i++) {
          b.box(-span / 2 + i * span / n, h * 0.25, 0.018, 0.025, h * 0.34, 0.025, "#C5CCCA");
        }
      }
      b.box(0, h - 0.07, 0.035, span + 0.04, 0.10, 0.08, accent);
    });
  });

  if (opts.roof !== false) {
    b.box(x, y + h + 0.035, z, w + 0.14, 0.09, d + 0.14, WHITE);
    b.box(x, y + h + 0.088, z, w - 0.04, 0.02, d - 0.04, "#AEB7B8");
    for (const s of [-1, 1]) {
      b.box(x, y + h + 0.12, z + s * d / 2, w + 0.12, 0.12, 0.055, WHITE);
      b.box(x + s * w / 2, y + h + 0.12, z, 0.055, 0.12, d + 0.12, WHITE);
    }
  }
  return y + h + 0.10;
}

function shutter(b: Builder, x: number, z: number, w: number, h: number, accent: string, open = false) {
  b.box(x, Y + h / 2, z, w + 0.12, h + 0.10, 0.09, CHAR);
  b.box(x, Y + h / 2 - 0.015, z + 0.052, w, h - 0.03, 0.025, open ? "#263440" : "#AAB4B8");
  if (open) {
    b.box(x, Y + h - 0.13, z + 0.07, w, 0.20, 0.025, "#B8C1C3");
    for (let i = 0; i < 2; i++) b.box(x, Y + h - 0.08 - i * 0.09, z + 0.086, w, 0.015, 0.012, CHAR);
    b.box(x, Y + 0.035, z + 0.07, w, 0.035, 0.03, "#59636A");
  } else {
    const n = Math.max(3, Math.floor(h / 0.12));
    for (let i = 1; i < n; i++) b.box(x, Y + i * h / n, z + 0.069, w, 0.015, 0.012, "#7D898E");
    b.box(x, Y + h * 0.62, z + 0.075, w - 0.12, 0.10, 0.015, "#527F94", [0, 0, 0], "gloss");
  }
  b.box(x, Y + h + 0.07, z + 0.13, w + 0.20, 0.07, 0.32, accent);
  for (const s of [-1, 1]) {
    b.box(x + s * (w / 2 + 0.07), Y + 0.13, z + 0.12, 0.065, 0.26, 0.065, YELLOW);
    b.box(x + s * (w / 2 + 0.07), Y + 0.14, z + 0.12, 0.069, 0.055, 0.069, CHAR);
  }
}

function door(b: Builder, x: number, z: number, w = 0.36, y = Y) {
  b.box(x, y + 0.29, z, w + 0.08, 0.58, 0.06, CHAR);
  for (const s of [-1, 1]) {
    b.box(x + s * w / 4, y + 0.28, z + 0.036, w / 2 - 0.025, 0.52, 0.018, "#6FA8B8", [0, 0, 0], "gloss");
  }
  b.box(x, y + 0.63, z + 0.15, w + 0.24, 0.055, 0.34, WHITE);
}

function crate(b: Builder, x: number, y: number, z: number, s = 0.25, color = WOOD) {
  b.box(x, y + s / 2, z, s, s, s, color);
  for (const side of [-1, 1]) {
    b.box(x + side * s * 0.40, y + s / 2, z + s / 2 + 0.006, s * 0.10, s, 0.018, "#E0B987");
    b.box(x + s / 2 + 0.006, y + s / 2, z + side * s * 0.40, 0.018, s, s * 0.10, "#E0B987");
  }
  b.box(x, y + s + 0.005, z, s * 0.16, 0.012, s, "#E0B987");
}

function barrel(b: Builder, x: number, y: number, z: number, color: string) {
  b.cyl(x, y + 0.14, z, 0.10, 0.10, 0.28, color, 12);
  for (const h of [0.05, 0.23]) b.cyl(x, y + h, z, 0.108, 0.108, 0.025, CHAR, 12);
  b.cyl(x, y + 0.285, z, 0.075, 0.075, 0.012, SILVER, 10);
}

function pallet(b: Builder, x: number, y: number, z: number, w = 0.48, d = 0.38) {
  for (const s of [-1, 1]) b.box(x + s * w * 0.35, y + 0.025, z, 0.07, 0.05, d, "#795638");
  for (let i = 0; i < 4; i++) b.box(x, y + 0.06, z - d / 2 + (i + 0.5) * d / 4, w, 0.03, d / 4 - 0.015, WOOD);
}

function excavator(b: Builder, x: number, y: number, z: number, s = 1, color = YELLOW, ry = 0) {
  b.at([x, y, z], ry, () => {
    const p = (a: number) => a * s;
    for (const side of [-1, 1]) {
      b.box(p(side * 0.16), p(0.07), 0, p(0.12), p(0.14), p(0.48), CHAR);
      for (const dz of [-0.15, 0, 0.15]) {
        b.cyl(p(side * 0.225), p(0.07), p(dz), p(0.045), p(0.045), p(0.015), GRANITE, 8, [0, 0, Math.PI / 2]);
      }
    }
    b.box(0, p(0.20), p(-0.04), p(0.36), p(0.15), p(0.38), color);
    b.box(p(-0.07), p(0.37), p(-0.06), p(0.20), p(0.25), p(0.24), color);
    b.box(p(-0.07), p(0.38), p(0.065), p(0.15), p(0.16), p(0.015), "#365D73", [0, 0, 0], "gloss");
    b.box(p(-0.174), p(0.38), p(-0.06), p(0.015), p(0.16), p(0.17), "#365D73", [0, 0, 0], "gloss");
    b.beam([p(0.11), p(0.25), p(0.08)], [p(0.11), p(0.52), p(0.30)], p(0.075), color);
    b.beam([p(0.11), p(0.52), p(0.30)], [p(0.11), p(0.25), p(0.43)], p(0.06), color);
    b.box(p(0.11), p(0.20), p(0.43), p(0.17), p(0.12), p(0.13), CHAR);
  });
}

function forklift(b: Builder, x: number, z: number, color = YELLOW, ry = 0) {
  b.at([x, Y, z], ry, () => {
    b.box(0, 0.15, 0, 0.28, 0.20, 0.38, color);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.cyl(sx * 0.15, 0.08, sz * 0.12, 0.075, 0.075, 0.05, CHAR, 10, [0, 0, Math.PI / 2]);
        b.box(sx * 0.11, 0.36, sz * 0.11, 0.03, 0.30, 0.03, CHAR);
      }
      b.box(sx * 0.09, 0.28, 0.23, 0.035, 0.52, 0.035, CHAR);
      b.box(sx * 0.08, 0.05, 0.34, 0.04, 0.025, 0.23, SILVER);
    }
    b.box(0, 0.52, 0, 0.29, 0.04, 0.29, color);
  });
}

function pile(b: Builder, x: number, y: number, z: number, w: number, d: number, kind: "dirt" | "gravel", h = 0.35) {
  const colors = kind === "dirt" ? ["#8D5A38", "#A66D45", "#795033", "#B47B4D"] : ["#858B8B", "#A3A6A0", "#6F777A", "#B5B5AA"];
  b.box(x, y + 0.025, z, w, 0.05, d, "#777F80");
  const mound = new LatheGeometry([
    new Vector2(0, 0), new Vector2(1, 0), new Vector2(0.82, 0.22),
    new Vector2(0.55, 0.52), new Vector2(0.28, 0.82), new Vector2(0, 1),
  ], 12);
  b.add(mound, colors[0], [x, y + 0.05, z], [0, 0, 0], [w * 0.43, h, d * 0.43]);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const r = 0.18 + (i % 3) * 0.10;
    b.add(new OctahedronGeometry(0.07 + (i % 2) * 0.025, 0), colors[i % colors.length],
      [x + Math.cos(a) * w * r, y + 0.08 + h * (0.55 - r), z + Math.sin(a) * d * r], [0, a, 0], [1.2, 0.7, 1]);
  }
  for (const s of [-1, 1]) b.box(x + s * w / 2, y + 0.14, z, 0.055, 0.28, d, "#D5D8D2");
  b.box(x, y + 0.14, z - d / 2, w, 0.28, 0.055, "#D5D8D2");
}

function steel(b: Builder, x: number, y: number, z: number, w = 0.65, d = 0.42, layers = 2) {
  pallet(b, x, y, z, w, d);
  for (let l = 0; l < layers; l++) {
    for (let i = 0; i < 4; i++) {
      b.cyl(x, y + 0.11 + l * 0.075, z - d * 0.34 + i * d * 0.225, 0.035, 0.035, w + 0.08, l % 2 ? "#9AA8B0" : "#687985", 8, [0, 0, Math.PI / 2], "gloss");
    }
  }
  for (const s of [-1, 1]) b.box(x + s * w * 0.28, y + 0.10 + layers * 0.035, z, 0.035, 0.04, d, "#C76B43");
}

function conveyor(b: Builder, a: V, end: V, w = 0.24) {
  const dx = end[0] - a[0], dy = end[1] - a[1], dz = end[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  b.beam(a, end, w, CHAR, 0.08);
  const horizontal = Math.hypot(dx, dz) || 1;
  const px = -dz / horizontal, pz = dx / horizontal;
  for (const s of [-1, 1]) {
    b.beam(
      [a[0] + px * s * w / 2, a[1] + 0.06, a[2] + pz * s * w / 2],
      [end[0] + px * s * w / 2, end[1] + 0.06, end[2] + pz * s * w / 2],
      0.045, YELLOW,
    );
  }
  const n = Math.max(3, Math.floor(len / 0.18));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const cx = a[0] + dx * t, cy = a[1] + dy * t + 0.05, cz = a[2] + dz * t;
    b.beam([cx - px * w * 0.43, cy, cz - pz * w * 0.43], [cx + px * w * 0.43, cy, cz + pz * w * 0.43], 0.025, SILVER);
  }
  for (const t of [0.45, 0.9]) {
    const x = a[0] + dx * t, y = a[1] + dy * t, z = a[2] + dz * t;
    if (y > Y + 0.15) b.beam([x, Y, z], [x, y, z], 0.055, CHAR);
  }
}

function silo(b: Builder, x: number, z: number, r: number, h: number, accent: string) {
  const legs = 0.22;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box(x + sx * r * 0.55, Y + legs / 2 + 0.08, z + sz * r * 0.55, 0.055, legs + 0.16, 0.055, CHAR);
  }
  b.cyl(x, Y + legs + 0.10, z, r, r * 0.30, 0.28, SILVER, 16);
  b.cyl(x, Y + legs + 0.24 + h / 2, z, r, r, h, "#E5E8E4", 16, [0, 0, 0], "gloss");
  b.cyl(x, Y + legs + 0.24 + h + 0.09, z, r * 0.28, r + 0.025, 0.18, accent, 16);
  for (const t of [0.08, 0.5, 0.92]) {
    b.cyl(x, Y + legs + 0.24 + h * t, z, r + 0.018, r + 0.018, 0.055, accent, 16);
  }
  b.box(x, Y + legs + 0.24 + h / 2, z + r + 0.025, 0.10, h, 0.025, CHAR);
  const n = Math.floor(h / 0.16);
  for (let i = 0; i <= n; i++) {
    b.box(x, Y + legs + 0.24 + i * h / Math.max(1, n), z + r + 0.045, 0.15, 0.018, 0.025, SILVER);
  }
  return Y + legs + 0.42 + h;
}

function crane(b: Builder, x: number, z: number, w: number, h: number, color = YELLOW) {
  for (const s of [-1, 1]) {
    const px = x + s * w / 2;
    for (const dz of [-0.25, 0.25]) {
      b.box(px, Y + 0.04, z + dz, 0.14, 0.08, 0.20, CHAR);
      b.beam([px, Y + 0.08, z + dz], [px, Y + h, z], 0.065, color);
    }
    b.box(px, Y + h * 0.45, z, 0.06, 0.06, 0.32, color);
  }
  b.box(x, Y + h, z, w + 0.18, 0.13, 0.16, color);
  b.box(x + w * 0.12, Y + h - 0.12, z, 0.22, 0.12, 0.22, CHAR);
  b.beam([x + w * 0.12, Y + h - 0.16, z], [x + w * 0.12, Y + h * 0.52, z], 0.018, CHAR);
  b.box(x + w * 0.12, Y + h * 0.49, z, 0.12, 0.10, 0.08, C.red);
}

function archedRoof(b: Builder, x: number, y: number, z: number, w: number, d: number, rise: number, color: string, accent: string) {
  const n = 12;
  const point = (i: number, zz: number): V => {
    const a = Math.PI * i / n;
    return [x - Math.cos(a) * w / 2, y + Math.sin(a) * rise, zz];
  };
  for (let i = 0; i < n; i++) {
    const a = point(i, z - d / 2), c = point(i + 1, z - d / 2);
    const e = point(i + 1, z + d / 2), f = point(i, z + d / 2);
    const mid = Math.PI * (i + 0.5) / n;
    b.quad(a, c, e, f, i % 3 === 1 ? accent : color, [-Math.cos(mid), Math.sin(mid), 0]);
    for (const s of [-1, 1]) {
      const zz = z + s * (d / 2 - 0.015);
      b.tri([x, y, zz], point(i, zz), point(i + 1, zz), "#DDE3E2", [0, 0, s]);
    }
  }
  for (const zz of [z - d / 2, z, z + d / 2]) {
    for (let i = 0; i < n; i++) {
      const a = point(i, zz), c = point(i + 1, zz);
      b.beam([a[0], a[1] + 0.015, a[2]], [c[0], c[1] + 0.015, c[2]], 0.055, WHITE);
    }
  }
}

function glassTower(b: Builder, x: number, z: number, w: number, d: number, floors: number, accent: string) {
  const fh = 0.48;
  const h = floors * fh;
  b.box(x, Y + h / 2, z, w, h, d, "#DCE3E3");
  const faces: [V, number, number][] = [
    [[x, Y, z + d / 2], 0, w],
    [[x + w / 2, Y, z], Math.PI / 2, d],
    [[x, Y, z - d / 2], Math.PI, w],
    [[x - w / 2, Y, z], -Math.PI / 2, d],
  ];
  for (const [pos, ry, span] of faces) {
    b.at(pos, ry, () => {
      for (let f = 0; f < floors; f++) {
        windows(b, 0, f * fh + fh * 0.5, 0.015, span - 0.14, fh - 0.12, f === 0);
        b.box(0, (f + 1) * fh, 0.035, span + 0.06, 0.055, 0.09, WHITE);
      }
      for (const s of [-1, 1]) b.box(s * (span / 2 - 0.025), h / 2, 0.05, 0.065, h, 0.09, accent);
    });
  }
  b.box(x, Y + h + 0.04, z, w + 0.14, 0.09, d + 0.14, WHITE);
  return Y + h + 0.085;
}

function railing(b: Builder, x: number, y: number, z: number, w: number, d: number) {
  for (const s of [-1, 1]) {
    b.box(x, y + 0.22, z + s * d / 2, w, 0.025, 0.025, SILVER);
    b.box(x + s * w / 2, y + 0.22, z, 0.025, 0.025, d, SILVER);
    for (const t of [-1, 0, 1]) {
      b.box(x + t * w / 2, y + 0.11, z + s * d / 2, 0.025, 0.22, 0.025, CHAR);
    }
    b.box(x + s * w / 2, y + 0.11, z, 0.025, 0.22, 0.025, CHAR);
  }
}

function umbrella(b: Builder, x: number, y: number, z: number, color: string, s = 1) {
  b.cyl(x, y + 0.22 * s, z, 0.16 * s, 0.16 * s, 0.035, WHITE, 12);
  b.cyl(x, y + 0.11 * s, z, 0.025, 0.025, 0.22 * s, CHAR, 8);
  b.cyl(x, y + 0.40 * s, z, 0.018, 0.018, 0.80 * s, CHAR, 8);
  b.cyl(x, y + 0.78 * s, z, 0.025, 0.34 * s, 0.16 * s, color, 8);
  for (const side of [-1, 1]) {
    b.box(x + side * 0.23 * s, y + 0.13 * s, z, 0.12 * s, 0.035, 0.13 * s, WOOD);
    b.box(x + side * 0.23 * s, y + 0.06 * s, z, 0.035, 0.12 * s, 0.035, CHAR);
  }
}

function crystal(b: Builder, x: number, y: number, z: number, r: number, h: number, color = "#65CBE5") {
  b.cyl(x, y + h * 0.32, z, r * 0.85, r, h * 0.64, color, 6, [0, 0.3, 0], "gloss");
  b.cyl(x, y + h * 0.82, z, 0, r * 0.85, h * 0.36, "#A6E8F2", 6, [0, 0.3, 0], "gloss");
}

function goldStack(b: Builder, x: number, y: number, z: number, layers = 2) {
  pallet(b, x, y, z, 0.48, 0.36);
  for (let l = 0; l < layers; l++) {
    const n = Math.max(1, 3 - l);
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      b.box(x + (i - (n - 1) / 2) * 0.15, y + 0.11 + l * 0.075, z + (j - 0.5) * 0.17,
        0.13, 0.07, 0.15, (i + j) % 2 ? "#F5CC55" : "#E5B435", [0, 0, 0], "gloss");
    }
  }
}

function hangar(b: Builder, t: number, stage: number) {
  const accent = ACCENTS.hangar;
  const split = stage >= 2;
  const w = split ? 1.95 + t * 0.20 : 1.55 + t * 1.5;
  const d = 1.25 + t * 0.55;
  const h = 0.85 + t * 0.65;
  const x = split ? -0.43 : -0.12;
  const z = -0.32;
  const rise = 0.35 + t * 0.25;
  hall(b, x, z, w, d, h, accent, { roof: false });
  archedRoof(b, x, Y + h, z, w + 0.12, d + 0.14, rise, "#3E78B5", "#32699F");
  const front = z + d / 2;
  const bays = stage >= 1 ? 2 : 1;
  for (let i = 0; i < bays; i++) {
    const bw = (w - 0.30) / bays - 0.10;
    const bx = x - w / 2 + 0.15 + (i + 0.5) * (w - 0.30) / bays;
    shutter(b, bx, front + 0.035, bw, h - 0.12, accent, true);
    b.box(bx, Y + 0.012, (front + 1.30) / 2, bw, 0.018, 1.30 - front, "#777F83");
    for (const s of [-1, 1]) {
      b.box(bx + s * bw / 2, Y + 0.025, 1.02, 0.025, 0.012, 0.48, YELLOW);
    }
    excavator(b, bx, Y, 0.91, 0.72, i % 2 ? "#E87545" : YELLOW);
  }
  sign(b, LABELS.hangar, x, Y + h + rise * 0.38, front + 0.10, Math.min(1.25, w - 0.25));

  if (split) {
    const rx = 1.08;
    const floors = stage === 2 ? 1 : stage === 3 ? 2 : 3;
    const top = glassTower(b, rx, -0.35, 0.78, 1.40, floors, accent);
    if (stage === 4) {
      b.box(rx, top + 0.20, -0.35, 0.76, 0.40, 0.90, "#397F9F", [0, 0, 0], "gloss");
      b.box(rx, top + 0.44, -0.35, 0.84, 0.09, 0.98, WHITE);
      b.cyl(rx, top + 0.78, -0.35, 0.018, 0.035, 0.60, SILVER, 8);
      b.ball(rx, top + 1.10, -0.35, 0.045, C.red);
    } else {
      hvac(b, rx, top, -0.45, 0.8);
    }
    door(b, rx, 0.37, 0.36);
    planter(b, rx, Y, 1.08, 0.65, 0.28, true);
  } else {
    crate(b, 1.20, Y, 0.25, 0.28);
    if (stage === 1) forklift(b, 1.15, 0.95);
  }
  if (stage >= 3) {
    // Flat solar deck mounted along the crown of the curved roof.
    b.box(x, Y + h + rise + 0.015, z - 0.12, 1.35, 0.06, 0.68, CHAR);
    solar(b, x, Y + h + rise + 0.045, z - 0.12, 4, 2);
  }
}

function workshop(b: Builder, level: number, t: number, stage: number) {
  const accent = ACCENTS.workshop;
  const w = 1.55 + t * 1.35;
  const d = 1.20 + t * 0.50;
  const x = stage >= 2 ? -0.10 : -0.40 + t * 0.3;
  const z = -0.35;
  const h = 0.90 + t * 0.35;
  hall(b, x, z, w, d, h, accent, { roof: false });
  const teeth = stage >= 2 ? 3 : 2;
  const tw = w / teeth;
  for (let i = 0; i < teeth; i++) {
    const l = x - w / 2 + i * tw, r = l + tw;
    const y = Y + h, top = y + 0.34;
    const back = z - d / 2 - 0.06, front = z + d / 2 + 0.06;
    b.quad([l, y, back], [r, top, back], [r, top, front], [l, y, front], "#DDE2DF");
    b.quad([r, y, back], [r, top, back], [r, top, front], [r, y, front], "#397F9F", [1, 0, 0]);
    for (const s of [-1, 1]) {
      const zz = z + s * d / 2;
      b.tri([l, y, zz], [r, y, zz], [r, top, zz], WHITE, [0, 0, s]);
    }
    b.beam([r, top, back], [r, top, front], 0.055, accent);
    const slope = Math.atan2(0.34, tw);
    if (stage >= 1) {
      for (let j = 0; j < 2; j++) {
        b.box(l + tw * 0.50, y + 0.21, z + (j - 0.5) * d * 0.45,
          tw * 0.60, 0.025, d * 0.34, "#234F78", [0, 0, slope], "gloss");
      }
    }
  }
  const front = z + d / 2;
  const bays = stage === 0 ? 1 : stage === 1 ? 2 : 3;
  for (let i = 0; i < bays; i++) {
    const bw = (w - 0.22) / bays - 0.12;
    const bx = x - w / 2 + 0.11 + (i + 0.5) * (w - 0.22) / bays;
    shutter(b, bx, front + 0.035, bw, 0.70, accent, true);
    if (i < 1 + Math.min(2, stage)) {
      car(b, bx, Y, Math.min(1.02, front + 0.43), i === 1 ? "#F1F1EB" : i === 2 ? "#C95B40" : "#344F70");
    }
  }
  roofSign(b, "workshop", x, Y + h, front + 0.08, Math.min(1.20, w * 0.65));

  if (stage >= 3) {
    // Upper service floor at the rear, leaving the front sawtooth roof visible.
    const upperH = stage === 4 ? 1.05 : 0.55;
    const top = hall(b, x - 0.35, z - 0.38, w * 0.62, 0.72, upperH, accent,
      { y: Y + h + 0.05, floors: stage === 4 ? 2 : 1 });
    solar(b, x - 0.35, top, z - 0.38, 3, 1);
  }
  if (stage < 2) {
    barrel(b, 1.05, Y, -0.55, BLUE);
    barrel(b, 1.28, Y, -0.35, C.red);
    crate(b, 1.10, Y, 0.35, 0.28);
    for (let i = 0; i < 2 + level % 2; i++) {
      b.cyl(1.10, Y + 0.05 + i * 0.09, 0.95, 0.14, 0.14, 0.08, CHAR, 12);
    }
  } else {
    // Side service crane.
    const cx = 1.35;
    b.box(cx, Y + 0.08, -0.95, 0.30, 0.16, 0.30, CHAR);
    const ch = 1.65 + t * 0.85;
    b.box(cx, Y + ch / 2, -0.95, 0.12, ch, 0.12, YELLOW);
    b.beam([cx, Y + ch, -0.95], [cx - 1.05, Y + ch, -0.95], 0.10, YELLOW);
    b.beam([cx, Y + ch + 0.30, -0.95], [cx - 0.75, Y + ch, -0.95], 0.035, CHAR);
    b.beam([cx, Y + ch, -0.95], [cx, Y + ch + 0.30, -0.95], 0.06, YELLOW);
    b.beam([cx - 0.85, Y + ch, -0.95], [cx - 0.85, Y + ch - 0.55, -0.95], 0.018, CHAR);
    b.box(cx - 0.85, Y + ch - 0.60, -0.95, 0.12, 0.10, 0.10, C.red);
  }
}

function warehouseKind(id: FacilityId): "warehouse" | "gravelWarehouse" | "steelWarehouse" {
  if (id === "gravelWarehouse" || id === "gravelWarehouse2" || id === "gravelWarehouse3") return "gravelWarehouse";
  if (id === "steelWarehouse" || id === "steelWarehouse2" || id === "steelWarehouse3") return "steelWarehouse";
  return "warehouse";
}

function warehouse(b: Builder, id: FacilityId, t: number, stage: number) {
  const kind = warehouseKind(id);
  const accent = ACCENTS[kind];
  const w = 1.40 + t * 0.85;
  const d = 1.05 + t * 0.40;
  const x = stage >= 2 ? -0.43 + (1 - t) * 0.1 : -0.35;
  const z = -0.55;
  const floors = stage >= 3 ? 2 : 1;
  const h = stage >= 3 ? 1.35 + t * 0.55 : 0.85 + t * 0.65;
  const top = hall(b, x, z, w, d, h, accent, { floors, wall: "#F0EFE7" });
  const front = z + d / 2;
  const doors = stage >= 2 ? 2 : 1;
  for (let i = 0; i < doors; i++) {
    const dx = x + (i - (doors - 1) / 2) * w * 0.46;
    shutter(b, dx, front + 0.035, Math.min(0.68, w * 0.36), 0.68, accent);
  }
  if (stage === 4) {
    sign(b, LABELS[id], x + w * 0.20, Y + h - 0.20, front + 0.12, 1.15);
  } else {
    roofSign(b, id, x, top, front - 0.08, Math.min(1.15, w - 0.20));
  }
  if (stage === 4) {
    solar(b, x + w * 0.20, top, z - 0.18, 3, 2);
  } else if (stage >= 1) {
    solar(b, x - 0.12, top, z - 0.18, stage >= 3 ? 4 : 2, 2);
  } else {
    hvac(b, x + 0.25, top, z - 0.10, 0.75);
  }
  if (stage >= 2) hvac(b, x + w / 2 - 0.25, top, z - 0.35, 0.65);

  const yardZ = 0.78;
  if (kind === "steelWarehouse") {
    const racks = stage === 0 ? 1 : stage === 1 ? 2 : 3;
    for (let i = 0; i < racks; i++) {
      const px = racks === 1 ? -0.35 : -1.05 + i * (2.0 / (racks - 1));
      steel(b, px, Y, yardZ, 0.62, 0.48, 1 + Math.min(3, stage));
    }
    if (stage >= 2) {
      crane(b, -0.05, yardZ, 2.75, 1.05 + t * 0.65);
    }
  } else {
    const pileKind = kind === "warehouse" ? "dirt" : "gravel";
    const bins = stage === 0 ? 1 : stage === 1 ? 2 : 3;
    for (let i = 0; i < bins; i++) {
      const px = bins === 1 ? -0.35 : -1.02 + i * (1.95 / (bins - 1));
      pile(b, px, Y, yardZ, bins === 1 ? 0.85 : 0.82, 0.72, pileKind, 0.25 + t * 0.22);
    }
  }

  if (stage >= 1) {
    const rx = 1.10;
    if (kind === "steelWarehouse") {
      // Covered steel storage beside the main warehouse.
      const rackH = 0.65 + t * 0.85;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.box(rx + sx * 0.32, Y + rackH / 2, -0.55 + sz * 0.48, 0.055, rackH, 0.055, accent);
      }
      const shelves = stage >= 3 ? 3 : 2;
      for (let i = 0; i < shelves; i++) {
        const sy = Y + i * rackH / shelves;
        b.box(rx, sy + 0.025, -0.55, 0.70, 0.05, 1.02, CHAR);
        steel(b, rx, sy + 0.05, -0.55, 0.58, 0.70, 1);
      }
      b.box(rx, Y + rackH + 0.04, -0.55, 0.82, 0.08, 1.12, WHITE);
    } else if (kind === "gravelWarehouse") {
      const count = stage >= 3 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const sz = count === 1 ? -0.55 : -0.88 + i * 0.70;
        silo(b, rx, sz, 0.30, 0.75 + t * 1.65, accent);
      }
      if (stage >= 2) conveyor(b, [0.95, Y + 0.20, 0.40], [1.10, Y + 1.0 + t * 1.4, -0.25], 0.22);
    } else {
      const count = stage >= 3 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const sz = -0.85 + i * 0.72;
        const hh = 0.65 + t * 1.25;
        b.box(rx, Y + hh / 2, sz, 0.65, hh, 0.60, "#D9C5A8");
        b.box(rx, Y + hh + 0.04, sz, 0.73, 0.08, 0.68, accent);
        for (let j = 0; j < 3; j++) {
          b.box(rx - 0.22 + j * 0.22, Y + hh / 2, sz + 0.31, 0.035, hh, 0.025, "#B69E80");
        }
      }
      if (stage >= 2) conveyor(b, [-0.05, Y + 0.18, 0.35], [1.10, Y + 0.75 + t * 1.25, -0.13], 0.22);
    }
  } else {
    crate(b, 0.95, Y, -0.45, 0.30);
    crate(b, 1.05, Y, 0.05, 0.23);
  }

  if (stage >= 2) forklift(b, 1.25, 0.15, YELLOW, -Math.PI / 2);
  if (stage === 4) {
    // Automated storage tower distinguishes the final warehouse.
    const tx = x - w * 0.25;
    const towerTop = hall(b, tx, z - 0.20, 0.85, 0.80, 0.85, accent, { y: top, floors: 2 });
    b.box(tx, towerTop + 0.08, z - 0.20, 0.98, 0.10, 0.93, accent);
    planter(b, x + w * 0.28, top, z + 0.25, 0.55, 0.22);
  }
}

function goldPlant(b: Builder, t: number, stage: number) {
  const accent = ACCENTS.goldPlant;
  const w = 1.35 + t * 0.55;
  const x = -0.65 + t * 0.10;
  const z = -0.40;
  const floors = stage >= 3 ? 3 : stage >= 2 ? 2 : 1;
  const h = floors === 1 ? 0.85 + t * 0.3 : floors * 0.55;
  const top = hall(b, x, z, w, 1.35, h, accent, { floors, wall: "#F3EBDD" });
  door(b, x, z + 0.70, 0.42);
  roofSign(b, "goldPlant", x, top, z + 0.55, Math.min(1.15, w - 0.15));
  if (stage >= 1) solar(b, x, top, z - 0.22, 3, 1);
  else hvac(b, x, top, z - 0.20, 0.8);

  const tanks = stage === 0 ? 1 : stage === 1 ? 2 : stage === 2 ? 3 : 4;
  const positions = [[0.85, -0.75], [0.85, 0.00], [0.30, -0.95], [1.25, -0.30]];
  // Arrange tanks in a clear grid to the right of the main building.
  const grid = [[0.65, -0.85], [1.23, -0.85], [0.65, -0.15], [1.23, -0.15]];
  void positions;
  for (let i = 0; i < tanks; i++) {
    const [tx, tz] = grid[i];
    const r = 0.25;
    const th = 0.65 + t * 0.85 + (i % 2) * 0.12;
    b.cyl(tx, Y + 0.05, tz, r + 0.04, r + 0.04, 0.10, CHAR, 16);
    b.cyl(tx, Y + 0.10 + th / 2, tz, r, r, th, "#E8E6DC", 16, [0, 0, 0], "gloss");
    b.ball(tx, Y + 0.10 + th, tz, r, GOLD, [1, 0.38, 1], "gloss");
    for (const f of [0.2, 0.75]) b.cyl(tx, Y + 0.10 + th * f, tz, r + 0.015, r + 0.015, 0.045, GOLD, 16);
  }
  b.beam([x + w / 2, Y + 0.45, -0.85], [tanks > 1 ? 1.23 : 0.65, Y + 0.45, -0.85], 0.09, GOLD);
  if (tanks > 2) {
    b.beam([0.65, Y + 0.45, -0.85], [0.65, Y + 0.45, -0.15], 0.08, SILVER);
    b.beam([1.23, Y + 0.45, -0.85], [1.23, Y + 0.45, -0.15], 0.08, SILVER);
  }

  goldStack(b, -0.85, Y, 0.90, 1 + Math.min(2, stage));
  if (stage >= 1) goldStack(b, -0.20, Y, 0.95, 1 + Math.min(2, stage - 1));
  if (stage >= 2) {
    // Refining column with service platforms.
    const cx = 0.95, cz = 0.65;
    const ch = 1.30 + t * 1.65;
    b.cyl(cx, Y + ch / 2, cz, 0.20, 0.25, ch, "#D9DEDA", 16, [0, 0, 0], "gloss");
    b.cyl(cx, Y + ch + 0.12, cz, 0.06, 0.20, 0.24, GOLD, 16);
    for (let i = 1; i <= 3; i++) {
      b.cyl(cx, Y + ch * i / 4, cz, 0.34, 0.34, 0.055, CHAR, 16);
      b.add(new TorusGeometry(0.33, 0.018, 4, 20), GOLD, [cx, Y + ch * i / 4 + 0.12, cz], [Math.PI / 2, 0, 0]);
    }
    b.beam([cx, Y + ch * 0.65, cz], [cx, Y + ch * 0.65, -0.15], 0.08, GOLD);
  } else {
    barrel(b, 0.85, Y, 0.85, GOLD);
  }
  if (stage === 4) {
    const upper = glassTowerAt(b, x, z - 0.12, top);
    b.cyl(x, upper + 0.08, z - 0.12, 0.30, 0.34, 0.16, CHAR, 16);
    b.add(new OctahedronGeometry(0.30, 0), GOLD, [x, upper + 0.48, z - 0.12], [0, 0, 0], [1, 1.25, 1], "gloss");
  }
}

function glassTowerAt(b: Builder, x: number, z: number, y: number) {
  return hall(b, x, z, 1.15, 0.95, 0.65, GOLD, { y, floors: 1 });
}

function diamondPlant(b: Builder, t: number, stage: number) {
  const accent = ACCENTS.diamondPlant;
  const w = 1.40 + t * 1.25;
  const x = stage >= 2 ? -0.20 : -0.40;
  const z = -0.38;
  const d = 1.30 + t * 0.25;
  const floors = stage >= 2 ? 2 : 1;
  const h = floors === 1 ? 0.85 : 1.25;
  const top = hall(b, x, z, w, d, h, accent, { floors });
  const front = z + d / 2;
  door(b, x, front + 0.025, 0.44);

  // Faceted glass roof.
  const rw = w * 0.42, rd = d * 0.40;
  const apex: V = [x, top + 0.45 + t * 0.20, z];
  const corners: V[] = [
    [x - rw, top, z - rd], [x + rw, top, z - rd],
    [x + rw, top, z + rd], [x - rw, top, z + rd],
  ];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], c = corners[(i + 1) % 4];
    b.tri(a, c, apex, i % 2 ? "#4C9BB8" : "#78C4D8");
    b.beam(a, apex, 0.045, WHITE);
  }
  sign(b, LABELS.diamondPlant, x, Y + h - 0.02, front + 0.12, Math.min(1.20, w - 0.20));

  const clusters = stage === 0 ? 1 : stage === 1 ? 2 : 3;
  for (let i = 0; i < clusters; i++) {
    const cx = clusters === 1 ? 0.95 : -1.05 + i * (2.10 / (clusters - 1));
    const cz = 0.95;
    b.cyl(cx, Y + 0.06, cz, 0.34, 0.37, 0.12, CHAR, 6);
    b.cyl(cx, Y + 0.13, cz, 0.30, 0.32, 0.04, WHITE, 6);
    crystal(b, cx, Y + 0.15, cz, 0.13, 0.42 + t * 0.25);
    crystal(b, cx - 0.15, Y + 0.15, cz + 0.06, 0.08, 0.25, "#438EAE");
    crystal(b, cx + 0.14, Y + 0.15, cz + 0.03, 0.09, 0.30, "#83D5E8");
  }
  if (stage === 0) crate(b, 1.05, Y, -0.45, 0.30);

  if (stage >= 2) {
    // Extraction derrick on the right.
    const cx = 1.20, cz = -0.55;
    const ch = 1.65 + t * 0.85;
    const base = 0.28;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.beam([cx + sx * base, Y, cz + sz * base], [cx + sx * 0.10, Y + ch, cz + sz * 0.10], 0.055, NAVY);
    }
    for (let j = 1; j <= 3; j++) {
      const f = j / 3;
      const r = base + (0.10 - base) * f;
      b.box(cx, Y + ch * f, cz, r * 2 + 0.08, 0.05, r * 2 + 0.08, SILVER);
    }
  }
  if (stage === 4) {
    const tx = x - 0.15;
    const th = 1.65;
    b.cyl(tx, top + th / 2, z, 0.48, 0.58, th, "#438EAE", 6, [0, 0, 0], "gloss");
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      // CylinderGeometry vertices: x = r*sin(theta), z = r*cos(theta).
      b.beam(
        [tx + Math.sin(a) * 0.58, top, z + Math.cos(a) * 0.58],
        [tx + Math.sin(a) * 0.48, top + th, z + Math.cos(a) * 0.48],
        0.045, WHITE,
      );
    }
    b.cyl(tx, top + th + 0.04, z, 0.54, 0.54, 0.08, WHITE, 6);
    crystal(b, tx, top + th + 0.08, z, 0.40, 0.95);
  }
}

function exchange(b: Builder) {
  const accent = ACCENTS.exchange;
  const x = -0.30, z = -0.35;
  const top = glassTower(b, x, z, 2.05, 1.40, 2, accent);
  door(b, x, z + 0.73, 0.52);
  b.box(x, top + 0.025, z, 1.85, 0.04, 1.20, "#A9B4B1");
  solar(b, x - 0.35, top + 0.05, z - 0.20, 3, 2);
  hvac(b, x + 0.55, top + 0.05, z - 0.20, 0.8);
  roofSign(b, "exchange", x, top + 0.05, z + 0.62, 1.20);

  // Side loading area.
  b.box(1.15, Y + 0.10, -0.35, 0.70, 0.20, 1.35, "#C5CAC5");
  for (let i = 0; i < 3; i++) {
    crate(b, 1.15, Y + 0.20, -0.80 + i * 0.43, 0.32, [WOOD, "#4D8B78", BLUE][i]);
  }
  b.box(1.15, Y + 1.05, -0.35, 0.82, 0.07, 1.50, accent);
  for (const z2 of [-1.02, 0.32]) b.box(1.50, Y + 0.52, z2, 0.055, 1.04, 0.055, CHAR);

  // Front exchange kiosks.
  for (const s of [-1, 1]) {
    const kx = x + s * 0.78;
    b.box(kx, Y + 0.30, 0.85, 0.34, 0.60, 0.25, WHITE);
    b.box(kx, Y + 0.40, 0.985, 0.25, 0.25, 0.025, CHAR);
    b.box(kx, Y + 0.41, 1.002, 0.19, 0.17, 0.012, s < 0 ? "#E8B640" : "#4C9BB8", [0, 0, 0], "gloss");
  }
  planter(b, 1.15, Y, 0.95, 0.60, 0.30, true);
  car(b, -1.30, Y, 0.65, "#F1F1EB");
}

function cafe(b: Builder, t: number, stage: number) {
  const floors = stage === 0 || stage === 1 ? 1 : stage === 2 ? 2 : stage === 3 ? 3 : 4;
  const w = 1.45 + t * 1.05;
  const d = 1.10 + t * 0.35;
  const x = -0.20 + t * 0.10;
  const z = -0.43;
  const fh = 0.66;

  for (let f = 0; f < floors; f++) {
    const y = Y + f * fh;
    const fw = f === 0 ? w : w - 0.18 * Math.min(f, 2);
    const fd = f === 0 ? d : d - 0.12;
    const fx = x - (w - fw) / 2;
    b.box(fx, y + fh / 2, z, fw, fh, fd, "#F4EBDD");
    const faces: [V, number, number][] = [
      [[fx, y, z + fd / 2], 0, fw],
      [[fx + fw / 2, y, z], Math.PI / 2, fd],
      [[fx, y, z - fd / 2], Math.PI, fw],
      [[fx - fw / 2, y, z], -Math.PI / 2, fd],
    ];
    for (const [pos, ry, span] of faces) {
      b.at(pos, ry, () => {
        windows(b, 0, fh * 0.48, 0.018, span - 0.30, fh * 0.66, true);
        for (const s of [-1, 1]) {
          for (let j = 0; j < 3; j++) {
            b.box(s * (span / 2 - 0.04 - j * 0.045), fh / 2, 0.055, 0.03, fh, 0.07, WOOD);
          }
        }
      });
    }
    b.box(fx, y + fh + 0.025, z, fw + 0.16, 0.07, fd + 0.16, WHITE);
    if (f > 0) {
      const terraceX = fx + fw / 2 + (w - fw) / 2;
      const terraceW = w - fw;
      if (terraceW > 0.1 && f <= 2) {
        b.box(terraceX, y + 0.01, z, terraceW, 0.04, d, WOOD);
      }
      b.box(fx, y + 0.01, z + d / 2 + 0.02, fw, 0.04, 0.20, WOOD);
      b.box(fx, y + 0.23, z + d / 2 + 0.12, fw, 0.025, 0.025, CHAR);
      for (let j = 0; j <= 4; j++) {
        b.box(fx - fw / 2 + j * fw / 4, y + 0.12, z + d / 2 + 0.12, 0.025, 0.24, 0.025, CHAR);
      }
      planter(b, fx - fw * 0.25, y + 0.02, z + d / 2 + 0.01, Math.min(0.55, fw * 0.35), 0.13);
    }
  }

  const front = z + d / 2;
  door(b, x + w * 0.18, front + 0.035, 0.36);
  // Striped awning over the ground-floor windows.
  const aw = w * 0.60;
  const ax = x - w * 0.16;
  for (let i = 0; i < 6; i++) {
    b.box(ax - aw / 2 + (i + 0.5) * aw / 6, Y + 0.57, front + 0.18,
      aw / 6, 0.035, 0.36, i % 2 ? "#FFF4DC" : "#3F7565", [0.16, 0, 0]);
  }
  if (floors === 1) {
    roofSign(b, "cafe", x, Y + fh + 0.06, front - 0.02, Math.min(1.15, w - 0.25));
  } else {
    sign(b, LABELS.cafe, x, Y + fh + 0.43, front + 0.02, Math.min(1.15, w - 0.40));
  }

  const top = Y + floors * fh + 0.06;
  const topW = floors === 1 ? w : w - 0.18 * Math.min(floors - 1, 2);
  const topX = x - (w - topW) / 2;
  const topD = floors === 1 ? d : d - 0.12;
  if (stage === 0) {
    hvac(b, topX + 0.30, top, z - 0.15, 0.65);
  } else {
    b.box(topX, top + 0.015, z, topW - 0.12, 0.03, topD - 0.12, "#B99168");
    railing(b, topX, top + 0.03, z, topW - 0.08, topD - 0.08);
    pergola(b, topX - topW * 0.18, top + 0.03, z - 0.08, topW * 0.48, topD * 0.62);
    planter(b, topX + topW * 0.28, top + 0.03, z - 0.12, 0.38, 0.55, stage >= 2);
    if (stage >= 3) umbrella(b, topX + topW * 0.27, top + 0.03, z + 0.38, "#FFF4DC", 0.65);
  }

  // Ground terrace.
  b.box(0, Y + 0.015, 0.88, 2.95, 0.03, 0.82, "#C9A47D");
  const tables = stage === 0 ? 1 : stage === 1 ? 2 : 3;
  for (let i = 0; i < tables; i++) {
    const tx = tables === 1 ? -0.65 : -1.02 + i * (2.04 / (tables - 1));
    umbrella(b, tx, Y + 0.03, 0.91, i % 2 ? "#E8DDC5" : "#3F7565", 0.85);
  }
  if (stage >= 1) {
    planter(b, 1.30, Y, -0.65, 0.35, 0.90, true);
  }
  if (stage >= 3) {
    b.box(-1.40, Y + 0.08, -0.55, 0.25, 0.16, 1.20, WHITE);
    for (let i = 0; i < 4; i++) b.leaf(-1.40, Y + 0.23, -1.00 + i * 0.30, 0.13, "#5C9D4E");
  }
}

function workplace(b: Builder, id: FacilityId, stage: number) {
  const accent = ACCENTS[id];
  b.box(0, Y + 0.02, 0.15, 2.55, 0.04, 1.85, stage >= 2 ? "#4A453C" : "#6A5A48");
  b.box(0, Y + 0.55, -1.05, 2.7, 1.05, 0.12, "#EFEDE4");
  b.box(0, Y + 1.12, -1.05, 2.78, 0.12, 0.16, accent);
  sign(b, LABELS[id], 0, Y + 0.72, -0.96, 1.35);
  if (id === "yanmarYard") {
    pile(b, -0.7, Y, 0.55, 0.9, 0.7, "dirt", 0.35);
    b.box(0.85, Y + 0.22, 0.7, 0.7, 0.4, 0.55, "#8A6238");
  } else if (id === "hammYard") {
    pile(b, -0.65, Y, 0.5, 0.85, 0.65, "gravel", 0.4);
    b.box(0.9, Y + 0.08, 0.55, 1.1, 0.08, 0.7, "#5A5A52");
  } else if (id === "manitouYard") {
    steel(b, -0.55, Y, 0.55, 0.7, 0.5, 2);
    b.box(0.9, Y + 0.55, 0.4, 0.12, 1.1, 0.12, accent);
  } else if (id === "johndeereYard") {
    b.box(-0.4, Y + 0.06, 0.45, 1.8, 0.08, 0.9, "#7A6A48");
    barrel(b, 1.05, Y, 0.55, "#3E7A3A");
  } else if (id === "wirtgenYard") {
    b.box(0, Y + 0.05, 0.5, 2.1, 0.06, 0.55, "#3A3A38");
    crate(b, 1.05, Y, -0.2, 0.28);
  } else if (id === "voegleYard") {
    b.box(0, Y + 0.05, 0.55, 2.2, 0.07, 0.7, "#2F2F2C");
    b.box(0, Y + 0.09, 0.55, 2.0, 0.02, 0.5, "#C9A227");
  } else if (id === "gehlYard") {
    pile(b, -0.55, Y, 0.5, 0.7, 0.55, "dirt", 0.3);
    pile(b, 0.45, Y, 0.55, 0.65, 0.5, "gravel", 0.3);
  } else {
    pile(b, -0.5, Y, 0.5, 0.75, 0.6, "gravel", 0.45);
    b.box(0.85, Y + 0.35, 0.45, 0.7, 0.65, 0.55, "#6B7280");
  }
  if (stage >= 3) hvac(b, 1.15, Y + 1.18, -1.05, 0.4);
}

function parking(b: Builder, level: number, stage: number) {
  const slots = Math.max(1, Math.min(8, level));
  const cols = slots <= 2 ? slots : slots <= 4 ? 2 : 4;
  const rows = Math.ceil(slots / cols);
  const stallW = 0.62;
  const stallD = 0.92;
  const originX = -((cols - 1) * stallW) / 2;
  const originZ = -((rows - 1) * stallD) / 2 + 0.08;
  b.box(0, Y + 0.012, 0, 3.02, 0.02, 2.52, stage >= 2 ? "#3E454C" : "#4A5258");
  for (let i = 0; i < slots; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = originX + col * stallW;
    const z = originZ + row * stallD;
    b.box(x, Y + 0.024, z, stallW - 0.08, 0.008, stallD - 0.1, "#5A636C");
    b.box(x - stallW * 0.42, Y + 0.028, z, 0.03, 0.01, stallD - 0.16, WHITE);
    b.box(x + stallW * 0.42, Y + 0.028, z, 0.03, 0.01, stallD - 0.16, WHITE);
  }
  b.box(1.22, Y + 0.22, -1.02, 0.42, 0.44, 0.38, stage >= 3 ? "#D8DAD4" : "#C9C8B9");
  b.box(1.22, Y + 0.46, -1.02, 0.48, 0.06, 0.44, ACCENTS.parking);
  sign(b, LABELS.parking, 0, Y + 0.42, 1.18, 1.15);
  if (stage >= 1) car(b, originX, Y + 0.03, originZ, "#E8B640");
  if (stage >= 2) planter(b, -1.28, Y, -1.05, 0.28, 0.42, true);
  if (stage >= 3) hvac(b, 1.22, Y + 0.49, -1.02, 0.28);
}

const cache = new Map<string, Group>();

export function getFacilityModel(id: FacilityId, input: number): Group {
  const level = facilityLevel(id, input);
  const key = `${id}:${level}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const b = new Builder();
  const max = facilityMaxLevel(id);
  const t = max === 1 ? 0.5 : (level - 1) / (max - 1);
  const stage = stageOf(id, level);
  const accent = ACCENTS[id];

  b.box(0, 0.065, 0, 3.30, 0.13, 2.84, stage === 0 ? "#8D9188" : CHAR);
  b.box(0, 0.15, 0, 3.24, 0.12, 2.78, "#D8DAD4");
  b.box(0, 0.215, 0, 3.12, 0.025, 2.66, stage === 0 ? "#C9C8B9" : "#E1E1D8");
  for (let i = 0; i < 7; i++) {
    b.box(-1.35 + i * 0.45, 0.232, 1.29, 0.22, 0.008, 0.035, stage === 0 ? "#E5E3D8" : accent);
  }

  switch (id) {
    case "hangar": hangar(b, t, stage); break;
    case "workshop": workshop(b, level, t, stage); break;
    case "warehouse":
    case "gravelWarehouse":
    case "steelWarehouse":
    case "dirtWarehouse2":
    case "dirtWarehouse3":
    case "gravelWarehouse2":
    case "gravelWarehouse3":
    case "steelWarehouse2":
    case "steelWarehouse3": warehouse(b, id, t, stage); break;
    case "yanmarYard":
    case "hammYard":
    case "manitouYard":
    case "johndeereYard":
    case "wirtgenYard":
    case "voegleYard":
    case "gehlYard":
    case "kleemannYard": workplace(b, id, stage); break;
    case "goldPlant": goldPlant(b, t, stage); break;
    case "diamondPlant": diamondPlant(b, t, stage); break;
    case "exchange": exchange(b); break;
    case "cafe": cafe(b, t, stage); break;
    case "parking": parking(b, level, stage); break;
  }

  if (stage >= 2) {
    pine(b, -1.38, Y, -1.12, 0.65);
  }
  if (stage === 4) {
    for (const s of [-1, 1]) {
      b.box(s * 1.48, Y + 0.18, 1.22, 0.06, 0.36, 0.06, CHAR);
      b.box(s * 1.48, Y + 0.37, 1.22, 0.10, 0.05, 0.10, "#FFE8AE", [0, 0, 0], "gloss");
    }
  }

  const group = finishModel(b, `YK-${id}-lv${level}`);
  cache.set(key, group);
  return group;
}

export { hall, door, sign, shutter, crate, barrel, pallet, pile, steel, conveyor };
