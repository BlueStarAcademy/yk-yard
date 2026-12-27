"use client";

import { useEffect, useRef, useState } from "react";
import { buildRunnerCourse, type RunnerItem } from "@/src/game/play/runner";
import { runnerStageSpec } from "@/src/lib/job-stages";
import type { PlayDonePayload } from "@/src/game/play/result";
import { FARM_LAYOUT, PLAN_ART, PLAN_FARM, boxStyle } from "@/src/game/play/plan";
import { PlanPause, PlanStage } from "./PlanChrome";
import { PlayBoard } from "./PlayBoard";
import { PlayCastStage } from "./PlayCastStage";
import { LuxDock, LuxHud } from "./PlayLux";
import { PlayStageChip } from "./PlayStageChip";
import { PLAY_RESULT_MS, PlayVerdict, usePlayBeat } from "./PlayVerdict";
import { FarmGate, FarmHay, FarmRock } from "./PlayWorkBits";
import { usePlayClock } from "./usePlayClock";

function laneX(lane: number, depth: number) {
  const near = [33, 50, 67];
  const far = [43, 50, 57];
  return far[lane] + (near[lane] - far[lane]) * (1 - depth);
}

function RunnerMark({ kind, variant }: { kind: RunnerItem["kind"]; variant: number }) {
  if (kind === "rock") return <FarmRock />;
  if (kind === "gate") return <FarmGate />;
  return <FarmHay variant={variant} />;
}

export function RunnerGame({
  onDone,
  stage = 1,
}: {
  onDone: (result: PlayDonePayload) => void;
  stage?: number;
}) {
  const spec = runnerStageSpec(stage);
  const course = useRef<RunnerItem[]>(
    buildRunnerCourse({ limitMs: spec.limitMs, gapMs: spec.gapMs, obstacleEvery: spec.obstacleEvery }),
  );
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef } = usePlayClock(paused);
  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [hay, setHay] = useState(0);
  const [hits, setHits] = useState(0);
  const [seen, setSeen] = useState<number[]>([]);
  const laneRef = useRef<0 | 1 | 2>(1);
  const hayRef = useRef(0);
  const hayGotRef = useRef(0);
  const hayMissRef = useRef(0);
  const hitsRef = useRef(0);
  const judged = useRef(new Set<number>());
  const startX = useRef<number | null>(null);
  const done = useRef(false);
  const resultTimer = useRef<number | null>(null);
  const pausedRef = useRef(paused);
  const { beat, title, detail, flash } = usePlayBeat();
  pausedRef.current = paused;

  function finish() {
    if (done.current) return;
    done.current = true;
    const won = hayRef.current >= spec.need;
    flash(won ? "win" : "lose", won ? "성공!" : "실패!", `건초 ${hayRef.current}개`);
    resultTimer.current = window.setTimeout(() => {
      onDone({
        loads: hayRef.current,
        score: hayRef.current,
        clearedMs: elapsedRef.current,
        label: `건초 ${hayRef.current}개`,
        successes: hayGotRef.current,
        misses: hayMissRef.current + hitsRef.current,
      });
    }, PLAY_RESULT_MS);
  }

  useEffect(() => {
    if (paused || done.current) return;
    const now = elapsed;
    for (const item of course.current) {
      if (judged.current.has(item.id) || now < item.atMs) continue;
      judged.current.add(item.id);
      setSeen((current) => [...current, item.id]);
      if (item.lane !== laneRef.current) {
        if (item.kind === "hay") hayMissRef.current += 1;
        continue;
      }
      if (item.kind === "hay") {
        hayGotRef.current += 1;
        hayRef.current += 1;
        setHay(hayRef.current);
        flash("ok", "성공", "건초 수집");
      } else {
        hitsRef.current += 1;
        hayRef.current = Math.max(0, hayRef.current - 5);
        setHits(hitsRef.current);
        setHay(hayRef.current);
        flash("bad", "실패", "장애물에 부딪혔습니다");
      }
    }
    if (now >= spec.limitMs) finish();
  }, [elapsed, flash, paused, spec.limitMs, spec.need]);

  useEffect(() => {
    return () => {
      if (resultTimer.current != null) window.clearTimeout(resultTimer.current);
    };
  }, []);

  function shift(dir: -1 | 1) {
    if (pausedRef.current) return;
    const next = Math.max(0, Math.min(2, laneRef.current + dir)) as 0 | 1 | 2;
    laneRef.current = next;
    setLane(next);
  }

  const visible = course.current.filter((item) => item.atMs > elapsed - 200 && item.atMs < elapsed + 2200);
  const rigWidth = 36;
  const rigLeft = laneX(lane, 0.06) - rigWidth / 2;

  return (
    <PlanStage
      bg={PLAN_ART.farmPlay}
      className="yk-plan-farm yk-lux"
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest("button, .yk-lux-dock, .yk-lux-pause")) return;
        startX.current = event.clientX;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* capture is optional */
        }
      }}
      onPointerUp={(event) => {
        if (startX.current == null) return;
        const dx = event.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) < 24) return;
        shift(dx > 0 ? 1 : -1);
      }}
      onPointerCancel={() => {
        startX.current = null;
      }}
    >
      <LuxHud
        items={[
          { label: "남은 시간", value: `${Math.ceil(Math.max(0, spec.limitMs - elapsed) / 1000)}초` },
          { label: "건초", value: `${hay}/${spec.need}`, gold: true },
        ]}
      />
      <PlayStageChip stage={stage} />
      <PlayBoard mode="runner" />
      {visible.map((item) => {
        const depth = Math.max(0, Math.min(1, (item.atMs - elapsed) / 2200));
        const width = item.kind === "gate" ? 34 - depth * 14 : item.kind === "rock" ? 20 - depth * 7 : 30 - depth * 11;
        const height = item.kind === "gate" ? 17 - depth * 6.4 : item.kind === "rock" ? 13.5 - depth * 4.8 : 20 - depth * 7.4;
        return (
          <div
            key={item.id}
            className={`yk-farm-piece is-${item.kind}${seen.includes(item.id) ? " is-hit" : ""}`}
            style={{
              left: `${laneX(item.lane, depth)}%`,
              top: `${32 + (1 - depth) * 34}%`,
              width: `${width}%`,
              height: `${height}%`,
              zIndex: Math.round(6 + (1 - depth) * 5),
            }}
          >
            <RunnerMark kind={item.kind} variant={item.id} />
          </div>
        );
      })}
      <div
        className={`yk-farm-rig yk-farm-cast${beat === "ok" || beat === "win" ? " is-ok" : ""}${beat === "bad" || beat === "lose" ? " is-bad" : ""}`}
        style={{
          ...boxStyle(FARM_LAYOUT.rig, PLAN_FARM),
          left: `${rigLeft}%`,
          width: `${rigWidth}%`,
        }}
      >
        <PlayCastStage brandId="johndeere" driving working view="rear" scale={1.1} />
      </div>
      <PlayVerdict beat={beat} title={title} detail={detail} />
      <LuxDock>
        <p className="yk-lux-speech">좌우로 밀거나 아래 버튼으로 차선을 바꿉니다</p>
        <div className="yk-lux-row">
          <button type="button" className="yk-lux-cta is-sub" onClick={() => shift(-1)}>
            왼쪽
          </button>
          <button type="button" className="yk-lux-cta is-sub" onClick={() => shift(1)}>
            오른쪽
          </button>
        </div>
      </LuxDock>
      <span className="yk-sr-only">충돌 {hits}</span>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}
