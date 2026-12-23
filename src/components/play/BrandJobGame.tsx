"use client";

import { useEffect, useRef, useState } from "react";
import type { JobMode } from "@/src/lib/balance";
import { MODE_PLAY_ART } from "@/src/game/play/plan";
import { PlanPause, PlanStage } from "./PlanChrome";
import { PlayCastStage } from "./PlayCastStage";
import { usePlayClock } from "./usePlayClock";

type Done = (result: { loads: number; score: number; clearedMs: number; label: string }) => void;

const PILES = ["흙", "골재", "잔해"] as const;
const ROCKS = [
  { id: "s", label: "작은 돌" },
  { id: "m", label: "중간 돌" },
  { id: "l", label: "큰 돌" },
] as const;

function ease(level: number) {
  return Math.max(0, Math.min(4, (Math.floor(level) || 1) - 1));
}

function BrandFieldCast({
  brandId,
  mode,
  driving,
  working,
}: {
  brandId: string;
  mode: JobMode;
  driving: boolean;
  working: boolean;
}) {
  return (
    <div className={`yk-brand-job-cast is-field is-${mode}`}>
      <PlayCastStage brandId={brandId} working={working} driving={driving} />
    </div>
  );
}

export function BrandJobGame({
  mode,
  brandId,
  level,
  onDone,
}: {
  mode: JobMode;
  brandId: string;
  level: number;
  onDone: Done;
}) {
  if (mode === "compact") return <CompactGame brandId={brandId} level={level} onDone={onDone} />;
  if (mode === "mill") return <MillGame brandId={brandId} level={level} onDone={onDone} />;
  if (mode === "pave") return <PaveGame brandId={brandId} level={level} onDone={onDone} />;
  if (mode === "haul") return <HaulGame brandId={brandId} level={level} onDone={onDone} />;
  return <CrushGame brandId={brandId} level={level} onDone={onDone} />;
}

function CompactGame({ brandId, level, onDone }: { brandId: string; level: number; onDone: Done }) {
  const limit = 24000;
  const need = 8;
  const window = 16 + ease(level) * 2;
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef } = usePlayClock(paused);
  const [hits, setHits] = useState(0);
  const [miss, setMiss] = useState(0);
  const hitsRef = useRef(0);
  const done = useRef(false);
  const zone = 28 + ((hits * 17) % 48);
  const marker = ((elapsed % 1400) / 1400) * 100;

  function finish() {
    if (done.current) return;
    done.current = true;
    onDone({
      loads: hitsRef.current,
      score: hitsRef.current,
      clearedMs: Math.max(elapsedRef.current, 8000),
      label: `다짐 ${hitsRef.current}회`,
    });
  }

  useEffect(() => {
    if (paused || done.current) return;
    if (elapsed >= limit || hitsRef.current >= need) finish();
  }, [elapsed, paused]);

  function tap() {
    if (paused || done.current) return;
    if (Math.abs(marker - zone) <= window / 2) {
      hitsRef.current += 1;
      setHits(hitsRef.current);
    } else {
      setMiss((value) => value + 1);
    }
  }

  return (
    <PlanStage bg={MODE_PLAY_ART.compact} className="yk-brand-job">
      <BrandFieldCast brandId={brandId} mode="compact" driving={false} working />
      <div className="yk-brand-job-card">
        <p className="yk-brand-job-kicker">한 줄 다짐 · Lv.{level}</p>
        <strong>
          {hits}/{need} · {Math.ceil(Math.max(0, limit - elapsed) / 1000)}초
        </strong>
        <div className="yk-brand-meter" aria-hidden>
          <i className="is-zone" style={{ left: `${zone - window / 2}%`, width: `${window}%` }} />
          <b style={{ left: `${marker}%` }} />
        </div>
        <p>빛나는 구간에서 다짐을 누르세요. 빗나감 {miss}</p>
        <button type="button" className="yk-play-action" onClick={tap}>
          다짐
        </button>
      </div>
      <button type="button" className="yk-brand-pause" onClick={() => setPaused((value) => !value)}>
        {paused ? "계속" : "정지"}
      </button>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}

