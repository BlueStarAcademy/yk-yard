"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  JOBS,
  STACK_SLOTS,
  excavatorScale,
  jobDispatch,
  type JobDispatch,
  type JobId,
} from "@/src/lib/balance";
import type { Cost } from "@/src/lib/materials";
import { ResourceBar } from "./ResourceBar";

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
  state?: {
    yard: Stock;
  };
};

type Power = {
  perfectWindow: number;
  goodWindow: number;
  sweepMs: number;
  loadSize: number;
};

type Stock = {
  dirt: number;
  gravel: number;
  steel: number;
  gold: number;
  diamonds: number;
  cap: number;
};

type FloatGain = {
  id: number;
  amount: number;
  label: string;
  x: number;
};

const GROUND: Record<JobId, string> = {
  "load-dirt": "#d4a05a",
  "crush-gravel": "#d2c4a4",
  "stack-steel": "#d5cbb6",
};

const EMPTY_STOCK: Stock = {
  dirt: 0,
  gravel: 0,
  steel: 0,
  gold: 0,
  diamonds: 0,
  cap: 56,
};

function nowMs() {
  return Date.now();
}

function hitAmount(loadSize: number, grade: "perfect" | "good") {
  return Math.max(1, loadSize) + (grade === "perfect" ? 2 : 0);
}

