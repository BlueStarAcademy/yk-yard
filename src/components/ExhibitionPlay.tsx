"use client";

import { useEffect, useState } from "react";
import { scoopError, scoopPoints } from "@/src/game/play/scoop";
import { ExpoMainScene } from "./play/ExpoSceneArt";
import { ExpoHowGuide } from "./play/ExpoHowGuide";
import { ExpoJoinForm } from "./play/ExpoJoinForm";
import { ExpoRankBoard, type ExpoRankRow } from "./play/ExpoRankBoard";
import { ExpoScoopGame } from "./play/ExpoScoopGame";
import { ExpoTicketChip } from "./play/ExpoTicketChip";
import { ExpoCastLineup } from "./play/PlayCastStage";

type Phase = "main" | "join" | "how" | "rank" | "play" | "result";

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
  rankBefore: number | null;
  rankAfter: number | null;
};

type ExpoMe = { loginId: string; cumulative: number; rank: number | null };

function rankMove(before: number | null, after: number | null) {
  if (after == null) return { tone: "same", text: "순위 집계 중" };
  if (before == null) return { tone: "up", text: `첫 기록 · ${after}위` };
  if (after < before) return { tone: "up", text: `${before - after}계단 상승` };
  if (after > before) return { tone: "down", text: `${after - before}계단 하락` };
  return { tone: "same", text: "순위 유지" };
}

function rankPlace(rank: number | null) {
  return rank && rank > 0 ? `${rank}위` : "순위 없음";
}

type ExpoPlayer = {
  loginId: string;
  tickets: number;
  ticketMax: number;
  nextMs: number;
};

function waitLabel(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return `${min}:${String(sec).padStart(2, "0")}`;
}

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

