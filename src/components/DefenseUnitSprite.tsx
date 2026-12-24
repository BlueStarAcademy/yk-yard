"use client";

import { BrandCast } from "@/src/components/cast/BrandCast";

const PLAY_ART = "v4";

export function DefenseUnitSprite({ brandId, flat = false }: { brandId: string; flat?: boolean }) {
  return (
    <span className={`yk-defense-unit-mark is-${brandId}`} aria-hidden="true">
      {flat ? (
        <img
          className="yk-play-machine"
          src={`/images/play/${brandId}.webp?v=${PLAY_ART}`}
          alt=""
          width={52}
          height={52}
          draggable={false}
        />
      ) : (
        <BrandCast brandId={brandId} size={52} working />
      )}
    </span>
  );
}