export function JobClient({ jobId }: { jobId: JobId }) {
  const router = useRouter();
  const job = JOBS[jobId];
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loads, setLoads] = useState(0);
  const [perfects, setPerfects] = useState(0);
  const [goods, setGoods] = useState(0);
  const [hangarLevel, setHangarLevel] = useState(1);
  const [excavatorLevel, setExcavatorLevel] = useState(1);
  const [hangarBuilt, setHangarBuilt] = useState(true);
  const [power, setPower] = useState<Power>({
    perfectWindow: 0.08,
    goodWindow: 0.16,
    sweepMs: 1050,
    loadSize: 1,
  });
  const [stock, setStock] = useState<Stock>(EMPTY_STOCK);
  const [marker, setMarker] = useState(0);
  const [flash, setFlash] = useState<"perfect" | "good" | "miss" | null>(null);
  const [popup, setPopup] = useState("");
  const [gains, setGains] = useState<FloatGain[]>([]);
  const [gaugeReady, setGaugeReady] = useState(true);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [startError, setStartError] = useState("");
  const [dispatch, setDispatch] = useState<JobDispatch>(() => jobDispatch(jobId, ["yanmar"]));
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
  const gainId = useRef(0);
  const targetLoads = job.targetLoads;
  const slot = loads % STACK_SLOTS.length;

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
    if (started.current) return;
    started.current = true;
    void (async () => {
      const yardRes = await fetch("/api/yard");
      if (yardRes.status === 401) {
        router.push("/login");
        return;
      }
      const yard = (await yardRes.json()) as {
        yard: Stock & { hangarLevel: number; excavatorLevel: number; hangarBuilt: boolean };
        job: Power;
        jobs?: Array<{ id: JobId; dispatch?: JobDispatch }>;
        machines?: Array<{ brandId: string }>;
      };
      const owned = (yard.machines ?? []).map((machine) => machine.brandId);
      const listed = yard.jobs?.find((item) => item.id === jobId)?.dispatch;
      setDispatch(listed ?? jobDispatch(jobId, owned.length ? owned : ["yanmar"]));
      setHangarLevel(yard.yard.hangarLevel);
      setExcavatorLevel(yard.yard.excavatorLevel);
      setHangarBuilt(yard.yard.hangarBuilt);
      setStock({
        dirt: yard.yard.dirt,
        gravel: yard.yard.gravel,
        steel: yard.yard.steel,
        gold: yard.yard.gold ?? 0,
        diamonds: yard.yard.diamonds ?? 0,
        cap: yard.yard.cap,
      });
      setPower({
        perfectWindow: yard.job.perfectWindow,
        goodWindow: yard.job.goodWindow,
        sweepMs: yard.job.sweepMs,
        loadSize: yard.job.loadSize ?? 1,
      });
      const startRes = await fetch("/api/jobs/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const start = (await startRes.json()) as {
        sessionId?: string;
        power?: Power;
        dispatch?: JobDispatch;
        error?: string;
      };
      if (!startRes.ok || !start.sessionId) {
        setStartError(start.error ?? "현장을 시작할 수 없습니다.");
        return;
      }
      if (start.power) {
        setPower({
          perfectWindow: start.power.perfectWindow,
          goodWindow: start.power.goodWindow,
          sweepMs: start.power.sweepMs,
          loadSize: start.power.loadSize ?? 1,
        });
      }
      if (start.dispatch) setDispatch(start.dispatch);
      setSessionId(start.sessionId);
      const now = nowMs();
      startedAt.current = now;
      promptAt.current = now;
    })();
  }, [jobId, router]);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      if (last === 0) last = t;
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

  function spawnGain(amount: number, x = 50) {
    const id = ++gainId.current;
    setGains((current) => [...current, { id, amount, label: job.materialLabel, x }]);
    window.setTimeout(() => {
      setGains((current) => current.filter((item) => item.id !== id));
    }, 900);
  }

  function previewStock(amount: number) {
    setStock((current) => {
      if (job.materialLabel === "골재") {
        return { ...current, gravel: Math.min(current.cap, current.gravel + amount) };
      }
      if (job.materialLabel === "철근") {
        return { ...current, steel: Math.min(current.cap, current.steel + amount) };
      }
      return { ...current, dirt: Math.min(current.cap, current.dirt + amount) };
    });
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
    const next = (await res.json()) as FinishResult;
    if (next.state?.yard) {
      setStock({
        dirt: next.state.yard.dirt,
        gravel: next.state.yard.gravel,
        steel: next.state.yard.steel,
        gold: next.state.yard.gold ?? 0,
        diamonds: next.state.yard.diamonds ?? 0,
        cap: next.state.yard.cap,
      });
    }
    setResult(next);
  }

  function acceptHit(grade: "perfect" | "good", x = 50) {
    const amount = hitAmount(powerRef.current.loadSize, grade);
    const nextLoads = loadsRef.current + 1;
    const nextPerfects = perfectsRef.current + (grade === "perfect" ? 1 : 0);
    const nextGoods = goodsRef.current + (grade === "good" ? 1 : 0);
    loadsRef.current = nextLoads;
    perfectsRef.current = nextPerfects;
    goodsRef.current = nextGoods;
    setLoads(nextLoads);
    setPerfects(nextPerfects);
    setGoods(nextGoods);
    previewStock(amount);
    spawnGain(amount, x);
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

  function strike(x = 50) {
    if (result || finishing.current || !sessionId || inputBusy.current) return;
    if (!cycleReady.current) return;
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
    acceptHit(grade, x);
    restartGauge();
  }

  function choose(ok: boolean, x = 50) {
    if (result || finishing.current || !sessionId || !cycleReady.current) return;
    if (!ok) {
      showGrade("miss");
      return;
    }
    const quick = nowMs() - promptAt.current <= 1400;
    const grade = quick ? "perfect" : "good";
    showGrade(grade);
    acceptHit(grade, x);
    restartGauge();
  }

  function onPlayfieldPointer(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    if (job.mode === "stack") {
      const index = Math.min(2, Math.max(0, Math.floor((x / 100) * 3)));
      choose(index === slot, ((index + 0.5) / 3) * 100);
      return;
    }
    strike(x);
  }

  const goldLeft = 50 - power.perfectWindow * 50;
  const goldWidth = power.perfectWindow * 100;
  const goodLeft = 50 - power.goodWindow * 50;
  const goodWidth = power.goodWindow * 100;
  const ring = 34 + marker * 52;
  const timingHot =
    Math.abs(marker - 0.5) <= power.goodWindow / 2
      ? Math.abs(marker - 0.5) <= power.perfectWindow / 2
        ? "perfect"
        : "good"
      : "idle";

  return (
    <main className="yk-job-shell mx-auto h-dvh w-full max-w-md overflow-hidden" style={{ background: GROUND[jobId] }}>
      <header className="yk-job-top">
        <div className="yk-hud px-3 py-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-black text-[var(--yk-red)]">YK건기 현장</p>
              <h1 className="truncate text-base font-black leading-tight">{job.name}</h1>
            </div>
            <p className="shrink-0 text-sm font-black" data-loads={loads}>
              {loads}/{targetLoads}
            </p>
          </div>
          <p className="mt-0.5 truncate text-[11px] font-bold text-slate-700">
            {dispatch.rental
              ? `${dispatch.requiredBrandKo} 없음 · YK건기 렌탈 얀마`
              : `${dispatch.label} · 퍼펙트 ${perfects}`}
          </p>
          <div className="mt-1">
            <ResourceBar
              dirt={stock.dirt}
              gravel={stock.gravel}
              steel={stock.steel}
              cap={stock.cap}
              gold={stock.gold}
              diamonds={stock.diamonds}
            />
          </div>
        </div>
      </header>

      <div className="yk-job-stage">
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
          ground={GROUND[jobId]}
          timingHot={timingHot}
        />
        <div
          className="yk-job-touch"
          onPointerDown={onPlayfieldPointer}
          role="button"
          tabIndex={0}
          aria-label={job.mode === "stack" ? "화면을 나눠 철근 자리를 고릅니다" : "화면을 터치해 타이밍을 맞춥니다"}
          onKeyDown={(event) => {
            if (event.key === " " || event.key === "Enter") {
              event.preventDefault();
              if (job.mode === "stack") choose(true, ((slot + 0.5) / 3) * 100);
              else strike(50);
            }
          }}
        />
        {flash ? <div className={`yk-flash yk-flash-${flash}`} /> : null}
        {popup ? <div className={`yk-grade yk-grade-${popup.toLowerCase()}`}>{popup}</div> : null}
        {gains.map((gain) => (
          <div
            key={gain.id}
            className="yk-gain-float"
            style={{ left: `${gain.x}%` }}
          >
            +{gain.amount} {gain.label}
          </div>
        ))}
      </div>

      <footer className="yk-job-dock">
        {job.mode === "timing" ? (
          <div className={`yk-job-timing is-${timingHot}${gaugeReady ? "" : " is-wait"}`} aria-hidden>
            <div className="yk-gauge">
              <div className="yk-gauge-good" style={{ left: `${goodLeft}%`, width: `${goodWidth}%` }} />
              <div className="yk-gauge-gold" style={{ left: `${goldLeft}%`, width: `${goldWidth}%` }} />
              <div className="yk-gauge-marker" style={{ left: `${marker * 100}%` }} />
            </div>
            <p>{gaugeReady ? "지금 화면을 터치" : "다음 타이밍 준비"}</p>
          </div>
        ) : null}

        {job.mode === "crush" ? (
          <div className={`yk-job-crush${gaugeReady ? "" : " is-wait"}`} aria-hidden data-marker={marker.toFixed(3)}>
            <div className="yk-crush-meter">
              <div className="yk-crush-target" />
              <div
                className={`yk-crush-ring${timingHot !== "idle" ? " is-hot" : ""}`}
                style={{ width: ring, height: ring }}
              />
            </div>
            <p>{gaugeReady ? "원이 겹칠 때 터치" : "다음 타이밍 준비"}</p>
          </div>
        ) : null}

        {job.mode === "stack" ? (
          <div className="yk-job-lanes" aria-hidden>
            {STACK_SLOTS.map((label, index) => (
              <div key={label} className={`yk-job-lane${index === slot ? " is-hot" : ""}`}>
                {label}
              </div>
            ))}
          </div>
        ) : null}

        <p className="yk-job-hint" data-gauge-ready={gaugeReady ? "1" : "0"}>
          {job.mode === "stack"
            ? gaugeReady
              ? `다음은 ${STACK_SLOTS[slot]} 자리 · 화면을 터치`
              : "타이밍이 처음부터 다시 흐릅니다"
            : `화면을 터치해 ${job.materialLabel}${job.materialLabel === "골재" ? "를" : "을"} 모읍니다`}
        </p>
      </footer>

      {startError ? (
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/35 p-4">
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
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/35 p-4">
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
