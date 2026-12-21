"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { JOBS, excavatorScale, type JobId } from "@/src/lib/balance";
import type { Cost } from "@/src/lib/materials";

const LoadDirtCanvas = dynamic(
  () => import("@/src/game/jobs/LoadDirtCanvas").then((mod) => mod.LoadDirtCanvas),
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
  targetLoads?: number;
};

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
  const [result, setResult] = useState<FinishResult | null>(null);
  const [startError, setStartError] = useState("");
  const startedAt = useRef(Date.now());
  const finishing = useRef(false);
  const started = useRef(false);
  const dir = useRef(1);
  const pos = useRef(0);
  const lock = useRef(false);
  const powerRef = useRef(power);
  powerRef.current = power;
  const loadsRef = useRef(loads);
  loadsRef.current = loads;
  const perfectsRef = useRef(perfects);
  perfectsRef.current = perfects;
  const goodsRef = useRef(goods);
  goodsRef.current = goods;
  const targetLoads = job.targetLoads;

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
      startedAt.current = Date.now();
    })();
  }, [jobId]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(48, t - last);
      last = t;
      if (!lock.current) {
        const speed = 1 / Math.max(900, powerRef.current.sweepMs);
        pos.current += dir.current * speed * dt;
        if (pos.current >= 1) {
          pos.current = 1;
          dir.current = -1;
        } else if (pos.current <= 0) {
          pos.current = 0;
          dir.current = 1;
        }
      }
      setMarker(pos.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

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
        clearedMs: Date.now() - startedAt.current,
      }),
    });
    setResult((await res.json()) as FinishResult);
  }

  function strike() {
    if (result || lock.current || finishing.current) return;
    const hitAt = pos.current;
    const { perfectWindow, goodWindow } = powerRef.current;
    lock.current = true;
    window.setTimeout(() => {
      lock.current = false;
    }, 320);

    const dist = Math.abs(hitAt - 0.5);
    let grade: "perfect" | "good" | "miss" = "miss";
    if (dist <= perfectWindow / 2) grade = "perfect";
    else if (dist <= goodWindow / 2) grade = "good";

    setFlash(grade);
    window.setTimeout(() => setFlash(null), 320);
    if (grade === "miss") {
      setPopup("MISS");
      window.setTimeout(() => setPopup(""), 500);
      return;
    }
    const nextLoads = loadsRef.current + 1;
    const nextPerfects = perfectsRef.current + (grade === "perfect" ? 1 : 0);
    const nextGoods = goodsRef.current + (grade === "good" ? 1 : 0);
    setLoads(nextLoads);
    setPerfects(nextPerfects);
    setGoods(nextGoods);
    setPopup(grade === "perfect" ? "PERFECT" : "GOOD");
    window.setTimeout(() => setPopup(""), 500);
    if (nextLoads >= targetLoads) void finish(nextLoads, nextPerfects, nextGoods);
  }

  const goldLeft = 50 - power.perfectWindow * 50;
  const goldWidth = power.perfectWindow * 100;
  const goodLeft = 50 - power.goodWindow * 50;
  const goodWidth = power.goodWindow * 100;
  const ground =
    jobId === "crush-gravel" ? "#9CA3AF" : jobId === "stack-steel" ? "#94A3B8" : "#c9843a";

  return (
    <main className="relative mx-auto h-dvh w-full max-w-md overflow-hidden" style={{ background: ground }}>
      <div className="absolute inset-0">
        <LoadDirtCanvas
          excavatorScale={excavatorScale(hangarLevel, excavatorLevel, hangarBuilt)}
          excavatorLevel={excavatorLevel}
          loads={loads}
          targetLoads={targetLoads}
          working={flash === "perfect" || flash === "good"}
          swing={(marker - 0.5) * 0.7}
          flash={flash}
          ground={ground}
        />
      </div>
      <div className="absolute inset-x-0 top-0 p-3">
        <div className="yk-hud px-3 py-2">
          <p className="text-xs font-black text-[var(--yk-red)]">YK건기 × YANMAR</p>
          <h1 className="text-lg font-black">{job.name}</h1>
          <p className="text-sm font-bold">
            금색 구간에 맞춰 탭 · {loads}/{targetLoads} · 퍼펙트 {perfects}
          </p>
        </div>
      </div>

      {flash ? <div className={`yk-flash yk-flash-${flash}`} /> : null}
      {popup ? <div className={`yk-grade yk-grade-${popup.toLowerCase()}`}>{popup}</div> : null}

      <div className="absolute inset-x-0 bottom-0 p-3">
        <div className="yk-gauge mb-2" aria-hidden>
          <div className="yk-gauge-good" style={{ left: `${goodLeft}%`, width: `${goodWidth}%` }} />
          <div className="yk-gauge-gold" style={{ left: `${goldLeft}%`, width: `${goldWidth}%` }} />
          <div className="yk-gauge-marker" style={{ left: `${marker * 100}%` }} />
        </div>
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
        <p className="mt-2 text-center text-xs font-bold text-slate-800">
          이 현장에서는 {job.materialLabel}
          {job.materialLabel === "골재" ? "를" : "을"} 모읍니다 · 한 손 타이밍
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
            <p className="mt-2 text-xs text-slate-700">
              이 현장의 장비는 YK건기가 공급하는 YANMAR 굴착기입니다.
            </p>
            <Link href="/yard" className="yk-btn mt-4 flex items-center justify-center">
              기지로 돌아가기
            </Link>
          </div>
        </div>
      ) : null}
    </main>
  );
}
