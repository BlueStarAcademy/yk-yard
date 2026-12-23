"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  DEFENSE_MAX_SPEED,
  DEFENSE_SLOTS,
  DEFENSE_WAVES,
  SLOT_COUNT,
  difficultyMeta,
  isDefenseDifficulty,
  type DefenseDifficulty,
  FIELD_BUFFS,
  LEVEL_NAMES,
  defenseGradeClass,
  REPLACE_COST,
  STRENGTHEN_MAX,
  activeFieldBuffSummary,
  sellRefund,
  strengthenCost,
  summonCost,
  waveMatchupHint,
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
  type FieldBuffId,
} from "@/src/lib/defense";
import { DefenseUnitSprite } from "@/src/components/DefenseUnitSprite";
import { DefenseWorkSprite } from "@/src/components/DefenseWorkSprite";
import { GameIcon, IconCount } from "@/src/components/GameIcon";

type FinishResult = {
  success: boolean;
  officeHp: number;
  officeMax?: number;
  wavesCleared: number;
  difficulty?: DefenseDifficulty;
  unlockedNext?: DefenseDifficulty | null;
  score?: number;
  rewardLabel?: string;
  refundedTicket?: boolean;
  error?: string;
};

type DefenseLobby = {
  tickets: number;
  difficulties: Array<{
    id: DefenseDifficulty;
    name: string;
    summary: string;
    rewardMul: number;
    rewardHint: string;
    unlocked: boolean;
    cleared: boolean;
    lockHint: string;
  }>;
  error?: string;
};

