"use client";

import { useMemo } from "react";

import type { Group } from "three";
import {
  COMMISSION_DEPTH as D,
  COMMISSION_PARK,
  COMMISSION_PARK_HEIGHT as P,
  COMMISSION_WIDTH as W,
} from "@/src/lib/commissionOffice";
import { Builder, C, CHAR, SILVER, WHITE, WOOD, bollard, finishModel, hvac, planter, solar } from "./buildingKit";
import { barrel, conveyor, crate, door, hall, pile, shutter, sign, steel } from "./facilityModels";

const Y = 0.22;
const ACCENT = "#2E8B83";
let cached: Group | null = null;

function buildCommissionOffice() {
  const b = new Builder();

  // Office foundation and a low driving surface for the adjacent truck bay.
  b.box(-0.98, 0.065, 0, 2.09, 0.13, D, CHAR);
  b.box(-0.98, 0.15, 0, 2.04, 0.12, D - 0.05, "#D8DAD4");
  b.box(-0.98, 0.215, 0, 1.96, 0.025, D - 0.14, "#E1E1D8");
  b.box(1.04, 0.025, 0, 1.97, 0.05, D, CHAR);
  b.box(1.04, 0.045, 0, 1.91, 0.03, D - 0.05, "#8D9698");

  const x = -0.98;
  const z = -0.43;
  const w = 1.78;
  const d = 1.82;
  const h = 1.52;
  const top = hall(b, x, z, w, d, h, ACCENT, { floors: 2, wall: "#F3F0E5" });
  const front = z + d / 2;
  door(b, x - 0.43, front + 0.025, 0.43);

  // Reception counter and order notice board.
  b.box(x + 0.35, Y + 0.25, front + 0.13, 0.76, 0.50, 0.25, WHITE);
  b.box(x + 0.35, Y + 0.52, front + 0.15, 0.84, 0.06, 0.34, WOOD);
  for (let i = 0; i < 6; i++) {
    b.box(x + 0.35 - 0.40 + (i + 0.5) * 0.80 / 6, Y + 1.02, front + 0.20,
      0.80 / 6, 0.035, 0.40, i % 2 ? "#FFF4DC" : ACCENT, [0.14, 0, 0]);
  }
  b.box(x + 0.35, Y + 0.76, front + 0.075, 0.72, 0.36, 0.035, CHAR);
  b.box(x + 0.35, Y + 0.76, front + 0.096, 0.66, 0.30, 0.015, "#438EAE", [0, 0, 0], "gloss");

  for (const s of [-1, 1]) b.box(x + s * 0.52, top + 0.10, front - 0.04, 0.045, 0.20, 0.045, CHAR);
  sign(b, "의뢰소", x, top + 0.36, front - 0.02, 1.48, -0.32);
  solar(b, x - 0.30, top, z - 0.35, 3, 2);
  hvac(b, x + 0.48, top, z - 0.30, 0.75);

  // Side loading shutter facing the truck bay.
  b.at([x + w / 2 + 0.015, 0, z - 0.05], Math.PI / 2, () => {
    shutter(b, 0, 0, 0.92, 0.82, ACCENT, true);
  });

  planter(b, x + 0.38, Y, 1.22, 0.82, 0.30, false);
  // Freestanding order board in front of the office.
  b.box(x - 0.48, Y + 0.30, 1.15, 0.055, 0.60, 0.055, CHAR);
  b.box(x - 0.48, Y + 0.55, 1.15, 0.55, 0.42, 0.06, ACCENT);
  b.box(x - 0.48, Y + 0.55, 1.185, 0.47, 0.34, 0.015, "#F4EBD5");
  for (let i = 0; i < 3; i++) {
    b.box(x - 0.62 + i * 0.14, Y + 0.56 + (i % 2) * 0.04, 1.197, 0.10, 0.17, 0.01,
      [WHITE, C.gold, "#8ED8E8"][i]);
  }

  // Marked parking bay.
  const px = COMMISSION_PARK.x;
  for (const s of [-1, 1]) {
    b.box(px + s * 0.77, P + 0.006, 0.40, 0.055, 0.012, 2.05, C.gold);
  }
  b.box(px, P + 0.006, -0.62, 1.59, 0.012, 0.055, C.gold);
  b.box(px, P + 0.045, -0.72, 0.95, 0.09, 0.10, WHITE);
  for (let i = 0; i < 5; i++) {
    b.box(px - 0.60 + i * 0.30, P + 0.006, D / 2 - 0.10, 0.16, 0.012, 0.12, i % 2 ? CHAR : C.gold);
  }
  b.box(px, 0.015, D / 2 + 0.16, 1.65, 0.03, 0.32, "#A5AAA5");

  // Rear loading dock with stored materials.
  b.box(px, 0.12, -1.13, 1.82, 0.24, 0.76, "#C5CAC5");
  pile(b, px - 0.48, 0.24, -1.13, 0.65, 0.55, "dirt", 0.25);
  crate(b, px + 0.12, 0.24, -1.18, 0.32, WOOD);
  crate(b, px + 0.12, 0.56, -1.18, 0.23, "#4D8B78");
  barrel(b, px + 0.53, 0.24, -1.25, C.blue);
  steel(b, px + 0.60, 0.24, -0.94, 0.42, 0.22, 1);

  // Narrow rear canopy leaves the parked truck and its cargo visible.
  for (const sx of [-1, 1]) {
    b.box(px + sx * 0.86, 1.02, -1.43, 0.07, 2.04, 0.07, CHAR);
  }
  b.box(px, 2.05, -1.15, 1.94, 0.09, 0.76, ACCENT, [0.08, 0, 0]);
  b.box(px, 2.10, -1.15, 1.98, 0.035, 0.78, WHITE, [0.08, 0, 0]);
  b.box(px, 1.96, -0.77, 1.94, 0.12, 0.06, ACCENT);

  // Loading conveyor from the office side toward the truck bed.
  conveyor(b, [px - 0.91, 0.85, -1.05], [px - 0.30, 1.48, -0.82], 0.28);
  b.box(px - 0.30, 0.72, -0.86, 0.06, 1.40, 0.06, SILVER);

  bollard(b, -W / 2 + 0.13, Y, D / 2 - 0.13);
  bollard(b, W / 2 - 0.12, P, -0.60);

  return finishModel(b, "YK-commission-office");
}

function getCommissionOffice() {
  if (!cached) cached = buildCommissionOffice();
  return cached;
}

export function CommissionOffice() {
  const model = useMemo(() => getCommissionOffice(), []);
  return <primitive object={model} dispose={null} />;
}
