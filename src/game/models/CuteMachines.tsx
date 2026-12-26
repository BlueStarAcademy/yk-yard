"use client";

import { Suspense, type MutableRefObject } from "react";
import { TrialMachine } from "./trial/TrialMachine";

type FlagRef = MutableRefObject<boolean>;
type NumRef = MutableRefObject<number>;

export function CuteMachine({
  brandId,
  driving = false,
  drivingRef,
  turning = false,
  turningRef,
  working = false,
  workingRef,
  turn = 0,
  turnRef,
  scale = 1,
  scoopPhase,
  scoopPhaseRef,
  scoopFillRef,
  scoopGround = false,
}: {
  brandId: string;
  driving?: boolean;
  drivingRef?: FlagRef;
  turning?: boolean;
  turningRef?: FlagRef;
  working?: boolean;
  workingRef?: FlagRef;
  turn?: number;
  turnRef?: NumRef;
  scale?: number;
  scoopPhase?: "idle" | "dig" | "carry" | "dump";
  scoopPhaseRef?: MutableRefObject<"idle" | "dig" | "carry" | "dump">;
  scoopFillRef?: NumRef;
  scoopGround?: boolean;
}) {
  return (
    <Suspense fallback={null}>
      <TrialMachine
        brandId={brandId}
        driving={driving}
        drivingRef={drivingRef}
        turning={turning}
        turningRef={turningRef}
        working={working}
        workingRef={workingRef}
        turn={turn}
        turnRef={turnRef}
        scale={scale}
        scoopPhase={scoopPhase}
        scoopPhaseRef={scoopPhaseRef}
        scoopFillRef={scoopFillRef}
        scoopGround={scoopGround}
      />
    </Suspense>
  );
}