function TicketArt() {
  return (
    <svg className="yk-expo-start-ticket-art" viewBox="0 0 48 32" aria-hidden>
      <defs>
        <linearGradient id="ykExpoTicketFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff6c8" />
          <stop offset="45%" stopColor="#f0c14a" />
          <stop offset="100%" stopColor="#c98412" />
        </linearGradient>
      </defs>
      <rect x="2" y="4" width="44" height="24" rx="5" fill="#7a4b08" />
      <rect x="3" y="3" width="42" height="24" rx="5" fill="url(#ykExpoTicketFace)" stroke="#8a5608" strokeWidth="1.4" />
      <circle cx="3" cy="15" r="3.2" fill="#122a5c" />
      <circle cx="45" cy="15" r="3.2" fill="#122a5c" />
      <path d="M16 8.5 V21.5" stroke="#8a5608" strokeWidth="1.2" strokeDasharray="1.6 1.8" />
      <rect x="21" y="10" width="16" height="2.4" rx="1.2" fill="#fff8e0" />
      <rect x="21" y="15" width="12" height="2" rx="1" fill="#ffe7a0" />
      <path d="M8 8.2 H13.5" stroke="#fff8e0" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function StartMeta({ player }: { player: ExpoPlayer }) {
  return (
    <div className="yk-expo-start-meta">
      <span className="yk-expo-start-id">{player.loginId}</span>
      <span className="yk-expo-start-ticket" aria-label={`티켓 ${player.tickets}/${player.ticketMax}`}>
        <TicketArt />
        <b>
          {player.tickets}/{player.ticketMax}
        </b>
        {player.tickets < player.ticketMax ? <i>{waitLabel(player.nextMs)}</i> : null}
      </span>
    </div>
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
  const [player, setPlayer] = useState<ExpoPlayer | null>(null);
  const [entries, setEntries] = useState<ExpoRankRow[]>([]);
  const [me, setMe] = useState<ExpoMe | null>(null);
  const [notice, setNotice] = useState("");

  async function refreshSession() {
    const res = await fetch("/api/expo/session");
    const data = (await res.json()) as { player: ExpoPlayer | null };
    setPlayer(data.player);
    return data.player;
  }

  async function refreshRank() {
    const res = await fetch("/api/expo/rank");
    const data = (await res.json()) as {
      entries: ExpoRankRow[];
      me: ExpoMe | null;
    };
    setEntries(data.entries ?? []);
    setMe(data.me ?? null);
    return data.me ?? null;
  }

  useEffect(() => {
    refreshSession().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!player || player.tickets >= player.ticketMax) return;
    const id = window.setInterval(() => {
      setPlayer((prev) => {
        if (!prev || prev.tickets >= prev.ticketMax) return prev;
        const nextMs = Math.max(0, prev.nextMs - 1000);
        if (nextMs === 0) {
          refreshSession().catch(() => undefined);
          return prev;
        }
        return { ...prev, nextMs };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [player?.tickets, player?.ticketMax]);

  async function startRound() {
    setNotice("");
    const current = player ?? (await refreshSession());
    if (!current) {
      setPhase("join");
      return;
    }
    const res = await fetch("/api/expo/start", { method: "POST" });
    const data = (await res.json()) as { player?: ExpoPlayer; error?: string };
    if (data.player) setPlayer(data.player);
    if (!res.ok) {
      setNotice(data.error || "지금은 도전할 수 없습니다.");
      setPhase("main");
      return;
    }
    setResult(null);
    setRound((value) => value + 1);
    setPhase("play");
  }

  async function finish(payload: ScoopPayload) {
    const before = await refreshRank();
    const pointsRes = await fetch("/api/expo/finish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kg: payload.score, clearedMs: payload.clearedMs }),
    });
    const saved = (await pointsRes.json()) as { points?: number };
    const after = await refreshRank();
    const next = {
      kg: payload.score,
      points: saved.points ?? scoopPoints(payload.score),
      clearedMs: payload.clearedMs,
      label: payload.label,
      rankBefore: before?.rank ?? null,
      rankAfter: after?.rank ?? null,
    };
    setResult(next);
    setPhase("result");
  }

  const onGame =
    phase === "play" || phase === "result" || ((phase === "how" || phase === "rank") && Boolean(result));
  const move = result ? rankMove(result.rankBefore, result.rankAfter) : null;

  return (
    <main className={`yk-expo${fontClass ? ` ${fontClass}` : ""}`}>
      {onGame ? (
          <ExpoScoopGame
            key={round}
            locked={phase !== "play"}
            onDone={finish}
            onMain={() => {
              setResult(null);
              setPhase("main");
            }}
          >
          {phase === "result" && result && move ? (
            <div data-modal="expo-result" className="yk-expo-result" role="dialog" aria-modal="true" aria-label="결과">
              <div className="yk-modal-expo-result-head" data-modal-header>
                <h2>결과</h2>
              {player ? (
                <div className="yk-expo-result-top">
                  <ExpoTicketChip tickets={player.tickets} ticketMax={player.ticketMax} nextMs={player.nextMs} />
                </div>
              ) : null}
              </div>
              <div className="yk-modal-content yk-modal-expo-scores" data-modal-scroll>
              <section className="yk-expo-result-panel is-score">
                <p>이번 점수</p>
                <h2>{result.points.toLocaleString("ko-KR")}점</h2>
                <span>
                  {result.label} · {result.kg}kg · 오차 {scoopError(result.kg)}kg
                </span>
              </section>
              <section className={`yk-expo-result-panel is-rank is-${move.tone}`}>
                <p>랭킹 변화</p>
                <strong>
                  {rankPlace(result.rankBefore)}
                  <i aria-hidden>→</i>
                  {rankPlace(result.rankAfter)}
                </strong>
                <em>{move.text}</em>
              </section>
              <section className="yk-expo-result-panel is-total">
                <p>누적 점수</p>
                <b>{(me?.cumulative ?? result.points).toLocaleString("ko-KR")}점</b>
              </section>
              </div>
              <button type="button" className="yk-expo-start" onClick={startRound}>
                다시 도전
              </button>
              <div className="yk-expo-card-row">
                <button
                  type="button"
                  className="yk-expo-card-sub"
                  onClick={() => {
                    refreshRank().catch(() => undefined);
                    setPhase("rank");
                  }}
                >
                  랭킹
                </button>
                <button type="button" className="yk-expo-card-sub" onClick={() => setPhase("how")}>
                  게임 방법
                </button>
              </div>
              <button
                type="button"
                className="yk-expo-card-sub"
                onClick={() => {
                  setResult(null);
                  setPhase("main");
                }}
              >
                메인
              </button>
            </div>
          ) : null}
          {phase === "how" ? <ExpoHowGuide onConfirm={() => setPhase(result ? "result" : "main")} /> : null}
          {phase === "rank" ? (
            <ExpoRankBoard entries={entries} me={me} onClose={() => setPhase(result ? "result" : "main")} />
          ) : null}
          </ExpoScoopGame>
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
              <span data-text="퍼펙트">퍼펙트</span> <span data-text="로드">로드</span>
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

          <div className="yk-expo-menu" hidden={phase === "how" || phase === "join"}>
            {notice ? <p className="yk-expo-ticket is-warn">{notice}</p> : null}
            {player ? <StartMeta player={player} /> : null}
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
                  refreshRank().catch(() => undefined);
                  setPhase("rank");
                }}
              >
                <TrophyIcon /> 랭킹
              </button>
              <button type="button" className="yk-expo-how" onClick={() => setPhase("how")}>
                게임 방법
              </button>
            </div>
            {player ? (
              <button
                type="button"
                className="yk-expo-switch"
                onClick={() => {
                  fetch("/api/expo/session", { method: "DELETE" }).catch(() => undefined);
                  setPlayer(null);
                }}
              >
                다른 참가자로 바꾸기
              </button>
            ) : null}
          </div>

          {phase === "join" ? (
            <ExpoJoinForm
              onDone={(next) => {
                setPlayer(next);
                setPhase("main");
              }}
              onClose={() => setPhase("main")}
            />
          ) : null}

          {phase === "how" ? <ExpoHowGuide onConfirm={() => setPhase("main")} /> : null}

          {phase === "rank" ? <ExpoRankBoard entries={entries} me={me} onClose={() => setPhase("main")} /> : null}
        </section>
      )}
    </main>
  );
}
