"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  DEFENSE_MAX_SPEED,
  DEFENSE_WAVES,
  SLOT_COUNT,
  difficultyMeta,
  isDefenseDifficulty,
  type DefenseDifficulty,
  CALL_BOSSES,
  CALL_BOSS_REWARDS,
  DEFENSE_SHOT_MS,
  callBossRewardLabel,
  FIELD_BUFFS,
  fieldBuffCurrentText,
  fieldBuffGradeLabel,
  formatGradeChance,
  gradeUpPreview,
  LEVEL_NAMES,
  MATCH_LEVEL_MAX,
  transcendAbilityOf,
  defenseGradeClass,
  REPLACE_COST,
  STRENGTHEN_MAX,
  roleOf,
  sellRefund,
  strengthenCost,
  summonCost,
  upgradeCost,
  WORK_META,
  waveKinds,
  isBossWave,
  applyDefenseAction,
  createDefenseBattle,
  defenseBackgroundOf,
  defenseRoadOf,
  defenseRoadPolyline,
  defenseSlotsOf,
  pointOnPath,
  stepDefense,
  type DefenseAction,
  type DefenseBattle,
  type DefenseLoadout,
  type DefenseMachine,
  type FieldBuffId,
  defenseFailTips,
} from "@/src/lib/defense";
import {
  DEFENSE_SESSION_KEY,
  clearDefenseEntry,
  preloadDefenseMapImage,
  prepareDefenseEntry,
  readDefenseEntry,
  writeDefenseEntry,
} from "@/src/lib/defense-entry";

const SLOT_HINT = "빈 칸은 소환, 배치된 중장비는 강화·판매·교체하세요";

function machineRole(machine: Pick<DefenseMachine, "brandId"> & Partial<DefenseMachine>) {
  const fallback = roleOf(machine.brandId);
  return {
    title: machine.role ?? fallback.title,
    short: machine.roleShort ?? fallback.short,
    detail: machine.roleDetail ?? fallback.detail,
  };
}

function unitLevelStats(spec: DefenseMachine, level: number) {
  const safe = Math.max(1, Math.trunc(level) || 1);
  return {
    power: Math.round(spec.power * (1 + (safe - 1) * 0.45)),
    reach: spec.reach + (safe - 1) * 0.8,
    intervalMs: Math.max(240, spec.intervalMs - (safe - 1) * 35),
  };
}

function formatInterval(ms: number) {
  return `${(ms / 1000).toFixed(2)}초`;
}
import { DefenseUnitSprite } from "@/src/components/DefenseUnitSprite";
import { DefenseWorkSprite } from "@/src/components/DefenseWorkSprite";
import { GameIcon, IconCount } from "@/src/components/GameIcon";

import { DefenseDifficultyModal } from "@/src/components/DefenseDifficultyModal";
import { DefenseResultModal, type DefenseResult } from "@/src/components/DefenseResultModal";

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
  width: number;
  height: number;
  fieldWidth: number;
  fieldHeight: number;
  fieldLeft: number;
  fieldTop: number;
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
  return {
    left,
    top,
    caret,
    below,
    width: bubbleWidth,
    height: bubbleHeight,
    fieldWidth,
    fieldHeight,
    fieldLeft: 0,
    fieldTop: 0,
  };
}

type WorkFx = {
  key: string;
  id: number;
  progress: number;
  lane: number;
  damage: number;
  showAt: number;
  until: number;
  kill: boolean;
};

const SHOT_ART: Record<string, string> = {
  yanmar: "/images/gear/bucket-normal.webp",
  gehl: "/images/gear/bucket-normal.webp",
  hamm: "/images/gear/drum-normal.webp",
  manitou: "/images/gear/fork-normal.webp",
  johndeere: "/images/gear/blade-normal.webp",
  wirtgen: "/images/gear/blade-normal.webp",
  voegle: "/images/gear/blade-normal.webp",
  kleemann: "/images/gear/drum-normal.webp",
};

function workLane(work: { id: number; boss: boolean }) {
  return work.boss ? 0 : ((work.id % 3) - 1) * 1.6;
}

function noteWorkHits(
  battle: DefenseBattle,
  seen: Map<number, { hp: number; progress: number; lane: number }>,
  fx: WorkFx[],
) {
  const live = new Set<number>();
  for (const work of battle.works) {
    live.add(work.id);
    const lane = workLane(work);
    const prev = seen.get(work.id);
    if (prev && work.hp < prev.hp - 0.05) {
      fx.push({
        key: `${work.id}-${battle.timeMs}-${fx.length}`,
        id: work.id,
        progress: work.progress,
        lane,
        damage: Math.max(1, Math.round(prev.hp - work.hp)),
        showAt: battle.timeMs + DEFENSE_SHOT_MS,
        until: battle.timeMs + DEFENSE_SHOT_MS + 460,
        kill: false,
      });
    }
    seen.set(work.id, { hp: work.hp, progress: work.progress, lane });
  }
  for (const [id, prev] of seen) {
    if (live.has(id)) continue;
    if (prev.progress < 98 && prev.hp > 0) {
      fx.push({
        key: `kill-${id}-${battle.timeMs}`,
        id,
        progress: prev.progress,
        lane: prev.lane,
        damage: Math.max(1, Math.round(prev.hp)),
        showAt: battle.timeMs + DEFENSE_SHOT_MS,
        until: battle.timeMs + DEFENSE_SHOT_MS + 520,
        kill: true,
      });
    }
    seen.delete(id);
  }
  for (let index = fx.length - 1; index >= 0; index -= 1) {
    if (fx[index].until <= battle.timeMs) fx.splice(index, 1);
  }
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
    shots: battle.shots.map((shot) => ({ ...shot })),
    backgroundId: battle.backgroundId,
    roadId: battle.roadId,
  };
}

