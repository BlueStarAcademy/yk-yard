"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import type { JobMode } from "@/src/lib/balance";
import {
  compactStageSpec,
  crushStageSpec,
  haulStageSpec,
  millStageSpec,
  paveStageSpec,
} from "@/src/lib/job-stages";
import { MODE_PLAY_ART } from "@/src/game/play/plan";
import { PlanPause, PlanStage } from "./PlanChrome";
import { PlayBoard } from "./PlayBoard";
import { PlayCastStage } from "./PlayCastStage";
import { LuxDock, LuxHud } from "./PlayLux";
import { PLAY_RESULT_MS, PlayVerdict, usePlayBeat } from "./PlayVerdict";
import { AsphaltStrip, CrushRock, FreshPave, HaulPile, MillCut } from "./PlayWorkBits";
import { usePlayClock } from "./usePlayClock";
import type { PlayDonePayload } from "@/src/game/play/result";

type Done = (result: PlayDonePayload) => void;

const PILES = ["흙", "골재", "잔해"] as const;
const ROCKS = [
  { id: "s", label: "작은 돌" },
  { id: "m", label: "중간 돌" },
  { id: "l", label: "큰 돌" },
] as const;

function BrandFieldCast({
  brandId,
  mode,
  driving,
  working,
  className,
  style,
  view,
  scale,
  boxRef,
  tone,
  close,
}: {
  brandId: string;
  mode: JobMode;
  driving: boolean;
  working: boolean;
  className?: string;
  style?: CSSProperties;
  view?: "threeQuarter" | "rear";
  scale?: number;
  boxRef?: RefObject<HTMLDivElement | null>;
  tone?: "day" | "night";
  close?: boolean;
}) {
  return (
    <div
      ref={boxRef}
      className={`yk-brand-job-cast is-field is-${mode}${className ? ` ${className}` : ""}`}
      style={style}
    >
      <PlayCastStage brandId={brandId} working={working} driving={driving} view={view} scale={scale} tone={tone} close={close} />
    </div>
  );
}

export function BrandJobGame({
  mode,
  brandId,
  stage,
  onDone,
}: {
  mode: JobMode;
  brandId: string;
  stage: number;
  onDone: Done;
}) {
  if (mode === "compact") return <CompactGame brandId={brandId} stage={stage} onDone={onDone} />;
  if (mode === "mill") return <MillGame brandId={brandId} stage={stage} onDone={onDone} />;
  if (mode === "pave") return <PaveGame brandId={brandId} stage={stage} onDone={onDone} />;
  if (mode === "haul") return <HaulGame brandId={brandId} stage={stage} onDone={onDone} />;
  return <CrushGame brandId={brandId} stage={stage} onDone={onDone} />;
}

