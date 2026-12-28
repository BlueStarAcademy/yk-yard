"use client";

import { useEffect, useRef, useState } from "react";
import { scoopStageSpec } from "@/src/lib/job-stages";
import {
  SCOOP_DUMP_MS,
  scoopLabel,
  scoopRemainLabel,
  scoopWeight,
} from "@/src/game/play/scoop";
import { scoopOrdinal } from "@/src/game/play/plan";
import {
  DUMP_BED_YAW,
  PlayCastStage,
  PlayDumpStage,
  YANMAR_DIG_YAW,
  YANMAR_DUMP_YAW,
  type ScoopPhase,
} from "./PlayCastStage";
import { PlayStageChip } from "./PlayStageChip";
import { PLAY_RESULT_MS, PlayVerdict, usePlayBeat } from "./PlayVerdict";
import { usePlayClock } from "./usePlayClock";
import { useScoopGauge } from "./useScoopGauge";
import type { PlayDonePayload } from "@/src/game/play/result";

const YARD_DUMP_MS = 2400;

function TargetIcon() {
  return (
    <svg className="yk-expo-badge-ico" viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="20" fill="#fff" />
      <circle cx="24" cy="24" r="15" fill="#ef4444" />
      <circle cx="24" cy="24" r="9" fill="#fff" />
      <circle cx="24" cy="24" r="4.5" fill="#ef4444" />
      <path d="M34 8 L40 4 L38 12 Z" fill="#f5c518" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg className="yk-expo-badge-ico" viewBox="0 0 48 48" aria-hidden>
      <rect x="4" y="16" width="24" height="16" rx="3" fill="#ffd23a" />
      <rect x="26" y="20" width="16" height="12" rx="3" fill="#f5b400" />
      <circle cx="14" cy="34" r="5" fill="#1f2937" />
      <circle cx="34" cy="34" r="5" fill="#1f2937" />
      <circle cx="34" cy="24" r="2.2" fill="#1d4ed8" />
    </svg>
  );
}

