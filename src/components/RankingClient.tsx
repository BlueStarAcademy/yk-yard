"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { difficultyMeta, type DefenseDifficulty } from "@/src/lib/defense";

type RankRow = {
  rank: number;
  nickname: string;
  totalScore: number;
  bestScore: number;
  bestWaves: number;
  bestDifficulty: DefenseDifficulty;
  runs: number;
  me: boolean;
};

type RankingState = {
  me: RankRow | null;
  rows: RankRow[];
  error?: string;
};

export function RankingClient() {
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
    <main className="yk-shell mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3 px-4 py-5">
      <header className="yk-panel px-4 py-3">
        <p className="text-xs font-black text-[var(--yk-red)]">YK건기 기지 방어</p>
        <h1 className="text-2xl font-black">방어 랭킹</h1>
        <p className="mt-1 text-xs font-bold text-slate-700">
          막은 웨이브, 처리한 일거리, 남은 사무소, 클리어와 난이도로 점수를 매깁니다. 누적 점수가 순위입니다.
        </p>
      </header>

      {state?.me ? (
        <section className="yk-panel px-4 py-3">
          <p className="text-xs font-black">내 순위 {state.me.rank}위</p>
          <p className="text-sm font-bold">
            누적 {state.me.totalScore.toLocaleString("ko-KR")} · 최고 {state.me.bestScore.toLocaleString("ko-KR")} ·{" "}
            {difficultyMeta(state.me.bestDifficulty).name} {state.me.bestWaves}웨이브
          </p>
        </section>
      ) : state ? (
        <section className="yk-panel px-4 py-3">
          <p className="text-sm font-bold">아직 방어 기록이 없습니다. 방어를 마치면 순위가 생깁니다.</p>
        </section>
      ) : null}

      <section className="yk-panel px-3 py-3">
        {error ? <p className="text-sm font-bold text-red-700">{error}</p> : null}
        {!state && !error ? <p className="text-sm font-bold">랭킹 불러오는 중...</p> : null}
        <ol className="yk-rank-list">
          {(state?.rows ?? []).map((row) => (
            <li key={`${row.rank}-${row.nickname}`} className={`yk-rank-row${row.me ? " is-me" : ""}`}>
              <span className="yk-rank-place">{row.rank}</span>
              <span>
                <strong>{row.nickname}</strong>
                <small>
                  {difficultyMeta(row.bestDifficulty).name} 최고 {row.bestWaves}웨이브 · {row.runs}회
                </small>
              </span>
              <span className="yk-rank-score">{row.totalScore.toLocaleString("ko-KR")}</span>
            </li>
          ))}
        </ol>
      </section>

      <Link href="/yard" className="yk-btn flex items-center justify-center">
        기지로 돌아가기
      </Link>
    </main>
  );
}
