"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Matrix4, type Group } from "three";
import {
  WORKSTATIONS,
  WORKSTATION_DEPTH as D,
  WORKSTATION_WIDTH as W,
  type WorkstationKind,
} from "@/src/lib/workstations";
import { Builder, C, CHAR, GLASS, GRANITE, SILVER, WHITE, WOOD, finishModel } from "./buildingKit";

const FLOOR = 0.22;
const cache = new Map<string, Group>();

function buildStation(kind: WorkstationKind, attached: boolean) {
  const key = `${kind}:${attached}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const b = new Builder();
  const accent = WORKSTATIONS[kind].accent;
  const hw = W / 2;
  const hd = D / 2;

  b.box(0, 0.065, 0, W, 0.13, D, CHAR);
  b.box(0, 0.15, 0, W - 0.04, 0.12, D - 0.04, "#D8DAD4");
  b.box(0, 0.215, 0, W - 0.16, 0.025, D - 0.16, kind === "dirt" ? "#B9A183" : kind === "gravel" ? "#B8B9B1" : "#AEB6BA");

  // Open entrance and a shallow ramp toward the yard.
  b.box(0, 0.07, hd + 0.16, 1.65, 0.14, 0.36, "#C9CCC5");
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      b.box(side * (hw - 0.16), 0.235, -0.35 + i * 0.38, 0.10, 0.012, 0.20, i % 2 ? CHAR : C.gold);
    }
  }
  for (let i = 0; i < 6; i++) {
    b.box(-1.25 + i * 0.5, 0.235, hd - 0.12, 0.26, 0.012, 0.08, C.gold);
  }

  // Rear wall and a partial canopy keep the working machine visible.
  b.box(0, FLOOR + 0.65, -hd + 0.10, W - 0.08, 1.30, 0.12, "#F0EFE7");
  b.box(0, FLOOR + 0.12, -hd + 0.10, W - 0.06, 0.24, 0.15, CHAR);
  b.box(0, FLOOR + 1.12, -hd + 0.17, W - 0.12, 0.16, 0.025, accent);
  for (let i = 0; i < 11; i++) {
    b.box(-1.30 + i * 0.26, FLOOR + 0.60, -hd + 0.165, 0.025, 0.72, 0.02, "#D8DAD3");
  }

  for (const side of [-1, 1]) {
    const x = side * (hw - 0.09);
    b.box(x, FLOOR + 0.22, -0.10, 0.12, 0.44, D - 0.30, "#E4E5DE");
    b.box(x, FLOOR + 0.46, -0.10, 0.15, 0.06, D - 0.28, accent);
    for (const z of [-hd + 0.12, -0.55]) {
      b.box(x, FLOOR + 0.94, z, 0.11, 1.88, 0.11, accent);
      b.box(x, FLOOR + 0.08, z, 0.20, 0.16, 0.20, CHAR);
    }
    b.box(x, FLOOR + 0.20, hd - 0.12, 0.13, 0.40, 0.13, C.gold);
    b.box(x, FLOOR + 0.30, hd - 0.12, 0.14, 0.07, 0.14, CHAR);
  }

  b.box(0, 2.12, -0.98, W, 0.10, 0.94, accent, [0.08, 0, 0]);
  b.box(0, 2.18, -1.00, W - 0.08, 0.04, 0.88, WHITE, [0.08, 0, 0]);
  b.box(0, 2.02, -0.51, W, 0.32, 0.10, CHAR);
  const signMatrix = new Matrix4().makeTranslation(0, 2.02, -0.455);
  b.signs.push({ matrix: signMatrix, w: 1.24, h: 0.31, label: WORKSTATIONS[kind].name });

  if (attached) {
    // Connecting trim joins the workstation to the adjacent warehouse.
    b.box(-hw, 0.12, 0, 0.12, 0.24, D - 0.08, "#C9CCC5");
    b.box(-hw - 0.02, 1.25, -1.05, 0.20, 0.10, 0.55, accent);
  }

  if (kind === "dirt") {
    // Retaining bin for excavated soil.
    b.box(0, FLOOR + 0.04, -0.91, 2.25, 0.08, 0.76, "#806044");
    b.box(-1.12, FLOOR + 0.25, -0.91, 0.12, 0.50, 0.80, WOOD);
    b.box(1.12, FLOOR + 0.25, -0.91, 0.12, 0.50, 0.80, WOOD);
    b.box(0, FLOOR + 0.25, -1.28, 2.30, 0.50, 0.10, WOOD);
    for (const x of [-1.12, 1.12]) {
      b.box(x, FLOOR + 0.30, -0.52, 0.14, 0.60, 0.12, CHAR);
    }
    b.cyl(1.20, FLOOR + 0.20, 0.98, 0.13, 0.13, 0.40, C.blue, 12);
    b.cyl(1.20, FLOOR + 0.41, 0.98, 0.14, 0.14, 0.035, CHAR, 12);
  } else if (kind === "gravel") {
    // Divided aggregate bins and a screening hopper.
    for (const x of [-1.32, -0.05, 1.32]) {
      b.box(x, FLOOR + 0.28, -0.91, 0.10, 0.56, 0.80, "#D0D1C9");
    }
    b.box(0, FLOOR + 0.28, -1.29, 2.70, 0.56, 0.09, "#D0D1C9");
    b.box(1.12, FLOOR + 0.30, 0.88, 0.42, 0.60, 0.48, accent);
    b.cyl(1.12, FLOOR + 0.72, 0.88, 0.32, 0.17, 0.30, CHAR, 4, [0, Math.PI / 4, 0]);
    b.cyl(1.12, FLOOR + 0.88, 0.88, 0.33, 0.33, 0.05, C.gold, 4, [0, Math.PI / 4, 0]);
    for (let i = 0; i < 4; i++) {
      b.leaf(1.12 + (i % 2 ? 0.09 : -0.09), FLOOR + 0.91, 0.88 + (i < 2 ? -0.09 : 0.09), 0.10, GRANITE);
    }
  } else {
    // Steel storage racks and a small gantry.
    for (const x of [-1.20, 0, 1.20]) {
      b.box(x, FLOOR + 0.36, -0.92, 0.09, 0.72, 0.80, accent);
    }
    for (const z of [-1.18, -0.68]) {
      b.box(0, FLOOR + 0.10, z, 2.55, 0.16, 0.12, CHAR);
    }
    for (const x of [-1.36, 1.36]) {
      b.box(x, FLOOR + 0.85, -0.38, 0.10, 1.70, 0.10, C.gold);
    }
    b.box(0, FLOOR + 1.70, -0.38, 2.82, 0.13, 0.14, C.gold);
    b.box(0.65, FLOOR + 1.59, -0.38, 0.30, 0.16, 0.22, CHAR);
    b.beam([0.65, FLOOR + 1.53, -0.38], [0.65, FLOOR + 1.12, -0.38], 0.025, CHAR);
    b.box(0.65, FLOOR + 1.08, -0.38, 0.12, 0.10, 0.10, C.red);

    // Welding station at the front corner.
    b.box(1.16, FLOOR + 0.23, 0.98, 0.34, 0.46, 0.30, C.red);
    b.box(1.16, FLOOR + 0.34, 1.135, 0.22, 0.13, 0.015, GLASS[0]);
    b.cyl(-1.20, FLOOR + 0.30, 1.02, 0.10, 0.10, 0.60, C.blueDark, 12);
    b.ball(-1.20, FLOOR + 0.61, 1.02, 0.09, SILVER);
  }

  const model = finishModel(b, `YK-workstation-${kind}`);
  cache.set(key, model);
  return model;
}

function buildMaterial(kind: WorkstationKind) {
  const key = `${kind}:material`;
  const hit = cache.get(key);
  if (hit) return hit;
  const b = new Builder();

  if (kind === "steel") {
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 4 - row; i++) {
          const z = -1.15 + i * 0.14 + row * 0.07;
          b.cyl(side * 0.61, 0.23 + row * 0.12, z, 0.055, 0.055, 1.04,
            (i + row) % 2 ? "#AAB4BA" : "#7D8991", 8, [0, 0, Math.PI / 2], "gloss");
        }
      }
    }
  } else {
    const centers = kind === "gravel" ? [-0.68, 0.64] : [0];
    for (const cx of centers) {
      const width = kind === "gravel" ? 0.55 : 0.98;
      b.leaf(cx, 0.12, -0.91, 1, kind === "dirt" ? "#A96F3D" : "#8D9290", [width, 0.40, 0.34]);
      for (let i = 0; i < 12; i++) {
        const a = i * 2.399;
        const r = Math.sqrt((i + 0.5) / 12);
        const x = cx + Math.cos(a) * width * 0.85 * r;
        const z = -0.91 + Math.sin(a) * 0.27 * r;
        const y = 0.12 + 0.34 * (1 - r * r);
        const colors = kind === "dirt"
          ? ["#C1844C", "#8A542E", "#B77B45"]
          : ["#C4C5BE", "#777F83", "#A6AAA5", "#D0C9B8"];
        b.leaf(x, y, z, kind === "dirt" ? 0.10 : 0.14, colors[i % colors.length], [1.2, 0.8, 1]);
      }
    }
  }
  const model = finishModel(b, `YK-workstation-material-${kind}`);
  cache.set(key, model);
  return model;
}

export function Workstation({
  kind,
  fill,
  attached,
  workingRef,
}: {
  kind: WorkstationKind;
  fill: number;
  attached: boolean;
  workingRef?: MutableRefObject<boolean>;
}) {
  const station = useMemo(() => buildStation(kind, attached).clone(true), [kind, attached]);
  const material = useMemo(() => buildMaterial(kind).clone(true), [kind]);
  const particles = useRef<Group>(null);
  const amount = Math.max(0, Math.min(1, fill));

  useFrame(({ clock }) => {
    const group = particles.current;
    if (!group) return;
    const active = Boolean(workingRef?.current);
    group.visible = active;
    if (!active) return;
    const t = clock.elapsedTime;
    group.children.forEach((child, i) => {
      const p = (t * (kind === "steel" ? 1.8 : 1.1) + i / group.children.length) % 1;
      const a = i * 2.4;
      child.position.set(
        Math.cos(a) * (0.12 + p * 0.48),
        0.42 + Math.sin(p * Math.PI) * (kind === "steel" ? 0.55 : 0.28),
        -0.48 + Math.sin(a) * (0.08 + p * 0.30),
      );
      child.scale.setScalar(Math.max(0.01, 1 - p));
    });
  });

  return (
    <group>
      <primitive object={station} dispose={null} />
      <group position={[0, FLOOR, 0]} scale={[1, 0.55 + amount * 0.65, 1]}>
        <primitive object={material} dispose={null} />
      </group>
      <group ref={particles} visible={false}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} raycast={() => null}>
            <dodecahedronGeometry args={[kind === "steel" ? 0.035 : 0.055, 0]} />
            {kind === "steel" ? (
              <meshBasicMaterial color={i % 2 ? "#FFD45C" : "#FF9D36"} />
            ) : (
              <meshStandardMaterial color={kind === "dirt" ? "#C69A68" : "#C8C8BE"} roughness={1} />
            )}
          </mesh>
        ))}
      </group>
    </group>
  );
}