function CompactGame({ stage, onDone }: { brandId: string; stage: number; onDone: Done }) {
  const spec = compactStageSpec(stage);
  const limit = spec.limitMs;
  const need = spec.need;
  const hitWindow = spec.hitWindow;
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef } = usePlayClock(paused);
  const [hits, setHits] = useState(0);
  const [miss, setMiss] = useState(0);
  const [slam, setSlam] = useState(false);
  const hitsRef = useRef(0);
  const missRef = useRef(0);
  const done = useRef(false);
  const slamTimer = useRef<number | null>(null);
  const resultTimer = useRef<number | null>(null);
  const castRef = useRef<HTMLDivElement | null>(null);
  const meterRef = useRef<HTMLElement | null>(null);
  const packedRef = useRef<HTMLElement | null>(null);
  const { beat, title, detail, flash } = usePlayBeat();
  const zone = 28 + ((hits * 17) % 48);

  function finish() {
    if (done.current) return;
    done.current = true;
    const won = hitsRef.current >= need;
    flash(won ? "win" : "lose", won ? "성공!" : "실패!", `다짐 ${hitsRef.current}회`);
    resultTimer.current = window.setTimeout(() => {
      onDone({
        loads: hitsRef.current,
        score: hitsRef.current,
        clearedMs: Math.max(elapsedRef.current, 8000),
        label: `다짐 ${hitsRef.current}회`,
        successes: hitsRef.current,
        misses: missRef.current,
      });
    }, PLAY_RESULT_MS);
  }

  useEffect(() => {
    if (paused || done.current) return;
    if (elapsed >= limit || hitsRef.current >= need) finish();
  }, [elapsed, paused]);

  useEffect(() => {
    let raf = 0;
    const paint = () => {
      const marker = ((elapsedRef.current % spec.cycleMs) / spec.cycleMs) * 100;
      const packed = Math.max((hitsRef.current / need) * 78, marker * 0.86);
      if (meterRef.current) meterRef.current.style.left = `${marker}%`;
      if (packedRef.current) packedRef.current.style.height = `${Math.min(100, packed)}%`;
      const cast = castRef.current;
      if (cast) {
        const depth = marker / 100;
        cast.style.bottom = `${18 + depth * 16}%`;
        cast.style.transform = `translateX(-50%) scale(${1 - depth * 0.16})`;
      }
      raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  }, [elapsedRef, need, spec.cycleMs]);

  useEffect(() => {
    return () => {
      if (slamTimer.current != null) window.clearTimeout(slamTimer.current);
      if (resultTimer.current != null) window.clearTimeout(resultTimer.current);
    };
  }, []);

  function tap() {
    if (paused || done.current) return;
    const marker = ((elapsedRef.current % spec.cycleMs) / spec.cycleMs) * 100;
    if (Math.abs(marker - zone) <= hitWindow / 2) {
      hitsRef.current += 1;
      setHits(hitsRef.current);
      setSlam(true);
      flash("ok", "성공", "다짐 완료");
      if (slamTimer.current != null) window.clearTimeout(slamTimer.current);
      slamTimer.current = window.setTimeout(() => setSlam(false), 220);
    } else {
      missRef.current += 1;
      setMiss(missRef.current);
      flash("bad", "실패", "구간을 놓쳤습니다");
    }
  }

  return (
    <PlanStage bg={MODE_PLAY_ART.compact} className="yk-brand-job yk-lux is-compact-run">
      <PlayBoard mode="compact" />
      <AsphaltStrip hits={hits} packed={(hits / need) * 78} zone={zone} beat={beat} fillRef={packedRef} />
      <BrandFieldCast
        brandId="hamm"
        mode="compact"
        driving
        working={slam}
        view="rear"
        scale={1.12}
        boxRef={castRef}
        className={`${slam ? " is-slam" : ""}${beat === "ok" || beat === "win" ? " is-ok" : ""}${beat === "bad" || beat === "lose" ? " is-bad" : ""}`}
        style={{
          left: "50%",
          width: "44%",
          height: "30%",
          bottom: "18%",
          top: "auto",
          transform: "translateX(-50%)",
        }}
      />
      <PlayVerdict beat={beat} title={title} detail={detail} />
      <LuxHud
        items={[
          { label: "남은 시간", value: `${Math.ceil(Math.max(0, limit - elapsed) / 1000)}초` },
          { label: "다짐", value: `${hits}/${need}`, gold: true },
          { label: "스테이지", value: `${stage}` },
        ]}
      />
      <LuxDock>
        <p className="yk-lux-speech">롤러가 빛나는 구간을 지날 때 다짐을 누르세요 · 빗나감 {miss}</p>
        <div className="yk-brand-meter yk-lux-meter" aria-hidden>
          <i className="is-zone" style={{ left: `${zone - hitWindow / 2}%`, width: `${hitWindow}%` }} />
          <b ref={meterRef} style={{ left: "0%" }} />
        </div>
        <button type="button" className="yk-lux-cta" onClick={tap}>
          다짐
        </button>
      </LuxDock>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}

function MillGame({ brandId, stage, onDone }: { brandId: string; stage: number; onDone: Done }) {
  const spec = millStageSpec(stage);
  const limit = spec.limitMs;
  const passes = spec.passes;
  const band = spec.band;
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
  const resultTimer = useRef<number | null>(null);
  const { beat, title, detail, flash } = usePlayBeat();

  function finish() {
    if (done.current) return;
    done.current = true;
    const won = goodRef.current >= spec.need;
    flash(won ? "win" : "lose", won ? "성공!" : "실패!", `절삭 ${goodRef.current}켜`);
    resultTimer.current = window.setTimeout(() => {
      onDone({
        loads: goodRef.current,
        score: goodRef.current,
        clearedMs: Math.max(elapsedRef.current, 5000),
        label: `절삭 ${goodRef.current}켜`,
        successes: goodRef.current,
        misses: Math.max(0, passRef.current - goodRef.current),
      });
    }, PLAY_RESULT_MS);
  }

  useEffect(() => {
    if (paused || done.current) return;
    if (holding) {
      setDepth(Math.min(100, ((elapsed - holdAt.current) / spec.fillMs) * 100));
    }
    if (elapsed >= limit || passRef.current >= passes) finish();
  }, [elapsed, holding, paused]);

  function startHold(event: React.PointerEvent<HTMLButtonElement>) {
    if (pausedRef.current || done.current || holding) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* capture is optional */
    }
    holdAt.current = elapsedRef.current;
    setHolding(true);
    setDepth(0);
  }

  function endHold() {
    if (!holding || done.current || pausedRef.current) return;
    const nextDepth = Math.min(100, ((elapsedRef.current - holdAt.current) / spec.fillMs) * 100);
    const hit = Math.abs(nextDepth - target) <= band;
    if (hit) {
      goodRef.current += 1;
      setGood(goodRef.current);
      flash("ok", "성공", "깊이 맞춤");
    } else {
      flash("bad", "실패", "깊이가 빗나갔습니다");
    }
    passRef.current += 1;
    setPass(passRef.current);
    setHolding(false);
    setDepth(nextDepth);
  }

  useEffect(() => {
    return () => {
      if (resultTimer.current != null) window.clearTimeout(resultTimer.current);
    };
  }, []);

  return (
    <PlanStage bg={MODE_PLAY_ART.mill} className="yk-brand-job yk-lux is-mill-run">
      <PlayBoard mode="mill" />
      <MillCut depth={depth} beat={beat} />
      <BrandFieldCast
        brandId={brandId}
        mode="mill"
        driving={!holding}
        working={holding}
        view="rear"
        scale={1.16}
        tone="night"
        className={`${holding ? " is-cut" : ""}${beat === "ok" || beat === "win" ? " is-ok" : ""}${beat === "bad" || beat === "lose" ? " is-bad" : ""}`}
        style={{
          left: "50%",
          width: "48%",
          height: "31%",
          top: "41%",
          transform: `translateX(-50%)${holding ? ` translateY(${depth * 0.04}%)` : ""}`,
        }}
      />
      <PlayVerdict beat={beat} title={title} detail={detail} />
      <LuxHud
        items={[
          { label: "남은 시간", value: `${Math.ceil(Math.max(0, limit - elapsed) / 1000)}초` },
          { label: "절삭", value: `${good}/${spec.need}`, gold: true },
          { label: "스테이지", value: `${stage}` },
        ]}
      />
      <LuxDock>
        <p className="yk-lux-speech">목표 깊이 {target}에서 손을 떼세요</p>
        <div className="yk-brand-meter is-depth yk-lux-meter" aria-hidden>
          <i className="is-zone" style={{ left: `${target - band}%`, width: `${band * 2}%` }} />
          <b style={{ left: `${depth}%` }} />
        </div>
        <button
          type="button"
          className={`yk-lux-cta${holding ? " is-hold" : ""}`}
          onPointerDown={startHold}
          onPointerUp={endHold}
          onPointerCancel={endHold}
        >
          {holding ? "지금 깊이에서 정지" : "절삭"}
        </button>
      </LuxDock>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}

function PaveGame({ brandId, stage, onDone }: { brandId: string; stage: number; onDone: Done }) {
  const spec = paveStageSpec(stage);
  const limit = spec.limitMs;
  const band = spec.band;
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef } = usePlayClock(paused);
  const [tilt, setTilt] = useState(0);
  const [steady, setSteady] = useState(0);
  const tiltRef = useRef(0);
  const steadyRef = useRef(0);
  const done = useRef(false);
  const last = useRef(0);
  const tickRef = useRef(0);
  const paveOkRef = useRef(0);
  const paveMissRef = useRef(0);
  const resultTimer = useRef<number | null>(null);
  const { beat, title, detail, flash } = usePlayBeat();

  function finish() {
    if (done.current) return;
    done.current = true;
    const loads = Math.min(40, Math.round(steadyRef.current / 500));
    const won = loads >= spec.need;
    flash(won ? "win" : "lose", won ? "성공!" : "실패!", `포설 ${loads}점`);
    resultTimer.current = window.setTimeout(() => {
      onDone({
        loads,
        score: loads,
        clearedMs: Math.max(elapsedRef.current, 12000),
        label: `포설 ${loads}점`,
        successes: paveOkRef.current,
        misses: paveMissRef.current,
      });
    }, PLAY_RESULT_MS);
  }

  useEffect(() => {
    if (paused || done.current) return;
    const dt = last.current ? Math.min(32, elapsed - last.current) : 0;
    last.current = elapsed;
    const drift = Math.sin(elapsed / 420) * spec.drift * dt + (tiltRef.current > 0 ? 0.008 : -0.008) * dt;
    tiltRef.current = Math.max(-48, Math.min(48, tiltRef.current + drift));
    setTilt(tiltRef.current);
    if (Math.abs(tiltRef.current) <= band) {
      steadyRef.current += dt;
      setSteady(steadyRef.current);
    }
    const ticks = Math.min(20, Math.floor(elapsed / 1000));
    while (tickRef.current < ticks) {
      tickRef.current += 1;
      if (Math.abs(tiltRef.current) <= band) {
        paveOkRef.current += 1;
        flash("ok", "성공", "곧게 포설");
      } else {
        paveMissRef.current += 1;
        flash("bad", "실패", "스크리드가 기울었습니다");
      }
    }
    if (elapsed >= limit) finish();
  }, [band, elapsed, flash, paused, spec.drift, spec.need]);

  function nudge(dir: -1 | 1) {
    if (paused || done.current) return;
    tiltRef.current = Math.max(-48, Math.min(48, tiltRef.current + dir * 10));
    setTilt(tiltRef.current);
  }

  useEffect(() => {
    return () => {
      if (resultTimer.current != null) window.clearTimeout(resultTimer.current);
    };
  }, []);

  return (
    <PlanStage bg={MODE_PLAY_ART.pave} className="yk-brand-job yk-lux is-pave-run">
      <PlayBoard mode="pave" />
      <FreshPave progress={Math.round(steady / 500)} tilt={tilt} beat={beat} />
      <BrandFieldCast
        brandId={brandId}
        mode="pave"
        driving
        working
        view="rear"
        scale={1.14}
        className={`${Math.abs(tilt) <= band ? " is-steady" : " is-tilt"}${beat === "ok" || beat === "win" ? " is-ok" : ""}${beat === "bad" || beat === "lose" ? " is-bad" : ""}`}
        style={{
          left: "50%",
          top: "42%",
          width: "48%",
          height: "29%",
          transform: `translateX(calc(-50% + ${Math.max(-12, Math.min(12, tilt)) * 0.14}%)) rotate(${Math.max(-12, Math.min(12, tilt)) * 0.04}deg)`,
        }}
      />
      <PlayVerdict beat={beat} title={title} detail={detail} />
      <LuxHud
        items={[
          { label: "남은 시간", value: `${Math.ceil(Math.max(0, limit - elapsed) / 1000)}초` },
          { label: "안정", value: `${Math.round(steady / 1000)}초`, gold: true },
          { label: "스테이지", value: `${stage}` },
        ]}
      />
      <LuxDock>
        <p className="yk-lux-speech">스크리드를 가운데에 맞추세요</p>
        <div className="yk-brand-meter yk-lux-meter" aria-hidden>
          <i className="is-zone" style={{ left: `${50 - band}%`, width: `${band * 2}%` }} />
          <b style={{ left: `${50 + tilt}%` }} />
        </div>
        <div className="yk-lux-row">
          <button type="button" className="yk-lux-cta is-sub" onClick={() => nudge(-1)}>
            왼쪽
          </button>
          <button type="button" className="yk-lux-cta is-sub" onClick={() => nudge(1)}>
            오른쪽
          </button>
        </div>
      </LuxDock>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}

function HaulGame({ brandId, stage, onDone }: { brandId: string; stage: number; onDone: Done }) {
  const spec = haulStageSpec(stage);
  const limit = spec.limitMs;
  const rounds = spec.rounds;
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef } = usePlayClock(paused);
  const [round, setRound] = useState(0);
  const [hits, setHits] = useState(0);
  const [target, setTarget] = useState(0);
  const [carrying, setCarrying] = useState(false);
  const hitsRef = useRef(0);
  const roundRef = useRef(0);
  const done = useRef(false);
  const carryTimer = useRef<number | null>(null);
  const resultTimer = useRef<number | null>(null);
  const { beat, title, detail, flash } = usePlayBeat();
  const pileKinds = ["dirt", "gravel", "rubble"] as const;

  function finish() {
    if (done.current) return;
    done.current = true;
    const won = hitsRef.current >= spec.need;
    flash(won ? "win" : "lose", won ? "성공!" : "실패!", `운반 ${hitsRef.current}회`);
    resultTimer.current = window.setTimeout(() => {
      onDone({
        loads: hitsRef.current,
        score: hitsRef.current,
        clearedMs: Math.max(elapsedRef.current, 6000),
        label: `운반 ${hitsRef.current}회`,
        successes: hitsRef.current,
        misses: Math.max(0, roundRef.current - hitsRef.current),
      });
    }, PLAY_RESULT_MS);
  }

  useEffect(() => {
    if (paused || done.current) return;
    if (elapsed >= limit || roundRef.current >= rounds) finish();
  }, [elapsed, paused]);

  useEffect(() => {
    return () => {
      if (carryTimer.current != null) window.clearTimeout(carryTimer.current);
      if (resultTimer.current != null) window.clearTimeout(resultTimer.current);
    };
  }, []);

  function pick(index: number) {
    if (paused || done.current || roundRef.current >= rounds) return;
    if (index === target) {
      hitsRef.current += 1;
      setHits(hitsRef.current);
      flash("ok", "성공", `${PILES[index]} 운반`);
    } else {
      flash("bad", "실패", "다른 더미입니다");
    }
    setCarrying(true);
    if (carryTimer.current != null) window.clearTimeout(carryTimer.current);
    carryTimer.current = window.setTimeout(() => setCarrying(false), 280);
    roundRef.current += 1;
    setRound(roundRef.current);
    setTarget((roundRef.current + stage) % PILES.length);
  }

  return (
    <PlanStage bg={MODE_PLAY_ART.haul} className="yk-brand-job yk-lux is-haul-run">
      <PlayBoard mode="haul" />
      {pileKinds.map((kind, index) => (
        <HaulPile key={kind} kind={kind} hot={index === target} beat={index === target ? beat : null} />
      ))}
      <BrandFieldCast
        brandId={brandId}
        mode="haul"
        driving
        working={carrying}
        scale={1.22}
        className={`${carrying ? " is-carry" : ""}${beat === "ok" || beat === "win" ? " is-ok" : ""}${beat === "bad" || beat === "lose" ? " is-bad" : ""}`}
        style={{ left: `${2 + target * 29.2}%`, width: "34%", height: "24%", top: "37.2%" }}
      />
      <PlayVerdict beat={beat} title={title} detail={detail} />
      <LuxHud
        items={[
          { label: "남은 시간", value: `${Math.ceil(Math.max(0, limit - elapsed) / 1000)}초` },
          { label: "운반", value: `${hits}/${spec.need}`, gold: true },
          { label: "스테이지", value: `${stage}` },
        ]}
      />
      <LuxDock>
        <p className="yk-lux-speech">{PILES[target]} 더미를 옮기세요</p>
        <div className="yk-lux-row">
          {PILES.map((pile, index) => (
            <button
              key={pile}
              type="button"
              className={`yk-lux-cta${index === target ? " is-hot" : " is-sub"}`}
              onClick={() => pick(index)}
            >
              {pile}
            </button>
          ))}
        </div>
      </LuxDock>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}

function CrushGame({ brandId, stage, onDone }: { brandId: string; stage: number; onDone: Done }) {
  const spec = crushStageSpec(stage);
  const limit = spec.limitMs;
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef } = usePlayClock(paused);
  const [hits, setHits] = useState(0);
  const [jam, setJam] = useState(0);
  const [rock, setRock] = useState(0);
  const [bite, setBite] = useState(false);
  const hitsRef = useRef(0);
  const crushOkRef = useRef(0);
  const crushMissRef = useRef(0);
  const crushTriesRef = useRef(0);
  const done = useRef(false);
  const biteTimer = useRef<number | null>(null);
  const resultTimer = useRef<number | null>(null);
  const { beat, title, detail, flash } = usePlayBeat();

  function finish() {
    if (done.current) return;
    done.current = true;
    const won = crushOkRef.current >= spec.need;
    flash(won ? "win" : "lose", won ? "성공!" : "실패!", `파쇄 ${hitsRef.current}개`);
    resultTimer.current = window.setTimeout(() => {
      onDone({
        loads: hitsRef.current,
        score: hitsRef.current,
        clearedMs: Math.max(elapsedRef.current, 8000),
        label: `파쇄 ${hitsRef.current}개`,
        successes: crushOkRef.current,
        misses: crushMissRef.current,
      });
    }, PLAY_RESULT_MS);
  }

  useEffect(() => {
    if (paused || done.current) return;
    if (elapsed >= limit) finish();
  }, [elapsed, paused]);

  useEffect(() => {
    return () => {
      if (biteTimer.current != null) window.clearTimeout(biteTimer.current);
      if (resultTimer.current != null) window.clearTimeout(resultTimer.current);
    };
  }, []);

  function crush(index: number) {
    if (paused || done.current) return;
    setBite(true);
    if (biteTimer.current != null) window.clearTimeout(biteTimer.current);
    biteTimer.current = window.setTimeout(() => setBite(false), 240);
    if (crushTriesRef.current < spec.tries) {
      crushTriesRef.current += 1;
      if (index === rock) crushOkRef.current += 1;
      else crushMissRef.current += 1;
    }
    if (index === rock) {
      hitsRef.current += 1;
      setHits(hitsRef.current);
      setJam(0);
      flash("ok", "성공", "암석 파쇄");
    } else {
      setJam((value) => value + 1);
      hitsRef.current = Math.max(0, hitsRef.current - (stage >= 12 ? 0 : 1));
      setHits(hitsRef.current);
      flash("bad", "실패", "죠가 맞지 않습니다");
    }
    setRock((elapsed + hitsRef.current * 3 + index) % ROCKS.length);
  }

  return (
    <PlanStage bg={MODE_PLAY_ART.crush} className="yk-brand-job yk-lux is-crush-run">
      <PlayBoard mode="crush" />
      <CrushRock size={ROCKS[rock].id} beat={beat} />
      <BrandFieldCast
        brandId={brandId}
        mode="crush"
        driving={false}
        working={bite || jam === 0}
        scale={1.22}
        className={`${bite ? " is-bite" : jam > 0 ? " is-jam" : ""}${beat === "ok" || beat === "win" ? " is-ok" : ""}${beat === "bad" || beat === "lose" ? " is-bad" : ""}`}
        style={{ left: "5%", top: "49%", width: "48%", height: "31%" }}
      />
      <PlayVerdict beat={beat} title={title} detail={detail} />
      <LuxHud
        items={[
          { label: "남은 시간", value: `${Math.ceil(Math.max(0, limit - elapsed) / 1000)}초` },
          { label: "파쇄", value: `${hits}/${spec.need}`, gold: true },
          { label: "스테이지", value: `${stage}` },
        ]}
      />
      <LuxDock>
        <p className="yk-lux-speech">지금 들어온 암석 · {ROCKS[rock].label}</p>
        <div className="yk-lux-row">
          {ROCKS.map((item, index) => (
            <button key={item.id} type="button" className="yk-lux-cta is-sub" onClick={() => crush(index)}>
              {item.label}
            </button>
          ))}
        </div>
      </LuxDock>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}
