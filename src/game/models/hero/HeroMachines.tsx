"use client";

import { CuteMachine } from "../CuteMachines";

export function HeroMachine({
  brandId,
  driving = false,
  working = false,
}: {
  brandId: string;
  driving?: boolean;
  working?: boolean;
}) {
  return <CuteMachine brandId={brandId} driving={driving} working={working} scale={1.08} />;
}
