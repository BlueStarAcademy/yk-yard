"use client";

import { useMemo } from "react";
import { useTexture } from "@react-three/drei";
import { ClampToEdgeWrapping, RepeatWrapping, SpriteMaterial, SRGBColorSpace, type Texture } from "three";

export const YARD_MAPS = {
  grass: "/images/yard/terrain-grass.webp",
  grassDark: "/images/yard/terrain-grass-dark.webp",
  dirt: "/images/yard/terrain-dirt.webp",
  dirtPacked: "/images/yard/terrain-dirt-packed.webp",
  concrete: "/images/yard/terrain-concrete.webp",
  pave: "/images/yard/terrain-pave.webp",
  gravel: "/images/yard/terrain-gravel.webp",
  road: "/images/yard/decal-road.webp",
  edge: "/images/yard/decal-yard-edge.webp",
  treeA: "/images/yard/props/tree-round.webp",
  treeB: "/images/yard/props/tree-tall.webp",
  treePine: "/images/yard/props/tree-pine.webp",
  treeOak: "/images/yard/props/tree-oak.webp",
  treeBirch: "/images/yard/props/tree-birch.webp",
  treeAutumn: "/images/yard/props/tree-autumn.webp",
  treeCypress: "/images/yard/props/tree-cypress.webp",
  treeBlossom: "/images/yard/props/tree-blossom.webp",
  treeWillow: "/images/yard/props/tree-willow.webp",
  bush: "/images/yard/props/bush.webp",
  rock: "/images/yard/props/rock.webp",
  flowerPink: "/images/yard/props/flower-pink.webp",
  flowerYellow: "/images/yard/props/flower-yellow.webp",
  flowerRose: "/images/yard/props/flower-rose.webp",
  cone: "/images/yard/props/cone.webp",
  barrier: "/images/yard/props/barrier.webp",
  drumBlue: "/images/yard/props/drum-blue.webp",
  drumRed: "/images/yard/props/drum-red.webp",
  drumYellow: "/images/yard/props/drum-yellow.webp",
  lampOn: "/images/yard/props/lamp-on.webp",
  lampOff: "/images/yard/props/lamp-off.webp",
  pallet: "/images/yard/props/pallet.webp",
  signLocked: "/images/yard/props/sign-locked.webp",
  signReady: "/images/yard/props/sign-ready.webp",
  backdropNorth: "/images/yard/backdrops/north-strip.webp",
  backdropWest: "/images/yard/backdrops/west-strip.webp",
  backdropSouth: "/images/yard/backdrops/south-strip.webp",
  backdropEast: "/images/yard/backdrops/east-strip.webp",
  cliff: "/images/yard/edges/cliff.webp",
  apronRoad: "/images/yard/edges/apron-road.webp",
  apronYard: "/images/yard/edges/apron-yard.webp",
  plaster: "/images/yard/facade-plaster.webp",
  corrugatedBlue: "/images/yard/facade-corrugated-blue.webp",
  corrugatedGray: "/images/yard/facade-corrugated-gray.webp",
  stuccoOrange: "/images/yard/facade-stucco-orange.webp",
  roofTile: "/images/yard/facade-roof-tile.webp",
} as const;

export const YARD_TREES = {
  round: { src: YARD_MAPS.treeA, aspect: 420 / 320 },
  tall: { src: YARD_MAPS.treeB, aspect: 460 / 280 },
  pine: { src: YARD_MAPS.treePine, aspect: 480 / 280 },
  oak: { src: YARD_MAPS.treeOak, aspect: 400 / 360 },
  birch: { src: YARD_MAPS.treeBirch, aspect: 460 / 240 },
  autumn: { src: YARD_MAPS.treeAutumn, aspect: 420 / 320 },
  cypress: { src: YARD_MAPS.treeCypress, aspect: 500 / 200 },
  blossom: { src: YARD_MAPS.treeBlossom, aspect: 410 / 320 },
  willow: { src: YARD_MAPS.treeWillow, aspect: 430 / 340 },
} as const;

