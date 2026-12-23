"use client";

import { useMemo } from "react";
import { useTexture } from "@react-three/drei";
import { ClampToEdgeWrapping, RepeatWrapping, SpriteMaterial, SRGBColorSpace, type Texture } from "three";

export const YARD_MAPS = {
  grass: "/images/yard/terrain-grass.png",
  grassDark: "/images/yard/terrain-grass-dark.png",
  dirt: "/images/yard/terrain-dirt.png",
  dirtPacked: "/images/yard/terrain-dirt-packed.png",
  concrete: "/images/yard/terrain-concrete.png",
  pave: "/images/yard/terrain-pave.png",
  gravel: "/images/yard/terrain-gravel.png",
  road: "/images/yard/decal-road.png",
  edge: "/images/yard/decal-yard-edge.png",
  treeA: "/images/yard/props/tree-round.png",
  treeB: "/images/yard/props/tree-tall.png",
  treePine: "/images/yard/props/tree-pine.png",
  treeOak: "/images/yard/props/tree-oak.png",
  treeBirch: "/images/yard/props/tree-birch.png",
  treeAutumn: "/images/yard/props/tree-autumn.png",
  treeCypress: "/images/yard/props/tree-cypress.png",
  treeBlossom: "/images/yard/props/tree-blossom.png",
  treeWillow: "/images/yard/props/tree-willow.png",
  bush: "/images/yard/props/bush.png",
  rock: "/images/yard/props/rock.png",
  flowerPink: "/images/yard/props/flower-pink.png",
  flowerYellow: "/images/yard/props/flower-yellow.png",
  flowerRose: "/images/yard/props/flower-rose.png",
  cone: "/images/yard/props/cone.png",
  barrier: "/images/yard/props/barrier.png",
  drumBlue: "/images/yard/props/drum-blue.png",
  drumRed: "/images/yard/props/drum-red.png",
  drumYellow: "/images/yard/props/drum-yellow.png",
  lampOn: "/images/yard/props/lamp-on.png",
  lampOff: "/images/yard/props/lamp-off.png",
  pallet: "/images/yard/props/pallet.png",
  signLocked: "/images/yard/props/sign-locked.png",
  signReady: "/images/yard/props/sign-ready.png",
  backdropNorth: "/images/yard/backdrops/north-strip.png",
  backdropWest: "/images/yard/backdrops/west-strip.png",
  backdropSouth: "/images/yard/backdrops/south-strip.png",
  backdropEast: "/images/yard/backdrops/east-strip.png",
  cliff: "/images/yard/edges/cliff.png",
  apronRoad: "/images/yard/edges/apron-road.png",
  apronYard: "/images/yard/edges/apron-yard.png",
  plaster: "/images/yard/facade-plaster.png",
  corrugatedBlue: "/images/yard/facade-corrugated-blue.png",
  corrugatedGray: "/images/yard/facade-corrugated-gray.png",
  stuccoOrange: "/images/yard/facade-stucco-orange.png",
  roofTile: "/images/yard/facade-roof-tile.png",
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
