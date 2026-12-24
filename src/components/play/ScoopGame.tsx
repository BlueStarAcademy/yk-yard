"use client";

import { useEffect, useRef, useState } from "react";
import { scoopStageSpec } from "@/src/lib/job-stages";
import {
  SCOOP_DUMP_MS,
  scoopLabel,
  scoopRemainLabel,
  scoopWeight,
} from "@/src/game/play/scoop";
import { PLAN_ART, PLAN_SCOOP, SCOOP_LAYOUT, boxStyle, scoopOrdinal } from "@/src/game/play/plan";
import { PlanPause, PlanSprite, PlanStage } from "./PlanChrome";
import { PlayCastStage } from "./PlayCastStage";
import { LuxDock, LuxHud } from "./PlayLux";
import { PLAY_RESULT_MS, PlayVerdict, usePlayBeat } from "./PlayVerdict";
import { PlayBoard } from "./PlayBoard";
import { DirtPile } from "./PlayWorkBits";
import { usePlayClock } from "./usePlayClock";
import { useScoopGauge } from "./useScoopGauge";
import type { PlayDonePayload } from "@/src/game/play/result";

export function ScoopGame({
  onDone,
  screen = "yard",
  stage = 1,
}: {
  onDone: (result: PlayDonePayload) => void;
  screen?: "yard" | "expo";
  stage?: number;
}) {
  const spec = scoopStageSpec(screen === "expo" ? 1 : stage);
  const scoopCount = spec.count;
  const targetKg = spec.targetKg;
  const limitMs = spec.limitMs;
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef, pausedRef } = usePlayClock(paused);
  const [weights, setWeights] = useState<number[]>([]);
  const [live, setLive] = useState(0);
  const [holding, setHolding] = useState(false);
  const [dumping, setDumping] = useState(false);
  const holdAt = useRef(0);
  const weightsRef = useRef<number[]>([]);
  const scoopIndexRef = useRef(0);
  const scoopPhaseRef = useRef<"idle" | "dig" | "dump">("idle");
  const scoopFillRef = useRef(0);
  const busy = useRef(false);
  const done = useRef(false);
  const dumpTimer = useRef<number | null>(null);
  const resultTimer = useRef<number | null>(null);
  const { beat, title, detail, flash } = usePlayBeat();
  const { fillRef, kgRef } = useScoopGauge({
    holding,
    paused,
    dumping,
    lockedKg: live,
    holdAt,
    elapsedRef,
    scoopIndexRef,
    halfMs: spec.halfMs,
    lastHalfMs: spec.lastHalfMs,
  });

  const total = weights.reduce((sum, value) => sum + value, 0);
  const scoopIndex = Math.min(weights.length, scoopCount - 1);
  scoopIndexRef.current = weightsRef.current.length;
  scoopPhaseRef.current = dumping ? "dump" : holding ? "dig" : "idle";
  scoopFillRef.current = holding || dumping ? Math.min(1, live / 500) : 0;
  const bedFill = Math.min(1, total / targetKg);

  function finish(next: number[], played = next) {
    if (done.current) return;
    done.current = true;
    const sum = next.reduce((acc, value) => acc + value, 0);
    flash("win", scoopLabel(sum), `합계 ${sum}kg · 목표 ${targetKg}kg`, PLAY_RESULT_MS);
    resultTimer.current = window.setTimeout(() => {
      onDone({
        loads: Math.max(1, next.length),
        score: sum,
        clearedMs: elapsedRef.current,
        label: scoopLabel(sum),
        successes: Math.max(1, played.length),
        misses: 0,
      });
    }, PLAY_RESULT_MS);
  }

  useEffect(() => {
    if (paused) return;
    if (holding && !busy.current) {
      setLive(scoopWeight(elapsed - holdAt.current, weightsRef.current.length, spec.halfMs, spec.lastHalfMs));
    }
    if (elapsed >= limitMs && !busy.current) {
      const played = [...weightsRef.current];
      if (holding) played.push(scoopWeight(elapsed - holdAt.current, played.length, spec.halfMs, spec.lastHalfMs));
      const next = [...played];
      while (next.length < scoopCount) next.push(0);
      finish(next.slice(0, scoopCount), played.slice(0, scoopCount));
    }
  }, [elapsed, holding, limitMs, paused, scoopCount, spec.halfMs, spec.lastHalfMs]);

  useEffect(() => {
    return () => {
      if (dumpTimer.current != null) window.clearTimeout(dumpTimer.current);
      if (resultTimer.current != null) window.clearTimeout(resultTimer.current);
    };
  }, []);

  function startHold(event: React.PointerEvent<HTMLButtonElement>) {
    if (pausedRef.current || busy.current || done.current || weightsRef.current.length >= scoopCount) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* capture is optional; hold still starts */
    }
    holdAt.current = elapsedRef.current;
    setHolding(true);
    setLive(0);
  }

  function endHold() {
    if (!holding || busy.current || done.current || pausedRef.current) return;
    const kg = scoopWeight(elapsedRef.current - holdAt.current, weightsRef.current.length, spec.halfMs, spec.lastHalfMs);
    const next = [...weightsRef.current, kg];
    const sum = next.reduce((acc, value) => acc + value, 0);
    weightsRef.current = next;
    scoopIndexRef.current = next.length;
    setWeights(next);
    setHolding(false);
    setLive(kg);
    busy.current = true;
    setDumping(true);
    dumpTimer.current = window.setTimeout(() => {
      busy.current = false;
      setDumping(false);
      setLive(0);
      if (next.length < scoopCount) {
        flash("ok", `${scoopOrdinal(next.length - 1)} ${kg}kg`, scoopRemainLabel(sum));
      } else {
        finish(next);
      }
    }, SCOOP_DUMP_MS);
  }

  const remain = Math.ceil(Math.max(0, limitMs - elapsed) / 1000);
  const speech = dumping ? "덤프에 붓는 중" : holding ? `${live}kg에서 손을 떼세요` : "버튼을 누른 만큼 흙이 담깁니다";
  const shownKg = holding || dumping ? live : 0;

  if (screen === "expo") {
    return (
      <PlanStage bg={PLAN_ART.scoopScreen} className="yk-plan-scoop is-expo">
        <span className="yk-plan-cover is-scoop-load">{`${total}kg`}</span>
        <span className="yk-plan-cover is-scoop-step">{scoopOrdinal(scoopIndex)}</span>
        <div className="yk-plan-scoop-gauge" aria-hidden>
          <i ref={fillRef} />
          <b ref={kgRef}>{shownKg}kg</b>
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
        <PlayVerdict beat={beat} title={title} detail={detail} />
        <span className="yk-sr-only">목표 {targetKg}kg</span>
      </PlanStage>
    );
  }

  return (
    <PlanStage bg={PLAN_ART.scoopPlay} className="yk-plan-scoop yk-lux">
      <LuxHud
        items={[
          { label: "남은 시간", value: `${remain}초` },
          { label: "적재", value: `${total}kg`, gold: true },
          { label: "목표", value: `${targetKg}kg` },
        ]}
      />
      <p className="yk-lux-banner">{`${stage}스테이지 · ${scoopOrdinal(scoopIndex)}`}</p>
      <PlayBoard mode="scoop" />
      <DirtPile fill={1 - Math.min(0.55, total / 1800)} beat={beat} />
      <div
        className={`yk-scoop-cast-live${holding ? " is-hold" : ""}${dumping ? " is-dump" : ""}${beat === "ok" || beat === "win" ? " is-ok" : ""}`}
        style={boxStyle(SCOOP_LAYOUT.excavator, PLAN_SCOOP)}
      >
        <PlayCastStage
          brandId="yanmar"
          working={holding || dumping}
          driving={false}
          scale={1.22}
          scoopPhaseRef={scoopPhaseRef}
          scoopFillRef={scoopFillRef}
        />
      </div>
      <div className="yk-scoop-truck-wrap" style={boxStyle(SCOOP_LAYOUT.truck, PLAN_SCOOP)}>
        <PlanSprite
          src={PLAN_ART.scoopTruck}
          className={`yk-scoop-truck${dumping ? " is-dump" : ""}${beat === "ok" || beat === "win" ? " is-ok" : ""}`}
        />
        <div className={`yk-scoop-hopper${dumping ? " is-pour" : ""}`} aria-hidden>
          <svg viewBox="0 0 160 64" preserveAspectRatio="none">
            <path d="M10 20 L24 8 H136 L150 20 L144 58 H16 Z" fill="#8a5a2c" />
            <path d="M22 24 L32 14 H128 L138 24 L134 50 H26 Z" fill="#3a2414" />
            <path d="M22 24 L32 14 H128 L138 24" fill="none" stroke="#f3d7a4" strokeWidth="2.4" />
            <path d="M16 58 H144" stroke="#d4a05a" strokeWidth="3.2" />
          </svg>
          <div className={`yk-scoop-bed${dumping ? " is-pour" : ""}`}>
            {dumping ? <i /> : null}
            {bedFill > 0.02 ? <b style={{ transform: `translateX(-50%) scale(${0.42 + bedFill * 0.7})` }} /> : null}
          </div>
        </div>
      </div>
      <PlayVerdict beat={beat} title={title} detail={detail} />
      <LuxDock>
        <div className="yk-lux-gauge" aria-hidden>
          <i ref={fillRef} />
          <b ref={kgRef}>{shownKg}kg</b>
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
