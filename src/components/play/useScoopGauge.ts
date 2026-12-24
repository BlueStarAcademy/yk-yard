"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { SCOOP_MAX_KG, scoopRatio, scoopWeight } from "@/src/game/play/scoop";

function paintScoopGauge(
  fill: HTMLElement | null,
  kgNode: HTMLElement | null,
  pin: HTMLElement | null,
  ratio: number,
  kg: number,
) {
  const pct = Math.max(0, Math.min(100, ratio * 100));
  if (fill) fill.style.width = `${pct}%`;
  if (kgNode) kgNode.textContent = `${kg}kg`;
  if (pin) pin.style.left = `${Math.min(96, pct)}%`;
}

export function useScoopGauge({
  holding,
  paused,
  dumping,
  lockedKg,
  holdAt,
  elapsedRef,
  scoopIndexRef,
  halfMs = 2000,
  lastHalfMs = 3000,
}: {
  holding: boolean;
  paused: boolean;
  dumping: boolean;
  lockedKg: number;
  holdAt: MutableRefObject<number>;
  elapsedRef: MutableRefObject<number>;
  scoopIndexRef: MutableRefObject<number>;
  halfMs?: number;
  lastHalfMs?: number;
}) {
  const fillRef = useRef<HTMLElement | null>(null);
  const kgRef = useRef<HTMLElement | null>(null);
  const pinRef = useRef<HTMLElement | null>(null);
  const lockedKgRef = useRef(lockedKg);
  lockedKgRef.current = lockedKg;

  useEffect(() => {
    if (paused) return;
    if (!holding) {
      const kg = dumping ? lockedKgRef.current : 0;
      paintScoopGauge(fillRef.current, kgRef.current, pinRef.current, kg / SCOOP_MAX_KG, kg);
      return;
    }

    let raf = 0;
    const tick = () => {
      const held = elapsedRef.current - holdAt.current;
      const index = scoopIndexRef.current;
      paintScoopGauge(
        fillRef.current,
        kgRef.current,
        pinRef.current,
        scoopRatio(held, index, halfMs, lastHalfMs),
        scoopWeight(held, index, halfMs, lastHalfMs),
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dumping, elapsedRef, halfMs, holdAt, holding, lastHalfMs, paused, scoopIndexRef]);

  return { fillRef, kgRef, pinRef };
}