type BubbleBox = {
  left: number;
  top: number;
  caret: number;
  below: boolean;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function placeSlotBubble(
  field: HTMLElement,
  bubble: HTMLElement,
  slot: { x: number; y: number },
): BubbleBox {
  const margin = 12;
  const gap = 34;
  const fieldWidth = field.clientWidth;
  const fieldHeight = field.clientHeight;
  bubble.style.maxWidth = `${Math.max(120, fieldWidth - margin * 2)}px`;
  const bubbleWidth = bubble.offsetWidth;
  const bubbleHeight = bubble.offsetHeight;
  const slotX = (slot.x / 100) * fieldWidth;
  const slotY = (slot.y / 100) * fieldHeight;
  const fitsAbove = slotY - gap - bubbleHeight >= margin;
  const fitsBelow = slotY + gap + bubbleHeight <= fieldHeight - margin;
  const below =
    fitsBelow && (!fitsAbove || slot.y < 52)
      ? true
      : fitsAbove
        ? false
        : fieldHeight - slotY >= slotY;
  const unclampedTop = below ? slotY + gap : slotY - gap - bubbleHeight;
  const top = clamp(unclampedTop, margin, Math.max(margin, fieldHeight - bubbleHeight - margin));
  const left = clamp(
    slotX - bubbleWidth / 2,
    margin,
    Math.max(margin, fieldWidth - bubbleWidth - margin),
  );
  const caret = clamp(slotX - left, 18, Math.max(18, bubbleWidth - 18));
  return { left, top, caret, below };
}

function snapshot(battle: DefenseBattle): DefenseBattle {
  return {
    ...battle,
    buffs: { ...battle.buffs },
    queue: battle.queue.map((entry) => ({ ...entry })),
    gear: { ...battle.gear },
    works: battle.works.map((work) => ({ ...work })),
    catalog: battle.catalog.map((machine) => ({ ...machine })),
    units: battle.units.map((unit) => ({ ...unit })),
  };
}

export function DefenseClient() {
  const router = useRouter();
  const [loadout, setLoadout] = useState<DefenseLoadout | null>(null);
  const [battle, setBattle] = useState<DefenseBattle | null>(null);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [error, setError] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragMoved, setDragMoved] = useState(false);
  const [dragPoint, setDragPoint] = useState<{ x: number; y: number } | null>(null);
  const [buffMenuOpen, setBuffMenuOpen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [hint, setHint] = useState("슬롯을 눌러 소환·판매·교체하세요");
  const [lobby, setLobby] = useState<DefenseLobby | null>(null);
  const [starting, setStarting] = useState(false);
  const speedRef = useRef(1);
  const battleRef = useRef<DefenseBattle | null>(null);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const [bubbleBox, setBubbleBox] = useState<BubbleBox | null>(null);
  const actions = useRef<DefenseAction[]>([]);
  const sessionId = useRef<string | null>(null);
  const finishing = useRef(false);
  const started = useRef(false);
  const skipClick = useRef(false);
  const dragFromRef = useRef<number | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const dragMovedRef = useRef(false);

  function clearDrag() {
    dragFromRef.current = null;
    dragOriginRef.current = null;
    dragMovedRef.current = false;
    setDragFrom(null);
    setDragMoved(false);
    setDragPoint(null);
  }

  function pointInField(clientX: number, clientY: number) {
    const field = fieldRef.current;
    if (!field) return null;
    const rect = field.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const res = await fetch("/api/defense");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = (await res.json()) as DefenseLobby;
      if (!res.ok) {
        setError(data.error ?? "방어 정보를 불러오지 못했습니다.");
        return;
      }
      setLobby(data);
    })();
  }, [router]);

  async function startBattle(difficulty: DefenseDifficulty) {
    if (starting || sessionId.current) return;
    setStarting(true);
    setError("");
    const res = await fetch("/api/defense/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ difficulty }),
    });
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const data = (await res.json()) as {
      sessionId?: string;
      loadout?: DefenseLoadout;
      error?: string;
    };
    if (!res.ok || !data.sessionId || !data.loadout) {
      setStarting(false);
      setError(data.error ?? "방어를 시작할 수 없습니다.");
      return;
    }
    sessionId.current = data.sessionId;
    const next = createDefenseBattle(data.loadout);
    battleRef.current = next;
    setLoadout(data.loadout);
    setBattle(snapshot(next));
    setSelectedBrandId(data.loadout.machines[0]?.brandId ?? null);
    setStarting(false);
  }

  const finishBattle = useCallback(async (navigate = false, abandon = false) => {
    if (!sessionId.current || finishing.current || !battleRef.current) return;
    finishing.current = true;
    const res = await fetch("/api/defense/finish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: sessionId.current,
        actions: actions.current,
        clearedMs: battleRef.current.timeMs,
        abandon,
      }),
    });
    const data = (await res.json()) as FinishResult;
    setResult(data);
    if (navigate && data.error) {
      router.push("/yard");
    }
  }, [router]);

  useEffect(() => {
    if (!loadout) return;
    let raf = 0;
    let last = 0;
    let acc = 0;
    const tick = (now: number) => {
      const current = battleRef.current;
      if (!current || finishing.current) return;
      if (last === 0) last = now;
      acc += Math.min(250, now - last) * speedRef.current;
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
  }, [loadout, finishBattle]);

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
    if (selectedSlot === slot) {
      setSelectedSlot(null);
      setHint("슬롯을 눌러 소환·판매·교체하세요");
      return;
    }
    const occupant = unitOn(slot);
    setSelectedSlot(slot);
    if (occupant) {
      setHint(`${occupant.brandKo} ${LEVEL_NAMES[occupant.level]} · ${occupant.skill}`);
      return;
    }
    setHint(`${slot + 1}번 칸 · 중장비를 고른 뒤 소환하세요`);
  }

  function closeSlotMenu() {
    setSelectedSlot(null);
    setHint("슬롯을 눌러 소환·판매·교체하세요");
  }

  function summonSelected() {
    const current = battleRef.current;
    if (!current) return;
    if (selectedSlot == null) {
      setHint("먼저 빈 칸을 선택하세요");
      return;
    }
    if (unitOn(selectedSlot)) {
      setHint("이미 배치된 칸입니다. 빈 칸을 고르세요");
      return;
    }
    if (!selectedBrandId) {
      setHint("인벤토리에서 소환할 중장비를 고르세요");
      return;
    }
    const spec = current.catalog.find((item) => item.brandId === selectedBrandId);
    const price = spec?.cost ?? summonCost(selectedBrandId);
    if (!commit({ atMs: current.timeMs, type: "summon", brandId: selectedBrandId, slot: selectedSlot })) {
      setHint(current.gold < price ? `중장비코인이 부족합니다 · ${price}코인` : "소환할 수 없습니다");
      setBattle(snapshot(current));
      return;
    }
    setHint(`${spec?.brandKo ?? "장비"} 소환 · ${price} 중장비코인`);
    setSelectedSlot(null);
  }

  function sellSelected() {
    const current = battleRef.current;
    if (!current || selectedSlot == null) {
      setHint("판매할 배치 중장비를 고르세요");
      return;
    }
    const unit = unitOn(selectedSlot);
    if (!unit) {
      setHint("빈 칸은 판매할 수 없습니다");
      return;
    }
    const refund = sellRefund(unit.brandId, unit.level);
    if (!commit({ atMs: current.timeMs, type: "sell", slot: selectedSlot })) {
      setHint("판매에 실패했습니다");
      return;
    }
    setHint(`${unit.brandKo} 판매 · +${refund} 중장비코인`);
    setSelectedSlot(null);
  }

  function replaceSelected() {
    const current = battleRef.current;
    if (!current || selectedSlot == null) {
      setHint("먼저 배치된 중장비를 고르세요");
      return;
    }
    const unit = unitOn(selectedSlot);
    if (!unit) {
      setHint("배치된 중장비가 있는 칸을 고르세요");
      return;
    }
    if (!commit({ atMs: current.timeMs, type: "replace", slot: selectedSlot })) {
      setHint(`교체에 강화부품 ${REPLACE_COST}개가 필요합니다`);
      setBattle(snapshot(current));
      return;
    }
    const next = battleRef.current?.units.find((item) => item.slot === selectedSlot);
    setHint(`${next?.brandKo ?? "장비"}(으)로 교체했습니다`);
    setSelectedSlot(null);
  }

  function buyFieldBuff(buffId: FieldBuffId) {
    const current = battleRef.current;
    if (!current) return;
    const level = current.buffs[buffId] ?? 0;
    const buff = FIELD_BUFFS.find((item) => item.id === buffId);
    const price = strengthenCost(buffId, level);
    if (!commit({ atMs: current.timeMs, type: "strengthen", buffId })) {
      setHint(
        level >= STRENGTHEN_MAX
          ? `${buff?.name ?? "버프"}가 최대입니다`
          : `${buff?.name ?? "버프"}에 강화부품 ${price}개가 필요합니다`,
      );
      setBattle(snapshot(current));
      return;
    }
    const next = battleRef.current?.buffs[buffId] ?? level + 1;
    setHint(`${buff?.name ?? "버프"} Lv.${next} · ${buff?.summary ?? "필드 강화"}`);
  }

  function callBoss() {
    const current = battleRef.current;
    if (!current) return;
    const name = current.callName;
    if (!commit({ atMs: current.timeMs, type: "callBoss" })) {
      const wait = Math.max(
        0,
        Math.ceil(((battleRef.current?.nextCallAt ?? 0) - (battleRef.current?.timeMs ?? 0)) / 1000),
      );
      setHint(
        current.works.some((work) => work.called)
          ? "소환한 보스를 먼저 처리하세요"
          : `보스 소환까지 ${Math.floor(wait / 60)}분 ${wait % 60}초`,
      );
      setBattle(snapshot(current));
      return;
    }
    setHint(`${name} 소환 · 처치하면 추가 중장비코인과 강화부품 · 다음 소환은 3분 뒤`);
  }

  const roadSegments = defenseRoadSegments();
  const catalog = battle?.catalog ?? loadout?.machines ?? [];
  const selectedUnit = battle?.units.find((unit) => unit.slot === selectedSlot) ?? null;
  const selectedCatalog = selectedUnit
    ? catalog.find((item) => item.brandId === selectedUnit.brandId)
    : selectedBrandId
      ? catalog.find((item) => item.brandId === selectedBrandId)
      : null;
  const selectedEmpty = selectedSlot != null && !selectedUnit;
  const inventoryFocus =
    selectedUnit == null
      ? catalog.find((item) => item.brandId === selectedBrandId) ?? null
      : null;
  const selectedSlotPos =
    selectedSlot != null ? DEFENSE_SLOTS.find((slot) => slot.id === selectedSlot) : null;

  useLayoutEffect(() => {
    const field = fieldRef.current;
    const bubble = bubbleRef.current;
    if (!field || !bubble || !selectedSlotPos || result) {
      setBubbleBox(null);
      return;
    }
    const place = () => {
      const next = placeSlotBubble(field, bubble, selectedSlotPos);
      setBubbleBox((prev) =>
        prev &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.caret === next.caret &&
        prev.below === next.below
          ? prev
          : next,
      );
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(field);
    observer.observe(bubble);
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [
    selectedSlotPos,
    selectedUnit?.brandId,
    selectedUnit?.level,
    selectedBrandId,
    catalog.length,
    result,
  ]);

  useEffect(() => {
    if (selectedSlot == null || result) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (bubbleRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest("[data-slot]")) return;
      setSelectedSlot(null);
      setHint("슬롯을 눌러 소환·판매·교체하세요");
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [selectedSlot, result]);

  const dragUnit =
    dragFrom != null ? (battle?.units.find((unit) => unit.slot === dragFrom) ?? null) : null;
  const countdownSec =
    battle?.wavePhase === "countdown"
      ? Math.max(0, Math.ceil(((battle.waveStartsAt ?? 0) - (battle.timeMs ?? 0)) / 1000))
      : 0;
  const waveStarting = Boolean(
    battle &&
      battle.wavePhase === "active" &&
      battle.timeMs < battle.waveAnnounceUntil &&
      !result,
  );
  const activeBuffs = battle ? activeFieldBuffSummary(battle.buffs) : [];

  return (
    <main className="yk-defense-screen">
      <div className="yk-defense-top">
        <div className="yk-hud px-3 py-2">
          <p className="text-xs font-black text-[var(--yk-red)]">
            YK건기 기지 방어
            {loadout?.difficulty && isDefenseDifficulty(loadout.difficulty)
              ? ` · ${difficultyMeta(loadout.difficulty).name}`
              : ""}
          </p>
          <h1 className="text-base font-black leading-tight">
            웨이브 {battle?.wave ?? 1}/{DEFENSE_WAVES}
            {battle?.waveThemeLabel ? ` · ${battle.waveThemeLabel}` : ""}
          </h1>
          <p className="text-[11px] font-bold leading-snug text-slate-700">
            {waveMatchupHint(battle?.wave ?? 1)}
          </p>
          <p className="text-xs font-bold leading-snug">
            배치 {battle?.units.length ?? 0}/{SLOT_COUNT}
            {activeBuffs.length
              ? ` · ${activeBuffs.map((buff) => `${buff.name} ${buff.level}`).join(" · ")}`
              : " · 현장 버프 없음"}
          </p>
          <p className="mt-0.5 min-h-4 text-xs font-black text-[var(--yk-blue)]">
            {waveStarting
              ? `웨이브 ${battle?.wave} 시작!`
              : battle?.works.some((work) => work.called)
                ? `소환 보스 · ${battle.works.find((work) => work.called)?.name}`
                : "\u00a0"}
          </p>
        </div>
        {battle?.wavePhase === "countdown" && !result ? (
          <div className="yk-defense-prep" aria-live="polite">
            <p className="yk-defense-prep-label">준비 · 배치·합성</p>
            <p className="yk-defense-prep-count">{countdownSec}</p>
            <p className="yk-defense-prep-sub">다음 웨이브까지</p>
          </div>
        ) : null}
      </div>

      <div className="yk-defense-currency" aria-label="보유 재화">
        <div className="yk-defense-currency-item is-gold">
          <IconCount
            id="heavyCoin"
            value={battle?.gold ?? loadout?.startGold ?? 0}
            size={28}
            label={`중장비코인 ${battle?.gold ?? loadout?.startGold ?? 0}`}
          />
        </div>
        <div className="yk-defense-currency-item is-diamond">
          <IconCount
            id="part"
            value={battle?.diamonds ?? loadout?.startDiamonds ?? 0}
            size={28}
            label={`강화부품 ${battle?.diamonds ?? loadout?.startDiamonds ?? 0}`}
          />
        </div>
      </div>

      <div className="yk-defense-field" ref={fieldRef}>
        <div className="yk-defense-road-layer" aria-hidden="true">
          {roadSegments.map((segment, index) => (
            <div
              key={`road-${index}`}
              className={`yk-defense-road-seg${segment.horizontal ? " is-h" : " is-v"}`}
              style={
                segment.horizontal
                  ? {
                      left: `calc(${segment.x}% - 17px)`,
                      width: `calc(${segment.span}% + 34px)`,
                      top: `${segment.axis}%`,
                    }
                  : {
                      top: `calc(${segment.y}% - 17px)`,
                      height: `calc(${segment.span}% + 34px)`,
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
              const mergeHint =
                dragFrom != null && dragUnit && dragMoved && slot.id !== dragFrom
                  ? occupant
                    ? canMerge(dragUnit, occupant)
                      ? " is-merge-ok"
                      : " is-merge-no"
                    : " is-merge-no"
                  : "";
              const draggingHere = dragFrom === slot.id && dragMoved;
              return (
                <button
                  key={slot.id}
                  type="button"
                  className={`yk-defense-slot${occupant ? ` is-filled ${defenseGradeClass(occupant.level)}` : ""}${
                    selectedSlot === slot.id && !dragMoved ? " is-selected" : ""
                  }${draggingHere ? " is-dragging" : ""}${mergeHint}`}
                  data-slot={slot.id}
                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                  onPointerDown={(event) => {
                    event.preventDefault();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    dragFromRef.current = occupant ? slot.id : null;
                    dragOriginRef.current = { x: event.clientX, y: event.clientY };
                    dragMovedRef.current = false;
                    if (occupant) {
                      setDragFrom(slot.id);
                      setDragMoved(false);
                      setDragPoint(pointInField(event.clientX, event.clientY));
                      closeSlotMenu();
                    }
                  }}
                  onPointerMove={(event) => {
                    if (dragFromRef.current == null) return;
                    const origin = dragOriginRef.current;
                    const point = pointInField(event.clientX, event.clientY);
                    if (point) setDragPoint(point);
                    if (
                      origin &&
                      !dragMovedRef.current &&
                      Math.hypot(event.clientX - origin.x, event.clientY - origin.y) >= 8
                    ) {
                      dragMovedRef.current = true;
                      setDragMoved(true);
                      setHint("같은 장비·같은 레벨끼리 합치면 강화됩니다");
                    }
                  }}
                  onPointerCancel={() => {
                    clearDrag();
                  }}
                  onPointerUp={(event) => {
                    skipClick.current = true;
                    const from = dragFromRef.current;
                    const moved = dragMovedRef.current;
                    const hit = document.elementFromPoint(event.clientX, event.clientY);
                    const target = hit instanceof Element ? hit.closest("[data-slot]") : null;
                    const to = target ? Number(target.getAttribute("data-slot")) : slot.id;
                    clearDrag();
                    if (moved && from != null && Number.isInteger(to) && from !== to) {
                      tryDrop(from, to);
                      window.setTimeout(() => {
                        skipClick.current = false;
                      }, 400);
                      return;
                    }
                    tapSlot(from ?? slot.id);
                    window.setTimeout(() => {
                      skipClick.current = false;
                    }, 400);
                  }}
                  onClick={() => {
                    if (skipClick.current) {
                      skipClick.current = false;
                      return;
                    }
                    tapSlot(slot.id);
                  }}
                >
                  {occupant && !draggingHere ? (
                    <>
                      <DefenseUnitSprite brandId={occupant.brandId} />
                      <span className="yk-defense-unit-lv">{occupant.level}</span>
                    </>
                  ) : occupant && draggingHere ? (
                    ""
                  ) : (
                    slot.id + 1
                  )}
                </button>
              );
            })
          : null}

        {dragUnit && dragMoved && dragPoint ? (
          <div
            className={`yk-defense-drag-ghost ${defenseGradeClass(dragUnit.level)}`}
            style={{ left: dragPoint.x, top: dragPoint.y }}
            aria-hidden="true"
          >
            <DefenseUnitSprite brandId={dragUnit.brandId} />
            <span className="yk-defense-unit-lv">{dragUnit.level}</span>
          </div>
        ) : null}

        {selectedSlotPos && !result ? (
          <div
            ref={bubbleRef}
            className={`yk-defense-bubble${bubbleBox?.below === false ? " is-above" : " is-below"} ${
              selectedUnit ? defenseGradeClass(selectedUnit.level) : "is-grade-1"
            }`}
            style={{
              left: bubbleBox?.left ?? 0,
              top: bubbleBox?.top ?? 0,
              visibility: bubbleBox ? "visible" : "hidden",
              ["--yk-bubble-caret" as string]: `${bubbleBox?.caret ?? 0}px`,
            }}
            role="dialog"
            aria-label={`${selectedSlot! + 1}번 슬롯 메뉴`}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="yk-defense-bubble-close"
              aria-label="닫기"
              onClick={closeSlotMenu}
            >
              ×
            </button>
            <div className="yk-defense-inv" aria-label="소환 중장비 인벤토리">
              {catalog.map((machine) => {
                const price = machine.cost ?? summonCost(machine.brandId);
                const gold = battle?.gold ?? 0;
                const active = selectedBrandId === machine.brandId && !selectedUnit;
                return (
                  <button
                    key={machine.brandId}
                    type="button"
                    className={`yk-defense-inv-item is-grade-1${active ? " is-active" : ""}`}
                    disabled={gold < price && selectedEmpty}
                    onClick={() => {
                      setSelectedBrandId(machine.brandId);
                      setHint(
                        `${machine.brandKo} 선택 · 소환 ${price} 중장비코인 · ${machine.strongAt}에 강함`,
                      );
                    }}
                  >
                    <DefenseUnitSprite brandId={machine.brandId} />
                    <span className="yk-defense-inv-meta">
                      <GameIcon id="heavyCoin" size={14} /> {price}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className={`yk-defense-info ${
                selectedUnit ? defenseGradeClass(selectedUnit.level) : "is-grade-1"
              }`}
            >
              {selectedUnit && selectedCatalog ? (
                <>
                  <p className="yk-defense-info-title">
                    {selectedUnit.brandKo} · {LEVEL_NAMES[selectedUnit.level]} · {selectedSlot! + 1}
                    번
                  </p>
                  <p className="yk-defense-info-body">
                    공격 {Math.round(selectedCatalog.power + (selectedUnit.level - 1) * 2)} · 사거리{" "}
                    {(selectedCatalog.reach + (selectedUnit.level - 1) * 0.8).toFixed(1)} ·{" "}
                    {selectedUnit.skill} · {selectedCatalog.strongAt}에 강함
                  </p>
                </>
              ) : inventoryFocus ? (
                <>
                  <p className="yk-defense-info-title">
                    {inventoryFocus.brandKo} · {inventoryFocus.category}
                    {selectedEmpty ? ` → ${selectedSlot! + 1}번 소환` : ""}
                  </p>
                  <p className="yk-defense-info-body">
                    소환 {inventoryFocus.cost} 중장비코인 · {inventoryFocus.skill} ·{" "}
                    {inventoryFocus.strongAt}에 강함
                  </p>
                </>
              ) : (
                <>
                  <p className="yk-defense-info-title">중장비를 선택하세요</p>
                  <p className="yk-defense-info-body">인벤토리에서 고른 뒤 소환할 수 있습니다</p>
                </>
              )}
            </div>

            <div className="yk-defense-row">
              <button
                type="button"
                className="yk-btn yk-btn-red text-xs"
                disabled={!selectedEmpty || !selectedBrandId}
                onClick={summonSelected}
              >
                소환
              </button>
              <button
                type="button"
                className="yk-btn text-xs"
                disabled={!selectedUnit}
                onClick={sellSelected}
              >
                판매
                {selectedUnit ? (
                  <>
                    {" "}
                    <GameIcon id="heavyCoin" size={14} /> {sellRefund(selectedUnit.brandId, selectedUnit.level)}
                  </>
                ) : null}
              </button>
              <button
                type="button"
                className="yk-btn text-xs"
                disabled={!selectedUnit}
                onClick={replaceSelected}
              >
                교체 <GameIcon id="part" size={14} /> {REPLACE_COST}
              </button>
            </div>
          </div>
        ) : null}

        <div className="yk-defense-office">
          <div className="yk-defense-office-hp">
            <span className="yk-defense-office-hp-text">
              {battle?.officeHp ?? loadout?.officeHp ?? 0}/
              {battle?.officeMax ?? loadout?.officeHp ?? 0}
            </span>
            <span className="yk-defense-office-hp-bar" aria-hidden="true">
              <span
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(
                      100,
                      ((battle?.officeHp ?? loadout?.officeHp ?? 0) /
                        Math.max(1, battle?.officeMax ?? loadout?.officeHp ?? 1)) *
                        100,
                    ),
                  )}%`,
                }}
              />
            </span>
          </div>
          <img className="yk-defense-office-art" src="/images/play/office.png?v=v4" alt="" />
          <span className="yk-defense-office-label">사무소</span>
        </div>
      </div>

      <div className="yk-defense-bottom">
        <div className="yk-defense-row">
          <button
            type="button"
            className={`yk-btn text-xs${buffMenuOpen ? " is-active" : ""}`}
            disabled={!battle}
            onClick={() => setBuffMenuOpen((open) => !open)}
          >
            강화
            <br />
            현장 버프
          </button>
          <button
            type="button"
            className="yk-btn text-xs"
            disabled={!battle}
            onClick={() => {
              const next = speed >= DEFENSE_MAX_SPEED ? 1 : speed + 1;
              speedRef.current = next;
              setSpeed(next);
              setHint(`배속 x${next}`);
            }}
          >
            배속
            <br />
            x{speed}
          </button>
          <button type="button" className="yk-btn yk-btn-red text-xs" onClick={callBoss}>
            보스 소환
            <br />
            {(battle?.nextCallAt ?? 0) > (battle?.timeMs ?? 0)
              ? `${Math.ceil(((battle?.nextCallAt ?? 0) - (battle?.timeMs ?? 0)) / 1000)}초`
              : battle?.callName ?? "3분마다"}
          </button>
          <button
            type="button"
            className="yk-btn text-xs"
            onClick={() => setLeaveConfirm(true)}
          >
            나가기
          </button>
        </div>

        <p className="yk-defense-hint">{hint}</p>
      </div>

      {buffMenuOpen && battle && !result ? (
        <div
          className="yk-defense-modal"
          role="presentation"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
        >
          <div
            className="yk-panel yk-defense-buff-modal"
            role="dialog"
            aria-modal="true"
            aria-label="현장 버프 목록"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="yk-defense-buff-head">
              <p className="yk-defense-buff-title">현장 버프</p>
              <button
                type="button"
                className="yk-defense-buff-close"
                onClick={() => setBuffMenuOpen(false)}
              >
                닫기
              </button>
            </div>
            <div className="yk-defense-buff-list">
              {FIELD_BUFFS.map((buff) => {
                const level = battle.buffs[buff.id] ?? 0;
                const price = strengthenCost(buff.id, level);
                const maxed = level >= STRENGTHEN_MAX;
                const canBuy = !maxed && battle.diamonds >= price;
                return (
                  <button
                    key={buff.id}
                    type="button"
                    className={`yk-defense-buff-item${canBuy ? "" : " is-disabled"}`}
                    disabled={!canBuy}
                    onClick={() => buyFieldBuff(buff.id)}
                  >
                    <span className="yk-defense-buff-name">
                      {buff.name}
                      <span className="yk-defense-buff-lv">
                        Lv.{level}/{STRENGTHEN_MAX}
                      </span>
                    </span>
                    <span className="yk-defense-buff-summary">{buff.summary}</span>
                    <span className="yk-defense-buff-meta">
                      {buff.effect}
                      {" · "}
                      {maxed ? (
                        "최대"
                      ) : (
                        <>
                          <GameIcon id="part" size={14} /> {price}
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {!battle && !result && lobby ? (
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/45 p-4">
          <div className="yk-panel w-full px-5 py-5" role="dialog" aria-label="난이도 선택">
            <p className="text-xs font-black text-[var(--yk-red)]">YK건기 기지 방어</p>
            <h2 className="text-2xl font-black">난이도 선택</h2>
            <p className="mt-1 text-sm">
              80웨이브 클리어 시 다음 난이도 · <IconCount id="ticket" value={lobby.tickets} size={18} label={`티켓 ${lobby.tickets}`} />
            </p>
            <p className="mt-1 text-xs font-bold text-slate-700">
              출동하면 티켓 1장을 씁니다. 1웨이브를 막기 전에 나가면 티켓을 돌려주고, 그 뒤에는 막은 웨이브만큼 보상을 정산합니다.
            </p>
            <div className="yk-diff-grid mt-3">
              {lobby.difficulties.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`yk-diff-card${item.unlocked ? "" : " is-locked"}`}
                  disabled={!item.unlocked || starting || lobby.tickets <= 0}
                  onClick={() => void startBattle(item.id)}
                >
                  <span className="yk-diff-name">{item.name}</span>
                  <span className="yk-diff-summary">{item.summary}</span>
                  <span className="yk-diff-meta">
                    {item.unlocked
                      ? `${item.rewardHint}${item.cleared ? " · 클리어" : ""}`
                      : item.lockHint}
                  </span>
                </button>
              ))}
            </div>
            {lobby.tickets <= 0 ? <p className="mt-2 text-sm font-bold">출동 티켓이 부족합니다</p> : null}
            {error ? <p className="mt-2 text-sm font-bold text-red-700">{error}</p> : null}
            <Link href="/ranking" className="yk-btn mt-3 flex items-center justify-center">
              랭킹 보기
            </Link>
            <Link href="/yard" className="yk-btn mt-2 flex items-center justify-center">
              기지로 돌아가기
            </Link>
          </div>
        </div>
      ) : null}

      {error && !lobby ? (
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

      {leaveConfirm && !result ? (
        <div className="absolute inset-0 z-40 grid place-items-center bg-black/45 p-4">
          <div className="yk-panel w-full px-5 py-5" role="dialog" aria-modal="true" aria-labelledby="yk-leave-title">
            <p className="text-xs font-black text-[var(--yk-red)]">YK건기 기지 방어</p>
            <h2 id="yk-leave-title" className="text-xl font-black">
              게임을 포기하고 나가시겠습니까?
            </h2>
            <p className="mt-2 text-sm font-bold text-slate-700">
              {(battle?.wavesCleared ?? 0) < 1
                ? "아직 1웨이브를 막지 않았습니다. 나가면 출동 티켓을 돌려줍니다."
                : "나가면 지금까지 막은 웨이브로 보상을 정산합니다. 티켓은 이미 사용됩니다."}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" className="yk-btn" onClick={() => setLeaveConfirm(false)}>
                계속하기
              </button>
              <button
                type="button"
                className="yk-btn yk-btn-red"
                onClick={() => {
                  setLeaveConfirm(false);
                  void finishBattle(true, true);
                }}
              >
                포기하고 나가기
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {result ? (
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/45 p-4">
          <div className="yk-panel w-full px-5 py-5">
            <p className="text-xs font-black text-[var(--yk-red)]">YK건기 기지 방어</p>
            <h2 className="text-2xl font-black">{result.success ? "방어 성공" : "방어 종료"}</h2>
            <p className="mt-2 text-sm">
              {result.difficulty ? `${difficultyMeta(result.difficulty).name} · ` : ""}
              웨이브 {result.wavesCleared}/{DEFENSE_WAVES} · 사무소 {result.officeHp}
              {result.officeMax ? `/${result.officeMax}` : ""}
            </p>
            <p className="text-sm">보상 {result.rewardLabel ?? "없음"}</p>
            {result.refundedTicket ? (
              <p className="text-sm font-black text-[var(--yk-blue)]">출동 티켓을 돌려받았습니다</p>
            ) : null}
            <p className="text-sm font-black">점수 {(result.score ?? 0).toLocaleString("ko-KR")}</p>
            {result.unlockedNext ? (
              <p className="text-sm font-black text-[var(--yk-blue)]">
                {difficultyMeta(result.unlockedNext).name} 난이도가 열렸습니다
              </p>
            ) : null}
            {result.error ? <p className="text-sm">{result.error}</p> : null}
            <Link href="/ranking" className="yk-btn mt-3 flex items-center justify-center">
              랭킹 보기
            </Link>
            <Link href="/yard" className="yk-btn mt-2 flex items-center justify-center">
              기지로 돌아가기
            </Link>
          </div>
        </div>
      ) : null}
    </main>
  );
}
