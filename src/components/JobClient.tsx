"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { JOBS, jobDispatch, type JobDispatch, type JobId, type JobMode } from "@/src/lib/balance";
import {
  JOB_STAGE_MAX,
  jobOfficeNeed,
  jobStageCap,
  jobStageGoal,
  jobStageUnlocked,
  nextJobStage,
} from "@/src/lib/job-stages";
import { diamondFirstClear, diamondJobBounds } from "@/src/lib/job-rewards";
import { STAMINA_JOB_COST, STAMINA_MAX } from "@/src/lib/energy";
import type { Cost } from "@/src/lib/materials";
import { JOB_MAIN_ART, MODE_PLAY_ART } from "@/src/game/play/plan";
import {
  markPlayRouteEntered,
  markPlayRouteLeft,
  playRouteBlockedByHistory,
  watchPlayHistoryReturn,
} from "@/src/lib/play-history";
import type { PlayDonePayload } from "@/src/game/play/result";
import { SCOOP_TARGET_KG } from "@/src/game/play/scoop";
import { GameIcon } from "./GameIcon";
import { JobLootChips } from "./play/JobLootChips";
import rewardStyles from "./play/JobStageReward.module.css";
import { PlanStage } from "./play/PlanChrome";
import { PlayStageChip } from "./play/PlayStageChip";
import { JobGuideDeck, type JobGuideSlide } from "./play/JobGuideDeck";
import { DUMP_BED_YAW, PlayCastStage, PlayDumpStage, YANMAR_DIG_YAW } from "./play/PlayCastStage";
import { BrandJobGame } from "./play/BrandJobGame";
import { PuzzleGame } from "./play/PuzzleGame";
import { RunnerGame } from "./play/RunnerGame";
import { ScoopGame } from "./play/ScoopGame";

type GoldRange = { min: number; max: number };

type StageState = {
  yard?: { officeLevel?: number };
  jobs?: Array<{ id: JobId; clearedStage?: number; nextStage?: number; stageCap?: number; goldByStage?: GoldRange[] }>;
  energy?: { stamina?: number; staminaMax?: number; jobCost?: number };
};

type FinishResult = {
  success: boolean;
  reward: number;
  rewardLabel?: string;
  rewards?: Cost;
  rewardBonus?: Cost;
  goldGained?: number;
  diamondGained?: number;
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
  state?: StageState;
};

type StartPayload = {
  sessionId: string;
  dispatch: JobDispatch;
  jobLevel: number;
  stage: number;
};

type Phase = "stages" | "ready" | "play" | "result";

function StageReward({
  jobId,
  stage,
  clearedStage,
  goldByStage,
}: {
  jobId: JobId;
  stage: number;
  clearedStage: number;
  goldByStage: GoldRange[];
}) {
  if (jobId === "gold-vein") {
    const range = goldByStage[stage - 1];
    if (!range) return null;
    return (
      <span className={rewardStyles.reward} aria-label={`골드 ${range.min}~${range.max}`}>
        <GameIcon id="gold" size={16} />
        {range.min === range.max ? range.min : `${range.min}~${range.max}`}
      </span>
    );
  }
  if (jobId !== "diamond-cut") return null;
  const range = diamondJobBounds(stage, clearedStage);
  const fixed = range.chance >= 1;
  const note = fixed ? "첫 클리어" : `${Math.round(range.chance * 100)}%`;
  return (
    <span className={rewardStyles.reward} aria-label={`다이아 ${range.max} ${note}`}>
      <GameIcon id="diamond" size={16} />
      {range.max}
      <em>{note}</em>
    </span>
  );
}

function guideImage(mode: JobMode, step: 1 | 2 | 3) {
  return `/images/play/guide/job-guide-${mode}-${step}.webp`;
}