function MillGame({ brandId, level, onDone }: { brandId: string; level: number; onDone: Done }) {
  const limit = 28000;
  const passes = 4;
  const band = 10 + ease(level) * 2;
  const target = 52;
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef, pausedRef } = usePlayClock(paused);
  const [holding, setHolding] = useState(false);
  const [depth, setDepth] = useState(0);
  const [good, setGood] = useState(0);
  const [pass, setPass] = useState(0);
  const holdAt = useRef(0);
  const goodRef = useRef(0);
  const passRef = useRef(0);
  const done = useRef(false);

  function finish() {
    if (done.current) return;
    done.current = true;
    onDone({
      loads: goodRef.current,
      score: goodRef.current,
      clearedMs: Math.max(elapsedRef.current, 5000),
      label: `절삭 ${goodRef.current}켜`,
    });
  }

  useEffect(() => {
    if (paused || done.current) return;
    if (holding) {
      setDepth(Math.min(100, ((elapsed - holdAt.current) / 1600) * 100));
    }
    if (elapsed >= limit || passRef.current >= passes) finish();
  }, [elapsed, holding, paused]);

  function startHold() {
    if (pausedRef.current || done.current || holding) return;
    holdAt.current = elapsedRef.current;
    setHolding(true);
    setDepth(0);
  }

  function endHold() {
    if (!holding || done.current || pausedRef.current) return;
    const nextDepth = Math.min(100, ((elapsedRef.current - holdAt.current) / 1600) * 100);
    const hit = Math.abs(nextDepth - target) <= band;
    if (hit) {
      goodRef.current += 1;
      setGood(goodRef.current);
    }
    passRef.current += 1;
    setPass(passRef.current);
    setHolding(false);
    setDepth(nextDepth);
  }

  return (
    <PlanStage bg={MODE_PLAY_ART.mill} className="yk-brand-job">
      <BrandFieldCast brandId={brandId} mode="mill" driving={!holding} working={holding} />
      <div className="yk-brand-job-card">
        <p className="yk-brand-job-kicker">노면 한 켜 · Lv.{level}</p>
        <strong>
          {pass}/{passes} · 맞춤 {good} · {Math.ceil(Math.max(0, limit - elapsed) / 1000)}초
        </strong>
        <div className="yk-brand-meter is-depth" aria-hidden>
          <i className="is-zone" style={{ left: `${target - band}%`, width: `${band * 2}%` }} />
          <b style={{ left: `${depth}%` }} />
        </div>
        <p>목표 깊이 {target}에서 손을 떼세요.</p>
        <button
          type="button"
          className="yk-play-action"
          onPointerDown={startHold}
          onPointerUp={endHold}
          onPointerCancel={endHold}
        >
          절삭
        </button>
      </div>
      <button type="button" className="yk-brand-pause" onClick={() => setPaused((value) => !value)}>
        {paused ? "계속" : "정지"}
      </button>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}

function PaveGame({ brandId, level, onDone }: { brandId: string; level: number; onDone: Done }) {
  const limit = 20000;
  const band = 16 + ease(level) * 2;
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef } = usePlayClock(paused);
  const [tilt, setTilt] = useState(8);
  const [steady, setSteady] = useState(0);
  const tiltRef = useRef(8);
  const steadyRef = useRef(0);
  const done = useRef(false);
  const last = useRef(0);

  function finish() {
    if (done.current) return;
    done.current = true;
    const loads = Math.min(40, Math.round(steadyRef.current / 500));
    onDone({
      loads,
      score: loads,
      clearedMs: Math.max(elapsedRef.current, 12000),
      label: `포설 ${loads}점`,
    });
  }

  useEffect(() => {
    if (paused || done.current) return;
    const dt = last.current ? elapsed - last.current : 0;
    last.current = elapsed;
    const drift = Math.sin(elapsed / 420) * 0.045 * dt + (tiltRef.current > 0 ? 0.012 : -0.012) * dt;
    tiltRef.current = Math.max(-48, Math.min(48, tiltRef.current + drift));
    setTilt(tiltRef.current);
    if (Math.abs(tiltRef.current) <= band) {
      steadyRef.current += dt;
      setSteady(steadyRef.current);
    }
    if (elapsed >= limit) finish();
  }, [band, elapsed, paused]);

  function nudge(dir: -1 | 1) {
    if (paused || done.current) return;
    tiltRef.current = Math.max(-48, Math.min(48, tiltRef.current + dir * (10 + ease(level))));
    setTilt(tiltRef.current);
  }

  return (
    <PlanStage bg={MODE_PLAY_ART.pave} className="yk-brand-job">
      <BrandFieldCast brandId={brandId} mode="pave" driving working />
      <div className="yk-brand-job-card">
        <p className="yk-brand-job-kicker">곧은 포설 · Lv.{level}</p>
        <strong>
          안정 {Math.round(steady / 1000)}초 · {Math.ceil(Math.max(0, limit - elapsed) / 1000)}초
        </strong>
        <div className="yk-brand-meter" aria-hidden>
          <i className="is-zone" style={{ left: `${50 - band}%`, width: `${band * 2}%` }} />
          <b style={{ left: `${50 + tilt}%` }} />
        </div>
        <p>스크리드를 가운데에 맞추세요.</p>
        <div className="yk-brand-job-row">
          <button type="button" className="yk-play-action" onClick={() => nudge(-1)}>
            왼쪽
          </button>
          <button type="button" className="yk-play-action" onClick={() => nudge(1)}>
            오른쪽
          </button>
        </div>
      </div>
      <button type="button" className="yk-brand-pause" onClick={() => setPaused((value) => !value)}>
        {paused ? "계속" : "정지"}
      </button>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}

