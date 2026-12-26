"use client";

import { useEffect, useState } from "react";
import { readExpoRank, recordExpoRun, type ExpoScoopBoard } from "@/src/game/play/expoRank";
import { scoopError, scoopPoints } from "@/src/game/play/scoop";
import { ExpoMainScene } from "./play/ExpoSceneArt";
import { ExpoRankBoard } from "./play/ExpoRankBoard";
import { ExpoScoopGame } from "./play/ExpoScoopGame";
import { ExpoCastLineup } from "./play/PlayCastStage";

type Phase = "main" | "how" | "rank" | "play" | "result";

type ScoopPayload = {
  score: number;
  clearedMs: number;
  label: string;
};

type ScoopResult = {
  kg: number;
  points: number;
  clearedMs: number;
  label: string;
};

const EMPTY_BOARD: ExpoScoopBoard = { v: 2, entries: [], cumulative: 0, plays: 0 };

function HardHat() {
  return (
    <svg className="yk-expo-hat" viewBox="0 0 96 62" aria-hidden>
      <defs>
        <linearGradient id="ykHatDome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff4a8" />
          <stop offset="42%" stopColor="#ffd23a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="ykHatBrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="ykHatRidge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe98a" />
          <stop offset="100%" stopColor="#f0b429" />
        </linearGradient>
      </defs>
      <ellipse cx="48" cy="50.2" rx="42" ry="10.4" fill="#9a3412" />
      <ellipse cx="48" cy="47.4" rx="42" ry="10.6" fill="url(#ykHatBrim)" stroke="#9a3412" strokeWidth="2.2" />
      <path
        d="M15.5 45.5 C17.6 16.4 32.2 5.4 48 5.4 C63.8 5.4 78.4 16.4 80.5 45.5 Z"
        fill="url(#ykHatDome)"
        stroke="#9a3412"
        strokeWidth="2.4"
      />
      <path
        d="M27 24.5 C33.4 14.8 43.2 12.2 52.4 13.4"
        fill="none"
        stroke="#fffbe8"
        strokeWidth="4.6"
        strokeLinecap="round"
        opacity="0.92"
      />
      <rect x="42.6" y="11.4" width="10.8" height="27.2" rx="3.2" fill="url(#ykHatRidge)" stroke="#b45309" strokeWidth="1.5" />
      <path d="M24.5 29.2 H71.5" stroke="#fff6c8" strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="48" cy="45.2" rx="29" ry="3.2" fill="#fff6c8" opacity="0.28" />
    </svg>
  );
}

function TitleSpark({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path
        d="M12 1.6 L14.15 8.7 L21.7 8.9 L15.7 13.25 L17.9 20.5 L12 16.35 L6.1 20.5 L8.3 13.25 L2.3 8.9 L9.85 8.7 Z"
        fill="#ffe14a"
        stroke="#123a86"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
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
  const [board, setBoard] = useState<ExpoScoopBoard>(EMPTY_BOARD);

  useEffect(() => {
    setBoard(readExpoRank());
  }, []);

  function startRound() {
    setResult(null);
    setRound((value) => value + 1);
    setPhase("play");
  }

  function finish(payload: ScoopPayload) {
    const next = {
      kg: payload.score,
      points: scoopPoints(payload.score),
      clearedMs: payload.clearedMs,
      label: payload.label,
    };
    setBoard(recordExpoRun(next));
    setResult(next);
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
            <span className="yk-expo-title-glow" aria-hidden />
            <HardHat />
            <p className="yk-expo-kicker">
              <span aria-hidden>★</span> YK PLAY <span aria-hidden>★</span>
            </p>
            <h1>
              <span data-text="신의">신의</span> <span data-text="한 삽">한 삽</span>
            </h1>
            <div className="yk-expo-ribbon-row">
              <TitleSpark className="yk-expo-spark is-left" />
              <p className="yk-expo-ribbon">
                <i aria-hidden>★</i>
                세 삽으로 딱 1,000kg
                <i aria-hidden>★</i>
              </p>
              <TitleSpark className="yk-expo-spark is-right" />
            </div>
          </header>

          <div className="yk-expo-menu">
            <button type="button" className="yk-expo-start" onClick={startRound}>
              <span className="yk-expo-start-label">게임 시작</span>
              <span className="yk-expo-start-go" aria-hidden>
                ▶
              </span>
            </button>
            <div className="yk-expo-menu-row">
              <button
                type="button"
                className="yk-expo-rank"
                onClick={() => {
                  setBoard(readExpoRank());
                  setPhase("rank");
                }}
              >
                <TrophyIcon /> 랭킹
              </button>
              <button type="button" className="yk-expo-how" onClick={() => setPhase("how")}>
                게임 방법
              </button>
            </div>
          </div>

          {phase === "how" ? (
            <div className="yk-expo-card">
              <p>게임 방법</p>
              <h2>신의 한 삽</h2>
              <p>흙 담기를 누르고 있는 동안 무게가 오르내립니다. 손을 떼면 그 무게가 담기고, 세 삽의 합계를 1,000kg에 맞추면 됩니다. 합계는 점수로 바뀝니다. 딱 1,000kg이면 1,000점, 1kg 차이마다 5점이 깎이고 0점 아래로는 내려가지 않습니다.</p>
              <button type="button" className="yk-expo-start" onClick={startRound}>
                게임 시작
              </button>
              <button type="button" className="yk-expo-card-sub" onClick={() => setPhase(result ? "result" : "main")}>
                닫기
              </button>
            </div>
          ) : null}

          {phase === "rank" ? (
            <div className="yk-expo-card yk-expo-rank-card">
              <ExpoRankBoard board={board} />
              <button type="button" className="yk-expo-card-sub" onClick={() => setPhase(result ? "result" : "main")}>
                닫기
              </button>
            </div>
          ) : null}

          {phase === "result" && result ? (
            <div className="yk-expo-card">
              <p>결과</p>
              <h2>{result.points.toLocaleString("ko-KR")}점</h2>
              <p>
                {result.label} · {result.kg}kg · 오차 {scoopError(result.kg)}kg
              </p>
              <p>
                최고 {board.entries[0]?.points.toLocaleString("ko-KR") ?? result.points.toLocaleString("ko-KR")}점 · 누적{" "}
                {board.cumulative.toLocaleString("ko-KR")}점
              </p>
              <button type="button" className="yk-expo-start" onClick={startRound}>
                다시 도전
              </button>
              <div className="yk-expo-card-row">
                <button
                  type="button"
                  className="yk-expo-card-sub"
                  onClick={() => {
                    setBoard(readExpoRank());
                    setPhase("rank");
                  }}
                >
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