export type YardTreeKind = keyof typeof YARD_TREES;

export const YARD_TREE_KINDS = Object.keys(YARD_TREES) as YardTreeKind[];

export function preloadYardMaps() {
  for (const src of Object.values(YARD_MAPS)) useTexture.preload(src);
}

const MAP_CACHE = new Map<string, Texture>();
const SPRITE_TEXTURES = new WeakSet<Texture>();
const SPRITE_MATERIALS = new Map<string, SpriteMaterial>();

export function useYardMap(src: string, repeatX: number, repeatY: number, clamp = false) {
  const texture = useTexture(src);
  return useMemo(() => {
    const key = `${src}|${repeatX}|${repeatY}|${clamp ? 1 : 0}`;
    const cached = MAP_CACHE.get(key);
    if (cached) return cached;
    const map = texture.clone();
    map.wrapS = clamp ? ClampToEdgeWrapping : RepeatWrapping;
    map.wrapT = clamp ? ClampToEdgeWrapping : RepeatWrapping;
    map.repeat.set(repeatX, repeatY);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    map.needsUpdate = true;
    MAP_CACHE.set(key, map);
    return map;
  }, [clamp, repeatX, repeatY, src, texture]);
}

export function GroundMat({
  src,
  repeat,
  color = "#ffffff",
  roughness = 0.92,
  transparent = false,
  clamp = false,
}: {
  src: string;
  repeat: [number, number];
  color?: string;
  roughness?: number;
  transparent?: boolean;
  clamp?: boolean;
}) {
  const map = useYardMap(src, repeat[0], repeat[1], clamp);
  return (
    <meshStandardMaterial
      map={map}
      color={color}
      roughness={roughness}
      metalness={0.02}
      transparent={transparent}
      alphaTest={transparent ? 0.12 : 0}
      depthWrite={!transparent}
    />
  );
}

export function SurfaceMat({
  src,
  repeat = [1, 1],
  color = "#ffffff",
  roughness = 0.62,
  metalness = 0.08,
}: {
  src: string;
  repeat?: [number, number];
  color?: string;
  roughness?: number;
  metalness?: number;
}) {
  const map = useYardMap(src, repeat[0], repeat[1], false);
  return <meshStandardMaterial map={map} color={color} roughness={roughness} metalness={metalness} />;
}

export function useYardSprite(src: string) {
  const texture = useTexture(src);
  return useMemo(() => {
    if (!SPRITE_TEXTURES.has(texture)) {
      texture.wrapS = ClampToEdgeWrapping;
      texture.wrapT = ClampToEdgeWrapping;
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 4;
      texture.needsUpdate = true;
      SPRITE_TEXTURES.add(texture);
    }
    return texture;
  }, [texture]);
}

function yardSpriteMaterial(src: string, map: Texture, cutout: boolean) {
  const key = `${src}|${cutout ? 1 : 0}`;
  const cached = SPRITE_MATERIALS.get(key);
  if (cached) return cached;
  const material = new SpriteMaterial({
    map,
    transparent: true,
    alphaTest: cutout ? 0.06 : 0,
    depthWrite: false,
    fog: false,
  });
  SPRITE_MATERIALS.set(key, material);
  return material;
}

const SKIP = () => null;

export function YardSprite({
  src,
  position,
  scale,
  aspect = 1,
  flip = false,
  anchor = "center",
  cutout = true,
}: {
  src: string;
  position: [number, number, number];
  scale: number;
  aspect?: number;
  flip?: boolean;
  anchor?: "center" | "bottom";
  cutout?: boolean;
}) {
  const map = useYardSprite(src);
  const material = useMemo(() => yardSpriteMaterial(src, map, cutout), [cutout, map, src]);
  return (
    <sprite
      position={position}
      scale={[flip ? -scale : scale, scale * aspect, 1]}
      center={anchor === "bottom" ? [0.5, 0] : [0.5, 0.5]}
      material={material}
      raycast={SKIP}
    />
  );
}
