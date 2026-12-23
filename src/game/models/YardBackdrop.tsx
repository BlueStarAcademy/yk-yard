"use client";

import { YardSprite, YARD_MAPS, YARD_TREE_KINDS, YARD_TREES, type YardTreeKind } from "../look/yardMaps";
import { YARD_RIM } from "./yardRimBounds";

const STRIP_ASPECT = 680 / 2560;
const TILE = 58;
const HEIGHT = 1.22;
const FLOOR_Y = -YARD_RIM.drop + 0.02;
/** Camera-right on the ground, so tiled billboards stay in one screen-horizontal band. */
const RIGHT_X = Math.SQRT1_2;
const RIGHT_Z = -Math.SQRT1_2;
const COPIES = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];

function HorizonStrip({
  src,
  origin,
  y,
}: {
  src: string;
  origin: [number, number];
  y: number;
}) {
  return (
    <group>
      {COPIES.map((i) => (
        <YardSprite
          key={`${src}-${i}`}
          src={src}
          position={[origin[0] + i * TILE * RIGHT_X, y, origin[1] + i * TILE * RIGHT_Z]}
          scale={TILE}
          aspect={STRIP_ASPECT * HEIGHT}
          anchor="bottom"
          cutout={false}
        />
      ))}
    </group>
  );
}

function FarTree({
  x,
  y,
  z,
  scale,
  kind,
  flip = false,
}: {
  x: number;
  y: number;
  z: number;
  scale: number;
  kind: YardTreeKind;
  flip?: boolean;
}) {
  const tree = YARD_TREES[kind];
  return (
    <YardSprite
      src={tree.src}
      position={[x, y, z]}
      scale={scale}
      aspect={tree.aspect}
      flip={flip}
      anchor="bottom"
    />
  );
}

function kindAt(index: number): YardTreeKind {
  return YARD_TREE_KINDS[index % YARD_TREE_KINDS.length];
}

const NORTH_TREES: [number, number, number, YardTreeKind][] = [];
const WEST_TREES: [number, number, number, YardTreeKind][] = [];
const SOUTH_TREES: [number, number, number, YardTreeKind][] = [];
const EAST_TREES: [number, number, number, YardTreeKind][] = [];

for (let i = 0; i < 18; i++) {
  const x = -46 + i * 5.4 + ((i * 3) % 3) * 0.4;
  NORTH_TREES.push([x, -38.2 - (i % 3) * 2.8, 2.35 + (i % 4) * 0.14, kindAt(i)]);
  NORTH_TREES.push([x + 2.2, -46.4 - (i % 2) * 2.2, 2.05 + (i % 3) * 0.12, kindAt(i + 3)]);
}
for (let i = 0; i < 16; i++) {
  const z = -34 + i * 4.6 + ((i * 5) % 3) * 0.35;
  WEST_TREES.push([-49.2 - (i % 3) * 2.6, z, 2.4 + (i % 4) * 0.12, kindAt(i + 1)]);
  WEST_TREES.push([-57.4 - (i % 2) * 2.2, z + 1.8, 2.1 + (i % 3) * 0.12, kindAt(i + 5)]);
}
for (let i = 0; i < 20; i++) {
  const x = -52 + i * 5.4;
  SOUTH_TREES.push([x, YARD_RIM.maxZ + 15 + (i % 3) * 3.4, 1.75 + (i % 3) * 0.1, kindAt(i + 2)]);
  SOUTH_TREES.push([x + 2.4, YARD_RIM.maxZ + 27 + (i % 2) * 3.1, 1.52 + (i % 4) * 0.08, kindAt(i + 4)]);
  SOUTH_TREES.push([x + 1.1, YARD_RIM.maxZ + 40 + (i % 3) * 2.6, 1.34 + (i % 3) * 0.08, kindAt(i + 6)]);
}
for (let i = 0; i < 20; i++) {
  const z = -36 + i * 4.6;
  EAST_TREES.push([YARD_RIM.maxX + 14 + (i % 3) * 3.6, z, 1.8 + (i % 3) * 0.1, kindAt(i + 7)]);
  EAST_TREES.push([YARD_RIM.maxX + 26 + (i % 2) * 3.2, z + 1.6, 1.55 + (i % 4) * 0.08, kindAt(i + 2)]);
  EAST_TREES.push([YARD_RIM.maxX + 38 + (i % 3) * 2.4, z + 0.8, 1.38 + (i % 3) * 0.08, kindAt(i + 8)]);
}

export function YardBackdrop() {
  return (
    <group>
      <HorizonStrip src={YARD_MAPS.backdropNorth} origin={[4, YARD_RIM.minZ - 18]} y={-0.55} />
      <HorizonStrip src={YARD_MAPS.backdropWest} origin={[YARD_RIM.minX - 16, -10]} y={-0.55} />
      {NORTH_TREES.map(([x, z, scale, kind], i) => (
        <FarTree key={`n-${i}`} x={x} y={0.02} z={z} scale={scale} kind={kind} flip={i % 2 === 0} />
      ))}
      {WEST_TREES.map(([x, z, scale, kind], i) => (
        <FarTree key={`w-${i}`} x={x} y={0.02} z={z} scale={scale} kind={kind} flip={i % 2 === 1} />
      ))}
      {SOUTH_TREES.map(([x, z, scale, kind], i) => (
        <FarTree key={`s-${i}`} x={x} y={FLOOR_Y} z={z} scale={scale} kind={kind} flip={i % 2 === 0} />
      ))}
      {EAST_TREES.map(([x, z, scale, kind], i) => (
        <FarTree key={`e-${i}`} x={x} y={FLOOR_Y} z={z} scale={scale} kind={kind} flip={i % 2 === 1} />
      ))}
    </group>
  );
}
