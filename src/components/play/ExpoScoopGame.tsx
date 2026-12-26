"use client";

import { useEffect, useRef, useState } from "react";
import {
  SCOOP_COUNT,
  SCOOP_LIMIT_MS,
  scoopLabel,
  scoopPoints,
  scoopRemainLabel,
  scoopWeight,
} from "@/src/game/play/scoop";
import { scoopOrdinal } from "@/src/game/play/plan";
import { readExpoRank, type ExpoScoopBoard } from "@/src/game/play/expoRank";
import { ExpoPlayScene } from "./ExpoSceneArt";
import { ExpoRankBoard } from "./ExpoRankBoard";
import {
  DUMP_BED_YAW,
  ExpoDirtPile,
  PlayCastStage,
  PlayDumpStage,
  YANMAR_DIG_YAW,
  YANMAR_DUMP_YAW,
  type ScoopPhase,
} from "./PlayCastStage";
import { PLAY_RESULT_MS, PlayVerdict, usePlayBeat } from "./PlayVerdict";
import { usePlayClock } from "./usePlayClock";
import { useScoopGauge } from "./useScoopGauge";

const EXPO_DUMP_MS = 2400;
const EMPTY_BOARD: ExpoScoopBoard = { v: 2, entries: [], cumulative: 0, plays: 0 };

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

function BucketIcon() {
  return (
    <svg className="yk-expo-dig-ico" viewBox="0 0 72 56" aria-hidden>
      <path d="M10 10 H62 L54 46 H18 Z" fill="#4b5563" stroke="#111827" strokeWidth="3" />
      <ellipse cx="36" cy="16" rx="22" ry="8" fill="#8a5424" />
      <circle cx="28" cy="14" r="5" fill="#a16207" />
      <circle cx="42" cy="13" r="4" fill="#7a4518" />
    </svg>
  );
}

