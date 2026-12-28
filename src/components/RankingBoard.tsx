"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { difficultyMeta, type DefenseDifficulty } from "@/src/lib/defense";
import { ProfileAvatar } from "./ProfileAvatar";

export type RankRow = {
  rank: number;
  nickname: string;
  profileImage?: string | null;
  totalScore: number;
  bestScore: number;
  bestWaves: number;
  bestDifficulty: DefenseDifficulty;
  runs: number;
  me: boolean;
};

export type RankingState = {
  me: RankRow | null;
  rows: RankRow[];
  error?: string;
};

const TROPHY_SRC: Record<number, string> = {
  1: "/images/ui/rank-trophy-gold.webp",
  2: "/images/ui/rank-trophy-silver.webp",
  3: "/images/ui/rank-trophy-bronze.webp",
};

function RankMark({ rank }: { rank: number }) {
  const trophy = TROPHY_SRC[rank];
  if (trophy) {
    return (
      <span className={`yk-rank-trophy is-${rank}`} aria-label={`${rank}위`}>
        <img src={trophy} alt="" width={42} height={42} />
      </span>
    );
  }
  return <span className="yk-rank-place">{rank}</span>;
}

export function RankingBoard({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<RankingState | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/ranking");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = (await res.json()) as RankingState;
      if (!res.ok) {
        setError(data.error ?? "랭킹을 불러오지 못했습니다.");
        return;
      }
      setState(data);
    })();
  }, [router]);

  return (
    <div className={compact ? "yk-rank-board is-compact" : "yk-rank-board"}>
      {state?.me ? (
        <section className="yk-rank-me">
          <ProfileAvatar nickname={state.me.nickname} image={state.me.profileImage} size={34} />
          <div>
            <p>내 순위 {state.me.rank}위</p>
            <strong>{state.me.nickname}</strong>
          </div>
          <span>
            <em>최고</em>
            <b>{state.me.bestScore.toLocaleString("ko-KR")}</b>
          </span>
        </section>
      ) : null}

      <section className="yk-rank-board-list">
        {error ? <p className="yk-rank-empty">{error}</p> : null}
        {!state && !error ? <p className="yk-rank-empty">랭킹 불러오는 중...</p> : null}
        {state && !state.rows.length ? <p className="yk-rank-empty">아직 등록된 최후의 현장 기록이 없습니다.</p> : null}
        <ol className="yk-rank-list">
          {(state?.rows ?? []).map((row) => (
            <li
              key={`${row.rank}-${row.nickname}`}
              className={`yk-rank-row${row.me ? " is-me" : ""}${row.rank <= 3 ? ` is-top is-${row.rank}` : ""}`}
            >
              <RankMark rank={row.rank} />
              <ProfileAvatar nickname={row.nickname} image={row.profileImage} size={38} />
              <span className="yk-rank-copy">
                <strong>{row.nickname}</strong>
                <span className="yk-rank-meta">
                  <em>{difficultyMeta(row.bestDifficulty).name}</em>
                  <em>{row.bestWaves}웨이브</em>
                </span>
              </span>
              <span className="yk-rank-score">
                <em>최고</em>
                <b>{row.bestScore.toLocaleString("ko-KR")}</b>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