const JOB_GUIDE: Record<JobMode, JobGuideSlide[]> = {
  scoop: [
    { title: "화면을 꾹 누르기", body: "화면을 누르고 있으면 한 삽의 무게가 올라갑니다.", image: guideImage("scoop", 1) },
    { title: "타이밍에 맞춰 손 떼기", body: "손을 떼면 그 무게로 덤프트럭에 담깁니다.", image: guideImage("scoop", 2) },
    { title: "1,000kg에 맞추기", body: "합계가 1,000kg에 가까울수록 흙을 더 많이 모읍니다.", image: guideImage("scoop", 3) },
  ],
  compact: [
    { title: "아래에서 위로", body: "햄 롤러가 아래에서 위로 올라가며 땅을 다집니다.", image: guideImage("compact", 1) },
    { title: "빛나는 구간에 맞추기", body: "게이지의 빛나는 구간을 지날 때 다짐을 누르세요.", image: guideImage("compact", 2) },
    { title: "목표 횟수 채우기", body: "제한 시간 안에 목표 횟수를 채우면 성공입니다.", image: guideImage("compact", 3) },
  ],
  puzzle: [
    { title: "제 방향으로 밀기", body: "장비를 제 방향으로만 밀어 길을 만드세요.", image: guideImage("puzzle", 1) },
    { title: "출구 길 비우기", body: "텔레핸들러가 지나갈 길을 장비로 비워 주세요.", image: guideImage("puzzle", 2) },
    { title: "오른쪽 출구로", body: "텔레핸들러를 오른쪽 출구로 빼면 성공입니다.", image: guideImage("puzzle", 3) },
  ],
  runner: [
    { title: "좌우로 밀기", body: "트랙터를 좌우로 밀어 길을 고르세요.", image: guideImage("runner", 1) },
    { title: "건초 모으기", body: "건초는 모으고, 점수와 골재를 챙기세요.", image: guideImage("runner", 2) },
    { title: "장애물 피하기", body: "바위와 차단기에 부딪히면 실패하니 피하세요.", image: guideImage("runner", 3) },
  ],
  mill: [
    { title: "눌러서 깊이 올리기", body: "절삭을 누르고 있는 동안 절삭 깊이가 올라갑니다.", image: guideImage("mill", 1) },
    { title: "목표 깊이에서 떼기", body: "목표 깊이에 도달하면 손을 떼세요.", image: guideImage("mill", 2) },
    { title: "고르게 깎기", body: "깊이를 맞추면 노면이 고르게 깎입니다.", image: guideImage("mill", 3) },
  ],
  pave: [
    { title: "곧게 포설하기", body: "스크리드가 기울지 않게 가운데를 지키세요.", image: guideImage("pave", 1) },
    { title: "반대로 밀기", body: "스크리드가 한쪽으로 기울면 반대로 미세요.", image: guideImage("pave", 2) },
    { title: "가운데 유지", body: "가운데를 유지한 시간이 길수록 점수가 올라갑니다.", image: guideImage("pave", 3) },
  ],
  haul: [
    { title: "빛나는 더미부터", body: "빛나는 더미를 순서대로 누르세요.", image: guideImage("haul", 1) },
    { title: "잔해 옮기기", body: "스키드 로더가 잔해를 다음 자리로 옮깁니다.", image: guideImage("haul", 2) },
    { title: "시간 안에 완료", body: "제한 시간 안에 목표 횟수를 채우면 성공입니다.", image: guideImage("haul", 3) },
  ],
  crush: [
    { title: "암석 크기 보기", body: "들어온 암석의 크기를 먼저 확인하세요.", image: guideImage("crush", 1) },
    { title: "맞는 죠 누르기", body: "크기에 맞는 죠를 눌러 파쇄하세요.", image: guideImage("crush", 2) },
    { title: "막히지 않게", body: "크기가 맞지 않으면 크러셔가 막힙니다.", image: guideImage("crush", 3) },
  ],
};

let inflightStart: { jobId: JobId; stage: number; promise: Promise<StartPayload> } | null = null;
let recentStart: { jobId: JobId; stage: number; at: number; payload: StartPayload } | null = null;

