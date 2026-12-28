"use client";

import { useEffect, useMemo } from "react";
import { useTexture } from "@react-three/drei";
import {
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SpriteMaterial,
  SRGBColorSpace,
  Vector2,
  Vector4,
  type Texture,
} from "three";
import { useYardMonth } from "./yardMonthView";
import { yardGroundDetail } from "./yardGroundDetail";
import {
  YARD_MONTH_FRAME,
  YARD_MONTH_WORLD,
  yardFoliage,
  yardMonthMap,
  type YardMonth,
} from "./yardSeason";
import { YARD_SITE_MAP, YARD_SITE_WORLD } from "./yardSite";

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
  treeBare: "/images/yard/props/tree-bare.webp",
  treeSnowPine: "/images/yard/props/tree-snow-pine.webp",
  treeSnowCypress: "/images/yard/props/tree-snow-cypress.webp",
  bush: "/images/yard/props/bush.webp",
  bushBare: "/images/yard/props/bush-bare.webp",
  bushSnow: "/images/yard/props/bush-snow.webp",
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
  bare: { src: YARD_MAPS.treeBare, aspect: 430 / 320 },
  snowPine: { src: YARD_MAPS.treeSnowPine, aspect: 480 / 280 },
  snowCypress: { src: YARD_MAPS.treeSnowCypress, aspect: 500 / 200 },
} as const;

export type YardTreeKind = keyof typeof YARD_TREES;

const TREE_KINDS_BY_FOLIAGE: Record<ReturnType<typeof yardFoliage>, YardTreeKind[]> = {
  snow: ["snowPine", "bare"],
  thaw: ["snowPine", "bare"],
  bud: ["pine", "bare", "cypress"],
  blossom: ["blossom", "pine", "oak", "birch", "willow", "round"],
  leaf: ["pine", "oak", "birch", "willow", "cypress", "round", "tall"],
  dry: ["pine", "oak", "willow", "cypress", "round"],
  turn: ["autumn", "oak", "pine", "round", "cypress"],
  autumn: ["autumn", "pine", "cypress"],
  bare: ["bare", "pine", "autumn", "cypress"],
};

export function yardTreeKindsForMonth(month: YardMonth): YardTreeKind[] {
  if (month === 5) return ["blossom", "pine", "oak", "birch", "willow", "round"];
  return TREE_KINDS_BY_FOLIAGE[yardFoliage(month)];
}

export function yardTreeKindForMonth(kind: YardTreeKind, month: YardMonth): YardTreeKind {
  const kinds = yardTreeKindsForMonth(month);
  if (kinds.includes(kind)) return kind;
  const foliage = yardFoliage(month);
  if (kind === "pine" || kind === "tall" || kind === "cypress") {
    if (foliage === "snow" || foliage === "thaw") return "snowPine";
    return kind === "cypress" ? "cypress" : "pine";
  }
  if (foliage === "blossom" && (kind === "blossom" || kind === "round" || kind === "oak")) return "blossom";
  if ((foliage === "turn" || foliage === "autumn" || foliage === "bare") && kind === "autumn") return kinds.includes("autumn") ? "autumn" : "bare";
  if (foliage === "snow" || foliage === "thaw" || foliage === "bud" || foliage === "bare") return "bare";
  if (foliage === "autumn" || foliage === "turn") return "autumn";
  return kinds[0] ?? "oak";
}

export function yardTreeLook(kind: YardTreeKind, month: YardMonth) {
  const resolved = yardTreeKindForMonth(kind, month);
  const tree = YARD_TREES[resolved];
  const foliage = yardFoliage(month);
  const tint =
    foliage === "dry" && resolved !== "pine" && resolved !== "cypress"
      ? "#f0e2a8"
      : foliage === "turn" && (resolved === "oak" || resolved === "round")
        ? "#e7d08a"
        : "#ffffff";
  return { ...tree, kind: resolved, tint };
}

export function yardBushSrc(month: YardMonth) {
  const foliage = yardFoliage(month);
  if (foliage === "snow" || foliage === "thaw") return YARD_MAPS.bushSnow;
  if (foliage === "bud" || foliage === "bare" || foliage === "autumn") return YARD_MAPS.bushBare;
  return YARD_MAPS.bush;
}

export function yardBushTint(month: YardMonth) {
  const foliage = yardFoliage(month);
  if (foliage === "dry") return "#efe0a4";
  if (foliage === "turn") return "#e4d39a";
  return "#ffffff";
}

export function yardTreeShadow(month: YardMonth) {
  const foliage = yardFoliage(month);
  return foliage === "snow" || foliage === "thaw" ? "#5d6d78" : "#1F3B22";
}

