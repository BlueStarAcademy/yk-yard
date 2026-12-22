"use client";

import { BrandCast } from "@/src/components/cast/BrandCast";

export function DefenseUnitSprite({ brandId }: { brandId: string }) {
  return (
    <span className={`yk-defense-unit-mark is-${brandId}`} aria-hidden="true">
      <BrandCast brandId={brandId} size={40} driving />
    </span>
  );
}
