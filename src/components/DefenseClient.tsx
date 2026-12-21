"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  createDefenseBattle,
  stepDefense,
  tapDefense,
  type DefenseBattle,
  type DefenseLoadout,
  type DefenseTap,
} from "@/src/lib/defense";

type FinishResult = {
  success: boolean;
  officeHp: number;
  officeMax?: number;
  wavesCleared: number;
  rewardLabel?: string;
  error?: string;
};

function nowMs() {
  return Date.now();
}

export function DefenseClient() {
  const [loadout, setLoadout] = useState<DefenseLoadout | null>(null);
  const [battle, setBattle] = useState<DefenseBattle | null>(null);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [error, setError] = useState("");
  const battleRef = useRef<DefenseBattle | null>(null);
  const taps = useRef<DefenseTap[]>([]);
  const sessionId = useRef<string | null>(null);
  const startedAt = useRef(0);
  const finishing = useRef(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const res = await fetch("/api/defense/start", { method: "POST" });
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      const data = (await res.json()) as {
        sessionId?: string;
        loadout?: DefenseLoadout;
        error?: string;
      };
      if (!res.ok || !data.sessionId || !data.loadout) {
        setError(data.error ?? "방어를 시작할 수 없습니다.");
        return;
      }
      sessionId.current = data.sessionId;
      startedAt.current = nowMs();
      const next = createDefenseBattle(data.loadout);
      battleRef.current = next;
      setLoadout(data.loadout);
      setBattle({ ...next, enemies: [...next.enemies], fighters: [...next.fighters] });
    })();
  }, []);

  async function finishBattle() {
    if (!sessionId.current || finishing.current || !battleRef.current) return;
    finishing.current = true;
    const res = await fetch("/api/defense/finish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: sessionId.current,
        taps: taps.current,
        clearedMs: nowMs() - startedAt.current,
      }),
    });
    setResult((await res.json()) as FinishResult);
  }

  useEffect(() => {
    if (!loadout) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const current = battleRef.current;
      if (!current || finishing.current) return;
      const dt = Math.min(50, now - last);
      last = now;
      stepDefense(current, dt);
      setBattle({
        ...current,
        enemies: current.enemies.map((enemy) => ({ ...enemy })),
        fighters: current.fighters.map((fighter) => ({ ...fighter })),
      });
      if (current.done) {
        void finishBattle();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [loadout]);

  function fireSkill(brandId: string) {
    const current = battleRef.current;
    if (!current || current.done) return;
    if (!tapDefense(current, brandId)) return;
    taps.current.push({ atMs: current.timeMs, brandId });
  }

  return (
    <main className="relative mx-auto h-dvh w-full max-w-md overflow-hidden bg-[#d7c4a3]">
      <div className="absolute inset-x-0 top-0 p-3">
        <div className="yk-hud px-3 py-2">
          <p className="text-xs font-black text-[var(--yk-red)]">YK건기 기지 방어</p>
          <h1 className="text-lg font-black">사무소를 지키세요</h1>
          <p className="text-sm font-bold">
            웨이브 {battle?.wave ?? 1}/5 · 사무소 {battle?.officeHp ?? loadout?.officeHp ?? 0}/
            {battle?.officeMax ?? loadout?.officeHp ?? 0}
          </p>
        </div>
      </div>

      <div className="yk-defense-field">
        <div className="yk-defense-office">사무소</div>
        {battle?.enemies.map((enemy) => (
          <div
            key={enemy.id}
            className="yk-defense-enemy"
            style={{ top: `${12 + enemy.progress * 0.68}%` }}
          />
        ))}
        <div className="yk-defense-line">
          {battle?.fighters.map((fighter) => (
            <span key={fighter.brandId}>{fighter.brandKo}</span>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 p-3">
        <div className="yk-choice-row">
          {(battle?.fighters ?? []).slice(0, 3).map((fighter) => (
            <button
              key={fighter.brandId}
              type="button"
              className="yk-btn yk-btn-red text-xs"
              onClick={() => fireSkill(fighter.brandId)}
            >
              {fighter.brandKo}
              <br />
              {fighter.skill}
            </button>
          ))}
        </div>
        {(battle?.fighters.length ?? 0) > 3 ? (
          <div className="yk-choice-row mt-2">
            {battle?.fighters.slice(3).map((fighter) => (
              <button
                key={fighter.brandId}
                type="button"
                className="yk-btn text-xs"
                onClick={() => fireSkill(fighter.brandId)}
              >
                {fighter.brandKo}
                <br />
                {fighter.skill}
              </button>
            ))}
          </div>
        ) : null}
        <p className="mt-2 text-center text-xs font-bold text-slate-800">
          장비가 자동으로 막고, 버튼을 누르면 고유 기술을 씁니다
        </p>
      </div>

      {error ? (
        <div className="absolute inset-0 grid place-items-center bg-black/35 p-4">
          <div className="yk-panel w-full px-5 py-5">
            <h2 className="text-2xl font-black">출동 실패</h2>
            <p className="mt-2 text-sm">{error}</p>
            <Link href="/yard" className="yk-btn mt-4 flex items-center justify-center">
              기지로 돌아가기
            </Link>
          </div>
        </div>
      ) : null}

      {result ? (
        <div className="absolute inset-0 grid place-items-center bg-black/35 p-4">
          <div className="yk-panel w-full px-5 py-5">
            <p className="text-xs font-black text-[var(--yk-red)]">YK건기 기지 방어</p>
            <h2 className="text-2xl font-black">{result.success ? "방어 성공" : "방어 종료"}</h2>
            <p className="mt-2 text-sm">
              웨이브 {result.wavesCleared}/5 · 사무소 {result.officeHp}
              {result.officeMax ? `/${result.officeMax}` : ""}
            </p>
            <p className="text-sm">보상 {result.rewardLabel ?? "없음"}</p>
            {result.error ? <p className="text-sm">{result.error}</p> : null}
            <Link href="/yard" className="yk-btn mt-4 flex items-center justify-center">
              기지로 돌아가기
            </Link>
          </div>
        </div>
      ) : null}
    </main>
  );
}