async function requestJobStart(jobId: JobId, stage: number): Promise<StartPayload> {
  if (recentStart && recentStart.jobId === jobId && recentStart.stage === stage && Date.now() - recentStart.at < 2000) {
    return recentStart.payload;
  }
  if (inflightStart?.jobId === jobId && inflightStart.stage === stage) return inflightStart.promise;

  const promise = (async () => {
    const yardRes = await fetch("/api/yard");
    if (yardRes.status === 401) {
      throw new Error("login");
    }
    const yard = (await yardRes.json()) as {
      jobs?: Array<{ id: JobId; dispatch?: JobDispatch; clearedStage?: number; nextStage?: number }>;
      machines?: Array<{ brandId: string }>;
    };
    const owned = (yard.machines ?? []).map((machine) => machine.brandId);
    const fallback =
      yard.jobs?.find((item) => item.id === jobId)?.dispatch ??
      jobDispatch(jobId, owned.length ? owned : ["yanmar"]);
    const startRes = await fetch("/api/jobs/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, stage }),
    });
    const start = (await startRes.json()) as {
      sessionId?: string;
      dispatch?: JobDispatch;
      jobLevel?: number;
      stage?: number;
      error?: string;
    };
    if (!startRes.ok || !start.sessionId) {
      throw new Error(start.error ?? "현장을 시작할 수 없습니다.");
    }
    const payload = {
      sessionId: start.sessionId,
      dispatch: start.dispatch ?? fallback,
      jobLevel: start.jobLevel ?? 1,
      stage: start.stage ?? stage,
    };
    recentStart = { jobId, stage, at: Date.now(), payload };
    return payload;
  })();

  inflightStart = { jobId, stage, promise };
  try {
    return await promise;
  } finally {
    if (inflightStart?.promise === promise) inflightStart = null;
  }
}

