"use client";

import { PlayMachine } from "@/src/components/play/PlayMachine";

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

export function BrandCast({
  brandId,
  size = 96,
  driving = false,
  working = false,
  label,
}: {
  brandId: string;
  size?: number;
  moving?: boolean;
  driving?: boolean;
  working?: boolean;
  label?: string;
  delay?: number;
}) {
  return <PlayMachine brandId={brandId} size={size} driving={driving} working={working} label={label} />;
}
