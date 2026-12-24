"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { JOBS, jobDispatch, type JobDispatch, type JobId } from "@/src/lib/balance";
import { STAMINA_JOB_COST } from "@/src/lib/energy";
import type { Cost } from "@/src/lib/materials";
import { JOB_MAIN_ART, MODE_PLAY_ART } from "@/src/game/play/plan";
import {
  markPlayRouteEntered,
  markPlayRouteLeft,
  playRouteBlockedByHistory,
  watchPlayHistoryReturn,
} from "@/src/lib/play-history";
import type { PlayDonePayload } from "@/src/game/play/result";
import { GameIcon } from "./GameIcon";
import { PlanStage } from "./play/PlanChrome";
import { PlayCastStage } from "./play/PlayCastStage";
import { BrandJobGame } from "./play/BrandJobGame";
import { PuzzleGame } from "./play/PuzzleGame";
import { RunnerGame } from "./play/RunnerGame";
import { ScoopGame } from "./play/ScoopGame";

type FinishResult = {
  success: boolean;
  reward: number;
  rewardLabel?: string;
  rewards?: Cost;
  error?: string;
  clearedMs?: number;
  xpGained?: number;
  xpBase?: number;
  xpBonus?: number;
  xpSuccesses?: number;
  xpFails?: number;
  jobLevel?: number;
  jobXp?: number;
  jobXpNeed?: number;
  leveledUp?: boolean;
  state?: {
    energy?: {
      stamina: number;
      staminaMax: number;
      jobCost: number;
    };
  };
};

type StartPayload = {
  sessionId: string;
  dispatch: JobDispatch;
  jobLevel: number;
};

type Phase = "boot" | "count" | "play" | "result";

let inflightStart: { jobId: JobId; promise: Promise<StartPayload> } | null = null;
let recentStart: { jobId: JobId; at: number; payload: StartPayload } | null = null;

async function requestJobStart(jobId: JobId): Promise<StartPayload> {
  if (recentStart && recentStart.jobId === jobId && Date.now() - recentStart.at < 2000) {
    return recentStart.payload;
  }
  if (inflightStart?.jobId === jobId) return inflightStart.promise;

  const promise = (async () => {
    const yardRes = await fetch("/api/yard");
    if (yardRes.status === 401) {
      throw new Error("login");
    }
    const yard = (await yardRes.json()) as {
      jobs?: Array<{ id: JobId; dispatch?: JobDispatch }>;
      machines?: Array<{ brandId: string }>;
    };
    const owned = (yard.machines ?? []).map((machine) => machine.brandId);
    const fallback =
      yard.jobs?.find((item) => item.id === jobId)?.dispatch ??
      jobDispatch(jobId, owned.length ? owned : ["yanmar"]);
    const startRes = await fetch("/api/jobs/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    const start = (await startRes.json()) as {
      sessionId?: string;
      dispatch?: JobDispatch;
      jobLevel?: number;
      error?: string;
    };
    if (!startRes.ok || !start.sessionId) {
      throw new Error(start.error ?? "현장을 시작할 수 없습니다.");
    }
    const payload = {
      sessionId: start.sessionId,
      dispatch: start.dispatch ?? fallback,
      jobLevel: start.jobLevel ?? 1,
    };
    recentStart = { jobId, at: Date.now(), payload };
    return payload;
  })();

  inflightStart = { jobId, promise };
  try {
    return await promise;
  } finally {
    if (inflightStart?.promise === promise) inflightStart = null;
  }
}

