"use client";

import Link from "next/link";

export function LandingHero() {
  return (
    <main className="yk-keyart-live mx-auto min-h-dvh w-full max-w-md">
      <img src="/images/play/keyart.png" alt="YK건기 브랜드 캐주얼 게임" />
      <Link href="/login" className="yk-keyart-hit is-start" aria-label="게임 시작" />
      <Link href="/ranking" className="yk-keyart-hit is-rank" aria-label="월간 랭킹" />
      <a href="#event" className="yk-keyart-hit is-event" aria-label="이벤트 안내" />
      <section className="yk-keyart-info" id="event">
        <p>행사 안내는 기지 메뉴에서 확인할 수 있습니다. 미니게임은 로그인 뒤 현장에서 플레이합니다.</p>
      </section>
    </main>
  );
}