export function JobClient({ jobId }: { jobId: JobId }) {
  const router = useRouter();
  const job = JOBS[jobId];
  const [phase, setPhase] = useState<Phase>("stages");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [stage, setStage] = useState(1);
  const [clearedStage, setClearedStage] = useState(0);
  const [stageCap, setStageCap] = useState(1);
  const [stageReady, setStageReady] = useState(false);
  const [goldByStage, setGoldByStage] = useState<GoldRange[]>([]);
  const [stamina, setStamina] = useState<number | null>(null);
  const [staminaMax, setStaminaMax] = useState(STAMINA_MAX);
  const [jobCost, setJobCost] = useState(STAMINA_JOB_COST);
  const stagePickRef = useRef<HTMLButtonElement | null>(null);
  const [brandId, setBrandId] = useState<string>(job.brandId);
  const [startError, setStartError] = useState("");
  const [starting, setStarting] = useState(false);
  const startingRef = useRef(false);
  const [result, setResult] = useState<(FinishResult & { label: string; score: number }) | null>(null);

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
    if (playRouteBlockedByHistory()) router.replace("/yard");
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const yardRes = await fetch("/api/yard");
        if (yardRes.status === 401) {
          router.push("/login");
          return;
        }
        const yard = (await yardRes.json()) as {
          yard?: { officeLevel?: number };
          jobs?: Array<{
            id: JobId;
            unlocked?: boolean;
            clearedStage?: number;
            nextStage?: number;
            stageCap?: number;
            goldByStage?: GoldRange[];
          }>;
          energy?: { stamina?: number; staminaMax?: number; jobCost?: number };
        };
        const row = yard.jobs?.find((item) => item.id === jobId);
        if (row && row.unlocked === false) {
          router.replace("/yard");
          return;
        }
        const cleared = Math.max(0, row?.clearedStage ?? 0);
        const cap = row?.stageCap ?? jobStageCap(yard.yard?.officeLevel ?? 1);
        const next = Math.min(cap, row?.nextStage ?? nextJobStage(cleared, cap));
        if (cancelled) return;
        setClearedStage(cleared);
        setGoldByStage(row?.goldByStage ?? []);
        setStageCap(cap);
        setStage(next);
        if (typeof yard.energy?.stamina === "number") setStamina(yard.energy.stamina);
        if (typeof yard.energy?.staminaMax === "number") setStaminaMax(yard.energy.staminaMax);
        if (typeof yard.energy?.jobCost === "number") setJobCost(yard.energy.jobCost);
        setStageReady(true);
      } catch {
        if (!cancelled) setStageReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [jobId, router]);

  useEffect(() => {
    if (phase !== "stages" || !stageReady) return;
    stagePickRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [phase, stage, stageReady]);

  async function beginPlay() {
    if (startingRef.current || (phase !== "ready" && phase !== "result")) return;
    if (playRouteBlockedByHistory()) {
      router.replace("/yard");
      return;
    }
    startingRef.current = true;
    setStarting(true);
    setStartError("");
    if (phase === "result") recentStart = null;
    try {
      const start = await requestJobStart(jobId, stage);
      setResult(null);
      setSessionId(start.sessionId);
      setStage(start.stage);
      setBrandId(start.dispatch.dispatchedBrandId);
      setPhase("play");
    } catch (error) {
      if (error instanceof Error && error.message === "login") {
        router.push("/login");
        return;
      }
      setStartError(error instanceof Error ? error.message : "현장을 시작할 수 없습니다.");
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  }

  function applyStageState(yard: StageState | undefined) {
    if (!yard) return null;
    if (typeof yard.energy?.stamina === "number") setStamina(yard.energy.stamina);
    if (typeof yard.energy?.staminaMax === "number") setStaminaMax(yard.energy.staminaMax);
    if (typeof yard.energy?.jobCost === "number") setJobCost(yard.energy.jobCost);
    const row = yard.jobs?.find((item) => item.id === jobId);
    if (!row) return null;
    const cleared = Math.max(0, row.clearedStage ?? 0);
    const cap = row.stageCap ?? jobStageCap(yard.yard?.officeLevel ?? 1);
    setClearedStage(cleared);
    setGoldByStage(row.goldByStage ?? []);
    setStageCap(cap);
    return Math.min(cap, row.nextStage ?? nextJobStage(cleared, cap));
  }

  async function refreshStages() {
    try {
      const yardRes = await fetch("/api/yard");
      const next = applyStageState((await yardRes.json()) as StageState);
      if (next != null) setStage(next);
    } catch {
      /* 결과 화면에서 스테이지 목록으로 돌아갈 때는 이전 값을 유지한다. */
    }
  }

  function openStages() {
    if (startingRef.current) return;
    recentStart = null;
    const next = applyStageState(result?.state);
    if (next != null) setStage(next);
    else void refreshStages();
    setStartError("");
    setResult(null);
    setSessionId(null);
    setPhase("stages");
  }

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
    applyStageState(next.state);
    setStartError("");
    setResult({ ...next, label: payload.label, score: payload.score });
    setPhase("result");
  }

  return (
    <main className="yk-play-shell yk-plan-shell mx-auto h-dvh w-full max-w-md overflow-hidden">
      {phase === "stages" ? (
        <PlanStage bg={MODE_PLAY_ART[job.mode]} className="yk-plan-count">
          <div data-modal="job-stages" className="yk-job-stages" role="dialog" aria-modal="true" aria-labelledby="yk-job-stage-title">
            <div data-modal-header className="yk-job-stage-head">
              <div>
                <p className="yk-play-kicker">스테이지 선택</p>
                <h1 id="yk-job-stage-title">{job.name}</h1>
              </div>
              <span
                className="yk-job-stage-cost"
                aria-label={stamina == null ? `행동력 ${staminaMax}` : `행동력 ${stamina}/${staminaMax}`}
              >
                <GameIcon id="stamina" size={18} />
                <b>{stamina == null ? `—/${staminaMax}` : `${stamina}/${staminaMax}`}</b>
              </span>
            </div>
            <div className="yk-job-stage-progress" aria-label={`클리어 ${clearedStage}/${JOB_STAGE_MAX}`}>
              <span style={{ width: `${Math.round((Math.min(clearedStage, JOB_STAGE_MAX) / JOB_STAGE_MAX) * 100)}%` }} />
              <b>{stageReady ? `${Math.min(clearedStage, JOB_STAGE_MAX)}/${JOB_STAGE_MAX}` : "…"}</b>
            </div>
            <div data-modal-scroll className="yk-job-stage-grid">
              {Array.from({ length: JOB_STAGE_MAX }, (_, index) => {
                const value = index + 1;
                const open = jobStageUnlocked(value, clearedStage, stageCap);
                const cleared = value <= clearedStage;
                const officeLocked = value > stageCap;
                const milestone = jobId === "diamond-cut" ? diamondFirstClear(value, clearedStage) : 0;
                return (
                  <button
                    key={value}
                    ref={value === stage ? stagePickRef : undefined}
                    type="button"
                    aria-label={`${value}스테이지${
                      cleared && !officeLocked ? " 클리어" : open ? " 도전" : officeLocked ? ` 사무소 Lv.${jobOfficeNeed(value)} 필요` : " 잠김"
                    }${milestone > 0 ? ` 첫 클리어 다이아 ${milestone}` : ""}`}
                    className={`yk-job-stage-pick ${rewardStyles.pick}${value === stage ? " is-on" : ""}${cleared ? " is-clear" : ""}${open ? "" : " is-locked"}`}
                    disabled={!open || !stageReady}
                    onClick={() => {
                      setStage(value);
                      setPhase("ready");
                    }}
                  >
                    <b>{value}</b>
                    {milestone > 0 ? (
                      <span className={rewardStyles.mark} aria-hidden="true">
                        <GameIcon id="diamond" size={12} />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <p className={job.payout === "materials" ? "yk-job-stage-goal" : `yk-job-stage-goal ${rewardStyles.goal}`}>
              <span>{stage}스테이지</span>
              <b>{jobStageGoal(jobId, stage).label}</b>
              {stageReady ? (
                <StageReward jobId={jobId} stage={stage} clearedStage={clearedStage} goldByStage={goldByStage} />
              ) : null}
            </p>
            {stamina != null && stamina < jobCost ? <p className="yk-job-stage-short">행동력이 부족합니다</p> : null}
            <div className="yk-job-stage-actions">
              <Link href="/yard" replace className="yk-lux-cta is-sub">
                나가기
              </Link>
            </div>
          </div>
        </PlanStage>
      ) : null}

      {phase === "ready" ? (
        <PlanStage bg={MODE_PLAY_ART[job.mode]} className="yk-plan-count">
          <div className="yk-plan-count-cast">
            <PlayCastStage
              brandId={job.mode === "compact" ? "hamm" : brandId}
              working
              driving={job.mode !== "scoop" && job.mode !== "puzzle"}
              view={job.mode === "compact" ? "rear" : "threeQuarter"}
            />
          </div>
          <div data-modal="job-ready" className="yk-job-ready" role="dialog" aria-modal="true" aria-labelledby="yk-job-ready-title">
            <div className="yk-modal-title" data-modal-header>
            <p className="yk-play-kicker">{stage}스테이지 · 게임 방식</p>
            <h1 id="yk-job-ready-title">{job.name}</h1>
            </div>
            <p className={job.payout === "materials" ? "yk-job-ready-hint" : `yk-job-ready-hint ${rewardStyles.hint}`}>
              목표 · {jobStageGoal(jobId, stage).label}
              <StageReward jobId={jobId} stage={stage} clearedStage={clearedStage} goldByStage={goldByStage} />
            </p>
            <JobGuideDeck slides={JOB_GUIDE[job.mode]} mode={job.mode} />
            <div className="yk-modal-job-status" data-modal-scroll>
            {startError ? <p className="yk-play-error">{startError}</p> : null}
            {stamina != null && stamina < jobCost ? <p className="yk-job-stage-short">행동력이 부족합니다</p> : null}
            </div>
            <div className="yk-job-ready-actions">
              <button type="button" className="yk-lux-cta is-sub" onClick={() => setPhase("stages")}>
                스테이지 선택
              </button>
              <button
                type="button"
                className="yk-lux-cta"
                disabled={starting || (stamina != null && stamina < jobCost)}
                onClick={() => void beginPlay()}
              >
                {starting ? (
                  "현장을 여는 중"
                ) : (
                  <>
                    게임 시작
                    <span className="yk-job-ready-cost" aria-label={`행동력 ${STAMINA_JOB_COST}`}>
                      <GameIcon id="stamina" size={18} />
                      <b>{STAMINA_JOB_COST}</b>
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </PlanStage>
      ) : null}

      {phase === "play" && job.mode === "scoop" ? (
        <ScoopGame key={sessionId} stage={stage} onDone={(payload) => void finish(payload)} />
      ) : null}
      {phase === "play" && job.mode === "puzzle" ? (
        <PuzzleGame key={sessionId} brandId={brandId} stage={stage} onDone={(payload) => void finish(payload)} />
      ) : null}
      {phase === "play" && job.mode === "runner" ? (
        <RunnerGame key={sessionId} stage={stage} onDone={(payload) => void finish(payload)} />
      ) : null}
      {phase === "play" &&
      job.mode !== "scoop" &&
      job.mode !== "puzzle" &&
      job.mode !== "runner" ? (
        <BrandJobGame
          key={sessionId}
          mode={job.mode}
          brandId={brandId}
          stage={stage}
          onDone={(payload) => void finish(payload)}
        />
      ) : null}

      {phase === "result" && result ? (
        job.mode === "scoop" ? (
          <section className="yk-expo-stage yk-yard-scoop yk-scoop-result">
            <img className="yk-expo-scene" src="/images/play/expo/play-bg.webp?v=clay2" alt="" draggable={false} />
            <div className="yk-expo-cast-play">
              <PlayCastStage brandId="yanmar" working={false} yaw={YANMAR_DIG_YAW} scoopGround />
            </div>
            <div className="yk-expo-truck" aria-hidden>
              <PlayDumpStage fill={Math.min(1, Math.max(0, result.score) / 1000)} yaw={DUMP_BED_YAW} />
            </div>
            <JobResultCard
              stage={stage}
              mode={job.mode}
              result={result}
              starting={starting}
              startError={startError}
              onRetry={() => void beginPlay()}
              onStages={openStages}
            />
          </section>
        ) : (
          <PlanStage bg={JOB_MAIN_ART[jobId]} className="yk-plan-main">
            <div className="yk-plan-count-cast">
              <PlayCastStage
                brandId={job.mode === "compact" ? "hamm" : brandId}
                working
                driving={job.mode !== "puzzle"}
                view={job.mode === "compact" ? "rear" : "threeQuarter"}
              />
            </div>
            <JobResultCard
              stage={stage}
              mode={job.mode}
              result={result}
              starting={starting}
              startError={startError}
              onRetry={() => void beginPlay()}
              onStages={openStages}
            />
          </PlanStage>
        )
      ) : null}
    </main>
  );
}

function scoopVerdict(kg: number) {
  const total = Math.max(0, Math.round(kg));
  const diff = total - SCOOP_TARGET_KG;
  if (diff === 0) return { kind: "perfect" as const, title: "퍼펙트", detail: `${SCOOP_TARGET_KG.toLocaleString("ko-KR")}kg` };
  if (diff > 0) return { kind: "over" as const, title: "초과", detail: `${diff.toLocaleString("ko-KR")}kg` };
  return { kind: "short" as const, title: "부족", detail: `${Math.abs(diff).toLocaleString("ko-KR")}kg` };
}

function JobResultCard({
  stage,
  mode,
  result,
  starting,
  startError,
  onRetry,
  onStages,
}: {
  stage: number;
  mode: JobMode;
  result: FinishResult & { label: string; score: number };
  starting: boolean;
  startError: string;
  onRetry: () => void;
  onStages: () => void;
}) {
  const verdict = mode === "scoop" ? scoopVerdict(result.score) : null;
  const cost = result.state?.energy?.jobCost ?? STAMINA_JOB_COST;

  return (
    <div data-modal="job-result" role="dialog" aria-label="스테이지 결과" className="yk-plan-result yk-lux-result yk-job-result">
      <div className="yk-modal-job-result-head" data-modal-header>
      <div
        className="yk-job-result-stamina"
        aria-label={`현재 행동력 ${result.state?.energy?.stamina ?? 0}/${result.state?.energy?.staminaMax ?? 24}`}
      >
        <GameIcon id="stamina" size={16} />
        <b>
          {result.state?.energy?.stamina ?? 0}/{result.state?.energy?.staminaMax ?? 24}
        </b>
      </div>
      <PlayStageChip
        stage={stage}
        status={result.success ? "스테이지 클리어" : "목표 미달"}
        failed={!result.success}
        tone="result"
      />
      </div>
      <div className="yk-modal-content yk-modal-stack yk-modal-center" data-modal-scroll>
      {verdict ? (
        <div className={`yk-job-verdict is-${verdict.kind}`}>
          <strong>{verdict.title}</strong>
          <span>{verdict.detail}</span>
        </div>
      ) : (
        <h1>{result.label}</h1>
      )}
      <JobLootChips
        rewards={result.rewards}
        bonus={result.rewardBonus}
        gold={result.goldGained}
        diamonds={result.diamondGained}
      />
      {result.error ? <p className="yk-play-error">{result.error}</p> : null}
      {startError ? <p className="yk-play-error" role="alert">{startError}</p> : null}
      </div>
      <div className="yk-job-result-actions">
        <button
          type="button"
          className="yk-lux-cta"
          disabled={starting || (result.state?.energy?.stamina ?? 0) < cost}
          onClick={onRetry}
        >
          {starting ? "현장을 여는 중" : "재도전"}
          <span className="yk-job-ready-cost" aria-label={`행동력 ${cost}`}>
            <GameIcon id="stamina" size={18} />
            <b>{cost}</b>
          </span>
        </button>
        <button type="button" className="yk-lux-cta is-sub" disabled={starting} onClick={onStages}>
          스테이지 선택
        </button>
        <Link href="/yard" replace className="yk-lux-cta is-sub">
          기지로 나가기
        </Link>
      </div>
    </div>
  );
}