export function DefenseClient({ difficulty }: { difficulty: DefenseDifficulty }) {
  const router = useRouter();
  const [loadout, setLoadout] = useState<DefenseLoadout | null>(null);
  const [battle, setBattle] = useState<DefenseBattle | null>(null);
  const [result, setResult] = useState<DefenseResult | null>(null);
  const [failTips, setFailTips] = useState<string[]>([]);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState("");
  const [picking, setPicking] = useState(false);
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [error, setError] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);
  const [buffMenuOpen, setBuffMenuOpen] = useState(false);
  const [bossMenuOpen, setBossMenuOpen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [hint, setHint] = useState("입장하면 출동 티켓 1장을 사용합니다");
  const [upgradeFx, setUpgradeFx] = useState<{ slot: number; nonce: number; success: boolean } | null>(null);
  const [upgradeToast, setUpgradeToast] = useState("");
  const [lobby, setLobby] = useState<DefenseLobby | null>(null);
  const [starting, setStarting] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const speedRef = useRef(1);
  const battleRef = useRef<DefenseBattle | null>(null);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const [bubbleBox, setBubbleBox] = useState<BubbleBox | null>(null);
  const actions = useRef<DefenseAction[]>([]);
  const sessionId = useRef<string | null>(null);
  const finishing = useRef(false);
  const started = useRef(false);
  const startingRef = useRef(false);
  const reenteringRef = useRef(false);
  const upgradeFxTimer = useRef<number | null>(null);
  const workSeen = useRef(new Map<number, { hp: number; progress: number; lane: number }>());
  const workFx = useRef<WorkFx[]>([]);

  useEffect(() => {
    return () => {
      if (upgradeFxTimer.current != null) window.clearTimeout(upgradeFxTimer.current);
    };
  }, []);

  useLayoutEffect(() => {
    const stash = readDefenseEntry();
    if (!stash?.loadout) return;
    const stashDifficulty =
      stash.loadout.difficulty && isDefenseDifficulty(stash.loadout.difficulty)
        ? stash.loadout.difficulty
        : difficulty;
    if (stashDifficulty !== difficulty) return;
    sessionId.current = stash.sessionId;
    if (!battleRef.current) {
      const next = createDefenseBattle(stash.loadout);
      workSeen.current.clear();
      workFx.current = [];
      battleRef.current = next;
      setLoadout(stash.loadout);
      setBattle(snapshot(next));
      setSelectedBrandId(stash.loadout.machines[0]?.brandId ?? null);
      setHint(SLOT_HINT);
    }
    const src = defenseBackgroundOf(stash.loadout.backgroundId).src;
    void preloadDefenseMapImage(src).then(() => setMapReady(true));
  }, [difficulty]);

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
        setError(data.error ?? "최후의 현장 정보를 불러오지 못했습니다.");
        return;
      }
      setLobby(data);
      const picked = data.difficulties.find((item) => item.id === difficulty);
      if (!picked?.unlocked) {
        setError(picked?.lockHint || "아직 열리지 않은 난이도입니다.");
        return;
      }
      const resumeId =
        typeof window !== "undefined" ? window.sessionStorage.getItem(DEFENSE_SESSION_KEY) : null;
      if (data.tickets <= 0 && !resumeId) {
        setError("출동 티켓이 부족합니다");
        return;
      }
      await startBattle(difficulty, resumeId);
    })();
  }, [difficulty, router]);

  async function startBattle(difficulty: DefenseDifficulty, resumeSessionId?: string | null) {
    if (startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    setError("");
    const res = await fetch("/api/defense/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ difficulty, sessionId: resumeSessionId || undefined }),
    });
    if (res.status === 401) {
      startingRef.current = false;
      router.push("/login");
      return;
    }
    const data = (await res.json()) as {
      sessionId?: string;
      loadout?: DefenseLoadout;
      error?: string;
    };
    if (!res.ok || !data.sessionId || !data.loadout) {
      startingRef.current = false;
      setStarting(false);
      setError(data.error ?? "최후의 현장을 시작할 수 없습니다.");
      return;
    }
    writeDefenseEntry({ sessionId: data.sessionId, loadout: data.loadout });
    await preloadDefenseMapImage(defenseBackgroundOf(data.loadout.backgroundId).src);
    const sameSession = sessionId.current === data.sessionId && battleRef.current;
    sessionId.current = data.sessionId;
    if (!sameSession) {
      const next = createDefenseBattle(data.loadout);
      workSeen.current.clear();
      workFx.current = [];
      battleRef.current = next;
      setLoadout(data.loadout);
      setBattle(snapshot(next));
      setSelectedBrandId(data.loadout.machines[0]?.brandId ?? null);
      setHint(SLOT_HINT);
    } else {
      setLoadout(data.loadout);
    }
    setMapReady(true);
    setStarting(false);
  }

  const finishBattle = useCallback(async (navigate = false, abandon = false) => {
    if (!sessionId.current || finishing.current) return;
    finishing.current = true;
    const ended = battleRef.current;
    setFailTips(ended && !ended.success ? defenseFailTips(ended) : []);
    const res = await fetch("/api/defense/finish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: sessionId.current,
        actions: actions.current,
        clearedMs: battleRef.current?.timeMs ?? 0,
        abandon,
      }),
    });
    const data = (await res.json()) as DefenseResult;
    clearDefenseEntry();
    setResult(data);
    if (navigate && data.error) {
      router.replace("/yard");
    }
  }, [router]);

  async function reenter(nextDifficulty: DefenseDifficulty) {
    if (reenteringRef.current) return;
    reenteringRef.current = true;
    try {
      const entry = await prepareDefenseEntry(nextDifficulty);
      const entered =
        entry.loadout.difficulty && isDefenseDifficulty(entry.loadout.difficulty)
          ? entry.loadout.difficulty
          : nextDifficulty;
      window.history.replaceState(null, "", `/defense?difficulty=${entered}`);
      const next = createDefenseBattle(entry.loadout);
      if (upgradeFxTimer.current != null) window.clearTimeout(upgradeFxTimer.current);
      upgradeFxTimer.current = null;
      sessionId.current = entry.sessionId;
      actions.current = [];
      workSeen.current.clear();
      workFx.current = [];
      battleRef.current = next;
      finishing.current = false;
      startingRef.current = true;
      speedRef.current = 1;
      setSpeed(1);
      setLoadout(entry.loadout);
      setBattle(snapshot(next));
      setSelectedBrandId(entry.loadout.machines[0]?.brandId ?? null);
      setSelectedSlot(null);
      setBuffMenuOpen(false);
      setBossMenuOpen(false);
      setLeaveConfirm(false);
      setUpgradeFx(null);
      setHint(SLOT_HINT);
      setFailTips([]);
      setError("");
      setRetryError("");
      setPicking(false);
      setMapReady(true);
      setResult(null);
    } finally {
      reenteringRef.current = false;
    }
  }

  async function retry(nextDifficulty: DefenseDifficulty) {
    setRetrying(true);
    setRetryError("");
    try {
      await reenter(nextDifficulty);
    } catch (err) {
      setRetryError(err instanceof Error ? err.message : "최후의 현장을 시작할 수 없습니다.");
    } finally {
      setRetrying(false);
    }
  }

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
      noteWorkHits(current, workSeen.current, workFx.current);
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

  function tapSlot(slot: number) {
    const current = battleRef.current;
    if (!current || current.done) return;
    if (selectedSlot === slot) {
      setSelectedSlot(null);
      setHint(SLOT_HINT);
      return;
    }
    const occupant = unitOn(slot);
    setSelectedSlot(slot);
    if (occupant) {
      const spec = current.catalog.find((item) => item.brandId === occupant.brandId);
      const role = spec ? machineRole(spec) : roleOf(occupant.brandId);
      setHint(`${occupant.brandKo} ${LEVEL_NAMES[occupant.level]} · ${role.title} · ${role.detail}`);
      return;
    }
    setHint(`${slot + 1}번 칸 · 중장비를 고른 뒤 소환 버튼을 누르세요`);
  }

  function closeSlotMenu() {
    setSelectedSlot(null);
    setHint(SLOT_HINT);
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

  function upgradeSelected() {
    const current = battleRef.current;
    if (!current || selectedSlot == null) {
      setHint("강화할 배치 중장비를 고르세요");
      return;
    }
    const unit = unitOn(selectedSlot);
    if (!unit) {
      setHint("배치된 중장비가 있는 칸을 고르세요");
      return;
    }
    if (unit.level >= MATCH_LEVEL_MAX) {
      setHint(`${unit.brandKo}는 이미 ${LEVEL_NAMES[MATCH_LEVEL_MAX]}입니다`);
      return;
    }
    const price = upgradeCost(unit.brandId, unit.level);
    const preview = gradeUpPreview(current, unit.level);
    if (!commit({ atMs: current.timeMs, type: "upgrade", slot: selectedSlot })) {
      setHint(current.gold < price ? `중장비코인이 부족합니다 · ${price}코인` : "강화할 수 없습니다");
      setBattle(snapshot(current));
      return;
    }
    const resultUpgrade = battleRef.current?.lastUpgrade;
    const next = battleRef.current?.units.find((item) => item.slot === selectedSlot);
    const chanceText = formatGradeChance(resultUpgrade?.chance ?? preview?.chance ?? 0);
    if (resultUpgrade?.success && next) {
      const ability = next.level >= MATCH_LEVEL_MAX ? ` · ${transcendAbilityOf(next.brandId).name}` : "";
      setHint(`${next.brandKo} ${LEVEL_NAMES[next.level]} 강화 성공 · 성공률 ${chanceText} · ${price} 중장비코인${ability}`);
      flashUpgrade(selectedSlot, true);
      return;
    }
    setHint(
      `${unit.brandKo} ${preview?.nextName ?? "다음"} 강화 실패 · 성공률 ${chanceText} · 등급 ${LEVEL_NAMES[unit.level]} 유지 · ${price} 중장비코인 소모`,
    );
    setUpgradeToast("업그레이드 실패");
    window.setTimeout(() => setUpgradeToast(""), 1800);
    flashUpgrade(selectedSlot, false);
  }

  function flashUpgrade(slot: number, success: boolean) {
    if (upgradeFxTimer.current != null) window.clearTimeout(upgradeFxTimer.current);
    setUpgradeFx(null);
    upgradeFxTimer.current = window.setTimeout(() => {
      setUpgradeFx({ slot, nonce: Date.now(), success });
      upgradeFxTimer.current = window.setTimeout(() => setUpgradeFx(null), 860);
    }, 20);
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
    setHint(`${buff?.name ?? "버프"} ${fieldBuffGradeLabel(next)} · ${buff?.summary ?? "필드 강화"}`);
  }

  function callBoss() {
    const current = battleRef.current;
    if (!current) return;
    const name = current.callName;
    const reward = CALL_BOSS_REWARDS[current.calledCleared];
    if (!commit({ atMs: current.timeMs, type: "callBoss" })) {
      const wait = Math.max(
        0,
        Math.ceil(((battleRef.current?.nextCallAt ?? 0) - (battleRef.current?.timeMs ?? 0)) / 1000),
      );
      setHint(
        current.calledCleared >= CALL_BOSSES.length
          ? "호출 보스 6명을 모두 처치했습니다"
          : current.works.some((work) => work.called)
            ? "소환한 보스를 먼저 처리하세요"
            : `보스 소환까지 ${Math.floor(wait / 60)}분 ${wait % 60}초`,
      );
      setBattle(snapshot(current));
      return;
    }
    setBossMenuOpen(false);
    setHint(
      reward
        ? `${name} 소환 · 처치 보상 ${callBossRewardLabel(current.calledCleared)}`
        : `${name} 소환`,
    );
  }

  const playedDifficulty =
    result?.difficulty ??
    (loadout?.difficulty && isDefenseDifficulty(loadout.difficulty) ? loadout.difficulty : difficulty);
  const roadId = battle?.roadId ?? loadout?.roadId ?? "";
  const backgroundId = battle?.backgroundId ?? loadout?.backgroundId ?? "";
  const mapBackground = backgroundId ? defenseBackgroundOf(backgroundId) : null;
  const mapRoad = roadId ? defenseRoadOf(roadId) : null;
  const mapSlots = defenseSlotsOf(roadId);
  const roadPoints = mapReady && roadId ? defenseRoadPolyline(roadId) : "";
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
    selectedSlot != null ? mapSlots.find((slot) => slot.id === selectedSlot) : null;
  const selectedStats =
    selectedUnit && selectedCatalog ? unitLevelStats(selectedCatalog, selectedUnit.level) : null;
  const nextStats =
    selectedUnit && selectedCatalog && selectedUnit.level < MATCH_LEVEL_MAX
      ? unitLevelStats(selectedCatalog, selectedUnit.level + 1)
      : null;
  const selectedUpgrade = selectedUnit && battle ? gradeUpPreview(battle, selectedUnit.level) : null;
  const selectedTranscend =
    selectedUnit && selectedUnit.level >= MATCH_LEVEL_MAX ? transcendAbilityOf(selectedUnit.brandId) : null;
  const nextTranscend =
    selectedUnit && selectedUnit.level + 1 >= MATCH_LEVEL_MAX && selectedUnit.level < MATCH_LEVEL_MAX
      ? transcendAbilityOf(selectedUnit.brandId)
      : null;

  useLayoutEffect(() => {
    const field = fieldRef.current;
    const bubble = bubbleRef.current;
    if (!field || !bubble || !selectedSlotPos || result) {
      setBubbleBox(null);
      return;
    }
    const place = () => {
      const placed = placeSlotBubble(field, bubble, selectedSlotPos);
      const fieldRect = field.getBoundingClientRect();
      const next = { ...placed, fieldLeft: fieldRect.left, fieldTop: fieldRect.top };
      setBubbleBox((prev) =>
        prev &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.caret === next.caret &&
        prev.below === next.below &&
        prev.width === next.width &&
        prev.height === next.height &&
        prev.fieldWidth === next.fieldWidth &&
        prev.fieldHeight === next.fieldHeight &&
        prev.fieldLeft === next.fieldLeft &&
        prev.fieldTop === next.fieldTop
          ? prev
          : next,
      );
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(field);
    observer.observe(bubble);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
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
      setHint(SLOT_HINT);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [selectedSlot, result]);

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
  return (
    <main
      className="yk-defense-screen"
      data-hint={hint}
      style={{
        backgroundImage:
          mapReady && mapBackground
            ? `linear-gradient(180deg, rgba(46, 150, 220, 0.2), rgba(70, 140, 60, 0.08)), url("${mapBackground.src}")`
            : undefined,
      }}
    >
      {upgradeToast ? (
        <div className="yk-defense-upgrade-toast" role="status">
          {upgradeToast}
        </div>
      ) : null}
      <div className="yk-defense-top">
        <div className="yk-defense-wavebar">
          <div className="yk-defense-wavebar-main">
            <p className="yk-defense-wavebar-kicker">
              최후의 현장(TD)
              <span>
                {difficultyMeta(
                  loadout?.difficulty && isDefenseDifficulty(loadout.difficulty)
                    ? loadout.difficulty
                    : difficulty,
                ).name}
              </span>
            </p>
            <h1>
              WAVE <b>{battle?.wave ?? 1}</b>
              <small>/{DEFENSE_WAVES}</small>
            </h1>
            <div className="yk-defense-wavebar-meta">
              {battle?.waveThemeLabel ? <span>{battle.waveThemeLabel}</span> : null}
              <span>
                배치 {battle?.units.length ?? 0}/{SLOT_COUNT}
              </span>
              {(battle?.lastWaveParts ?? 0) > 0 && battle?.wavePhase === "countdown" && !result ? (
                <span>강화부품 +{battle.lastWaveParts}</span>
              ) : null}
              {battle?.lastUpgrade && !result ? (
                <span>
                  {battle.lastUpgrade.success ? "강화 성공" : "강화 실패"} ·{" "}
                  {formatGradeChance(battle.lastUpgrade.chance)}
                </span>
              ) : null}
            </div>
            <div
              className="yk-defense-wavebar-marks"
              aria-live="polite"
              aria-label={
                battle?.wavePhase === "countdown" && !result
                  ? `다음 웨이브 일거리 ${waveKinds(battle.wave)
                      .map((kind) => WORK_META[kind].name)
                      .join(", ")}${isBossWave(battle.wave) ? ", 보스" : ""}`
                  : undefined
              }
            >
              {battle?.wavePhase === "countdown" && !result
                ? waveKinds(battle.wave).map((kind) => (
                    <span
                      key={kind}
                      className={`yk-defense-wave-mark is-${kind}`}
                      title={WORK_META[kind].name}
                    >
                      <DefenseWorkSprite kind={kind} boss={false} />
                    </span>
                  ))
                : null}
              {battle?.wavePhase === "countdown" && !result && isBossWave(battle.wave) ? (
                <span className="yk-defense-wave-mark is-boss" title="보스">
                  <DefenseWorkSprite kind="dirt" boss />
                </span>
              ) : null}
            </div>
          </div>
          {battle?.wavePhase === "countdown" && !result ? (
            <div className="yk-defense-wavebar-count" aria-live="polite">
              <small>준비</small>
              <strong>{countdownSec}</strong>
            </div>
          ) : waveStarting ? (
            <div className="yk-defense-wavebar-count is-go" aria-live="polite">
              <small>시작</small>
              <strong>GO</strong>
            </div>
          ) : battle?.works.some((work) => work.called) ? (
            <div className="yk-defense-wavebar-count is-boss" aria-live="polite">
              <small>보스</small>
              <strong>{battle.works.find((work) => work.called)?.name}</strong>
            </div>
          ) : null}
        </div>
      </div>

      <div className="yk-defense-currency" aria-label="보유 재화">
        <div className="yk-defense-currency-item is-gold">
          <IconCount
            id="heavyCoin"
            value={battle?.gold ?? loadout?.startGold ?? "—"}
            size={28}
            label={`중장비코인 ${battle?.gold ?? loadout?.startGold ?? 0}`}
          />
        </div>
        <div className="yk-defense-currency-item is-diamond">
          <IconCount
            id="part"
            value={battle?.diamonds ?? loadout?.startDiamonds ?? "—"}
            size={28}
            label={`강화부품 ${battle?.diamonds ?? loadout?.startDiamonds ?? 0}`}
          />
        </div>
      </div>

      <div
        className={`yk-defense-field${mapRoad ? ` is-${mapRoad.difficulty}` : ""}`}
        ref={fieldRef}
        data-bg={mapReady ? backgroundId : ""}
        data-road={mapReady ? roadId : ""}
        style={{
          backgroundImage: mapReady && mapBackground ? `url("${mapBackground.src}")` : "none",
          backgroundSize: "100% 100%",
          backgroundRepeat: "no-repeat",
        }}
      >
        <svg className="yk-defense-road-layer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            className="yk-defense-road-edge"
            points={roadPoints}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            className="yk-defense-road-fill"
            points={roadPoints}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            className="yk-defense-road-center"
            points={roadPoints}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {battle?.works.map((work) => {
          const lane = work.boss ? 0 : ((work.id % 3) - 1) * 1.6;
          const point = pointOnPath(work.progress, lane, roadId);
          const hits = workFx.current.filter(
            (fx) => fx.id === work.id && !fx.kill && fx.showAt <= battle.timeMs && fx.until > battle.timeMs,
          );
          const slowed = battle.timeMs < work.slowUntil;
          return (
            <div
              key={work.id}
              className={`yk-defense-work${work.boss ? " is-boss" : ""} is-${work.kind}${hits.length ? " is-hit" : ""}${slowed ? " is-slow" : ""}`}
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
              {hits.length ? <span className="yk-defense-hitburst" aria-hidden="true" /> : null}
              {hits.slice(-2).map((fx) => (
                <span key={fx.key} className="yk-defense-dmg">
                  -{fx.damage}
                </span>
              ))}
              <span className="yk-defense-work-name">{work.boss ? work.name : WORK_META[work.kind].name}</span>
            </div>
          );
        })}
        {battle
          ? workFx.current
              .filter((fx) => fx.kill && fx.showAt <= battle.timeMs && fx.until > battle.timeMs)
              .map((fx) => {
                const point = pointOnPath(fx.progress, fx.lane, roadId);
                return (
                  <div
                    key={fx.key}
                    className="yk-defense-kill"
                    style={{
                      left: `${point.x}%`,
                      top: `${Math.max(4, Math.min(96, point.y))}%`,
                    }}
                    aria-hidden="true"
                  >
                    <span className="yk-defense-dmg">-{fx.damage}</span>
                  </div>
                );
              })
          : null}
        {battle?.shots.map((shot) => {
          const slot = mapSlots.find((item) => item.id === shot.slot);
          if (!slot) return null;
          const live = battle.works.find((work) => work.id === shot.workId);
          const lane = workLane({ id: shot.workId, boss: shot.boss });
          const target = pointOnPath(live?.progress ?? shot.progress, lane, roadId);
          const t = Math.max(0, Math.min(1, (battle.timeMs - shot.atMs) / DEFENSE_SHOT_MS));
          const x = slot.x + (target.x - slot.x) * t;
          const y = slot.y + (target.y - slot.y) * t - Math.sin(t * Math.PI) * 8;
          const angle = (Math.atan2(target.y - slot.y, target.x - slot.x) * 180) / Math.PI;
          return (
            <span
              key={shot.id}
              className={`yk-defense-shot is-${shot.brandId}${shot.slow ? " is-slow" : ""}`}
              style={{
                left: `${x}%`,
                top: `${y}%`,
                transform: `translate(-50%, -50%) rotate(${angle}deg)`,
              }}
              aria-hidden="true"
            >
              <img src={SHOT_ART[shot.brandId] ?? SHOT_ART.yanmar} alt="" />
            </span>
          );
        })}
        {!result && battle && mapReady
          ? mapSlots.map((slot) => {
              const occupant = battle?.units.find((unit) => unit.slot === slot.id);
              return (
                <button
                  key={slot.id}
                  type="button"
                  className={`yk-defense-slot${occupant ? ` is-filled ${defenseGradeClass(occupant.level)}` : ""}${
                    selectedSlot === slot.id ? " is-selected" : ""
                  }${upgradeFx?.slot === slot.id ? (upgradeFx.success ? " is-upgraded" : " is-upgrade-fail") : ""}`}
                  data-slot={slot.id}
                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                  onClick={() => tapSlot(slot.id)}
                >
                  {occupant ? (
                    <>
                      <DefenseUnitSprite brandId={occupant.brandId} />
                      <span className="yk-defense-unit-lv">{occupant.level}</span>
                      {upgradeFx?.slot === slot.id ? (
                        <span key={upgradeFx.nonce} className="yk-defense-upgrade-ring" aria-hidden="true" />
                      ) : null}
                    </>
                  ) : (
                    slot.id + 1
                  )}
                </button>
              );
            })
          : null}

        {selectedSlotPos && !result && typeof document !== "undefined"
          ? createPortal(
          <div
            className="yk-defense-bubble-layer"
            style={{
              left: bubbleBox?.fieldLeft ?? fieldRef.current?.getBoundingClientRect().left ?? 0,
              top: bubbleBox?.fieldTop ?? fieldRef.current?.getBoundingClientRect().top ?? 0,
              width: bubbleBox?.fieldWidth ?? fieldRef.current?.clientWidth ?? 0,
              height: bubbleBox?.fieldHeight ?? fieldRef.current?.clientHeight ?? 0,
              visibility: bubbleBox ? "visible" : "hidden",
            }}
          >
          <div
            data-modal="defense-slot"
            ref={bubbleRef}
            className={`yk-defense-bubble${bubbleBox?.below === false ? " is-above" : " is-below"} ${
              selectedUnit ? defenseGradeClass(selectedUnit.level) : "is-grade-1"
            }${upgradeFx && selectedSlot === upgradeFx.slot ? (upgradeFx.success ? " is-upgraded" : " is-upgrade-fail") : ""}`}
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
            <div data-modal-header className="yk-defense-bubble-head">
              <div>
                <p className="yk-defense-bubble-kicker">{selectedSlot! + 1}번 슬롯</p>
                <h2>
                  {selectedUnit
                    ? `${selectedUnit.brandKo} · ${LEVEL_NAMES[selectedUnit.level]}`
                    : "중장비 소환"}
                </h2>
              </div>
              <button
                type="button"
                className="yk-defense-bubble-close"
                aria-label="닫기"
                onClick={closeSlotMenu}
              >
                ×
              </button>
            </div>
            {selectedEmpty ? (
            <div data-modal-scroll-x className="yk-defense-inv" aria-label="소환 중장비 인벤토리">
              {catalog.map((machine) => {
                const price = machine.cost ?? summonCost(machine.brandId);
                const gold = battle?.gold ?? 0;
                const active = selectedBrandId === machine.brandId;
                const role = machineRole(machine);
                return (
                  <button
                    key={machine.brandId}
                    type="button"
                    className={`yk-defense-inv-item is-grade-1${active ? " is-active" : ""}`}
                    disabled={gold < price}
                    onClick={() => {
                      setSelectedBrandId(machine.brandId);
                      setHint(
                        `${machine.brandKo} 선택 · ${role.title} · 소환 ${price} 중장비코인 · ${role.detail}`,
                      );
                    }}
                  >
                    <DefenseUnitSprite brandId={machine.brandId} flat />
                    <span className="yk-defense-inv-name">{machine.brandKo}</span>
                    <span className="yk-defense-inv-role">{role.short}</span>
                    <span className="yk-defense-inv-meta">
                      <GameIcon id="heavyCoin" size={14} /> {price}
                    </span>
                  </button>
                );
              })}
            </div>
            ) : null}

            <div
              data-modal-scroll
              className={`yk-defense-info ${
                selectedUnit ? defenseGradeClass(selectedUnit.level) : "is-grade-1"
              }${upgradeFx && selectedSlot === upgradeFx.slot ? (upgradeFx.success ? " is-upgraded" : " is-upgrade-fail") : ""}`}
            >
              {selectedUnit && selectedCatalog ? (
                <>
                  <div className="yk-defense-bubble-unit">
                    <DefenseUnitSprite brandId={selectedUnit.brandId} flat />
                    <div>
                      <p className="yk-defense-info-title">{machineRole(selectedCatalog).title}</p>
                      <p className="yk-defense-info-body">{machineRole(selectedCatalog).detail}</p>
                      <p className="yk-defense-info-body">
                        {selectedUnit.skill} · {roleOf(selectedCatalog.brandId).trait}
                        {selectedCatalog.owned === false ? " · 기지 미보유" : ""}
                      </p>
                    </div>
                  </div>
                  {selectedStats ? (
                    <div className="yk-defense-stats">
                      <p className="yk-defense-stat">
                        <span>작업능력</span>
                        <strong>
                          {selectedStats.power}
                          {nextStats ? ` → ${nextStats.power}` : ""}
                        </strong>
                      </p>
                      <p className="yk-defense-stat">
                        <span>사거리</span>
                        <strong>
                          {selectedStats.reach.toFixed(1)}
                          {nextStats ? ` → ${nextStats.reach.toFixed(1)}` : ""}
                        </strong>
                      </p>
                      <p className="yk-defense-stat">
                        <span>작업효율</span>
                        <strong>
                          {formatInterval(selectedStats.intervalMs)}
                          {nextStats ? ` → ${formatInterval(nextStats.intervalMs)}` : ""}
                        </strong>
                      </p>
                    </div>
                  ) : null}
                  <p className="yk-defense-stat-note">
                    {nextStats
                      ? `${LEVEL_NAMES[selectedUnit.level + 1]} 강화 시 능력치`
                      : "최대 강화"}
                  </p>
                  {selectedUpgrade ? (
                    <p className="yk-defense-stat-note">
                      {selectedUpgrade.nextName} 성공률 {formatGradeChance(selectedUpgrade.chance)} · 기본{" "}
                      {formatGradeChance(selectedUpgrade.base)}
                      {selectedUpgrade.gearAdd > 0
                        ? ` · 붐 +${formatGradeChance(selectedUpgrade.gearAdd)}`
                        : ""}
                      {selectedUpgrade.buffAdd > 0
                        ? ` · 정밀시공 +${formatGradeChance(selectedUpgrade.buffAdd)}`
                        : ""}
                      {" · 실패해도 등급 유지, 비용 소모"}
                    </p>
                  ) : null}
                  {selectedTranscend ? (
                    <p className="yk-defense-stat-note">
                      초월 {selectedTranscend.name} · {selectedTranscend.detail}
                    </p>
                  ) : nextTranscend ? (
                    <p className="yk-defense-stat-note">
                      초월 성공 시 {nextTranscend.name} · {nextTranscend.detail}
                    </p>
                  ) : null}
                </>
              ) : inventoryFocus ? (
                <>
                  <div className="yk-defense-bubble-unit">
                    <DefenseUnitSprite brandId={inventoryFocus.brandId} flat />
                    <div>
                      <p className="yk-defense-info-title">
                        {inventoryFocus.brandKo} · {inventoryFocus.category}
                      </p>
                      <p className="yk-defense-info-body">{machineRole(inventoryFocus).detail}</p>
                      <p className="yk-defense-info-body">
                        {inventoryFocus.skill} · {roleOf(inventoryFocus.brandId).trait}
                        {inventoryFocus.owned === false ? " · 기지 미보유" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="yk-defense-stats">
                    <p className="yk-defense-stat">
                      <span>작업능력</span>
                      <strong>{unitLevelStats(inventoryFocus, 1).power}</strong>
                    </p>
                    <p className="yk-defense-stat">
                      <span>사거리</span>
                      <strong>{unitLevelStats(inventoryFocus, 1).reach.toFixed(1)}</strong>
                    </p>
                    <p className="yk-defense-stat">
                      <span>작업효율</span>
                      <strong>{formatInterval(unitLevelStats(inventoryFocus, 1).intervalMs)}</strong>
                    </p>
                  </div>
                </>
              ) : (
                <p className="yk-defense-bubble-pick">위에서 중장비를 고르면 능력치가 나옵니다</p>
              )}
            </div>

            <div className={`yk-defense-row ${selectedUnit ? "is-unit" : "is-summon"}`}>
              {selectedEmpty ? (
                <button
                  type="button"
                  className="yk-btn yk-btn-red text-xs"
                  disabled={!selectedBrandId}
                  onClick={summonSelected}
                >
                  소환
                  {inventoryFocus ? (
                    <>
                      {" "}
                      <GameIcon id="heavyCoin" size={14} /> {inventoryFocus.cost}
                    </>
                  ) : null}
                </button>
              ) : null}
              {selectedUnit ? (
                <>
                  <button
                    type="button"
                    className="yk-btn text-xs"
                    disabled={selectedUnit.level >= MATCH_LEVEL_MAX}
                    onClick={upgradeSelected}
                  >
                    강화
                    {selectedUnit.level < MATCH_LEVEL_MAX ? (
                      <>
                        {" "}
                        {selectedUpgrade ? `${formatGradeChance(selectedUpgrade.chance)} ` : ""}
                        <GameIcon id="heavyCoin" size={14} /> {upgradeCost(selectedUnit.brandId, selectedUnit.level)}
                      </>
                    ) : (
                      " 최대"
                    )}
                  </button>
                  <button
                    type="button"
                    className="yk-btn text-xs"
                    onClick={sellSelected}
                  >
                    판매{" "}
                    <GameIcon id="heavyCoin" size={14} /> {sellRefund(selectedUnit.brandId, selectedUnit.level)}
                  </button>
                  <button
                    type="button"
                    className="yk-btn text-xs"
                    onClick={replaceSelected}
                  >
                    교체 <GameIcon id="part" size={14} /> {REPLACE_COST}
                  </button>
                </>
              ) : null}
            </div>
          </div>
          </div>,
          document.body,
        ) : null}

        <div className="yk-defense-office">
          <div className="yk-defense-office-hp">
            <span className="yk-defense-office-hp-text">
              {battle || loadout
                ? `${battle?.officeHp ?? loadout?.officeHp ?? 0}/${battle?.officeMax ?? loadout?.officeHp ?? 0}`
                : "—/—"}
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
          <img className="yk-defense-office-art" src="/images/play/office.webp?v=v4" alt="" />
          <span className="yk-defense-office-label">사무소</span>
        </div>
      </div>

      <div className="yk-defense-bottom">
        <div className="yk-defense-row">
          <button
            type="button"
            className={`yk-defense-cmd${buffMenuOpen ? " is-on" : ""}`}
            disabled={!battle}
            onClick={() => setBuffMenuOpen((open) => !open)}
          >
            강화
          </button>
          <button
            type="button"
            className="yk-defense-cmd"
            disabled={!battle}
            onClick={() => {
              const next = speed >= DEFENSE_MAX_SPEED ? 1 : speed + 1;
              speedRef.current = next;
              setSpeed(next);
              setHint(`배속 x${next}`);
            }}
          >
            배속 x{speed}
          </button>
          <button
            type="button"
            className="yk-defense-cmd is-boss"
            disabled={!battle}
            onClick={() => {
              setBuffMenuOpen(false);
              setBossMenuOpen(true);
            }}
          >
            보스
            <small>
              {(battle?.calledCleared ?? 0) >= CALL_BOSSES.length
                ? "완료"
                : (battle?.nextCallAt ?? 0) > (battle?.timeMs ?? 0)
                  ? `${Math.ceil(((battle?.nextCallAt ?? 0) - (battle?.timeMs ?? 0)) / 1000)}초`
                  : `${(battle?.calledCleared ?? 0) + 1}번`}
            </small>
          </button>
          <button
            type="button"
            className="yk-defense-cmd is-leave"
            onClick={() => {
              if (!sessionId.current && !battle) {
                router.replace("/yard");
                return;
              }
              setLeaveConfirm(true);
            }}
          >
            나가기
          </button>
        </div>
      </div>

      {bossMenuOpen && battle && !result ? (
        <div
          className="yk-defense-modal"
          role="presentation"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
        >
          <div
            data-modal="defense-boss" className="yk-panel yk-defense-buff-modal yk-defense-boss-modal"
            role="dialog"
            aria-modal="true"
            aria-label="호출 보스 목록"
            onClick={(event) => event.stopPropagation()}
          >
            <div data-modal-header className="yk-defense-buff-head">
              <p className="yk-defense-buff-title">호출 보스</p>
              <button
                type="button"
                className="yk-defense-buff-close"
                onClick={() => setBossMenuOpen(false)}
              >
                닫기
              </button>
            </div>
            <p className="yk-defense-boss-lead">1번부터 6번까지 순서대로 처치합니다. 처치 보상은 보스마다 다릅니다.</p>
            <div data-modal-scroll className="yk-defense-boss-list">
              {CALL_BOSSES.map((name, index) => {
                const reward = CALL_BOSS_REWARDS[index];
                const cleared = index < battle.calledCleared;
                const fighting = battle.works.some((work) => work.called && work.callIndex === index && work.hp > 0);
                const current = index === battle.calledCleared;
                const cooling = battle.nextCallAt > battle.timeMs;
                const canSummon = current && !fighting && !cooling;
                const state = cleared
                  ? "처치"
                  : fighting
                    ? "전투 중"
                    : current && cooling
                      ? `${Math.ceil((battle.nextCallAt - battle.timeMs) / 1000)}초 뒤`
                      : current
                        ? "도전"
                        : "잠금";
                return (
                  <div
                    key={name}
                    className={`yk-defense-boss-item${cleared ? " is-cleared" : ""}${current ? " is-current" : ""}${
                      !cleared && !current ? " is-locked" : ""
                    }`}
                  >
                    <div className="yk-defense-boss-copy">
                      <p className="yk-defense-boss-name">
                        {index + 1}번 · {name}
                      </p>
                      <p className="yk-defense-boss-reward">
                        {reward.gold > 0 ? (
                          <>
                            <GameIcon id="heavyCoin" size={14} /> 중장비코인 {reward.gold}
                          </>
                        ) : null}
                        {reward.diamonds > 0 ? (
                          <>
                            <GameIcon id="part" size={14} /> 강화부품 {reward.diamonds}
                          </>
                        ) : null}
                      </p>
                    </div>
                    {canSummon ? (
                      <button type="button" className="yk-btn yk-btn-red text-xs" onClick={callBoss}>
                        소환
                      </button>
                    ) : (
                      <span className="yk-defense-boss-state">{state}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {buffMenuOpen && battle && !result ? (
        <div
          className="yk-defense-modal"
          role="presentation"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
        >
          <div
            data-modal="defense-buff" className="yk-panel yk-defense-buff-modal"
            role="dialog"
            aria-modal="true"
            aria-label="현장 버프 목록"
            onClick={(event) => event.stopPropagation()}
          >
            <div data-modal-header className="yk-defense-buff-head">
              <p className="yk-defense-buff-title">현장 버프</p>
              <button
                type="button"
                className="yk-defense-buff-close"
                onClick={() => setBuffMenuOpen(false)}
              >
                닫기
              </button>
            </div>
            <div data-modal-scroll className="yk-defense-buff-list">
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
                      <span className={`yk-defense-buff-lv is-buff-grade-${Math.max(0, Math.ceil(level / 5) || 0)}`}>
                        {fieldBuffGradeLabel(level)}
                      </span>
                    </span>
                    <span className="yk-defense-buff-summary">{buff.summary}</span>
                    <span className="yk-defense-buff-summary">{fieldBuffCurrentText(buff.id, level)}</span>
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

      {(!mapReady || (lobby && !battle)) && !result && !error ? (
        <div className="yk-defense-start">
          <div className="yk-panel yk-defense-start-panel">
            <p className="text-xs font-black text-[var(--yk-red)]">
              {difficultyMeta(difficulty).name} · {DEFENSE_WAVES}웨이브
            </p>
            <p className="yk-defense-start-note">
              {starting || !mapReady
                ? "맵을 준비한 뒤 현장에 들어갑니다"
                : `입장하면 출동 티켓 1장을 사용합니다 · 사무소 체력 0이면 종료`}
            </p>
          </div>
        </div>
      ) : null}

      {error && !battle && !result ? (
        <div className="yk-defense-modal">
          <div data-modal="defense-error" role="alertdialog" aria-modal="true" aria-label="출동 실패" className="yk-panel w-full px-5 py-5">
            <div className="yk-modal-title" data-modal-header><h2 className="text-2xl font-black">출동 실패</h2></div>
            <div className="yk-modal-content" data-modal-scroll><p className="text-sm">{error}</p></div>
            <Link href="/yard" replace className="yk-btn mt-4 flex items-center justify-center">
              기지로 돌아가기
            </Link>
          </div>
        </div>
      ) : null}

      {leaveConfirm && !result ? (
        <div className="yk-defense-modal">
          <div data-modal="defense-leave" className="yk-panel w-full px-5 py-5" role="dialog" aria-modal="true" aria-labelledby="yk-leave-title">
            <div className="yk-modal-title" data-modal-header>
            <p className="text-xs font-black text-[var(--yk-red)]">YK건기 최후의 현장(TD)</p>
            <h2 id="yk-leave-title" className="text-xl font-black">
              게임을 포기하고 나가시겠습니까?
            </h2>
            </div>
            <div className="yk-modal-content" data-modal-scroll>
            <p className="text-sm font-bold text-slate-700">
              입장할 때 출동 티켓 1장이 사용됩니다. 나가면 티켓은 반환되지 않고, 지금까지 막은 웨이브로 보상을 정산합니다.
            </p>
            </div>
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

      {result && !picking ? (
        <DefenseResultModal
          result={result}
          difficulty={playedDifficulty}
          tips={failTips}
          retrying={retrying}
          retryError={retryError}
          onRetry={() => void retry(playedDifficulty)}
          onChangeDifficulty={() => {
            setRetryError("");
            setPicking(true);
          }}
        />
      ) : null}

      {result && picking ? (
        <DefenseDifficultyModal
          initial={result.unlockedNext ?? playedDifficulty}
          onClose={() => setPicking(false)}
          onRanking={() => router.push("/ranking")}
          onEnter={reenter}
        />
      ) : null}
    </main>
  );
}