function HaulGame({ brandId, level, onDone }: { brandId: string; level: number; onDone: Done }) {
  const limit = 22000;
  const rounds = 10;
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef } = usePlayClock(paused);
  const [round, setRound] = useState(0);
  const [hits, setHits] = useState(0);
  const [target, setTarget] = useState(0);
  const hitsRef = useRef(0);
  const roundRef = useRef(0);
  const done = useRef(false);

  function finish() {
    if (done.current) return;
    done.current = true;
    onDone({
      loads: hitsRef.current,
      score: hitsRef.current,
      clearedMs: Math.max(elapsedRef.current, 6000),
      label: `운반 ${hitsRef.current}회`,
    });
  }

  useEffect(() => {
    if (paused || done.current) return;
    if (elapsed >= limit || roundRef.current >= rounds) finish();
  }, [elapsed, paused]);

  function pick(index: number) {
    if (paused || done.current || roundRef.current >= rounds) return;
    if (index === target) {
      hitsRef.current += 1;
      setHits(hitsRef.current);
    }
    roundRef.current += 1;
    setRound(roundRef.current);
    setTarget((roundRef.current + ease(level)) % PILES.length);
  }

  return (
    <PlanStage bg={MODE_PLAY_ART.haul} className="yk-brand-job">
      <BrandFieldCast brandId={brandId} mode="haul" driving working />
      <div className="yk-brand-job-card">
        <p className="yk-brand-job-kicker">잔해 옮기기 · Lv.{level}</p>
        <strong>
          {round}/{rounds} · 운반 {hits} · {Math.ceil(Math.max(0, limit - elapsed) / 1000)}초
        </strong>
        <p>{PILES[target]} 더미를 옮기세요.</p>
        <div className="yk-brand-job-row">
          {PILES.map((pile, index) => (
            <button
              key={pile}
              type="button"
              className={`yk-play-action${index === target ? " is-hot" : ""}`}
              onClick={() => pick(index)}
            >
              {pile}
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="yk-brand-pause" onClick={() => setPaused((value) => !value)}>
        {paused ? "계속" : "정지"}
      </button>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}

function CrushGame({ brandId, level, onDone }: { brandId: string; level: number; onDone: Done }) {
  const limit = 24000;
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef } = usePlayClock(paused);
  const [hits, setHits] = useState(0);
  const [jam, setJam] = useState(0);
  const [rock, setRock] = useState(0);
  const hitsRef = useRef(0);
  const done = useRef(false);

  function finish() {
    if (done.current) return;
    done.current = true;
    onDone({
      loads: hitsRef.current,
      score: hitsRef.current,
      clearedMs: Math.max(elapsedRef.current, 8000),
      label: `파쇄 ${hitsRef.current}개`,
    });
  }

  useEffect(() => {
    if (paused || done.current) return;
    if (elapsed >= limit) finish();
  }, [elapsed, paused]);

  function crush(index: number) {
    if (paused || done.current) return;
    if (index === rock) {
      hitsRef.current += 1;
      setHits(hitsRef.current);
      setJam(0);
    } else {
      setJam((value) => value + 1);
      hitsRef.current = Math.max(0, hitsRef.current - (ease(level) > 1 ? 0 : 1));
      setHits(hitsRef.current);
    }
    setRock((elapsed + hitsRef.current * 3 + index) % ROCKS.length);
  }

  return (
    <PlanStage bg={MODE_PLAY_ART.crush} className="yk-brand-job">
      <BrandFieldCast brandId={brandId} mode="crush" driving={false} working />
      <div className="yk-brand-job-card">
        <p className="yk-brand-job-kicker">암석 파쇄 · Lv.{level}</p>
        <strong>
          파쇄 {hits} · 막힘 {jam} · {Math.ceil(Math.max(0, limit - elapsed) / 1000)}초
        </strong>
        <p>지금 들어온 암석: {ROCKS[rock].label}</p>
        <div className="yk-brand-job-row">
          {ROCKS.map((item, index) => (
            <button key={item.id} type="button" className="yk-play-action" onClick={() => crush(index)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="yk-brand-pause" onClick={() => setPaused((value) => !value)}>
        {paused ? "계속" : "정지"}
      </button>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}
