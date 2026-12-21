"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  DEFENSE_PADS,
  MATCH_LEVEL_MAX,
  SUMMON_COST,
  WORK_META,
  applyDefenseAction,
  createDefenseBattle,
  stepDefense,
  upgradeCost,
  type DefenseAction,
  type DefenseBattle,
  type DefenseLoadout,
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

function snapshot(battle: DefenseBattle): DefenseBattle {
  return {
    ...battle,
    queue: [...battle.queue],
    works: battle.works.map((work) => ({ ...work })),
    machines: battle.machines.map((machine) => ({ ...machine })),
  };
}

export function DefenseClient() {
  const [loadout, setLoadout] = useState<DefenseLoadout | null>(null);
  const [battle, setBattle] = useState<DefenseBattle | null>(null);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [error, setError] = useState("");
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [hint, setHint] = useState("장비를 고른 뒤 빈 자리를 눌러 소환하세요");
  const battleRef = useRef<DefenseBattle | null>(null);
  const actions = useRef<DefenseAction[]>([]);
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
      setBattle(snapshot(next));
      setSelectedBrand(data.loadout.machines[0]?.brandId ?? null);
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
        actions: actions.current,
        clearedMs: battleRef.current.timeMs,
      }),
    });
    setResult((await res.json()) as FinishResult);
  }

  useEffect(() => {
    if (!loadout) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      const current = battleRef.current;
      if (!current || finishing.current) return;
      acc += Math.min(250, now - last);
      last = now;
      while (acc >= 50 && !current.done) {
        stepDefense(current, 50);
        acc -= 50;
      }
      setBattle(snapshot(current));
      if (current.done) {
        void finishBattle();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [loadout]);

  function record(action: DefenseAction) {
    actions.current.push(action);
  }

  function placeOnPad(pad: number) {
    const current = battleRef.current;
    if (!current || current.done) return;
    const occupant = current.machines.find((machine) => machine.pad === pad);
    if (occupant) {
      setSelectedBrand(occupant.brandId);
      setHint(`${occupant.brandKo} Lv${occupant.level} · 아래에서 레벨을 올리세요`);
      return;
    }
    if (!selectedBrand) {
      setHint("먼저 소환할 장비를 고르세요");
      return;
    }
    const machine = current.machines.find((item) => item.brandId === selectedBrand);
    if (!machine) return;
    if (machine.pad != null) {
      setHint(`${machine.brandKo}는 이미 배치되어 있습니다. 레벨을 올리거나 다른 장비를 고르세요`);
      return;
    }
    const action: DefenseAction = { atMs: current.timeMs, type: "summon", brandId: selectedBrand, pad };
    if (!applyDefenseAction(current, action)) {
      setHint(current.points < SUMMON_COST ? "작업 점수가 부족합니다" : "이 자리에는 놓을 수 없습니다");
      setBattle(snapshot(current));
      return;
    }
    record(action);
    setBattle(snapshot(current));
    setHint(`${machine.brandKo} 장비가 ${DEFENSE_PADS[pad].label}에서 ${machine.strongAt} 일을 우선 처리합니다`);
  }

  function pickMachine(brandId: string) {
    setSelectedBrand(brandId);
    const machine = battleRef.current?.machines.find((item) => item.brandId === brandId);
    if (!machine) return;
    if (machine.pad == null) {
      setHint(`${machine.brandKo} · ${machine.strongAt}에 강함 · 빈 자리를 눌러 소환`);
      return;
    }
    setHint(`${machine.brandKo} Lv${machine.level} · ${machine.strongAt} 상성`);
  }

  function upgradeSelected() {
    const current = battleRef.current;
    if (!current || current.done || !selectedBrand) return;
    const machine = current.machines.find((item) => item.brandId === selectedBrand);
    if (!machine || machine.pad == null) {
      setHint("배치된 장비만 레벨을 올릴 수 있습니다");
      return;
    }
    const action: DefenseAction = { atMs: current.timeMs, type: "upgrade", brandId: selectedBrand };
    if (!applyDefenseAction(current, action)) {
      setHint(
        machine.level >= MATCH_LEVEL_MAX
          ? "이번 출동의 최고 레벨입니다"
          : `업그레이드에 작업 점수 ${upgradeCost(machine.level)}가 필요합니다`,
      );
      setBattle(snapshot(current));
      return;
    }
    record(action);
    setBattle(snapshot(current));
    setHint(`${machine.brandKo} Lv${machine.level}`);
  }

  const selected = battle?.machines.find((machine) => machine.brandId === selectedBrand);
  const upgradeLabel =
    selected && selected.pad != null && selected.level < MATCH_LEVEL_MAX
      ? `레벨업 · ${upgradeCost(selected.level)}점`
      : selected?.level === MATCH_LEVEL_MAX
        ? "최고 레벨"
        : "배치 후 레벨업";

  return (
    <main className="relative mx-auto h-dvh w-full max-w-md overflow-hidden bg-[#d7c4a3]">
      <div className="absolute inset-x-0 top-0 p-3">
        <div className="yk-hud px-3 py-2">
          <p className="text-xs font-black text-[var(--yk-red)]">YK건기 기지 방어</p>
          <h1 className="text-lg font-black">일거리 웨이브를 처리하세요</h1>
          <p className="text-sm font-bold">
            웨이브 {battle?.wave ?? 1}/5 · 사무소 {battle?.officeHp ?? loadout?.officeHp ?? 0}/
            {battle?.officeMax ?? loadout?.officeHp ?? 0}
          </p>
          <p className="text-sm font-bold">
            작업 점수 {battle?.points ?? loadout?.startPoints ?? 0} · 처리 {battle?.cleared ?? 0}
          </p>
        </div>
      </div>

      <div className="yk-defense-field">
        <div className="yk-defense-path" />
        {battle?.works.map((work, index) => (
          <div
            key={work.id}
            className="yk-defense-work"
            style={{
              top: `${8 + work.progress * 0.7}%`,
              left: `${46 + ((index % 3) - 1) * 12}%`,
              background: WORK_META[work.kind].color,
            }}
            title={WORK_META[work.kind].name}
          >
            {WORK_META[work.kind].name.slice(0, 1)}
          </div>
        ))}
        {!result
          ? DEFENSE_PADS.map((pad) => {
          const occupant = battle?.machines.find((machine) => machine.pad === pad.id);
          return (
            <button
              key={pad.id}
              type="button"
              className={`yk-defense-pad yk-defense-pad-${pad.id}${occupant ? " is-filled" : ""}${
                selected?.pad === pad.id ? " is-selected" : ""
              }`}
              onClick={() => placeOnPad(pad.id)}
            >
              {occupant ? `${occupant.brandKo} Lv${occupant.level}` : pad.label}
            </button>
          );
        })
          : null}
        <div className="yk-defense-office">사무소</div>
      </div>

      <div className="absolute inset-x-0 bottom-0 p-3">
        <div className="yk-choice-row">
          {(battle?.machines ?? []).map((machine) => (
            <button
              key={machine.brandId}
              type="button"
              className={`yk-btn text-xs${selectedBrand === machine.brandId ? " yk-btn-red" : ""}`}
              onClick={() => pickMachine(machine.brandId)}
            >
              {machine.brandKo}
              <br />
              {machine.pad == null ? `소환 ${SUMMON_COST}` : `Lv${machine.level} · ${machine.strongAt}`}
            </button>
          ))}
          {!battle
            ? (loadout?.machines ?? []).map((machine) => (
                <button key={machine.brandId} type="button" className="yk-btn text-xs" disabled>
                  {machine.brandKo}
                </button>
              ))
            : null}
        </div>
        <button
          type="button"
          className="yk-btn mt-2 flex w-full items-center justify-center"
          onClick={upgradeSelected}
          disabled={!selected || selected.pad == null || selected.level >= MATCH_LEVEL_MAX}
        >
          {upgradeLabel}
        </button>
        <p className="mt-2 text-center text-xs font-bold text-slate-800">{hint}</p>
      </div>

      {error ? (
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/45 p-4">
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
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/45 p-4">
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
