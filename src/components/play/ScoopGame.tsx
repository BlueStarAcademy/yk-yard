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
import { PlayCastStage } from "./PlayCastStage";
import { LuxDock, LuxHud } from "./PlayLux";
import { usePlayClock } from "./usePlayClock";

export function ScoopGame({
  onDone,
  screen = "yard",
}: {
  onDone: (result: { loads: number; score: number; clearedMs: number; label: string }) => void;
  screen?: "yard" | "expo";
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
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* capture is optional; hold still starts */
    }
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

  const remain = Math.ceil(Math.max(0, SCOOP_LIMIT_MS - elapsed) / 1000);
  const speech = dumping ? "덤프에 붓는 중" : holding ? `${live}kg에서 손을 떼세요` : "버튼을 누른 만큼 흙이 담깁니다";

  if (screen === "expo") {
    return (
      <PlanStage bg={PLAN_ART.scoopScreen} className="yk-plan-scoop is-expo">
        <span className="yk-plan-cover is-scoop-load">{`${total}kg`}</span>
        <span className="yk-plan-cover is-scoop-step">{scoopOrdinal(scoopIndex)}</span>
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
          onPointerCancel={() => {
            if (!holding || busy.current || done.current) return;
            setHolding(false);
            setLive(0);
          }}
        >
          흙 담기
        </button>
        <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
        <span className="yk-sr-only">목표 {SCOOP_TARGET_KG}kg</span>
      </PlanStage>
    );
  }

  return (
    <PlanStage bg={PLAN_ART.scoopPlay} className="yk-plan-scoop yk-lux">
      <LuxHud
        items={[
          { label: "남은 시간", value: `${remain}초` },
          { label: "적재", value: `${total}kg`, gold: true },
          { label: "목표", value: `${SCOOP_TARGET_KG}kg` },
        ]}
      />
      <p className="yk-lux-banner">{scoopOrdinal(scoopIndex)}</p>
      <div
        className={`yk-scoop-cast-live${holding ? " is-hold" : ""}${dumping ? " is-dump" : ""}`}
        style={boxStyle(SCOOP_LAYOUT.excavator, PLAN_SCOOP)}
      >
        <PlayCastStage brandId="yanmar" working={holding || dumping} driving={!holding && !dumping} />
      </div>
      <PlanSprite
        src={PLAN_ART.scoopTruck}
        className={`yk-scoop-truck${dumping ? " is-dump" : ""}`}
        style={boxStyle(SCOOP_LAYOUT.truck, PLAN_SCOOP)}
      />
      <LuxDock>
        <div className="yk-lux-gauge" aria-hidden>
          <i style={{ width: `${Math.min(100, (shownKg / 500) * 100)}%` }} />
          <b>{shownKg}kg</b>
          <span>500kg</span>
        </div>
        <p className="yk-lux-speech">{speech}</p>
        <button
          type="button"
          className={`yk-lux-cta${holding ? " is-hold" : ""}`}
          aria-label="흙 담기"
          onPointerDown={startHold}
          onPointerUp={endHold}
          onPointerCancel={() => {
            if (!holding || busy.current || done.current) return;
            setHolding(false);
            setLive(0);
          }}
        >
          {holding ? "손을 떼면 적재" : "흙 담기"}
        </button>
      </LuxDock>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}