function HandIcon() {
  return (
    <svg className="yk-expo-hand-ico" viewBox="0 0 72 72" aria-hidden>
      <path
        d="M28 8 C28 4 36 4 36 10 V34 H40 C46 34 48 40 44 44 L40 48 V58 C40 64 32 66 26 62 L12 50 C8 46 10 40 16 40 H22 V28 C22 22 28 22 28 28 Z"
        fill="#fff"
        stroke="#d6d3d1"
        strokeWidth="2"
      />
      <path d="M48 18 L60 10" stroke="#ffe14a" strokeWidth="4" strokeLinecap="round" />
      <path d="M52 26 L66 24" stroke="#ffe14a" strokeWidth="4" strokeLinecap="round" />
      <path d="M50 34 L64 38" stroke="#ffe14a" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function ExpoScoopGame({
  onDone,
  onMain,
}: {
  onDone: (result: { loads: number; score: number; clearedMs: number; label: string }) => void;
  onMain: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const [panel, setPanel] = useState<"how" | "rank" | null>(null);
  const [board, setBoard] = useState<ExpoScoopBoard>(EMPTY_BOARD);
  const { elapsed, elapsedRef, pausedRef } = usePlayClock(paused);
  const [weights, setWeights] = useState<number[]>([]);
  const [live, setLive] = useState(0);
  const [holding, setHolding] = useState(false);
  const [dumping, setDumping] = useState(false);
  const [haul, setHaul] = useState<"lift" | "approach" | "pour" | null>(null);
  const holdAt = useRef(0);
  const weightsRef = useRef<number[]>([]);
  const scoopPhaseRef = useRef<ScoopPhase>("idle");
  const haulTimers = useRef<number[]>([]);
  const scoopFillRef = useRef(0);
  const yawRef = useRef(YANMAR_DIG_YAW);
  const busy = useRef(false);
  const done = useRef(false);
  const dumpTimer = useRef<number | null>(null);
  const resultTimer = useRef<number | null>(null);
  const scoopIndexRef = useRef(0);
  const { beat, title, detail, flash } = usePlayBeat();
  const { fillRef, kgRef, pinRef } = useScoopGauge({
    holding,
    paused,
    dumping,
    lockedKg: live,
    holdAt,
    elapsedRef,
    scoopIndexRef,
  });

  const total = weights.reduce((sum, value) => sum + value, 0);
  const scoopIndex = Math.min(weights.length, SCOOP_COUNT - 1);
  scoopIndexRef.current = weightsRef.current.length;
  scoopPhaseRef.current = holding
    ? "dig"
    : haul === "pour"
      ? "dump"
      : haul
        ? "carry"
        : "idle";
  scoopFillRef.current = holding || dumping ? Math.min(1, live / 500) : 0;
  yawRef.current = haul === "approach" || haul === "pour" ? YANMAR_DUMP_YAW : YANMAR_DIG_YAW;
  const bedFill = Math.min(1, total / 1000);
  const shownKg = holding || dumping ? live : 0;
  const loadKg = holding ? total + live : total;

  useEffect(() => {
    setBoard(readExpoRank());
  }, [panel]);

  function finish(next: number[]) {
    if (done.current) return;
    done.current = true;
    const sum = next.reduce((acc, value) => acc + value, 0);
    flash("win", `${scoopPoints(sum).toLocaleString("ko-KR")}점`, `합계 ${sum}kg · ${scoopLabel(sum)}`, PLAY_RESULT_MS);
    resultTimer.current = window.setTimeout(() => {
      onDone({
        loads: Math.max(1, next.length),
        score: sum,
        clearedMs: elapsedRef.current,
        label: scoopLabel(sum),
      });
    }, PLAY_RESULT_MS);
  }

  useEffect(() => {
    if (paused) return;
    if (holding && !busy.current) {
      setLive(scoopWeight(elapsed - holdAt.current, weightsRef.current.length));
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
      if (resultTimer.current != null) window.clearTimeout(resultTimer.current);
      haulTimers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  function startHold(event: React.PointerEvent<HTMLButtonElement>) {
    if (pausedRef.current || busy.current || done.current || weightsRef.current.length >= SCOOP_COUNT) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* optional */
    }
    holdAt.current = elapsedRef.current;
    setHolding(true);
    setLive(0);
  }

  function endHold() {
    if (!holding || busy.current || done.current || pausedRef.current) return;
    const kg = scoopWeight(elapsedRef.current - holdAt.current, weightsRef.current.length);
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
    if (next.length < SCOOP_COUNT) {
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
      if (next.length >= SCOOP_COUNT) finish(next);
    }, EXPO_DUMP_MS);
  }

  const speech = dumping
    ? haul === "pour"
      ? "덤프에 붓는 중!"
      : "덤프로 옮기는 중!"
    : holding
      ? `${live}kg · 손을 떼세요!`
      : "꾹 누르고, 손을 떼요!";

  return (
    <section className="yk-expo-stage">
      <ExpoPlayScene holding={holding || dumping} />
      <ExpoDirtPile />
      <div className={`yk-expo-cast-play${holding ? " is-hold" : ""}${haul === "approach" || haul === "pour" ? " is-dump" : ""}`}>
        <PlayCastStage
          brandId="yanmar"
          working={holding || dumping}
          driving={haul === "approach"}
          yaw={YANMAR_DIG_YAW}
          yawRef={yawRef}
          scoopPhaseRef={scoopPhaseRef}
          scoopFillRef={scoopFillRef}
        />
      </div>
      <div className={`yk-expo-truck${haul === "pour" ? " is-dump" : ""}`} aria-hidden>
        <PlayDumpStage fill={bedFill} yaw={DUMP_BED_YAW} />
        <div className={`yk-scoop-bed${haul === "pour" ? " is-pour" : ""}`}>{haul === "pour" ? <i /> : null}</div>
      </div>

      <header className="yk-expo-hud">
        <div className="yk-expo-badge is-goal">
          <TargetIcon />
          <span>
            목표 <b>1,000kg</b>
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

      <p className="yk-expo-step">{scoopOrdinal(scoopIndex)}</p>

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

      <button
        type="button"
        className={`yk-expo-dig${holding ? " is-hold" : ""}`}
        aria-label="흙 담기"
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerCancel={() => {
          if (!holding || busy.current || done.current) return;
          setHolding(false);
          setLive(0);
        }}
      >
        <BucketIcon />
        <strong>흙 담기</strong>
        <HandIcon />
      </button>

      {paused ? (
        <div className="yk-expo-pause-layer">
          <strong>일시정지</strong>
          <button type="button" className="yk-expo-start" onClick={() => setPaused(false)}>
            계속하기
          </button>
          <div className="yk-expo-card-row">
            <button
              type="button"
              className="yk-expo-card-sub"
              onClick={() => {
                setPanel("rank");
              }}
            >
              랭킹
            </button>
            <button
              type="button"
              className="yk-expo-card-sub"
              onClick={() => {
                setPanel("how");
              }}
            >
              게임 방법
            </button>
          </div>
          <button type="button" className="yk-expo-card-sub" onClick={onMain}>
            메인
          </button>
        </div>
      ) : null}

      {panel === "how" ? (
        <div className="yk-expo-card">
          <p>게임 방법</p>
          <h2>신의 한 삽</h2>
          <p>흙 담기를 누르고 있는 동안 무게가 오르내립니다. 손을 떼면 그 무게가 담기고, 세 삽의 합계를 1,000kg에 맞추면 됩니다. 합계는 점수로 바뀝니다. 딱 1,000kg이면 1,000점, 1kg 차이마다 5점이 깎이고 0점 아래로는 내려가지 않습니다.</p>
          <button type="button" className="yk-expo-card-sub" onClick={() => setPanel(null)}>
            닫기
          </button>
        </div>
      ) : null}

      {panel === "rank" ? (
        <div className="yk-expo-card yk-expo-rank-card">
          <ExpoRankBoard board={board} />
          <button type="button" className="yk-expo-card-sub" onClick={() => setPanel(null)}>
            닫기
          </button>
        </div>
      ) : null}
    </section>
  );
}
