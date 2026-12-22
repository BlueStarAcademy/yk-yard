"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  DEFENSE_SLOTS,
  DEFENSE_WAVES,
  LEVEL_NAMES,
  MATCH_LEVEL_MAX,
  REPLACE_COST,
  STRENGTHEN_COST,
  summonCost,
  WORK_META,
  applyDefenseAction,
  canMerge,
  createDefenseBattle,
  defenseRoadSegments,
  pointOnPath,
  stepDefense,
  type DefenseAction,
  type DefenseBattle,
  type DefenseLoadout,
} from "@/src/lib/defense";
import { DefenseWorkSprite } from "@/src/components/DefenseWorkSprite";

type FinishResult = {
  success: boolean;
  officeHp: number;
  officeMax?: number;
  wavesCleared: number;
  rewardLabel?: string;
  error?: string;
};

function snapshot(battle: DefenseBattle): DefenseBattle {
  return {
    ...battle,
    queue: battle.queue.map((entry) => ({ ...entry })),
    works: battle.works.map((work) => ({ ...work })),
    catalog: battle.catalog.map((machine) => ({ ...machine })),
    units: battle.units.map((unit) => ({ ...unit })),
  };
}

export function DefenseClient() {
  const [loadout, setLoadout] = useState<DefenseLoadout | null>(null);
  const [battle, setBattle] = useState<DefenseBattle | null>(null);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [error, setError] = useState("");
  const [shopSlot, setShopSlot] = useState<number | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [infoSlot, setInfoSlot] = useState<number | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [hint, setHint] = useState("빈 칸을 누른 뒤 보유 중장비를 구매해 배치하세요");
  const battleRef = useRef<DefenseBattle | null>(null);
  const actions = useRef<DefenseAction[]>([]);
  const sessionId = useRef<string | null>(null);
  const finishing = useRef(false);
  const started = useRef(false);
  const skipClick = useRef(false);
  const dragFromRef = useRef<number | null>(null);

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
      const next = createDefenseBattle(data.loadout);
      battleRef.current = next;
      setLoadout(data.loadout);
      setBattle(snapshot(next));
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

  function commit(action: DefenseAction) {
    const current = battleRef.current;
    if (!current || current.done) return false;
    if (!applyDefenseAction(current, action)) return false;
    actions.current.push(action);
    setBattle(snapshot(current));
    return true;
  }

  function unitOn(slot: number) {
    return battleRef.current?.units.find((unit) => unit.slot === slot);
  }

  function tryDrop(from: number, to: number) {
    const current = battleRef.current;
    if (!current || from === to) return;
    const source = unitOn(from);
    const target = unitOn(to);
    if (!source) return;
    if (!target) {
      setSelectedSlot(from);
      setHint("배치한 중장비는 옮길 수 없습니다");
      return;
    }
    if (canMerge(source, target)) {
      if (commit({ atMs: current.timeMs, type: "merge", from, to })) {
        const merged = battleRef.current?.units.find((unit) => unit.slot === to);
        setSelectedSlot(to);
        setHint(
          merged
            ? `합성 성공 · ${merged.brandKo} ${LEVEL_NAMES[merged.level]}`
            : "합성했습니다",
        );
      }
      return;
    }
    setHint("같은 레벨의 같은 장비끼리만 합성됩니다");
  }

  function tapSlot(slot: number) {
    const current = battleRef.current;
    if (!current || current.done) return;
    const occupant = unitOn(slot);
    if (occupant) {
      setShopSlot(null);
      setSelectedSlot(slot);
      setInfoSlot(slot);
      setHint(`${occupant.brandKo} ${LEVEL_NAMES[occupant.level]} · ${occupant.skill}`);
      return;
    }
    setInfoSlot(null);
    setSelectedSlot(slot);
    setShopSlot(slot);
    setHint(`${slot + 1}번 칸 · 보유 중장비를 골라 골드로 구매하세요`);
  }

  function buyMachine(brandId: string) {
    const current = battleRef.current;
    if (!current || shopSlot == null) return;
    const spec = current.catalog.find((item) => item.brandId === brandId);
    const price = spec?.cost ?? summonCost(brandId);
    if (!commit({ atMs: current.timeMs, type: "summon", brandId, slot: shopSlot })) {
      setHint(current.gold < price ? `골드가 부족합니다 · ${price}골드` : "이 칸에는 놓을 수 없습니다");
      setBattle(snapshot(current));
      return;
    }
    setSelectedSlot(shopSlot);
    setShopSlot(null);
    setHint(`${spec?.brandKo ?? "장비"} 구매 · ${spec?.strongAt ?? ""}에 강하고 ${spec?.skill ?? ""} 특수능력을 씁니다`);
  }

  function diamondAction(type: "replace" | "strengthen") {
    const current = battleRef.current;
    if (!current || selectedSlot == null) {
      setHint("먼저 배치된 중장비를 고르세요");
      return;
    }
    const unit = unitOn(selectedSlot);
    if (!commit({ atMs: current.timeMs, type, slot: selectedSlot })) {
      setHint(
        type === "replace"
          ? `교체에 다이아 ${REPLACE_COST}개가 필요합니다`
          : unit && unit.level >= MATCH_LEVEL_MAX
            ? "이미 최고 레벨입니다"
            : `강화에 다이아 ${STRENGTHEN_COST}개가 필요합니다`,
      );
      setBattle(snapshot(current));
      return;
    }
    const next = battleRef.current?.units.find((item) => item.slot === selectedSlot);
    setHint(
      type === "replace"
        ? `${next?.brandKo ?? "장비"}(으)로 교체했습니다`
        : `${next?.brandKo ?? "장비"} ${LEVEL_NAMES[next?.level ?? 1]}으로 강화했습니다`,
    );
  }

  function callBoss() {
    const current = battleRef.current;
    if (!current) return;
    const name = current.callName;
    if (!commit({ atMs: current.timeMs, type: "callBoss" })) {
      const wait = Math.max(0, Math.ceil(((battleRef.current?.nextCallAt ?? 0) - (battleRef.current?.timeMs ?? 0)) / 1000));
      setHint(
        current.works.some((work) => work.called)
          ? "소환한 보스를 먼저 처리하세요"
          : `보스 소환까지 ${Math.floor(wait / 60)}분 ${wait % 60}초`,
      );
      setBattle(snapshot(current));
      return;
    }
    setHint(`${name} 소환 · 처치하면 추가 골드와 다이아 · 다음 소환은 3분 뒤`);
  }

  const roadSegments = defenseRoadSegments();
  const selectedUnit = battle?.units.find((unit) => unit.slot === selectedSlot);
  const infoUnit = battle?.units.find((unit) => unit.slot === infoSlot);
  const infoCatalog = infoUnit
    ? battle?.catalog.find((item) => item.brandId === infoUnit.brandId)
    : null;

  return (
    <main className="relative mx-auto h-dvh w-full max-w-md overflow-hidden bg-[#d7c4a3]">
      <div className="absolute inset-x-0 top-0 p-2">
        <div className="yk-hud px-3 py-2">
          <p className="text-xs font-black text-[var(--yk-red)]">YK건기 기지 방어</p>
          <h1 className="text-base font-black">
            웨이브 {battle?.wave ?? 1}/{DEFENSE_WAVES}
            {battle?.waveThemeLabel ? ` · ${battle.waveThemeLabel}` : ""}
            {battle?.works.some((work) => work.called)
              ? ` · ${battle.works.find((work) => work.called)?.name}`
              : ""}
          </h1>
          <p className="text-xs font-bold">
            사무소 {battle?.officeHp ?? loadout?.officeHp ?? 0}/{battle?.officeMax ?? loadout?.officeHp ?? 0}
            {" · "}골드 {battle?.gold ?? loadout?.startGold ?? 0}
            {" · "}다이아 {battle?.diamonds ?? loadout?.startDiamonds ?? 0}
          </p>
          {battle?.wavePhase === "countdown" ? (
            <p className="mt-1 text-xs font-black text-[var(--yk-blue)]">
              다음 웨이브까지{" "}
              {Math.max(0, Math.ceil(((battle.waveStartsAt ?? 0) - (battle.timeMs ?? 0)) / 1000))}초
              {" · "}배치·합성 준비
            </p>
          ) : null}
        </div>
      </div>

      {battle?.wavePhase === "countdown" && !result ? (
        <div className="yk-wave-banner is-countdown" aria-live="polite">
          <p className="yk-wave-banner-eyebrow">준비</p>
          <h2 className="yk-wave-banner-title">
            웨이브 {battle.wave} · {battle.waveThemeLabel}
          </h2>
          <p className="yk-wave-banner-count">
            {Math.max(0, Math.ceil((battle.waveStartsAt - battle.timeMs) / 1000))}
          </p>
          <p className="yk-wave-banner-sub">카운트다운 후 일거리가 밀려옵니다</p>
        </div>
      ) : null}

      {battle &&
      battle.wavePhase === "active" &&
      battle.timeMs < battle.waveAnnounceUntil &&
      !result ? (
        <div className="yk-wave-banner is-start" aria-live="assertive">
          <p className="yk-wave-banner-eyebrow">시작</p>
          <h2 className="yk-wave-banner-title">웨이브 {battle.wave} 시작!</h2>
          <p className="yk-wave-banner-sub">{battle.waveThemeLabel}</p>
        </div>
      ) : null}

      <div className={`yk-defense-field${shopSlot != null ? " is-shopping" : ""}`}>
        <div className="yk-defense-road-layer" aria-hidden="true">
          {roadSegments.map((segment, index) => (
            <div
              key={`road-${index}`}
              className={`yk-defense-road-seg${segment.horizontal ? " is-h" : " is-v"}`}
              style={
                segment.horizontal
                  ? {
                      left: `calc(${segment.x}% - 18px)`,
                      width: `calc(${segment.span}% + 36px)`,
                      top: `${segment.axis}%`,
                    }
                  : {
                      top: `calc(${segment.y}% - 18px)`,
                      height: `calc(${segment.span}% + 36px)`,
                      left: `${segment.axis}%`,
                    }
              }
            />
          ))}
        </div>
        {battle?.works.map((work) => {
          const lane = work.boss ? 0 : ((work.id % 3) - 1) * 1.6;
          const point = pointOnPath(work.progress, lane);
          return (
            <div
              key={work.id}
              className={`yk-defense-work${work.boss ? " is-boss" : ""} is-${work.kind}`}
              style={{
                left: `${point.x}%`,
                top: `${Math.max(4, Math.min(96, point.y))}%`,
              }}
              title={`${work.name} · ${Math.max(0, Math.ceil(work.hp))}/${work.maxHp}`}
            >
              <span className="yk-defense-hp" aria-hidden="true">
                <span style={{ width: `${Math.max(0, Math.min(100, (work.hp / work.maxHp) * 100))}%` }} />
              </span>
              <DefenseWorkSprite kind={work.kind} boss={work.boss} />
              <span className="yk-defense-work-name">{work.boss ? work.name : WORK_META[work.kind].name}</span>
            </div>
          );
        })}
        {!result
          ? DEFENSE_SLOTS.map((slot) => {
              const occupant = battle?.units.find((unit) => unit.slot === slot.id);
              return (
                <button
                  key={slot.id}
                  type="button"
                  className={`yk-defense-slot${occupant ? " is-filled" : ""}${
                    selectedSlot === slot.id || dragFrom === slot.id ? " is-selected" : ""
                  }`}
                  data-slot={slot.id}
                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                  onPointerDown={(event) => {
                    if (!occupant) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    dragFromRef.current = slot.id;
                    setDragFrom(slot.id);
                  }}
                  onPointerCancel={() => {
                    dragFromRef.current = null;
                    setDragFrom(null);
                  }}
                  onPointerUp={(event) => {
                    skipClick.current = true;
                    const from = dragFromRef.current;
                    const hit = document.elementFromPoint(event.clientX, event.clientY);
                    const target = hit instanceof Element ? hit.closest("[data-slot]") : null;
                    const to = target ? Number(target.getAttribute("data-slot")) : slot.id;
                    dragFromRef.current = null;
                    setDragFrom(null);
                    if (from != null && Number.isInteger(to) && from !== to) {
                      tryDrop(from, to);
                      return;
                    }
                    tapSlot(slot.id);
                  }}
                  onClick={() => {
                    if (skipClick.current) {
                      skipClick.current = false;
                      return;
                    }
                    tapSlot(slot.id);
                  }}
                >
                  {occupant ? (
                    <>
                      {occupant.brandKo}
                      <br />
                      {LEVEL_NAMES[occupant.level]}
                    </>
                  ) : (
                    slot.id + 1
                  )}
                </button>
              );
            })
          : null}
        <div className="yk-defense-office">사무소</div>
      </div>

      <div className="absolute inset-x-0 bottom-0 px-2 pb-3 pt-1">
        {shopSlot != null ? (
          <div className="yk-defense-shop">
            <div className="yk-defense-shop-head">
              <p>{shopSlot + 1}번 칸에 배치</p>
              <button
                type="button"
                className="yk-btn text-xs"
                onClick={() => {
                  setShopSlot(null);
                  setHint("빈 칸을 누른 뒤 보유 중장비를 구매해 배치하세요");
                }}
              >
                닫기
              </button>
            </div>
            <div className="yk-choice-row">
              {(battle?.catalog ?? loadout?.machines ?? []).map((machine) => {
                const price = machine.cost ?? summonCost(machine.brandId);
                const gold = battle?.gold ?? 0;
                return (
                  <button
                    key={machine.brandId}
                    type="button"
                    className="yk-btn text-xs"
                    disabled={gold < price}
                    onClick={() => buyMachine(machine.brandId)}
                  >
                    {machine.brandKo}
                    <br />
                    {price}골드
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="px-1 text-center text-[11px] font-bold text-slate-800">빈 칸을 누르면 보유 중장비와 가격이 나옵니다</p>
        )}
        <div className="yk-choice-row mt-1 pl-16">
          <button type="button" className="yk-btn text-xs" onClick={() => diamondAction("replace")} disabled={!selectedUnit}>
            교체 · 다이아 {REPLACE_COST}
          </button>
          <button
            type="button"
            className="yk-btn text-xs"
            onClick={() => diamondAction("strengthen")}
            disabled={!selectedUnit || selectedUnit.level >= MATCH_LEVEL_MAX}
          >
            강화 · 다이아 {STRENGTHEN_COST}
          </button>
          <button type="button" className="yk-btn yk-btn-red text-xs" onClick={callBoss}>
            보스 소환
            <br />
            {(battle?.nextCallAt ?? 0) > (battle?.timeMs ?? 0)
              ? `${Math.ceil(((battle?.nextCallAt ?? 0) - (battle?.timeMs ?? 0)) / 1000)}초`
              : battle?.callName ?? "3분마다"}
          </button>
        </div>
        <p className="mt-1 pl-12 pr-1 text-center text-[11px] font-bold leading-tight text-slate-800">{hint}</p>
      </div>

      {infoUnit && !result ? (
        <div className="absolute inset-0 z-20 grid place-items-end bg-black/35 p-3 pb-28">
          <div className="yk-panel yk-tower-modal w-full px-4 py-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-black text-[var(--yk-red)]">배치 중장비</p>
                <h2 className="text-xl font-black">
                  {infoUnit.brandKo} · {LEVEL_NAMES[infoUnit.level]}
                </h2>
                <p className="text-xs text-slate-700">
                  {infoUnit.brandId.toUpperCase()} · {infoCatalog?.category ?? "장비"}
                </p>
              </div>
              <button
                type="button"
                className="text-sm font-black"
                onClick={() => setInfoSlot(null)}
              >
                닫기
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-bold">
              <p>공격력 {Math.round((infoCatalog?.power ?? 0) + (infoUnit.level - 1) * 2)}</p>
              <p>사거리 {((infoCatalog?.reach ?? 0) + (infoUnit.level - 1) * 0.8).toFixed(1)}</p>
              <p>
                공격 주기{" "}
                {(
                  Math.max(280, (infoCatalog?.intervalMs ?? 900) - (infoUnit.level - 1) * 35) / 1000
                ).toFixed(2)}
                초
              </p>
              <p>칸 {infoUnit.slot + 1}번</p>
            </div>
            <p className="mt-2 text-sm font-bold">특수능력 · {infoUnit.skill}</p>
            <p className="text-xs text-slate-700">
              {infoCatalog?.strongAt ? `${infoCatalog.strongAt}에 강함` : "전 구간 균형형"}
              {" · "}스킬 위력 {(infoCatalog?.skillPower ?? 1).toFixed(2)}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] font-bold text-slate-700">
              <span>엔진 {infoCatalog?.parts.engine ?? 1}</span>
              <span>유압 {infoCatalog?.parts.hydraulics ?? 1}</span>
              <span>작업장치 {infoCatalog?.parts.attachment ?? 1}</span>
              <span>주행부 {infoCatalog?.parts.drive ?? 1}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="yk-btn text-xs"
                onClick={() => {
                  diamondAction("replace");
                  setInfoSlot(selectedSlot);
                }}
              >
                교체 · 다이아 {REPLACE_COST}
              </button>
              <button
                type="button"
                className="yk-btn text-xs"
                disabled={infoUnit.level >= MATCH_LEVEL_MAX}
                onClick={() => {
                  diamondAction("strengthen");
                  setInfoSlot(selectedSlot);
                }}
              >
                강화 · 다이아 {STRENGTHEN_COST}
              </button>
            </div>
            <p className="mt-2 text-[11px] font-bold text-slate-600">
              같은 레벨·같은 장비를 끌어다 놓으면 합성됩니다
            </p>
          </div>
        </div>
      ) : null}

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
              웨이브 {result.wavesCleared}/{DEFENSE_WAVES} · 사무소 {result.officeHp}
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