export function ScoopGame({
  onDone,
  stage = 1,
}: {
  onDone: (result: PlayDonePayload) => void;
  stage?: number;
}) {
  const spec = scoopStageSpec(stage);
  const scoopCount = spec.count;
  const targetKg = spec.targetKg;
  const limitMs = spec.limitMs;
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef, pausedRef } = usePlayClock(paused);
  const [weights, setWeights] = useState<number[]>([]);
  const [live, setLive] = useState(0);
  const [holding, setHolding] = useState(false);
  const [dumping, setDumping] = useState(false);
  const [haul, setHaul] = useState<"lift" | "approach" | "pour" | null>(null);
  const holdAt = useRef(0);
  const holdingRef = useRef(false);
  const weightsRef = useRef<number[]>([]);
  const scoopPhaseRef = useRef<ScoopPhase>("idle");
  const haulTimers = useRef<number[]>([]);
  const scoopFillRef = useRef(0);
  const yawRef = useRef(YANMAR_DIG_YAW);
  const scoopIndexRef = useRef(0);
  const busy = useRef(false);
  const done = useRef(false);
  const dumpTimer = useRef<number | null>(null);
  const resultTimer = useRef<number | null>(null);
  const { beat, title, detail, flash } = usePlayBeat();
  const { fillRef, kgRef, pinRef } = useScoopGauge({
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
  scoopPhaseRef.current = holding ? "dig" : haul === "pour" ? "dump" : haul ? "carry" : "idle";
  scoopFillRef.current = holding || dumping ? Math.min(1, live / 500) : 0;
  yawRef.current = haul === "approach" || haul === "pour" ? YANMAR_DUMP_YAW : YANMAR_DIG_YAW;
  const bedFill = Math.min(1, (dumping && haul !== "pour" ? total - live : total) / targetKg);
  const shownKg = holding || dumping ? live : 0;
  const loadKg = holding ? total + live : total;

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
    if (!paused || !holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    setLive(0);
  }, [paused]);

  useEffect(() => {
    return () => {
      if (dumpTimer.current != null) window.clearTimeout(dumpTimer.current);
      if (resultTimer.current != null) window.clearTimeout(resultTimer.current);
      haulTimers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  function startHold(event: React.PointerEvent<HTMLElement>) {
    if (pausedRef.current || busy.current || done.current || holdingRef.current) return;
    if (weightsRef.current.length >= scoopCount) return;
    const target = event.target as HTMLElement;
    if (target.closest(".yk-expo-pause, .yk-expo-pause-layer")) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* capture is optional; hold still starts */
    }
    holdAt.current = elapsedRef.current;
    holdingRef.current = true;
    setHolding(true);
    setLive(0);
  }

  function endHold() {
    if (!holdingRef.current || busy.current || done.current || pausedRef.current) return;
    holdingRef.current = false;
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
    setHaul("lift");
    if (next.length < scoopCount) {
      flash("ok", `${scoopOrdinal(next.length - 1)} ${kg}kg`, scoopRemainLabel(sum));
    }
    haulTimers.current.forEach((id) => window.clearTimeout(id));
    haulTimers.current = [
      window.setTimeout(() => setHaul("approach"), 420),
      window.setTimeout(() => setHaul("pour"), 1180),
    ];
    dumpTimer.current = window.setTimeout(() => {
      busy.current = false;
      setDumping(false);
      setHaul(null);
      setLive(0);
      if (next.length >= scoopCount) finish(next);
    }, Math.max(SCOOP_DUMP_MS, YARD_DUMP_MS));
  }

  const speech = dumping
    ? haul === "pour"
      ? "덤프에 붓는 중!"
      : "덤프로 옮기는 중!"
    : holding
      ? `${live}kg · 손을 떼세요!`
      : "화면을 꾹 누르고 타이밍에 맞춰 손을 떼세요!";

  return (
    <section
      className="yk-expo-stage yk-yard-scoop"
      onPointerDown={startHold}
      onPointerUp={endHold}
      onPointerCancel={() => {
        if (!holdingRef.current || busy.current || done.current) return;
        holdingRef.current = false;
        setHolding(false);
        setLive(0);
      }}
    >
      <img
        className="yk-expo-scene"
        src="/images/play/expo/play-bg.webp?v=clay2"
        alt=""
        draggable={false}
      />
      <div className={`yk-expo-cast-play${holding ? " is-hold" : ""}${haul === "approach" || haul === "pour" ? " is-dump" : ""}`}>
        <PlayCastStage
          brandId="yanmar"
          working={holding || dumping}
          driving={haul === "approach"}
          yaw={YANMAR_DIG_YAW}
          yawRef={yawRef}
          scoopPhaseRef={scoopPhaseRef}
          scoopFillRef={scoopFillRef}
          scoopGround
        />
      </div>
      <div className={`yk-expo-truck${haul === "pour" ? " is-dump is-pour" : ""}`} aria-hidden>
        <PlayDumpStage fill={bedFill} yaw={DUMP_BED_YAW} settle={haul === "pour"} />
        <div className={`yk-scoop-bed${haul === "pour" ? " is-pour" : ""}`}>{haul === "pour" ? <i /> : null}</div>
      </div>

      <header className="yk-expo-hud">
        <div className="yk-expo-badge is-goal">
          <TargetIcon />
          <span>
            목표 <b>{targetKg.toLocaleString("ko-KR")}kg</b>
          </span>
        </div>
        <div className="yk-expo-badge is-load">
          <TruckIcon />
          <span>
            적재 <b>{loadKg}kg</b>
          </span>
        </div>
        <button
          type="button"
          className="yk-expo-pause"
          aria-label={paused ? "계속하기" : "일시정지"}
          onClick={() => setPaused((value) => !value)}
        >
          <i />
          <i />
        </button>
      </header>

      <PlayStageChip stage={stage} hint={scoopOrdinal(scoopIndex)} />

      <div className="yk-expo-gauge" aria-hidden>
        <span className="yk-expo-gauge-pin" ref={pinRef} />
        <div className="yk-expo-gauge-track">
          <i ref={fillRef} />
          <b ref={kgRef}>{shownKg}kg</b>
          <em>500kg</em>
          <span className="yk-expo-ticks">
            {Array.from({ length: 9 }, (_, index) => (
              <u key={index} />
            ))}
          </span>
        </div>
      </div>

      <p className="yk-expo-speech">{speech}</p>
      <PlayVerdict beat={beat} title={title} detail={detail} />

      {paused ? (
        <div className="yk-expo-pause-layer">
<div className="yk-modal-pause-content">
          <strong>일시정지</strong>
          <button type="button" className="yk-expo-start" onClick={() => setPaused(false)}>
            계속하기
          </button>
        </div>
</div>
      ) : null}
    </section>
  );
}