export function preloadYardMaps(monthSrc = yardMonthMap()) {
  for (const src of Object.values(YARD_MAPS)) useTexture.preload(src);
  useTexture.preload(monthSrc);
}

function textureSize(texture: Texture) {
  const image = texture.image as { width?: number; height?: number } | undefined;
  return {
    width: Math.max(1, image?.width ?? 1),
    height: Math.max(1, image?.height ?? 1),
  };
}

function prepGroundTexture(texture: Texture) {
  const map = texture.clone();
  map.wrapS = ClampToEdgeWrapping;
  map.wrapT = ClampToEdgeWrapping;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 16;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

function prepDetailTexture(texture: Texture) {
  const map = texture.clone();
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 16;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

function prepSpriteTexture(texture: Texture) {
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
}

const MAP_CACHE = new Map<string, Texture>();
const SPRITE_TEXTURES = new WeakSet<Texture>();
const SPRITE_MATERIALS = new Map<string, SpriteMaterial>();

export function useYardMap(src: string, repeatX: number, repeatY: number, clamp = false) {
  const texture = useTexture(src);
  return useMemo(() => {
    const key = `${src}|${repeatX}|${repeatY}|${clamp ? 1 : 0}|sharp`;
    const cached = MAP_CACHE.get(key);
    if (cached) return cached;
    const map = texture.clone();
    map.wrapS = clamp ? ClampToEdgeWrapping : RepeatWrapping;
    map.wrapT = clamp ? ClampToEdgeWrapping : RepeatWrapping;
    map.repeat.set(repeatX, repeatY);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 16;
    map.generateMipmaps = true;
    map.minFilter = LinearMipmapLinearFilter;
    map.magFilter = LinearFilter;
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

/** 기지 공사현장 바닥. 월드 좌표에 맞춰 한 장의 선명한 맵을 깐다. */
export function SiteGroundMat() {
  const texture = useTexture(YARD_SITE_MAP);
  const packedTexture = useTexture(YARD_MAPS.dirtPacked);
  const gravelTexture = useTexture(YARD_MAPS.gravel);
  const map = useMemo(() => prepGroundTexture(texture), [texture]);
  const packed = useMemo(() => prepDetailTexture(packedTexture), [packedTexture]);
  const gravel = useMemo(() => prepDetailTexture(gravelTexture), [gravelTexture]);
  useEffect(
    () => () => {
      packed.dispose();
      gravel.dispose();
    },
    [gravel, packed],
  );
  const material = useMemo(() => {
    const mat = new MeshStandardMaterial({
      map,
      roughness: 0.9,
      metalness: 0.02,
      transparent: true,
      alphaTest: 0.04,
      depthWrite: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    mat.customProgramCacheKey = () => "yard-site-ground-stone-sharp";
    mat.onBeforeCompile = (shader) => {
      const size = textureSize(map);
      shader.uniforms.uWorldMin = { value: new Vector2(YARD_SITE_WORLD.minX, YARD_SITE_WORLD.minZ) };
      shader.uniforms.uWorldSpan = {
        value: new Vector2(
          YARD_SITE_WORLD.maxX - YARD_SITE_WORLD.minX,
          YARD_SITE_WORLD.maxZ - YARD_SITE_WORLD.minZ,
        ),
      };
      shader.uniforms.uPacked = { value: packed };
      shader.uniforms.uGravel = { value: gravel };
      shader.uniforms.uTexel = { value: new Vector2(1 / size.width, 1 / size.height) };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vYardWorld;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvYardWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform vec2 uWorldMin;\nuniform vec2 uWorldSpan;\nuniform vec2 uTexel;\nuniform sampler2D uPacked;\nuniform sampler2D uGravel;\nvarying vec3 vYardWorld;",
        )
        .replace(
          "#include <map_fragment>",
          `#ifdef USE_MAP
	float yardNx = clamp((vYardWorld.x - uWorldMin.x) / max(uWorldSpan.x, 0.001), 0.0, 1.0);
	float yardNz = clamp((vYardWorld.z - uWorldMin.y) / max(uWorldSpan.y, 0.001), 0.0, 1.0);
	float yardU = mix(0.07, 0.93, yardNx);
	float yardV = mix(0.08, 0.92, yardNz);
	vec2 yardUv = vec2(yardU, 1.0 - yardV);
	vec4 sampledDiffuseColor = texture2D(map, yardUv, -0.65);
	vec4 yardBlur = 0.25 * (
		texture2D(map, yardUv + vec2(uTexel.x, 0.0), -0.65) +
		texture2D(map, yardUv - vec2(uTexel.x, 0.0), -0.65) +
		texture2D(map, yardUv + vec2(0.0, uTexel.y), -0.65) +
		texture2D(map, yardUv - vec2(0.0, uTexel.y), -0.65)
	);
	sampledDiffuseColor.rgb = clamp(sampledDiffuseColor.rgb + (sampledDiffuseColor.rgb - yardBlur.rgb) * 0.32, 0.0, 1.0);
	vec3 yardPacked = texture2D(uPacked, vYardWorld.xz * 0.16).rgb;
	vec3 yardGravel = texture2D(uGravel, vYardWorld.xz * 0.21).rgb;
	vec3 yardFloor = sampledDiffuseColor.rgb;
	yardFloor *= mix(vec3(1.0), yardPacked * 1.12, 0.14);
	yardFloor = mix(yardFloor, yardFloor * 0.80 + yardGravel * 0.26, 0.10);
	float yardDx = min(vYardWorld.x - uWorldMin.x, uWorldMin.x + uWorldSpan.x - vYardWorld.x);
	float yardDz = min(vYardWorld.z - uWorldMin.y, uWorldMin.y + uWorldSpan.y - vYardWorld.z);
	float yardEdge = min(yardDx, yardDz);
	float yardAa = max(fwidth(yardEdge), 0.012);
	float yardCurb = 1.0 - smoothstep(0.50, 0.70, yardEdge);
	float yardLip = smoothstep(0.64, 0.82, yardEdge) * (1.0 - smoothstep(1.00, 1.32, yardEdge));
	vec3 yardStone = vec3(0.66, 0.58, 0.48);
	yardStone *= mix(0.94, 1.05, yardPacked.r);
	yardStone *= mix(0.74, 1.0, smoothstep(0.0, 0.07, yardEdge));
	yardFloor = mix(yardFloor, yardStone, yardCurb);
	yardFloor *= mix(1.0, 0.80, yardLip);
	diffuseColor.rgb *= yardFloor;
	diffuseColor.a *= smoothstep(0.0, yardAa, yardEdge);
#endif`,
        );
    };
    return mat;
  }, [gravel, map, packed]);

  useEffect(() => () => material.dispose(), [material]);
  return <primitive object={material} attach="material" />;
}

/** 월별 배경 맵. 월드 좌표로 한 장을 깔아 사방이 따로 보이지 않게 한다. */
export function SeasonGroundMat() {
  const month = useYardMonth();
  const src = yardMonthMap(month);
  const frame = YARD_MONTH_FRAME;
  const texture = useTexture(src);
  const map = useMemo(() => prepGroundTexture(texture), [texture]);
  useEffect(() => () => map.dispose(), [map]);
  const material = useMemo(() => {
    const mat = new MeshBasicMaterial({
      map,
      toneMapped: false,
      fog: false,
    });
    mat.customProgramCacheKey = () => `yard-month-ground-${month}-${YARD_MONTH_WORLD.span}-extended-detail-v1`;
    mat.onBeforeCompile = (shader) => {
      const size = textureSize(map);
      shader.uniforms.uGroundDetail = { value: yardGroundDetail() };
      shader.uniforms.uSeason = {
        value: new Vector2(
          month === 1 ? 1 : month === 12 || month === 2 ? 0.55 : 0,
          month >= 4 && month <= 10 ? 1 : 0.35,
        ),
      };
      shader.uniforms.uCenter = { value: new Vector2(YARD_MONTH_WORLD.centerX, YARD_MONTH_WORLD.centerZ) };
      shader.uniforms.uSpan = { value: YARD_MONTH_WORLD.span };
      shader.uniforms.uRight = { value: new Vector2(YARD_MONTH_WORLD.rightX, YARD_MONTH_WORLD.rightZ) };
      shader.uniforms.uUp = { value: new Vector2(YARD_MONTH_WORLD.upX, YARD_MONTH_WORLD.upZ) };
      shader.uniforms.uFrame = { value: new Vector4(frame.u0, frame.u1, frame.top, frame.bottom) };
      shader.uniforms.uTexel = { value: new Vector2(1 / size.width, 1 / size.height) };
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform vec2 uCenter;\nuniform float uSpan;\nuniform vec2 uRight;\nuniform vec2 uUp;\nuniform vec4 uFrame;\nvarying vec2 vYardUv;\nvarying vec2 vGroundWorld;",
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
	vec3 yardWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
	vec2 yardDelta = vec2(yardWorld.x - uCenter.x, yardWorld.z - uCenter.y);
	vGroundWorld = yardWorld.xz;
	float yardNx = 0.5 + dot(yardDelta, uRight) / max(uSpan, 0.001);
	float yardNz = 0.5 - dot(yardDelta, uUp) / max(uSpan, 0.001);
	vYardUv = vec2(mix(uFrame.x, uFrame.y, yardNx), 1.0 - mix(uFrame.z, uFrame.w, yardNz));`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
uniform vec2 uTexel;
uniform sampler2D uGroundDetail;
uniform vec2 uSeason;
varying vec2 vYardUv;
varying vec2 vGroundWorld;
vec2 yardMirror(vec2 uv) {
  vec2 folded = 1.0 - abs(mod(uv, 2.0) - 1.0);
  return clamp(folded, uTexel * 0.5, 1.0 - uTexel * 0.5);
}`,
        )
        .replace(
          "#include <map_fragment>",
          `#ifdef USE_MAP
	// Continue the landscape beyond the image without stretching its edge pixels.
	vec2 yardUv = yardMirror(vYardUv);
	vec4 sampledDiffuseColor = texture2D(map, yardUv, -0.7);
	vec4 yardBlur = 0.25 * (
		texture2D(map, yardMirror(vYardUv + vec2(uTexel.x * 2.0, 0.0)), -0.7) +
		texture2D(map, yardMirror(vYardUv - vec2(uTexel.x * 2.0, 0.0)), -0.7) +
		texture2D(map, yardMirror(vYardUv + vec2(0.0, uTexel.y * 2.0)), -0.7) +
		texture2D(map, yardMirror(vYardUv - vec2(0.0, uTexel.y * 2.0)), -0.7)
	);
	sampledDiffuseColor.rgb = clamp(sampledDiffuseColor.rgb + (sampledDiffuseColor.rgb - yardBlur.rgb) * 0.55, 0.0, 1.0);

	vec2 groundA = vGroundWorld / 4.8;
	vec2 groundB = mat2(0.8, -0.6, 0.6, 0.8) * vGroundWorld / 8.3 + vec2(0.37, 0.61);
	vec4 detailA = texture2D(uGroundDetail, groundA);
	vec4 detailB = texture2D(uGroundDetail, groundB);
	float footprint = max(length(dFdx(vGroundWorld)), length(dFdy(vGroundWorld)));
	float closeDetail = 1.0 - smoothstep(0.035, 0.16, footprint);
	vec3 groundColor = sampledDiffuseColor.rgb;
	float groundLum = dot(groundColor, vec3(0.2126, 0.7152, 0.0722));
	float water = smoothstep(0.015, 0.09, groundColor.b - max(groundColor.r, groundColor.g) * 0.92);
	float snow = max(uSeason.x * smoothstep(0.35, 0.75, groundLum), smoothstep(0.72, 0.92, groundLum));
	float relief = (detailA.r - 0.5) * 0.85
		+ (detailB.r - 0.5) * 0.65
		+ (detailA.g - 0.5) * 0.75 * (1.0 - snow * 0.65)
		+ (detailB.g - 0.5) * 0.55
		+ (detailA.b - 0.5) * 0.65 * uSeason.y * (1.0 - snow)
		+ (detailB.b - 0.5) * 0.45 * uSeason.y * (1.0 - snow);
	relief *= (1.0 - snow * 0.55) * (1.0 - water * 0.75);
	float detailAmount = mix(0.35, 1.0, closeDetail);
	sampledDiffuseColor.rgb = max(vec3(0.0), groundColor * (1.0 + relief * detailAmount * 1.35));
	diffuseColor *= sampledDiffuseColor;
#endif`,
        );
    };
    return mat;
  }, [frame.bottom, frame.top, frame.u0, frame.u1, map, month]);

  useEffect(() => () => material.dispose(), [material]);
  return <primitive object={material} attach="material" />;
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
      prepSpriteTexture(texture);
      SPRITE_TEXTURES.add(texture);
    }
    return texture;
  }, [texture]);
}

function yardSpriteMaterial(src: string, map: Texture, cutout: boolean, color = "#ffffff") {
  const key = `${src}|${cutout ? 1 : 0}|${color}|sharp`;
  const cached = SPRITE_MATERIALS.get(key);
  if (cached) return cached;
  const material = new SpriteMaterial({
    map,
    color,
    transparent: true,
    alphaTest: cutout ? 0.06 : 0,
    depthWrite: false,
    fog: false,
    toneMapped: false,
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
  color = "#ffffff",
}: {
  src: string;
  position: [number, number, number];
  scale: number;
  aspect?: number;
  flip?: boolean;
  anchor?: "center" | "bottom";
  cutout?: boolean;
  color?: string;
}) {
  const map = useYardSprite(src);
  const material = useMemo(() => yardSpriteMaterial(src, map, cutout, color), [color, cutout, map, src]);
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
