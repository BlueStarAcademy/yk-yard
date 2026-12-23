"use client";

import { useEffect, useState } from "react";
import { scoopError, scoopLabel } from "@/src/game/play/scoop";
import { ExpoMainScene } from "./play/ExpoSceneArt";
import { ExpoScoopGame } from "./play/ExpoScoopGame";
import { ExpoCastLineup } from "./play/PlayCastStage";

type Phase = "main" | "how" | "rank" | "play" | "result";

type ScoopResult = {
  score: number;
  clearedMs: number;
  label: string;
};

const BEST_KEY = "yk-expo-scoop-best";

function readBest(): ScoopResult | null {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ScoopResult;
  } catch {
    return null;
  }
}

function rememberBest(next: ScoopResult) {
  const prev = readBest();
  if (
    !prev ||
    scoopError(next.score) < scoopError(prev.score) ||
    (scoopError(next.score) === scoopError(prev.score) && next.clearedMs < prev.clearedMs)
  ) {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(next));
    return next;
  }
  return prev;
}

function HardHat() {
  return (
    <svg className="yk-expo-hat" viewBox="0 0 64 40" aria-hidden>
      <ellipse cx="32" cy="30" rx="28" ry="8" fill="#f59e0b" />
      <path d="M10 28 C12 10 22 4 32 4 C42 4 52 10 54 28 Z" fill="#ffd23a" stroke="#b45309" strokeWidth="2" />
      <path d="M18 16 H46" stroke="#fff6c8" strokeWidth="3" strokeLinecap="round" />
      <rect x="28" y="8" width="8" height="18" rx="2" fill="#fbbf24" />
    </svg>
  );
}

function TrophyIcon() {
  return (
    <svg className="yk-expo-ico" viewBox="0 0 48 48" aria-hidden>
      <path d="M14 8 H34 V18 C34 26 30 30 24 30 C18 30 14 26 14 18 Z" fill="#ffe14a" stroke="#b45309" strokeWidth="2" />
      <path d="M14 12 H8 C8 20 12 22 16 22" fill="none" stroke="#f59e0b" strokeWidth="3" />
      <path d="M34 12 H40 C40 20 36 22 32 22" fill="none" stroke="#f59e0b" strokeWidth="3" />
      <rect x="21" y="30" width="6" height="8" fill="#f59e0b" />
      <rect x="16" y="38" width="16" height="5" rx="2" fill="#fbbf24" />
    </svg>
  );
}

export function ExhibitionPlay({ fontClass, titleClass }: { fontClass?: string; titleClass?: string }) {
  const [phase, setPhase] = useState<Phase>("main");
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<ScoopResult | null>(null);
  const [best, setBest] = useState<ScoopResult | null>(null);

  useEffect(() => {
    setBest(readBest());
  }, []);

  function startRound() {
    setResult(null);
    setRound((value) => value + 1);
    setPhase("play");
  }

  function finish(payload: ScoopResult) {
    setBest(rememberBest(payload));
    setResult(payload);
    setPhase("result");
  }

  return (
    <main className={`yk-expo${fontClass ? ` ${fontClass}` : ""}`}>
      {phase === "play" ? (
        <ExpoScoopGame key={round} onDone={finish} onMain={() => setPhase("main")} />
      ) : (
        <section className="yk-expo-stage">
          <ExpoMainScene />
          <ExpoCastLineup working />
          <header className={`yk-expo-title${titleClass ? ` ${titleClass}` : ""}`}>
            <HardHat />
            <p className="yk-expo-kicker">
              <span aria-hidden>★</span> YK PLAY <span aria-hidden>★</span>
            </p>
            <h1>
              <span>신의</span> <span>한 삽</span>
            </h1>
            <p className="yk-expo-ribbon">
              <i aria-hidden>★</i>
              세 삽으로 딱 1,000kg을 맞춰요!
              <i aria-hidden>★</i>
            </p>
          </header>

          <div className="yk-expo-menu">
            <button type="button" className="yk-expo-start" onClick={startRound}>
              게임 시작
              <span aria-hidden>▶</span>
            </button>
            <div className="yk-expo-menu-row">
              <button type="button" className="yk-expo-rank" onClick={() => setPhase("rank")}>
                <TrophyIcon /> 랭킹
              </button>
              <button type="button" className="yk-expo-how" onClick={() => setPhase("how")}>
                <b aria-hidden>?</b> 게임 방법
              </button>
            </div>
          </div>

          {phase === "how" ? (
            <div className="yk-expo-card">
              <p>게임 방법</p>
              <h2>신의 한 삽</h2>
              <p>흙 담기를 누르고 있는 동안 무게가 오르내립니다. 손을 떼면 그 무게가 담기고, 세 삽의 합계를 1,000kg에 맞추면 됩니다.</p>
              <button type="button" className="yk-expo-start" onClick={startRound}>
                게임 시작
              </button>
              <button type="button" className="yk-expo-card-sub" onClick={() => setPhase(result ? "result" : "main")}>
                닫기
              </button>
            </div>
          ) : null}

          {phase === "rank" ? (
            <div className="yk-expo-card">
              <p>랭킹</p>
              <h2>{best ? scoopLabel(best.score) : "첫 기록"}</h2>
              <p>{best ? `${best.score}kg · 오차 ${scoopError(best.score)}kg` : "아직 등록된 기록이 없습니다."}</p>
              <button type="button" className="yk-expo-card-sub" onClick={() => setPhase(result ? "result" : "main")}>
                닫기
              </button>
            </div>
          ) : null}

          {phase === "result" && result ? (
            <div className="yk-expo-card">
              <p>결과</p>
              <h2>{result.label}</h2>
              <p>
                {result.score}kg · 오차 {scoopError(result.score)}kg
              </p>
              <button type="button" className="yk-expo-start" onClick={startRound}>
                다시 도전
              </button>
              <div className="yk-expo-card-row">
                <button type="button" className="yk-expo-card-sub" onClick={() => setPhase("rank")}>
                  랭킹
                </button>
                <button type="button" className="yk-expo-card-sub" onClick={() => setPhase("how")}>
                  게임 방법
                </button>
              </div>
              <button type="button" className="yk-expo-card-sub" onClick={() => setPhase("main")}>
                메인
              </button>
            </div>
          ) : null}
        </section>
      )}
    </main>
  );
}
