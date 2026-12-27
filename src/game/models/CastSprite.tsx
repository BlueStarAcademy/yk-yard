"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { DoubleSide, LinearFilter, SRGBColorSpace, type Group, type Texture } from "three";

export const CAST_BRANDS = [
  "yanmar",
  "hamm",
  "manitou",
  "johndeere",
  "wirtgen",
  "voegle",
  "gehl",
  "kleemann",
] as const;

export type CastBrandId = (typeof CAST_BRANDS)[number];

const CAST_ART: Record<CastBrandId, { src: string; facesRight: boolean; height: number }> = {
  yanmar: { src: "/images/cast/yanmar.webp", facesRight: true, height: 2.85 },
  hamm: { src: "/images/cast/hamm.webp", facesRight: false, height: 2.35 },
  manitou: { src: "/images/cast/manitou.webp", facesRight: true, height: 2.75 },
  johndeere: { src: "/images/cast/johndeere.webp", facesRight: false, height: 2.4 },
  wirtgen: { src: "/images/cast/wirtgen.webp", facesRight: true, height: 2.3 },
  voegle: { src: "/images/cast/voegle.webp", facesRight: false, height: 2.2 },
  gehl: { src: "/images/cast/gehl.webp", facesRight: false, height: 2.28 },
  kleemann: { src: "/images/cast/kleemann.webp", facesRight: true, height: 2.15 },
};

export function castArtSrc(brandId: string) {
  return CAST_ART[brandId as CastBrandId]?.src ?? CAST_ART.yanmar.src;
}

export function preloadCastArt() {
  for (const brand of CAST_BRANDS) useTexture.preload(CAST_ART[brand].src);
}

function prepareTexture(texture: Texture) {
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
}

export type CastMotion = {
  faceRight: boolean;
  bob: number;
};

export function CastSprite({
  brandId,
  scale = 1,
  motion,
}: {
  brandId: string;
  scale?: number;
  motion?: MutableRefObject<CastMotion>;
}) {
  const art = CAST_ART[brandId as CastBrandId] ?? CAST_ART.yanmar;
  const texture = useTexture(art.src);
  const billboard = useRef<Group>(null);

  useEffect(() => {
    prepareTexture(texture);
  }, [texture]);

  const size = useMemo(() => {
    const image = texture.image as { width?: number; height?: number } | undefined;
    const aspect = image?.width && image?.height ? image.width / image.height : 1;
    const height = art.height * scale;
    return { width: height * aspect, height };
  }, [art.height, scale, texture]);

  useFrame(({ camera }) => {
    const node = billboard.current;
    if (!node) return;
    node.quaternion.copy(camera.quaternion);
    const faceRight = motion?.current.faceRight ?? art.facesRight;
    const bob = motion?.current.bob ?? 0;
    node.scale.x = faceRight === art.facesRight ? 1 : -1;
    node.position.y = size.height * 0.5 + bob;
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <circleGeometry args={[Math.max(0.42, size.width * 0.28), 22]} />
        <meshBasicMaterial color="#1c1914" transparent opacity={0.24} depthWrite={false} />
      </mesh>
      <group ref={billboard} position={[0, size.height * 0.5, 0]}>
        <mesh>
          <planeGeometry args={[size.width, size.height]} />
          <meshBasicMaterial map={texture} transparent alphaTest={0.18} side={DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

export function CastHit({ height }: { height: number }) {
  return (
    <mesh position={[0, height * 0.42, 0]}>
      <boxGeometry args={[2.1, height, 1.9]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

preloadCastArt();
