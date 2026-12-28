"use client";

import Link from "next/link";
import { RankingBoard } from "./RankingBoard";

export function RankingClient() {
  return (
    <main className="yk-shell mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3 px-4 py-5">
      <header className="yk-panel px-4 py-3">
        <p className="text-xs font-black text-[var(--yk-red)]">YK건기 최후의 현장(TD)</p>
        <h1 className="text-2xl font-black">최후의 현장 랭킹</h1>
        <p className="mt-1 text-xs font-bold text-slate-700">
          막은 웨이브, 처리한 일거리, 남은 사무소, 클리어와 난이도로 점수를 매깁니다. 최고 점수가 순위입니다.
        </p>
      </header>

      <RankingBoard />

      <Link href="/yard" className="yk-btn flex items-center justify-center">
        기지로 돌아가기
      </Link>
    </main>
  );
}
