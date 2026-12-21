"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  HAUL_ORDER,
  JOBS,
  STACK_SLOTS,
  excavatorScale,
  type JobId,
} from "@/src/lib/balance";
import { MATERIAL_META, type Cost, type MaterialId } from "@/src/lib/materials";

const JobCanvas = dynamic(
  () => import("@/src/game/jobs/JobCanvas").then((mod) => mod.JobCanvas),
  { ssr: false },
);

type FinishResult = {
  success: boolean;
  reward: number;
  rewardLabel?: string;
  rewards?: Cost;
  beatRival: boolean;
  rivalMs: number;
  rivalName?: string;
  clearedMs: number;
  perfects?: number;
  error?: string;
};

type Power = {
  perfectWindow: number;
  goodWindow: number;
  sweepMs: number;
};

const GROUND: Record<JobId, string> = {
  "load-dirt": "#c9843a",
  "crush-gravel": "#9CA3AF",
  "stack-steel": "#94A3B8",
  "outer-haul": "#b08958",
};

function nowMs() {
  return Date.now();
}

export function JobClient({ jobId }: { jobId: JobId }) {
  const job = JOBS[jobId];
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loads, setLoads] = useState(0);
  const [perfects, setPerfects] = useState(0);
  const [goods, setGoods] = useState(0);
  const [hangarLevel, setHangarLevel] = useState(1);
  const [excavatorLevel, setExcavatorLevel] = useState(1);
  const [hangarBuilt, setHangarBuilt] = useState(true);
  const [power, setPower] = useState<Power>({
    perfectWindow: 0.18,
    goodWindow: 0.36,
    sweepMs: 1750,
  });
  const [marker, setMarker] = useState(0);
  const [flash, setFlash] = useState<"perfect" | "good" | "miss" | null>(null);
  const [popup, setPopup] = useState("");
  const [gaugeReady, setGaugeReady] = useState(true);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [startError, setStartError] = useState("");
  const [haul, setHaul] = useState({ dirt: 0, gravel: 0, steel: 0 });
  const startedAt = useRef(0);
  const promptAt = useRef(0);
  const finishing = useRef(false);
  const started = useRef(false);
  const dir = useRef(1);
  const pos = useRef(0);
  const cycleReady = useRef(true);
  const inputBusy = useRef(false);
  const powerRef = useRef(power);
  const loadsRef = useRef(0);
  const perfectsRef = useRef(0);
  const goodsRef = useRef(0);
  const haulRef = useRef(haul);
  const targetLoads = job.targetLoads;
  const slot = loads % STACK_SLOTS.length;
  const haulNeed = HAUL_ORDER[loads % HAUL_ORDER.length];

  useEffect(() => {
    powerRef.current = power;
  }, [power]);
  useEffect(() => {
    loadsRef.current = loads;
  }, [loads]);
  useEffect(() => {
    perfectsRef.current = perfects;
  }, [perfects]);
  useEffect(() => {
    goodsRef.current = goods;
  }, [goods]);
  useEffect(() => {
    haulRef.current = haul;
  }, [haul]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const yardRes = await fetch("/api/yard");
      if (yardRes.status === 401) {
        window.location.href = "/login";
        return;
      }
      const yard = (await yardRes.json()) as {
        yard: { hangarLevel: number; excavatorLevel: number; hangarBuilt: boolean };
        job: Power;
      };
      setHangarLevel(yard.yard.hangarLevel);
      setExcavatorLevel(yard.yard.excavatorLevel);
      setHangarBuilt(yard.yard.hangarBuilt);
      setPower(yard.job);
      const startRes = await fetch("/api/jobs/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const start = (await startRes.json()) as { sessionId?: string; power?: Power; error?: string };
      if (!startRes.ok || !start.sessionId) {
        setStartError(start.error ?? "현장을 시작할 수 없습니다.");
        return;
      }
      if (start.power) setPower(start.power);
      setSessionId(start.sessionId);
      const now = nowMs();
      startedAt.current = now;
      promptAt.current = now;
    })();
  }, [jobId]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(48, t - last);
      last = t;
      const speed = 1 / Math.max(900, powerRef.current.sweepMs);
      pos.current += dir.current * speed * dt;
      if (pos.current >= 1) {
        pos.current = 1;
        dir.current = -1;
        if (!cycleReady.current) {
          cycleReady.current = true;
          setGaugeReady(true);
        }
      } else if (pos.current <= 0) {
        pos.current = 0;
        dir.current = 1;
      }
      setMarker(pos.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [jobId]);

  function showGrade(grade: "perfect" | "good" | "miss") {
    setFlash(grade);
    window.setTimeout(() => setFlash(null), 320);
    setPopup(grade === "perfect" ? "PERFECT" : grade === "good" ? "GOOD" : "MISS");
    window.setTimeout(() => setPopup(""), 500);
  }

  async function finish(nextLoads: number, nextPerfects: number, nextGoods: number) {
    if (!sessionId || finishing.current) return;
    finishing.current = true;
    const res = await fetch("/api/jobs/finish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        loads: nextLoads,
        perfects: nextPerfects,
        goods: nextGoods,
        clearedMs: nowMs() - startedAt.current,
      }),
    });
    setResult((await res.json()) as FinishResult);
  }

  function acceptHit(grade: "perfect" | "good") {
    const nextLoads = loadsRef.current + 1;
    const nextPerfects = perfectsRef.current + (grade === "perfect" ? 1 : 0);
    const nextGoods = goodsRef.current + (grade === "good" ? 1 : 0);
    loadsRef.current = nextLoads;
    perfectsRef.current = nextPerfects;
    goodsRef.current = nextGoods;
    setLoads(nextLoads);
    setPerfects(nextPerfects);
    setGoods(nextGoods);
    promptAt.current = nowMs();
    if (nextLoads >= targetLoads) void finish(nextLoads, nextPerfects, nextGoods);
  }

  function restartGauge() {
    pos.current = 0;
    dir.current = 1;
    cycleReady.current = false;
    setGaugeReady(false);
    setMarker(0);
  }

  function strike() {
    if (result || finishing.current || !sessionId || inputBusy.current) return;
    inputBusy.current = true;
    window.setTimeout(() => {
      inputBusy.current = false;
    }, 180);
    const hitAt = pos.current;
    const { perfectWindow, goodWindow } = powerRef.current;

    const dist = Math.abs(hitAt - 0.5);
    let grade: "perfect" | "good" | "miss" = "miss";
    if (dist <= perfectWindow / 2) grade = "perfect";
    else if (dist <= goodWindow / 2) grade = "good";
    showGrade(grade);
    if (grade === "miss") return;
    acceptHit(grade);
    restartGauge();
  }

  function choose(ok: boolean) {
    if (result || finishing.current || !sessionId || !cycleReady.current) return;
    if (!ok) {
      showGrade("miss");
      return;
    }
    const quick = nowMs() - promptAt.current <= 1400;
    showGrade(quick ? "perfect" : "good");
    acceptHit(quick ? "perfect" : "good");
    restartGauge();
  }

  function loadMaterial(material: MaterialId) {
    if (!cycleReady.current) return;
    if (material !== haulNeed) {
      choose(false);
      return;
    }
    const next = { ...haulRef.current, [material]: haulRef.current[material] + 1 };
    haulRef.current = next;
    setHaul(next);
    choose(true);
  }

  const goldLeft = 50 - power.perfectWindow * 50;
  const goldWidth = power.perfectWindow * 100;
  const goodLeft = 50 - power.goodWindow * 50;
  const goodWidth = power.goodWindow * 100;
  const ring = 42 + marker * 78;

  return (
    <main className="relative mx-auto h-dvh w-full max-w-md overflow-hidden" style={{ background: GROUND[jobId] }}>
      <div className="absolute inset-0">
        <JobCanvas
          mode={job.mode}
          excavatorScale={excavatorScale(hangarLevel, excavatorLevel, hangarBuilt)}
          excavatorLevel={excavatorLevel}
          loads={loads}
          targetLoads={targetLoads}
          working={flash === "perfect" || flash === "good"}
          swing={(marker - 0.5) * 0.7}
          flash={flash}
          pulse={marker}
          slot={slot}
          haul={haul}
          ground={GROUND[jobId]}
        />
      </div>
      <div className="absolute inset-x-0 top-0 p-3">
        <div className="yk-hud px-3 py-2">
          <p className="text-xs font-black text-[var(--yk-red)]">YK건기 현장</p>
          <h1 className="text-lg font-black">{job.name}</h1>
          <p className="text-sm font-bold" data-loads={loads}>
            {job.hint} · {loads}/{targetLoads} · 퍼펙트 {perfects}
          </p>
        </div>
      </div>

      {flash ? <div className={`yk-flash yk-flash-${flash}`} /> : null}
      {popup ? <div className={`yk-grade yk-grade-${popup.toLowerCase()}`}>{popup}</div> : null}

      <div className="absolute inset-x-0 bottom-0 p-3">
        {job.mode === "timing" || job.mode === "stack" || job.mode === "haul" ? (
          <div className="yk-gauge mb-2" aria-hidden data-marker={marker.toFixed(3)}>
            <div className="yk-gauge-good" style={{ left: `${goodLeft}%`, width: `${goodWidth}%` }} />
            <div className="yk-gauge-gold" style={{ left: `${goldLeft}%`, width: `${goldWidth}%` }} />
            <div className="yk-gauge-marker" style={{ left: `${marker * 100}%` }} />
          </div>
        ) : null}

        {job.mode === "crush" ? (
          <div className="yk-crush mb-2" aria-hidden data-marker={marker.toFixed(3)}>
            <div className="yk-crush-target" />
            <div className="yk-crush-ring" style={{ width: ring, height: ring }} />
          </div>
        ) : null}

        {job.mode === "timing" || job.mode === "crush" ? (
          <button
            className="yk-btn yk-btn-red w-full"
            type="button"
            onPointerDown={(event) => {
              if (event.button !== 0 && event.pointerType === "mouse") return;
              event.preventDefault();
              strike();
            }}
          >
            {job.action}
          </button>
        ) : null}

        {job.mode === "stack" ? (
          <div className="yk-choice-row">
            {STACK_SLOTS.map((label, index) => (
              <button
                key={label}
                type="button"
                className={`yk-btn ${index === slot ? "yk-btn-red" : ""}`}
                onClick={() => choose(index === slot)}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}

        {job.mode === "haul" ? (
          <div className="yk-choice-row">
            {HAUL_ORDER.map((material) => (
              <button
                key={material}
                type="button"
                className={`yk-btn ${material === haulNeed ? "yk-btn-red" : ""}`}
                onClick={() => loadMaterial(material)}
              >
                {MATERIAL_META[material].name}
              </button>
            ))}
          </div>
        ) : null}

        <p className="mt-2 text-center text-xs font-bold text-slate-800" data-gauge-ready={gaugeReady ? "1" : "0"}>
          {job.mode === "stack"
            ? gaugeReady
              ? `다음은 ${STACK_SLOTS[slot]} 자리`
              : "게이지가 처음부터 다시 흐릅니다"
            : job.mode === "haul"
              ? gaugeReady
                ? `다음 짐 · ${MATERIAL_META[haulNeed].name}`
                : "게이지가 처음부터 다시 흐릅니다"
              : `이 현장에서는 ${job.materialLabel}${job.materialLabel === "골재" ? "를" : "을"} 모읍니다`}
        </p>
      </div>

      {startError ? (
        <div className="absolute inset-0 grid place-items-center bg-black/35 p-4">
          <div className="yk-panel w-full px-5 py-5">
            <h2 className="text-2xl font-black">현장 준비 실패</h2>
            <p className="mt-2 text-sm">{startError}</p>
            <Link href="/yard" className="yk-btn mt-4 flex items-center justify-center">
              기지로 돌아가기
            </Link>
          </div>
        </div>
      ) : null}

      {result ? (
        <div className="absolute inset-0 grid place-items-center bg-black/35 p-4">
          <div className="yk-panel w-full px-5 py-5">
            <p className="text-xs font-black text-[var(--yk-red)]">YK건기 현장</p>
            <h2 className="text-2xl font-black">{result.success ? "현장 완료" : "작업 종료"}</h2>
            <p className="mt-2 text-sm">
              기록 {(result.clearedMs / 1000).toFixed(1)}초 · {result.rewardLabel ?? `재료 +${result.reward}`}
            </p>
            <p className="text-sm">
              {result.beatRival
                ? `${result.rivalName ?? job.rivalName} 기록을 넘었습니다.`
                : `${result.rivalName ?? job.rivalName} 기록 ${(result.rivalMs / 1000).toFixed(1)}초에 다시 도전할 수 있습니다.`}
            </p>
            <p className="mt-2 text-xs text-slate-700">{job.hint}</p>
            <Link href="/yard" className="yk-btn mt-4 flex items-center justify-center">
              기지로 돌아가기
            </Link>
          </div>
        </div>
      ) : null}
    </main>
  );
}