export function JobClient({ jobId }: { jobId: JobId }) {
  const router = useRouter();
  const job = JOBS[jobId];
  const [phase, setPhase] = useState<Phase>("boot");
  const [count, setCount] = useState(3);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [jobLevel, setJobLevel] = useState(1);
  const [brandId, setBrandId] = useState<string>(job.brandId);
  const [startError, setStartError] = useState("");
  const [result, setResult] = useState<(FinishResult & { label: string; score: number }) | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    markPlayRouteEntered();
    if (playRouteBlockedByHistory()) {
      router.replace("/yard");
      return () => markPlayRouteLeft();
    }
    const stop = watchPlayHistoryReturn(() => router.replace("/yard"));
    return () => {
      stop();
      markPlayRouteLeft();
    };
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    async function begin() {
      if (playRouteBlockedByHistory()) {
        router.replace("/yard");
        return;
      }
      setStartError("");
      try {
        const start = await requestJobStart(jobId);
        if (cancelled) return;
        setSessionId(start.sessionId);
        setJobLevel(start.jobLevel);
        setBrandId(start.dispatch.dispatchedBrandId);
        setPhase("count");
        setCount(3);
        timers.current.forEach((timer) => window.clearTimeout(timer));
        timers.current = [
          window.setTimeout(() => setCount(2), 1000),
          window.setTimeout(() => setCount(1), 2000),
          window.setTimeout(() => setPhase("play"), 3000),
        ];
      } catch (error) {
        if (cancelled) return;
        if (error instanceof Error && error.message === "login") {
          router.push("/login");
          return;
        }
        setStartError(error instanceof Error ? error.message : "현장을 시작할 수 없습니다.");
      }
    }

    void begin();
    return () => {
      cancelled = true;
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current = [];
    };
  }, [jobId, router]);

  async function finish(payload: PlayDonePayload) {
    if (!sessionId) return;
    recentStart = null;
    const res = await fetch("/api/jobs/finish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        loads: payload.loads,
        perfects: payload.score,
        goods: 0,
        clearedMs: payload.clearedMs,
        successes: payload.successes ?? payload.loads,
        misses: payload.misses ?? 0,
      }),
    });
    const next = (await res.json()) as FinishResult;
    setResult({ ...next, label: payload.label, score: payload.score });
    setPhase("result");
  }

  return (
    <main className="yk-play-shell yk-plan-shell mx-auto h-dvh w-full max-w-md overflow-hidden">
      {phase === "boot" ? (
        <PlanStage bg={MODE_PLAY_ART[job.mode]} className="yk-plan-count">
          {startError ? (
            <div className="yk-plan-result yk-lux-result">
              <p className="yk-play-kicker">현장</p>
              <h1>{startError}</h1>
              <Link href="/yard" replace className="yk-lux-cta is-sub">
                야드로
              </Link>
            </div>
          ) : (
            <>
              <div className="yk-plan-count-cast">
                <PlayCastStage brandId={brandId} working driving={job.mode !== "scoop" && job.mode !== "puzzle"} />
              </div>
              <div className="yk-lux-count">
                <p>{job.name}</p>
                <strong>준비</strong>
                <span>현장을 열고 있습니다</span>
              </div>
            </>
          )}
        </PlanStage>
      ) : null}

      {phase === "count" ? (
        <PlanStage bg={MODE_PLAY_ART[job.mode]} className="yk-plan-count">
          <div className="yk-plan-count-cast">
            <PlayCastStage brandId={brandId} working driving={job.mode !== "scoop" && job.mode !== "puzzle"} />
          </div>
          <div className="yk-lux-count">
            <p>{job.name}</p>
            <strong>{count}</strong>
            <span>곧 시작합니다</span>
          </div>
        </PlanStage>
      ) : null}

      {phase === "play" && job.mode === "scoop" ? <ScoopGame onDone={(payload) => void finish(payload)} /> : null}
      {phase === "play" && job.mode === "puzzle" ? (
        <PuzzleGame brandId={brandId} onDone={(payload) => void finish(payload)} />
      ) : null}
      {phase === "play" && job.mode === "runner" ? <RunnerGame onDone={(payload) => void finish(payload)} /> : null}
      {phase === "play" &&
      job.mode !== "scoop" &&
      job.mode !== "puzzle" &&
      job.mode !== "runner" ? (
        <BrandJobGame
          mode={job.mode}
          brandId={brandId}
          level={jobLevel}
          onDone={(payload) => void finish(payload)}
        />
      ) : null}

      {phase === "result" && result ? (
        <PlanStage bg={JOB_MAIN_ART[jobId]} className="yk-plan-main">
          <div className="yk-plan-count-cast">
            <PlayCastStage brandId={brandId} working driving={job.mode !== "scoop" && job.mode !== "puzzle"} />
          </div>
          <div className="yk-plan-result yk-lux-result yk-job-result">
            <div
              className="yk-job-result-stamina"
              aria-label={`현재 행동력 ${result.state?.energy?.stamina ?? 0}/${result.state?.energy?.staminaMax ?? 24}`}
            >
              <GameIcon id="stamina" size={16} />
              <b>
                {result.state?.energy?.stamina ?? 0}/{result.state?.energy?.staminaMax ?? 24}
              </b>
            </div>
            <p className="yk-play-kicker">{result.success ? "현장 완료" : "기록 부족"}</p>
            <h1>{result.label}</h1>
            <p className="yk-job-result-reward">{result.rewardLabel ?? `재료 +${result.reward}`}</p>
            <div className="yk-job-result-xp">
              <span>
                성공 <b>{result.xpSuccesses ?? 0}</b>
              </span>
              <span>
                실패 <b>{result.xpFails ?? 0}</b>
              </span>
              <span>
                보너스 <b>+{result.xpBonus ?? 0}</b>
              </span>
              <span className="is-total">
                합계 <b>+{result.xpGained ?? 0}</b>
              </span>
            </div>
            <p className="yk-job-result-level">
              Lv.{result.jobLevel ?? jobLevel}
              {result.leveledUp ? " 레벨업" : ""}
              {(result.jobXpNeed ?? 0) > 0
                ? ` · XP ${result.jobXp ?? 0}/${result.jobXpNeed}`
                : " · XP 최대"}
            </p>
            {result.error ? <p className="yk-play-error">{result.error}</p> : null}
            <div className="yk-job-result-actions">
              <button
                type="button"
                className="yk-lux-cta"
                disabled={(result.state?.energy?.stamina ?? 0) < (result.state?.energy?.jobCost ?? STAMINA_JOB_COST)}
                onClick={() => window.location.reload()}
              >
                재도전 · 행동력 {result.state?.energy?.jobCost ?? STAMINA_JOB_COST}
              </button>
              <Link href="/yard" replace className="yk-lux-cta is-sub">
                기지로 이동
              </Link>
            </div>
          </div>
        </PlanStage>
      ) : null}
    </main>
  );
}
