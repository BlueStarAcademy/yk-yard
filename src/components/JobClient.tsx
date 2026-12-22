"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { JOBS, jobDispatch, type JobDispatch, type JobId } from "@/src/lib/balance";
import type { Cost } from "@/src/lib/materials";
import { JOB_MAIN_ART, MODE_PLAY_ART } from "@/src/game/play/plan";
import { PlanStage } from "./play/PlanChrome";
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
};

type Phase = "main" | "how" | "count" | "play" | "result";

export function JobClient({ jobId }: { jobId: JobId }) {
  const router = useRouter();
  const job = JOBS[jobId];
  const [phase, setPhase] = useState<Phase>("main");
  const [count, setCount] = useState(3);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [, setDispatch] = useState<JobDispatch>(() => jobDispatch(jobId, ["yanmar"]));
  const [startError, setStartError] = useState("");
  const [result, setResult] = useState<(FinishResult & { label: string; score: number }) | null>(null);

  async function begin() {
    setStartError("");
    const yardRes = await fetch("/api/yard");
    if (yardRes.status === 401) {
      router.push("/login");
      return;
    }
    const yard = (await yardRes.json()) as {
      jobs?: Array<{ id: JobId; dispatch?: JobDispatch }>;
      machines?: Array<{ brandId: string }>;
    };
    const owned = (yard.machines ?? []).map((machine) => machine.brandId);
    setDispatch(yard.jobs?.find((item) => item.id === jobId)?.dispatch ?? jobDispatch(jobId, owned.length ? owned : ["yanmar"]));
    const startRes = await fetch("/api/jobs/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    const start = (await startRes.json()) as { sessionId?: string; dispatch?: JobDispatch; error?: string };
    if (!startRes.ok || !start.sessionId) {
      setStartError(start.error ?? "현장을 시작할 수 없습니다.");
      return;
    }
    if (start.dispatch) setDispatch(start.dispatch);
    setSessionId(start.sessionId);
    setPhase("count");
    setCount(3);
    window.setTimeout(() => setCount(2), 1000);
    window.setTimeout(() => setCount(1), 2000);
    window.setTimeout(() => setPhase("play"), 3000);
  }

  async function finish(payload: { loads: number; score: number; clearedMs: number; label: string }) {
    if (!sessionId) return;
    const res = await fetch("/api/jobs/finish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        loads: payload.loads,
        perfects: payload.score,
        goods: 0,
        clearedMs: payload.clearedMs,
      }),
    });
    const next = (await res.json()) as FinishResult;
    setResult({ ...next, label: payload.label, score: payload.score });
    setPhase("result");
  }

  return (
    <main className="yk-play-shell yk-plan-shell mx-auto h-dvh w-full max-w-md overflow-hidden">
      {phase === "main" || phase === "how" ? (
        <PlanStage bg={JOB_MAIN_ART[jobId]} className="yk-plan-main">
          <button type="button" className="yk-plan-hit is-main-start" aria-label="게임 시작" onClick={() => void begin()} />
          <Link href="/ranking" className="yk-plan-hit is-main-rank" aria-label="랭킹" />
          <button type="button" className="yk-plan-hit is-main-how" aria-label="게임 방법" onClick={() => setPhase("how")} />
          <Link href="/yard" className="yk-plan-hit is-main-yard" aria-label="게임 선택" />
          {startError ? <p className="yk-plan-cover is-main-error">{startError}</p> : null}
        </PlanStage>
      ) : null}

      {phase === "how" ? (
        <div className="yk-play-modal">
          <div className="yk-panel px-4 py-4">
            <h2 className="text-xl font-black">게임 방법</h2>
            <p className="mt-2 text-sm font-bold">{job.hint}</p>
            <button type="button" className="yk-play-action mt-3" onClick={() => void begin()}>
              시작
            </button>
            <button type="button" className="yk-play-action is-sub mt-2" onClick={() => setPhase("main")}>
              닫기
            </button>
          </div>
        </div>
      ) : null}

      {phase === "count" ? (
        <PlanStage bg={MODE_PLAY_ART[job.mode]} className="yk-plan-count">
          <div className="yk-play-count">
            <strong>{count}</strong>
          </div>
        </PlanStage>
      ) : null}

      {phase === "play" && job.mode === "scoop" ? <ScoopGame onDone={(payload) => void finish(payload)} /> : null}
      {phase === "play" && job.mode === "puzzle" ? <PuzzleGame onDone={(payload) => void finish(payload)} /> : null}
      {phase === "play" && job.mode === "runner" ? <RunnerGame onDone={(payload) => void finish(payload)} /> : null}

      {phase === "result" && result ? (
        <PlanStage bg={JOB_MAIN_ART[jobId]} className="yk-plan-main">
          <div className="yk-plan-result">
            <p className="yk-play-kicker">결과</p>
            <h1>{result.label}</h1>
            <p>{result.success ? "현장 완료" : "기록 부족"}</p>
            <p>{result.rewardLabel ?? `재료 +${result.reward}`}</p>
            <button type="button" className="yk-play-action" onClick={() => window.location.reload()}>
              다시 도전
            </button>
            <Link href="/yard" className="yk-play-action is-sub">
              게임 선택
            </Link>
          </div>
        </PlanStage>
      ) : null}
    </main>
  );
}
