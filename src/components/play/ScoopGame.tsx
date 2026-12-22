"use client";

import { useEffect, useRef, useState } from "react";
import {
  SCOOP_COUNT,
  SCOOP_DUMP_MS,
  SCOOP_LIMIT_MS,
  SCOOP_TARGET_KG,
  scoopLabel,
  scoopWeight,
} from "@/src/game/play/scoop";
import { PLAN_ART, PLAN_SCOOP, SCOOP_LAYOUT, boxStyle, scoopOrdinal } from "@/src/game/play/plan";
import { PlanPause, PlanSprite, PlanStage } from "./PlanChrome";
import { usePlayClock } from "./usePlayClock";

export function ScoopGame({
  onDone,
}: {
  onDone: (result: { loads: number; score: number; clearedMs: number; label: string }) => void;
}) {
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef, pausedRef } = usePlayClock(paused);
  const [weights, setWeights] = useState<number[]>([]);
  const [live, setLive] = useState(0);
  const [holding, setHolding] = useState(false);
  const [dumping, setDumping] = useState(false);
  const holdAt = useRef(0);
  const holdElapsed = useRef(0);
  const weightsRef = useRef<number[]>([]);
  const busy = useRef(false);
  const done = useRef(false);
  const dumpTimer = useRef<number | null>(null);

  const total = weights.reduce((sum, value) => sum + value, 0);
  const scoopIndex = Math.min(weights.length, SCOOP_COUNT - 1);
  const shownKg = holding || dumping ? live : 0;

  function finish(next: number[]) {
    if (done.current) return;
    done.current = true;
    const sum = next.reduce((acc, value) => acc + value, 0);
    onDone({
      loads: Math.max(1, next.length),
      score: sum,
      clearedMs: elapsedRef.current,
      label: scoopLabel(sum),
    });
  }

  useEffect(() => {
    if (paused) return;
    if (holding && !busy.current) {
      holdElapsed.current = elapsed - holdAt.current;
      setLive(scoopWeight(holdElapsed.current, weightsRef.current.length));
    }
    if (elapsed >= SCOOP_LIMIT_MS && !busy.current) {
      const next = [...weightsRef.current];
      if (holding) next.push(scoopWeight(elapsed - holdAt.current, next.length));
      while (next.length < SCOOP_COUNT) next.push(0);
      finish(next.slice(0, SCOOP_COUNT));
    }
  }, [elapsed, holding, paused]);

  useEffect(() => {
    return () => {
      if (dumpTimer.current != null) window.clearTimeout(dumpTimer.current);
    };
  }, []);

  function startHold(event: React.PointerEvent<HTMLButtonElement>) {
    if (pausedRef.current || busy.current || done.current || weightsRef.current.length >= SCOOP_COUNT) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    holdAt.current = elapsedRef.current;
    holdElapsed.current = 0;
    setHolding(true);
    setLive(0);
  }

  function endHold() {
    if (!holding || busy.current || done.current || pausedRef.current) return;
    const kg = scoopWeight(elapsedRef.current - holdAt.current, weightsRef.current.length);
    const next = [...weightsRef.current, kg];
    weightsRef.current = next;
    setWeights(next);
    setHolding(false);
    setLive(kg);
    busy.current = true;
    setDumping(true);
    dumpTimer.current = window.setTimeout(() => {
      busy.current = false;
      setDumping(false);
      setLive(0);
      if (next.length >= SCOOP_COUNT) finish(next);
    }, SCOOP_DUMP_MS);
  }

  return (
    <PlanStage bg={PLAN_ART.scoopPlay} className="yk-plan-scoop">
      <span className="yk-plan-cover is-scoop-load">적재 {total}kg</span>
      <span className="yk-plan-cover is-scoop-step">{scoopOrdinal(scoopIndex)}</span>
      <span className="yk-plan-cover is-scoop-time">{Math.ceil(Math.max(0, SCOOP_LIMIT_MS - elapsed) / 1000)}초</span>
      <PlanSprite
        src={PLAN_ART.scoopExcavator}
        className={`yk-scoop-arm${holding ? " is-hold" : ""}${dumping ? " is-dump" : ""}`}
        style={boxStyle(SCOOP_LAYOUT.excavator, PLAN_SCOOP)}
      />
      <PlanSprite
        src={PLAN_ART.scoopTruck}
        className={`yk-scoop-truck${dumping ? " is-dump" : ""}`}
        style={boxStyle(SCOOP_LAYOUT.truck, PLAN_SCOOP)}
      />
      <div className="yk-plan-scoop-gauge" aria-hidden>
        <i style={{ width: `${(shownKg / 500) * 100}%` }} />
        <b>{shownKg}kg</b>
      </div>
      <span className="yk-plan-cover is-scoop-speech">
        {dumping ? "덤프에 붓는 중!" : holding ? `${live}kg · 손을 떼세요!` : "꾹 누르고, 손을 떼요!"}
      </span>
      <button
        type="button"
        className="yk-plan-hit is-scoop-action"
        aria-label="흙 담기"
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerCancel={endHold}
      />
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
      <span className="yk-sr-only">목표 {SCOOP_TARGET_KG}kg</span>
    </PlanStage>
  );
}
