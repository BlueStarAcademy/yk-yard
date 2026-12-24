"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BUILDING_META, isWarehouseId, warehouseMaterial, type BuildingId, type JobId } from "@/src/lib/balance";
import { GEAR_GRADES } from "@/src/lib/gear";
import { BRAND_LINEUP, COMPANY } from "@/src/lib/company";
import { LOTS, REGION_META, type RegionId, type RegionStatus } from "@/src/lib/layout";
import { MATERIAL_META, canAfford, type CollectKind, type Cost } from "@/src/lib/materials";
import { clearPlayHistoryBlock } from "@/src/lib/play-history";
import type { CameraCue } from "@/src/game/yard/YardCamera";
import type { SelectTarget } from "@/src/game/yard/YardCanvas";
import Image from "next/image";
import { BrandLogo } from "./BrandLogo";
import { ProfileAvatar } from "./ProfileAvatar";
import { RankingBoard } from "./RankingBoard";
import { DefenseDifficultyModal } from "./DefenseDifficultyModal";
import { CostIcons, GameIcon, IconCount } from "./GameIcon";
import type { DefenseDifficulty } from "@/src/lib/defense";

const YardCanvas = dynamic(
  () => import("@/src/game/yard/YardCanvas").then((mod) => mod.YardCanvas),
  { ssr: false },
);

const GUIDE_KEY = "yk-base-guide-v1";
const GUIDE_STEPS = [
  {
    title: "재료 수거",
    body: "더미 위의 수거 표시를 누르면 흙·골재·철근을 모읍니다. 트럭은 원하는 재료를 채우면 골드를 벌어 옵니다.",
  },
  {
    title: "건설과 업그레이드",
    body: "빈 기초를 눌러 건물을 올리고, 건물 옆 ^ ^ 표시로 업그레이드합니다. 재료가 부족해도 표시는 남습니다.",
  },
  {
    title: "새 구역 개방",
    body: "조건이 되면 잠긴 땅이 강조됩니다. 새 구역 개방을 눌러 직접 열고, 빈 기초에 다음 건물을 올리세요.",
  },
  {
    title: "긴급현장 티켓",
    body: "하단 긴급현장에서 출동 티켓을 써서 기지를 지킵니다. 티켓은 시간이 지나면 다시 차고, 미접속해도 줄지 않습니다.",
  },
] as const;

function gearSlotProgress(item: { locked: boolean; maxed: boolean; copies: number; needCopies: number }) {
  if (item.maxed) return { label: "MAX", ratio: 1 };
  const need = Math.max(1, item.needCopies);
  const have = item.locked ? 0 : Math.max(0, item.copies);
  return {
    label: `${have}/${need}`,
    ratio: Math.min(1, have / need),
  };
}

type Preview = {
  now: { ratePerMin: number; cap: number; perfectPct: number; look: number };
  next: { ratePerMin: number; cap: number; perfectPct: number; look: number };
};

type MissionJump =
  | { kind: "building"; buildingId: BuildingId }
  | { kind: "machine"; brandId: string }
  | { kind: "job"; jobId: JobId }
  | { kind: "jobs" }
  | { kind: "shop" }
  | { kind: "salvage" }
  | { kind: "defense" };

type RegionRow = {
  id: RegionId;
  name: string;
  status: RegionStatus;
  unlocked: boolean;
  unlockable: boolean;
  cost: Cost;
  costLabel: string;
  affordable: boolean;
  opens: string[];
  foundation: BuildingId | null;
  hint: string;
};

type IdleBank = {
  bank: number;
  ratePerSec: number;
  pileCap: number;
  paused: boolean;
  lastAt: string;
  open?: boolean;
  stage?: number;
};

type YardState = {
  yard: {
    materials: number;
    dirt: number;
    gravel: number;
    steel: number;
    gold: number;
    diamonds: number;
    cap: number;
    caps: { dirt: number; gravel: number; steel: number };
    officeLevel: number;
    hangarLevel: number;
    workshopLevel: number;
    warehouseLevel: number;
    gravelWarehouseLevel: number;
    steelWarehouseLevel: number;
    goldPlantLevel: number;
    diamondPlantLevel: number;
    exchangeLevel: number;
    excavatorLevel: number;
    officeBuilt: boolean;
    hangarBuilt: boolean;
    workshopBuilt: boolean;
    warehouseBuilt: boolean;
    gravelWarehouseBuilt: boolean;
    steelWarehouseBuilt: boolean;
    goldPlantBuilt: boolean;
    diamondPlantBuilt: boolean;
    exchangeBuilt: boolean;
    unlockedRegions: string[];
    upgrades: {
      office: string | null;
      hangar: string | null;
      workshop: string | null;
      warehouse: string | null;
      gravelWarehouse: string | null;
      steelWarehouse: string | null;
      goldPlant: string | null;
      diamondPlant: string | null;
      exchange: string | null;
      excavator: string | null;
    };
  };
  idle: {
    bank: number;
    ratePerSec: number;
    pileCap: number;
    paused: boolean;
    lastIdleAt: string;
    ratePerMin: number;
    stage: number;
  };
  gravelIdle: IdleBank;
  steelIdle: IdleBank;
  goldIdle: IdleBank & { perDay: number };
  diamondIdle: IdleBank & { perDay: number };
  truck: {
    phase: "order" | "away" | "ready";
    trip: "" | "deliver" | "skip";
    want: Cost;
    rewardGold: number;
    rewardDiamonds: number;
    returnAt: string | null;
    waitMs: number;
  };
  salvage: {
    open: boolean;
    ready: boolean;
    waitMs: number;
    reward: Cost;
    lastAt: string | null;
  };
  buildings: Array<{
    id: BuildingId;
    built: boolean;
    constructing: boolean;
    level: number;
    maxLevel: number;
    atMax: boolean;
    cost: Cost;
    costLabel: string;
    affordable: boolean;
    reqs: Array<{
      buildingId: BuildingId;
      name: string;
      minLevel: number;
      current: number;
      met: boolean;
    }>;
    reqsMet: boolean;
    canUpgrade: boolean;
    durationMs: number;
    upgradingUntil: string | null;
    rushDiamonds: number;
    canRush: boolean;
    preview: Preview | null;
  }>;
  energy: {
    stamina: number;
    staminaMax: number;
    staminaNextMs: number;
    collectCost: number;
    jobCost: number;
    tickets: number;
    ticketMax: number;
    ticketNextMs: number;
  };
  machines: Array<{
    brandId: string;
    brandKo: string;
    brandEn: string;
    category: string;
    blurb: string;
    level: number;
    parts: Array<{
      id: string;
      level: number;
      max: boolean;
      cost: Cost;
      goldCost: number;
      costLabel: string;
      affordable: boolean;
      durationMs: number;
      upgrading: boolean;
      upgradingUntil: string | null;
      effects: Array<{ label: string; now: string; next: string }>;
    }>;
  }>;
  shop: Array<{
    boxId: "standard" | "premium";
    name: string;
    hint: string;
    image: string;
    held: number;
    goldCost: number;
    diamondCost: number;
    canBuyGold: boolean;
    canBuyDiamond: boolean;
    canOpen: boolean;
    rates: Array<{ grade: string; name: string; color: string; weight: number }>;
  }>;
  gear: Array<{
    gearId: string;
    grade: string;
    name: string;
    partName: string;
    gradeName: string;
    gradeColor: string;
    effect: string;
    description: string;
    effects: Array<{ key: string; label: string; value: string; delta: string | null }>;
    defenseEffect: string;
    image: string;
    level: number;
    copies: number;
    owned: number;
    locked: boolean;
    maxed: boolean;
    needCopies: number;
    needGold: number;
    canUpgrade: boolean;
  }>;
  gearCodex?: {
    collected: number;
    total: number;
  };
  lastPull?: {
    gearId: string;
    grade: string;
    name: string;
    gradeName: string;
    gradeColor: string;
    image: string;
    duplicate: boolean;
    copies: number;
    level: number;
  };
  exchange: {
    unlocked: boolean;
    built: boolean;
    feeRate: number;
    feePercent: number;
  };
  market: Array<{
    material: "dirt" | "gravel" | "steel";
    name: string;
    amount: number;
    baseGold: number;
    sellGold: number;
    buyGold: number;
    open: boolean;
    held: number;
    canSell: boolean;
    canBuy: boolean;
    lockHint: string;
  }>;
  excavator: {
    level: number;
    cost: Cost;
    costLabel: string;
    affordable: boolean;
    durationMs: number;
    upgradingUntil: string | null;
    preview: Preview;
  };
  job: {
    name: string;
    rivalName: string;
    rivalMs: number;
    bestMs: number | null;
    perfectWindow: number;
  };
  jobs: Array<{
    id: JobId;
    name: string;
    unlocked: boolean;
    materialLabel: string;
    rivalName: string;
    rivalMs: number;
    bestMs: number | null;
    perfectWindow: number;
    dispatch: {
      requiredBrandKo: string;
      requiredCategory: string;
      owned: boolean;
      rental: boolean;
      dispatchedBrandKo: string;
      label: string;
    };
    brandId: string;
    level: number;
    maxLevel: number;
    xp: number;
    xpNeed: number;
    cleared: boolean;
    nextRewardMin: Cost;
    nextRewardMax: Cost;
    rewardMul: number;
    nextRewardMul: number;
    lockLabel: string;
    hint: string;
    rewardMin: Cost;
    rewardMax: Cost;
  }>;
  unlockedBrands: Array<{ id: string; brandKo: string; brandEn: string; category: string; blurb: string }>;
  fleet: Array<{
    id: string;
    brandKo: string;
    brandEn: string;
    category: string;
    blurb: string;
    owned: boolean;
  }>;
  missions: Array<{
    id: string;
    title: string;
    summary: string;
    completed: boolean;
    ready: boolean;
    active: boolean;
    locked: boolean;
    requirements: Array<{
      label: string;
      met: boolean;
      jump: MissionJump;
    }>;
    nextJump: MissionJump | null;
    unlockBrand: { id: string; brandKo: string; brandEn: string; category: string } | null;
  }>;
  repeatGoals?: Array<{
    id: "collect" | "jobs" | "waves";
    title: string;
    summary: string;
    current: number;
    target: number;
    ready: boolean;
    rewardLabel: string;
    gold: number;
    boxes: number;
  }>;
  nextBuild: BuildingId | null;
  unlockableRegion: RegionId | null;
  camera: {
    minDistance: number;
    maxDistance: number;
    defaultDistance: number;
    pan: { minX: number; maxX: number; minZ: number; maxZ: number };
  };
  regions: RegionRow[];
};

function lookName(tier: number) {
  if (tier >= 3) return "프리미엄";
  if (tier >= 2) return "성장형";
  return "기본형";
}

function statusLabel(status: RegionStatus) {
  if (status === "open") return "개방";
  if (status === "unlockable") return "해금 가능";
  return "잠김";
}

function waitLabel(ms: number) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(sec / 3600);
  const min = Math.floor((sec % 3600) / 60);
  const rest = sec % 60;
  if (hours > 0) return min > 0 ? `${hours}시간 ${min}분` : `${hours}시간`;
  return min > 0 ? `${min}분 ${rest}초` : `${rest}초`;
}

function formatHudAmount(value: number) {
  const n = Math.max(0, Math.floor(value));
  if (n < 10000) return String(n);
  if (n < 100000000) {
    const man = n / 10000;
    const text = man >= 100 ? String(Math.floor(man)) : man.toFixed(1).replace(/\.0$/, "");
    return `${text}만`;
  }
  const eok = n / 100000000;
  const text = eok >= 100 ? String(Math.floor(eok)) : eok.toFixed(1).replace(/\.0$/, "");
  return `${text}억`;
}

function chargeRatio(nextMs: number, intervalMs: number) {
  if (intervalMs <= 0) return 1;
  return Math.min(1, Math.max(0, 1 - nextMs / intervalMs));
}

const PART_LABEL: Record<string, string> = {
  engine: "엔진",
  hydraulics: "유압",
  attachment: "작업장치",
  drive: "주행부",
};

function JobRewardRange({ min, max }: { min: Cost; max: Cost }) {
  const rows = (
    [
      ["dirt", min.dirt, max.dirt],
      ["gravel", min.gravel, max.gravel],
      ["steel", min.steel, max.steel],
    ] as const
  ).filter(([, low, high]) => low > 0 || high > 0);
  return (
    <span className="yk-job-rewards">
      {rows.map(([id, low, high]) => (
        <span key={id}>
          <GameIcon id={id} size={16} />
          <b>{low === high ? low : `${low}~${high}`}</b>
        </span>
      ))}
    </span>
  );
}

function liveCount(bank: number, lastAt: string, rate: number, cap: number, paused: boolean, now: number) {
  if (paused || rate <= 0) return Math.min(cap, Math.max(0, bank));
  const extra = Math.floor(((now - Date.parse(lastAt)) / 1000) * rate);
  return Math.min(cap, bank + Math.max(0, extra));
}

export function YardClient({
  nickname,
  profileImage,
}: {
  nickname: string;
  profileImage?: string | null;
}) {
  const router = useRouter();
  const [state, setState] = useState<YardState | null>(null);
  const [selected, setSelected] = useState<SelectTarget | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(Date.now());
  const [celebrate, setCelebrate] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [fleetOpen, setFleetOpen] = useState(false);
  const [fleetFocusId, setFleetFocusId] = useState<string | null>(null);
  const [selectedGearKey, setSelectedGearKey] = useState<string | null>(null);
  const [lastPull, setLastPull] = useState<YardState["lastPull"] | null>(null);
  const [pullReveal, setPullReveal] = useState<YardState["lastPull"] | null>(null);
  const [marketOpen, setMarketOpen] = useState(false);
  const [buyBoxId, setBuyBoxId] = useState<"standard" | "premium" | null>(null);
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [jobsOpen, setJobsOpen] = useState(false);
  const [rankingOpen, setRankingOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [missionHistoryOpen, setMissionHistoryOpen] = useState(false);
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [guideStep, setGuideStep] = useState<number | null>(null);
  const [cameraCue, setCameraCue] = useState<CameraCue | null>(null);
  const [revealRegion, setRevealRegion] = useState<string | null>(null);
  const [emphasizeRegion, setEmphasizeRegion] = useState<string | null>(null);
  const [highlightLot, setHighlightLot] = useState<BuildingId | null>(null);
  const cueToken = useRef(0);
  const prevRef = useRef<YardState | null>(null);
  const timers = useRef<number[]>([]);
  const collectingRef = useRef(false);
  const truckBusyRef = useRef(false);
  const peekPlayed = useRef<string | null>(null);

  const clearTimers = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }, []);

  const showToast = useCallback((text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(""), 2600);
  }, []);

  const bumpCue = useCallback((lookAt: [number, number], distanceFactor: number, freePan = true) => {
    cueToken.current += 1;
    setCameraCue({
      token: cueToken.current,
      lookAt,
      distanceFactor,
      freePan,
    });
  }, []);

  const releaseCue = useCallback((delay: number) => {
    timers.current.push(
      window.setTimeout(() => {
        setCameraCue(null);
      }, delay),
    );
  }, []);

  const playPeekSequence = useCallback(
    (regionId: RegionId) => {
      clearTimers();
      const center = REGION_META[regionId].center;
      setEmphasizeRegion(regionId);
      bumpCue([0.2, 1.6], 1, true);
      showToast(`${REGION_META[regionId].name}을 열 수 있습니다. 잠긴 땅을 확인하세요.`);

      timers.current.push(
        window.setTimeout(() => {
          bumpCue(center, 0.78, true);
        }, 900),
      );

      releaseCue(2800);
    },
    [bumpCue, clearTimers, releaseCue, showToast],
  );

  const focusRegionView = useCallback(
    (region: RegionRow) => {
      clearTimers();
      const center = REGION_META[region.id].center;
      setEmphasizeRegion(region.unlockable || region.status === "locked" ? region.id : null);
      bumpCue(center, region.unlocked ? 0.46 : 0.82, true);
      if (region.unlockable) {
        setSheetOpen(true);
      } else if (region.status === "locked") {
        showToast(region.hint);
      } else if (region.foundation) {
        const built = region.foundation
          ? Boolean(state?.buildings.find((item) => item.id === region.foundation)?.built)
          : true;
        if (!built) {
          timers.current.push(
            window.setTimeout(() => {
              const lot = LOTS[region.foundation!];
              bumpCue([lot.x, lot.z], 0.38, true);
              setHighlightLot(region.foundation);
              setSelected(region.foundation);
            }, 700),
          );
        }
      }
      releaseCue(region.foundation && !region.unlockable ? 1800 : 1400);
    },
    [bumpCue, clearTimers, releaseCue, showToast, state],
  );

  const playUnlockSequence = useCallback(
    (regionId: RegionId, foundation: BuildingId | null) => {
      clearTimers();
      const center = REGION_META[regionId].center;
      setEmphasizeRegion(regionId);
      bumpCue([0.2, 1.6], 1, true);
      setRevealRegion(regionId);
      showToast(`${REGION_META[regionId].name} 개방!`);

      timers.current.push(
        window.setTimeout(() => {
          bumpCue(center, 0.72, true);
        }, 800),
      );

      timers.current.push(
        window.setTimeout(() => {
          if (foundation) {
            const lot = LOTS[foundation];
            bumpCue([lot.x, lot.z], 0.38, true);
            setHighlightLot(foundation);
            setSelected(foundation);
          } else {
            bumpCue(center, 0.45, true);
          }
          setRevealRegion(null);
          setEmphasizeRegion(null);
        }, 1900),
      );

      timers.current.push(
        window.setTimeout(() => {
          setCameraCue(null);
          setCelebrate(false);
        }, 3600),
      );
    },
    [bumpCue, clearTimers, showToast],
  );

  const applyState = useCallback(
    (next: YardState, opts?: { skipUnlockToast?: boolean }) => {
      const prev = prevRef.current;
      if (prev) {
        for (const b of next.buildings) {
          const old = prev.buildings.find((item) => item.id === b.id);
          if (old && !old.built && b.built) {
            setCelebrate(true);
            window.setTimeout(() => setCelebrate(false), 900);
            showToast(`${BUILDING_META[b.id].name} 준공! 기지가 한 뼘 넓어졌습니다.`);
          } else if (old && b.built && b.level > old.level) {
            setCelebrate(true);
            window.setTimeout(() => setCelebrate(false), 900);
            showToast(`${BUILDING_META[b.id].name} 레벨 ${b.level}! 생산과 외형이 올라갔습니다.`);
          }
        }
        if (next.yard.excavatorLevel > prev.yard.excavatorLevel) {
          setCelebrate(true);
          showToast(`얀마 굴착기 레벨 ${next.yard.excavatorLevel}! 타이밍 창이 넓어졌습니다.`);
          window.setTimeout(() => setCelebrate(false), 900);
        }
        if (!opts?.skipUnlockToast) {
          const ready = next.unlockableRegion;
          const becameUnlockable =
            ready &&
            ready !== prev.unlockableRegion &&
            !prev.yard.unlockedRegions.includes(ready);
          if (becameUnlockable && ready) {
            peekPlayed.current = ready;
            playPeekSequence(ready);
          }
        }
      } else if (next.unlockableRegion && peekPlayed.current !== next.unlockableRegion) {
        peekPlayed.current = next.unlockableRegion;
        playPeekSequence(next.unlockableRegion);
      }
      prevRef.current = next;
      setState(next);
    },
    [playPeekSequence, showToast],
  );

  const load = useCallback(async () => {
    const res = await fetch("/api/yard");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const raw = await res.text();
    let data: (YardState & { error?: string }) | null = null;
    if (raw) {
      try {
        data = JSON.parse(raw) as YardState & { error?: string };
      } catch {
        setError("기지 응답을 해석하지 못했습니다.");
        return;
      }
    }
    if (!res.ok || !data) {
      setError(data?.error ?? "기지 상태를 불러오지 못했습니다.");
      return;
    }
    applyState(data);
  }, [applyState, router]);

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(GUIDE_KEY)) setGuideStep(0);
    } catch {
      setGuideStep(0);
    }
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  function finishGuide() {
    try {
      window.localStorage.setItem(GUIDE_KEY, "done");
    } catch {
      /* ignore */
    }
    setGuideStep(null);
  }

  useEffect(() => {
    const boot = window.setTimeout(() => {
      void load();
    }, 0);
    const clock = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    const timer = window.setInterval(() => {
      void load();
    }, 2000);
    return () => {
      window.clearTimeout(boot);
      window.clearInterval(clock);
      window.clearInterval(timer);
      clearTimers();
    };
  }, [load, clearTimers]);

  const liveDirt = useMemo(() => {
    if (!state) return 0;
    return liveCount(
      state.idle.bank,
      state.idle.lastIdleAt,
      state.idle.ratePerSec,
      state.idle.pileCap,
      state.idle.paused,
      now,
    );
  }, [now, state]);

  const liveGravel = useMemo(() => {
    if (!state) return 0;
    return liveCount(
      state.gravelIdle.bank,
      state.gravelIdle.lastAt,
      state.gravelIdle.ratePerSec,
      state.gravelIdle.pileCap,
      state.gravelIdle.paused,
      now,
    );
  }, [now, state]);

  const liveSteel = useMemo(() => {
    if (!state) return 0;
    return liveCount(
      state.steelIdle.bank,
      state.steelIdle.lastAt,
      state.steelIdle.ratePerSec,
      state.steelIdle.pileCap,
      state.steelIdle.paused,
      now,
    );
  }, [now, state]);

  const liveGold = useMemo(() => {
    if (!state) return 0;
    return liveCount(
      state.goldIdle.bank,
      state.goldIdle.lastAt,
      state.goldIdle.ratePerSec,
      state.goldIdle.pileCap,
      state.goldIdle.paused,
      now,
    );
  }, [now, state]);

  const liveDiamond = useMemo(() => {
    if (!state) return 0;
    return liveCount(
      state.diamondIdle.bank,
      state.diamondIdle.lastAt,
      state.diamondIdle.ratePerSec,
      state.diamondIdle.pileCap,
      state.diamondIdle.paused,
      now,
    );
  }, [now, state]);

  const salvageAmount = state
    ? state.salvage.reward.dirt + state.salvage.reward.gravel + state.salvage.reward.steel
    : 0;
  const harvestKey = state
    ? [
        liveDirt,
        state.idle.pileCap,
        liveGravel,
        state.gravelIdle.pileCap,
        liveSteel,
        state.steelIdle.pileCap,
        salvageAmount,
        liveGold,
        state.goldIdle.pileCap,
        liveDiamond,
        state.diamondIdle.pileCap,
      ].join("|")
    : "";
  const canvasHarvest = useMemo(() => {
    if (!harvestKey) return undefined;
    const [dirt, dirtCap, gravel, gravelCap, steel, steelCap, salvage, gold, goldCap, diamond, diamondCap] =
      harvestKey.split("|").map(Number);
    return {
      dirt: { amount: dirt, cap: dirtCap },
      gravel: { amount: gravel, cap: gravelCap },
      steel: { amount: steel, cap: steelCap },
      salvage: { amount: salvage, cap: Math.max(1, salvage) },
      gold: { amount: gold, cap: goldCap },
      diamond: { amount: diamond, cap: diamondCap },
    };
  }, [harvestKey]);

  const selectedBuilding = useMemo(
    () =>
      selected &&
      selected !== "excavator" &&
      selected !== "collector" &&
      selected !== "truck" &&
      selected !== "gravel" &&
      selected !== "steel" &&
      selected !== "salvage"
        ? state?.buildings.find((item) => item.id === selected) ?? null
        : null,
    [selected, state],
  );

  const unlockTarget = useMemo(() => {
    if (!state?.unlockableRegion) return null;
    return state.regions.find((r) => r.id === state.unlockableRegion) ?? null;
  }, [state]);

  const selectedMachine = useMemo(() => {
    if (!state || !selectedMachineId) return null;
    return state.machines.find((machine) => machine.brandId === selectedMachineId) ?? null;
  }, [selectedMachineId, state]);

  const fleetFocus = useMemo(() => {
    if (!state) return null;
    return (
      state.machines.find((machine) => machine.brandId === fleetFocusId) ??
      state.machines[0] ??
      null
    );
  }, [fleetFocusId, state]);

  const activeMission = useMemo(() => {
    if (!state?.missions?.length) return null;
    return state.missions.find((mission) => mission.active) ?? null;
  }, [state]);

  const readyRepeat = useMemo(() => {
    return (state?.repeatGoals ?? []).find((goal) => goal.ready) ?? state?.repeatGoals?.[0] ?? null;
  }, [state]);

  const claimableMissionCount = useMemo(() => {
    if (!state) return 0;
    const missionReady = (state.missions ?? []).filter((mission) => mission.ready && !mission.completed).length;
    const repeatReady = (state.repeatGoals ?? []).filter((goal) => goal.ready).length;
    return missionReady + repeatReady;
  }, [state]);

  const activeWorks = useMemo(() => {
    if (!state) return [];
    const items: Array<{
      key: string;
      title: string;
      detail: string;
      until: string;
      durationMs: number;
      buildingId?: BuildingId;
      machineId?: string;
      excavator?: boolean;
    }> = [];
    for (const building of state.buildings) {
      if (!building.upgradingUntil) continue;
      items.push({
        key: `building-${building.id}`,
        title: BUILDING_META[building.id].name,
        detail: building.constructing ? "건설 중" : "업그레이드 중",
        until: building.upgradingUntil,
        durationMs: building.durationMs,
        buildingId: building.id,
      });
    }
    const machineWorks: typeof items = [];
    if (state.yard.upgrades.excavator) {
      machineWorks.push({
        key: "excavator",
        title: "얀마 굴착기",
        detail: "업그레이드 중",
        until: state.yard.upgrades.excavator,
        durationMs: state.excavator.durationMs,
        excavator: true,
      });
    }
    for (const machine of state.machines) {
      for (const part of machine.parts) {
        if (!part.upgradingUntil) continue;
        machineWorks.push({
          key: `${machine.brandId}-${part.id}`,
          title: `${machine.brandKo} ${PART_LABEL[part.id] ?? part.id}`,
          detail: "강화 중",
          until: part.upgradingUntil,
          durationMs: part.durationMs,
          machineId: machine.brandId,
        });
      }
    }
    return [...items, ...machineWorks];
  }, [state]);

  const workBusy = Boolean(state?.buildings.some((building) => building.upgradingUntil));
  const equipmentBusy = Boolean(
    state?.yard.upgrades.excavator ||
      state?.machines.some((machine) => machine.parts.some((part) => part.upgradingUntil)),
  );

  function closeSheets() {
    setMissionsOpen(false);
    setJobsOpen(false);
    setShopOpen(false);
    setFleetOpen(false);
    setMarketOpen(false);
    setBuyBoxId(null);
    setExchangeOpen(false);
    setRankingOpen(false);
    setEmergencyOpen(false);
    setMenuOpen(false);
    setSelected(null);
    setSelectedMachineId(null);
  }

  function openEmergency() {
    if (!state) return;
    if (state.energy.tickets <= 0) {
      showToast("출동 티켓이 부족합니다");
      return;
    }
    closeSheets();
    setSheetOpen(false);
    setEmergencyOpen(true);
  }

  function enterEmergency(difficulty: DefenseDifficulty) {
    setEmergencyOpen(false);
    router.push(`/defense?difficulty=${difficulty}`);
  }

  function openRanking() {
    closeSheets();
    setSheetOpen(false);
    setRankingOpen(true);
  }

  function goMissionJump(jump: MissionJump | null | undefined) {
    if (!jump || !state) {
      setMissionsOpen(true);
      return;
    }
    closeSheets();
    if (jump.kind === "building") {
      const built = Boolean(state.buildings.find((item) => item.id === jump.buildingId)?.built);
      if (!built && state.nextBuild === jump.buildingId) {
        setHighlightLot(jump.buildingId);
      }
      setSelected(jump.buildingId);
      return;
    }
    if (jump.kind === "machine") {
      if (jump.brandId === "yanmar") {
        setSelected("excavator");
        return;
      }
      const owned = state.machines.some((machine) => machine.brandId === jump.brandId);
      if (!owned) {
        showToast("아직 보유하지 않은 중장비입니다");
        setMissionsOpen(true);
        return;
      }
      setSelectedMachineId(jump.brandId);
      return;
    }
    if (jump.kind === "job" || jump.kind === "jobs") {
      setJobsOpen(true);
      return;
    }
    if (jump.kind === "shop") {
      setShopOpen(true);
      return;
    }
    if (jump.kind === "salvage") {
      if (!state.salvage.open) {
        showToast("외곽 부지를 먼저 여세요");
        if (state.unlockableRegion === "outer") setSheetOpen(true);
        return;
      }
      void collect("salvage");
      return;
    }
    if (jump.kind === "defense") {
      openEmergency();
    }
  }

  async function post(url: string, body?: unknown) {
    setError("");
    const res = await fetch(url, {
      method: "POST",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const raw = await res.text();
    let data: (YardState & {
      error?: string;
      collected?: number;
      label?: string;
      state?: YardState;
    }) | null = null;
    if (raw) {
      try {
        data = JSON.parse(raw) as YardState & {
          error?: string;
          collected?: number;
          label?: string;
          state?: YardState;
        };
      } catch {
        setError("서버 응답을 해석하지 못했습니다.");
        return null;
      }
    }
    if (!res.ok || !data) {
      setError(data?.error ?? "요청 실패");
      return null;
    }
    return data;
  }

  async function upgrade() {
    if (!selectedBuilding) return;
    const data = await post("/api/yard/upgrade", { buildingId: selectedBuilding.id });
    if (data) applyState(data);
  }

  async function build() {
    if (!selectedBuilding) return;
    const data = await post("/api/yard/build", { buildingId: selectedBuilding.id });
    if (data) applyState(data);
  }

  async function upgradePart(brandId: string, part: string) {
    const data = await post("/api/yard/part", { brandId, part });
    if (data) applyState(data as YardState);
  }

  async function buyGearBox(boxId: string, payWith: "gold" | "diamond") {
    const data = await post("/api/yard/shop", { action: "buy", boxId, payWith });
    if (data) {
      applyState(data as YardState);
      setBuyBoxId(null);
      showToast(payWith === "diamond" ? "다이아로 부품상자를 샀습니다" : "골드로 부품상자를 샀습니다");
    }
  }

  async function rushBuild() {
    if (!selectedBuilding?.upgradingUntil) return;
    const data = await post("/api/yard/rush", { buildingId: selectedBuilding.id });
    if (data) {
      applyState(data as YardState);
      showToast("다이아로 건설을 바로 마쳤습니다");
    }
  }

  async function openGearBox(boxId: string) {
    const data = await post("/api/yard/shop", { action: "open", boxId });
    if (data) {
      applyState(data as YardState);
      const pull = (data as YardState).lastPull;
      setLastPull(pull ?? null);
      if (pull) {
        setSelectedGearKey(`${pull.gearId}:${pull.grade}`);
        setPullReveal(pull);
      }
    }
  }

  async function upgradeGear(gearId: string, grade: string) {
    const data = await post("/api/yard/gear", { gearId, grade });
    if (data) {
      applyState(data as YardState);
      showToast("부품을 강화했습니다");
    }
  }

  async function tradeMarket(side: "sell" | "buy", material: string, name: string, amount: number, gold: number) {
    const data = await post("/api/yard/trade", { side, material });
    if (data) {
      applyState(data as YardState);
      showToast(side === "sell" ? `${name} ${amount}개를 팔아 골드 ${gold}` : `${name} ${amount}개를 골드 ${gold}에 샀습니다`);
    }
  }

  async function claimRepeat(goalId: string) {
    const data = await post("/api/missions/repeat", { goalId });
    if (!data) return;
    applyState(data as YardState);
    setCelebrate(true);
    window.setTimeout(() => setCelebrate(false), 900);
    showToast("반복 목표 보상을 받았습니다");
  }

  async function claimMission(missionId: string) {
    const data = await post("/api/missions/claim", { missionId });
    if (!data) return;
    applyState(data as YardState);
    const mission = (data as YardState).missions?.find((item) => item.id === missionId);
    const unlock = mission?.unlockBrand;
    setCelebrate(true);
    window.setTimeout(() => setCelebrate(false), 900);
    showToast(
      unlock
        ? `미션 완료 · ${unlock.brandKo} ${unlock.category} 해제!`
        : "미션 완료 · YK건기 라인업을 완성했습니다",
    );
    if (unlock) setSelectedMachineId(unlock.id);
  }

  async function collect(kind: CollectKind) {
    if (collectingRef.current) return;
    if (state && state.energy.stamina < state.energy.collectCost) {
      showToast("행동력이 부족합니다.");
      return;
    }
    collectingRef.current = true;
    try {
      const data = await post("/api/yard/collect", { kind });
      if (!data) return;
      if (data.state) applyState(data.state);
      if ((data.collected ?? 0) > 0) showToast(`${data.label ?? "재료"} 수거`);
      else showToast(data.label ?? "아직 쌓인 재료가 적습니다.");
    } finally {
      collectingRef.current = false;
    }
  }

  async function actTruck(action: "fill" | "refresh" | "claim") {
    if (truckBusyRef.current) return;
    truckBusyRef.current = true;
    try {
      const data = await post("/api/yard/truck", { action });
      if (!data) return;
      applyState(data);
      if (action === "fill") showToast("트럭이 재료를 싣고 떠났습니다");
      if (action === "refresh") showToast("트럭이 새 주문을 받으러 떠났습니다");
      if (action === "claim") {
        const gold = data.yard.gold - (state?.yard.gold ?? 0);
        const diamonds = data.yard.diamonds - (state?.yard.diamonds ?? 0);
        showToast(
          diamonds > 0 ? `골드 ${gold} · 다이아 ${diamonds} 수령` : `골드 ${gold} 수령`,
        );
      }
    } finally {
      truckBusyRef.current = false;
    }
  }

  async function confirmUnlock() {
    if (!unlockTarget || unlocking) return;
    setUnlocking(true);
    setError("");
    const regionId = unlockTarget.id;
    const foundation = unlockTarget.foundation;
    bumpCue(REGION_META[regionId].center, 0.95, true);
    const data = await post("/api/yard/unlock-region", { regionId });
    setUnlocking(false);
    if (!data) return;
    setSheetOpen(false);
    setCelebrate(true);
    applyState(data, { skipUnlockToast: true });
    playUnlockSequence(regionId, foundation);
  }

  const onSelectRef = useRef<(id: SelectTarget) => void>(() => {});
  const onHarvestRef = useRef<(kind: CollectKind) => void>(() => {});
  const stableSelect = useCallback((id: SelectTarget) => onSelectRef.current(id), []);
  const stableHarvest = useCallback((kind: CollectKind) => onHarvestRef.current(kind), []);
  const ownedBrandKey = (state?.fleet ?? [])
    .filter((brand) => brand.owned)
    .map((brand) => brand.id)
    .join(",");
  const ownedBrandIds = useMemo(
    () => (ownedBrandKey ? ownedBrandKey.split(",") : ["yanmar"]),
    [ownedBrandKey],
  );
  const unlockableKey = (state?.regions ?? [])
    .filter((region) => region.unlockable)
    .map((region) => region.id)
    .join(",");
  const canvasUnlockable = useMemo(
    () => (unlockableKey ? unlockableKey.split(",") : []),
    [unlockableKey],
  );
  const upgradeReadyKey = (state?.buildings ?? [])
    .map(
      (building) =>
        `${building.id}:${building.built && building.canUpgrade && !building.upgradingUntil ? 1 : 0}`,
    )
    .join("|");
  const canvasUpgradeReady = useMemo(() => {
    const ready: Partial<Record<BuildingId, boolean>> = {};
    for (const part of upgradeReadyKey.split("|")) {
      if (!part) continue;
      const [id, flag] = part.split(":");
      ready[id as BuildingId] = flag === "1";
    }
    return ready;
  }, [upgradeReadyKey]);
  const yardViewKey = state
    ? [
        state.yard.officeLevel,
        state.yard.hangarLevel,
        state.yard.workshopLevel,
        state.yard.warehouseLevel,
        state.yard.gravelWarehouseLevel,
        state.yard.steelWarehouseLevel,
        state.yard.goldPlantLevel,
        state.yard.diamondPlantLevel,
        state.yard.exchangeLevel,
        state.yard.excavatorLevel,
        state.yard.officeBuilt ? 1 : 0,
        state.yard.hangarBuilt ? 1 : 0,
        state.yard.workshopBuilt ? 1 : 0,
        state.yard.warehouseBuilt ? 1 : 0,
        state.yard.gravelWarehouseBuilt ? 1 : 0,
        state.yard.steelWarehouseBuilt ? 1 : 0,
        state.yard.goldPlantBuilt ? 1 : 0,
        state.yard.diamondPlantBuilt ? 1 : 0,
        state.yard.exchangeBuilt ? 1 : 0,
        state.yard.unlockedRegions.join(","),
        state.yard.upgrades.office ?? "",
        state.yard.upgrades.hangar ?? "",
        state.yard.upgrades.workshop ?? "",
        state.yard.upgrades.warehouse ?? "",
        state.yard.upgrades.gravelWarehouse ?? "",
        state.yard.upgrades.steelWarehouse ?? "",
        state.yard.upgrades.goldPlant ?? "",
        state.yard.upgrades.diamondPlant ?? "",
        state.yard.upgrades.exchange ?? "",
        state.yard.upgrades.excavator ?? "",
      ].join("|")
    : "";
  const canvasYard = useMemo(() => state?.yard ?? null, [yardViewKey]);
  const cameraKey = state
    ? [
        state.camera.minDistance,
        state.camera.maxDistance,
        state.camera.defaultDistance,
        state.camera.pan.minX,
        state.camera.pan.maxX,
        state.camera.pan.minZ,
        state.camera.pan.maxZ,
      ].join("|")
    : "";
  const canvasCamera = useMemo(() => state?.camera ?? null, [cameraKey]);

  function onSelect(id: SelectTarget) {
    if (id === "collector") {
      void collect("dirt");
      return;
    }
    if (id === "truck") {
      setExchangeOpen(false);
      setSelected("truck");
      return;
    }
    if (id === "gravel") {
      void collect("gravel");
      return;
    }
    if (id === "steel") {
      void collect("steel");
      return;
    }
    if (id === "salvage") {
      void collect("salvage");
      return;
    }
    if (id.startsWith("brand:")) {
      const brandId = id.slice("brand:".length);
      if (BRAND_LINEUP.some((brand) => brand.id === brandId)) {
        setSelected(null);
        setSelectedMachineId(brandId);
      }
      return;
    }
    if (id === "exchange") {
      const exchange = state?.buildings.find((item) => item.id === "exchange");
      if (exchange?.built && !exchange.upgradingUntil) {
        closeSheets();
        setExchangeOpen(true);
        return;
      }
    }
    setExchangeOpen(false);
    setSelected(id);
  }
  onSelectRef.current = onSelect;
  onHarvestRef.current = (kind) => void collect(kind);

  if (!state) {
    return (
      <main className="yk-shell grid min-h-dvh place-items-center px-4 text-center font-black">
        {error || "기지 준비 중..."}
      </main>
    );
  }

  const nextMeta = state.nextBuild ? BUILDING_META[state.nextBuild] : null;
  const preview =
    selected === "excavator" ? state.excavator.preview : selectedBuilding?.preview ?? null;
  const unlockableIds = state.regions.filter((r) => r.unlockable).map((r) => r.id);
  const stock = { dirt: state.yard.dirt, gravel: state.yard.gravel, steel: state.yard.steel };
  const openJobs = state.jobs.filter((job) => job.unlocked);
  const salvageWait = Math.max(
    0,
    Math.ceil(
      (state.salvage.lastAt
        ? 28000 - (now - Date.parse(state.salvage.lastAt))
        : state.salvage.waitMs) / 1000,
    ),
  );

  return (
    <main className="yk-yard-shell relative mx-auto h-dvh w-full max-w-md overflow-hidden bg-[#8ed0f0]">
      <div className="yk-yard-canvas absolute inset-0">
        <YardCanvas
          yard={canvasYard ?? state.yard}
          idleFill={liveDirt / Math.max(1, state.idle.pileCap)}
          truckFill={state.truck.phase === "ready" ? 1 : 0}
          truckAway={state.truck.phase === "away"}
          truckCue={
            state.truck.phase === "away"
              ? waitLabel(
                  Math.max(
                    0,
                    state.truck.returnAt ? Date.parse(state.truck.returnAt) - now : state.truck.waitMs,
                  ),
                )
              : state.truck.phase === "ready"
                ? state.truck.rewardDiamonds > 0
                  ? `골드 ${state.truck.rewardGold} · 다이아 ${state.truck.rewardDiamonds}`
                  : `골드 ${state.truck.rewardGold}`
                : "주문"
          }
          gravelFill={liveGravel / Math.max(1, state.gravelIdle.pileCap)}
          steelFill={liveSteel / Math.max(1, state.steelIdle.pileCap)}
          salvageReady={state.salvage.ready || salvageWait <= 0}
          ownedBrandIds={ownedBrandIds}
          harvest={canvasHarvest}
          onHarvest={stableHarvest}
          upgradeReady={canvasUpgradeReady}
          nextBuild={state.nextBuild}
          cameraLimits={canvasCamera ?? state.camera}
          cameraCue={cameraCue}
          unlockableRegions={canvasUnlockable}
          revealRegion={revealRegion}
          emphasizeRegion={emphasizeRegion}
          highlightLot={highlightLot}
          worldUiHidden={Boolean(
            selected ||
              selectedMachineId ||
              shopOpen ||
              fleetOpen ||
              marketOpen ||
              exchangeOpen ||
              missionsOpen ||
              jobsOpen ||
              rankingOpen ||
              emergencyOpen ||
              menuOpen ||
              sheetOpen ||
              guideStep != null,
          )}
          onSelect={stableSelect}
        />
      </div>

      <div className="yk-top-hud pointer-events-none absolute inset-x-0 top-0">
        <header className="yk-play-header pointer-events-auto">
          <div className="yk-play-account">
            <div className="yk-play-profile">
              <ProfileAvatar nickname={nickname} image={profileImage} />
              <div className="yk-play-identity">
                <strong>{nickname}</strong>
                <span>소장</span>
              </div>
            </div>
            <div className="yk-play-currency" aria-label="재화">
              <span className="yk-res-slot is-gold">
                <IconCount
                  id="gold"
                  value={formatHudAmount(state.yard.gold ?? 0)}
                  size={18}
                  label={`골드 ${state.yard.gold ?? 0}`}
                />
              </span>
              <span className="yk-res-slot is-diamond">
                <IconCount
                  id="diamond"
                  value={formatHudAmount(state.yard.diamonds ?? 0)}
                  size={18}
                  label={`다이아 ${state.yard.diamonds ?? 0}`}
                />
              </span>
            </div>
          </div>
          <button
            type="button"
            className={`yk-play-menu-btn${menuOpen ? " is-open" : ""}`}
            aria-label={menuOpen ? "메뉴 닫기" : "메뉴"}
            aria-expanded={menuOpen}
            aria-controls="yk-play-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
        </header>

        {menuOpen ? (
          <>
            <button
              type="button"
              className="yk-play-menu-scrim pointer-events-auto"
              aria-label="메뉴 닫기"
              onClick={() => setMenuOpen(false)}
            />
            <nav id="yk-play-menu" className="yk-play-menu pointer-events-auto" aria-label="기지 메뉴">
              <div className="yk-play-menu-brand">
                <BrandLogo variant="white" className="h-6 w-auto" />
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openRanking();
                }}
              >
                긴급현장 랭킹
              </button>
              <a href={COMPANY.homepage} target="_blank" rel="noreferrer">
                YK건기 홈페이지
              </a>
              <p className="yk-play-menu-note">
                <GameIcon id="diamond" size={14} /> 다이아는 긴급현장 · 생산소 · 상자 · 즉시 완료
              </p>
              <button
                type="button"
                className="is-logout"
                onClick={() => void signOut({ callbackUrl: "/login" })}
              >
                로그아웃
              </button>
            </nav>
          </>
        ) : null}

        <div className="yk-resource-hud pointer-events-auto" aria-label="보유 자원">
          <div className="yk-res-group is-play" aria-label="재료와 행동력">
            <span className="yk-res-slot">
                <IconCount
                  id="dirt"
                  value={formatHudAmount(state.yard.dirt)}
                  cap={formatHudAmount(state.yard.caps.dirt)}
                  size={20}
                  label={`흙 ${state.yard.dirt}/${state.yard.caps.dirt}`}
                />
            </span>
            <span className="yk-res-slot">
                <IconCount
                  id="gravel"
                  value={formatHudAmount(state.yard.gravel)}
                  cap={formatHudAmount(state.yard.caps.gravel)}
                  size={20}
                  label={`골재 ${state.yard.gravel}/${state.yard.caps.gravel}`}
                />
            </span>
            <span className="yk-res-slot">
                <IconCount
                  id="steel"
                  value={formatHudAmount(state.yard.steel)}
                  cap={formatHudAmount(state.yard.caps.steel)}
                  size={20}
                  label={`철근 ${state.yard.steel}/${state.yard.caps.steel}`}
                />
            </span>
            <span className="yk-res-slot is-stamina">
                <IconCount
                  id="stamina"
                  value={state.energy.stamina}
                  cap={state.energy.staminaMax}
                  size={20}
                  label={
                    state.energy.stamina < state.energy.staminaMax
                      ? `행동력 ${state.energy.stamina}/${state.energy.staminaMax} · ${waitLabel(state.energy.staminaNextMs)}`
                      : `행동력 ${state.energy.stamina}/${state.energy.staminaMax}`
                  }
                />
                <span className="yk-charge" aria-hidden>
                  <i
                    style={{
                      width: `${Math.round(
                        (state.energy.stamina >= state.energy.staminaMax
                          ? 1
                          : chargeRatio(state.energy.staminaNextMs, 3 * 60 * 1000)) * 100,
                      )}%`,
                    }}
                  />
                </span>
            </span>
            <span className="yk-res-slot is-ticket">
                <IconCount
                  id="ticket"
                  value={state.energy.tickets}
                  cap={state.energy.ticketMax}
                  size={20}
                  label={
                    state.energy.tickets < state.energy.ticketMax
                      ? `출동 티켓 ${state.energy.tickets}/${state.energy.ticketMax} · ${waitLabel(state.energy.ticketNextMs)}`
                      : `출동 티켓 ${state.energy.tickets}/${state.energy.ticketMax}`
                  }
                />
                <span className="yk-charge" aria-hidden>
                  <i
                    style={{
                      width: `${Math.round(
                        (state.energy.tickets >= state.energy.ticketMax
                          ? 1
                          : chargeRatio(state.energy.ticketNextMs, 15 * 60 * 1000)) * 100,
                      )}%`,
                    }}
                  />
                </span>
            </span>
          </div>
        </div>

        <div className="yk-yard-status">
          <div className="yk-work-rail" aria-label="작업 중">
            <div className={`yk-work-panel${activeWorks.length ? " is-busy" : ""}`}>
              <span className="yk-work-chip-kicker">작업 중</span>
              {activeWorks.length ? (
                activeWorks.map((work) => {
                  const remain = Math.max(0, Date.parse(work.until) - now);
                  const progress = work.durationMs > 0 ? Math.min(1, Math.max(0, 1 - remain / work.durationMs)) : 0;
                  return (
                    <button
                      key={work.key}
                      type="button"
                      className={`yk-work-row${work.machineId || work.excavator ? " is-machine" : ""}`}
                      onClick={() => {
                        closeSheets();
                        if (work.excavator) setSelected("excavator");
                        else if (work.buildingId) setSelected(work.buildingId);
                        else if (work.machineId) setSelectedMachineId(work.machineId);
                      }}
                    >
                      <span className="yk-work-row-detail">{work.detail}</span>
                      <span className="yk-work-row-line">
                        <strong>{work.title}</strong>
                        <span>{waitLabel(remain)}</span>
                      </span>
                      <span className="yk-work-progress" aria-hidden>
                        <i style={{ width: `${Math.round(progress * 100)}%` }} />
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="yk-work-row is-idle">
                  <strong>작업없음</strong>
                  <span className="yk-work-progress" aria-hidden>
                    <i style={{ width: "0%" }} />
                  </span>
                </div>
              )}
            </div>
          </div>
          <div className="yk-mission-rail">
            {activeMission ? (
              <button
                type="button"
                className={`yk-mission-card-hud${activeMission.ready ? " is-ready" : ""}`}
                aria-label={
                  activeMission.ready
                    ? `${activeMission.title} 수령`
                    : `${activeMission.title} 진행 중`
                }
                onClick={() => {
                  if (activeMission.ready) {
                    void claimMission(activeMission.id);
                    return;
                  }
                  goMissionJump(activeMission.nextJump);
                }}
              >
                <span className="yk-mission-card-kicker">
                  {activeMission.ready ? "수령 가능" : "진행 중"}
                </span>
                <strong>{activeMission.title}</strong>
                <span className="yk-mission-marks" aria-hidden>
                  {activeMission.ready ? (
                    <span className="yk-mission-mark is-claim">수령</span>
                  ) : (
                    activeMission.requirements.map((req, index) => {
                      const nextIndex = activeMission.requirements.findIndex((item) => !item.met);
                      const mark = req.met ? "완료" : index === nextIndex ? "다음" : "필요";
                      const tone = req.met ? "is-done" : index === nextIndex ? "is-next" : "is-need";
                      return (
                        <span key={`${req.label}-${index}`} className={`yk-mission-mark ${tone}`}>
                          {mark}
                        </span>
                      );
                    })
                  )}
                </span>
              </button>
            ) : readyRepeat ? (
              <button
                type="button"
                className={`yk-mission-card-hud${readyRepeat.ready ? " is-ready" : ""}`}
                aria-label={readyRepeat.ready ? `${readyRepeat.title} 수령` : `${readyRepeat.title} 진행 중`}
                onClick={() => {
                  if (readyRepeat.ready) {
                    void claimRepeat(readyRepeat.id);
                    return;
                  }
                  setMissionsOpen(true);
                }}
              >
                <span className="yk-mission-card-kicker">
                  {readyRepeat.ready ? "수령 가능" : "반복 목표"}
                </span>
                <strong>{readyRepeat.title}</strong>
                <span className="yk-mission-marks" aria-hidden>
                  <span className={`yk-mission-mark ${readyRepeat.ready ? "is-claim" : "is-next"}`}>
                    {readyRepeat.ready ? "수령" : "다음"}
                  </span>
                </span>
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {celebrate ? <div className="yk-burst pointer-events-none" /> : null}
      {toast ? <div className="yk-toast">{toast}</div> : null}

      <div className="yk-bottom-stack pointer-events-none absolute inset-x-0 bottom-0 p-3">
        {!selected && !selectedMachineId && !missionsOpen && !shopOpen && !fleetOpen && !marketOpen && !exchangeOpen && !jobsOpen && !emergencyOpen ? (
          <div className="pointer-events-auto mb-2">
            {unlockTarget ? (
              <button
                type="button"
                className="yk-unlock-banner"
                onClick={() => {
                  focusRegionView(unlockTarget);
                }}
              >
                <span className="yk-unlock-eyebrow">새 구역 개방</span>
                <span className="yk-unlock-title">{unlockTarget.name}</span>
                <span className="yk-unlock-cta">탭해서 열기 · {unlockTarget.costLabel}</span>
              </button>
            ) : nextMeta ? (
              <p className="yk-next mt-2">다음 건설 · {nextMeta.name}</p>
            ) : state.yard.officeLevel < 2 ? (
              <p className="yk-next mt-2">사무소를 키우면 정비 마당을 열 수 있습니다</p>
            ) : state.yard.officeLevel < 3 ? (
              <p className="yk-next mt-2">사무소 3레벨이 되면 골재 마당을 열 수 있습니다</p>
            ) : state.yard.officeLevel < 4 ? (
              <p className="yk-next mt-2">사무소 4레벨이 되면 철근 마당을 열 수 있습니다</p>
            ) : state.yard.officeLevel < 5 ? (
              <p className="yk-next mt-2">사무소 5레벨이 되면 골드 마당을 열 수 있습니다</p>
            ) : state.yard.officeLevel < 6 ? (
              <p className="yk-next mt-2">사무소 6레벨이 되면 다이아 마당을 열 수 있습니다</p>
            ) : null}
          </div>
        ) : null}
        {selected === "excavator" ? (
          <MachineUpgradePanel
            machine={state.machines.find((machine) => machine.brandId === "yanmar") ?? null}
            gold={state.yard.gold}
            now={now}
            equipmentBusy={equipmentBusy}
            error={error}
            onClose={() => setSelected(null)}
            onUpgradePart={(part) => void upgradePart("yanmar", part)}
          />
        ) : null}

        {selected === "truck" ? (
          <div className="yk-panel yk-machine-panel yk-info-panel mb-2 overflow-y-auto px-4 py-3">
            <div className="yk-truck-head">
              <div>
                <h2 className="text-lg font-black">주문 트럭</h2>
                <p className="text-xs text-slate-700">원하는 재료를 채우면 골드를 벌어 옵니다</p>
              </div>
              <button className="yk-info-close" type="button" onClick={() => setSelected(null)}>
                닫기
              </button>
            </div>
            {state.truck.phase === "away" ? (
              <p className="mt-2 text-sm font-bold">
                {state.truck.trip === "skip" ? "새 주문을 받으러 갔습니다" : "재료를 싣고 골드를 벌러 갔습니다"}
                {" · "}
                {waitLabel(
                  Math.max(0, state.truck.returnAt ? Date.parse(state.truck.returnAt) - now : state.truck.waitMs),
                )}{" "}
                뒤 돌아옵니다
              </p>
            ) : null}
            {state.truck.phase === "ready" ? (
              <p className="mt-2 text-sm font-bold">트럭이 보상을 가지고 돌아왔습니다</p>
            ) : null}
            {state.truck.phase === "order" ? (
              <div className="yk-truck-rows">
                {(["dirt", "gravel", "steel"] as const)
                  .filter((id) => state.truck.want[id] > 0)
                  .map((id) => {
                    const need = state.truck.want[id];
                    const have = id === "dirt" ? state.yard.dirt : state.yard[id];
                    return (
                      <div key={id} className={`yk-truck-row${have < need ? " is-lack" : ""}`}>
                        <span className="inline-flex items-center gap-1">
                          <GameIcon id={id} size={18} />
                          {MATERIAL_META[id].name}
                        </span>
                        <strong>
                          {have}/{need}
                        </strong>
                      </div>
                    );
                  })}
              </div>
            ) : null}
            {state.truck.phase !== "away" || state.truck.trip === "deliver" ? (
              <div className="yk-truck-row mt-2">
                <span>받을 보상</span>
                <span className="inline-flex items-center gap-2">
                  <IconCount id="gold" value={state.truck.rewardGold} size={18} label={`골드 ${state.truck.rewardGold}`} />
                  {state.truck.rewardDiamonds > 0 ? (
                    <IconCount
                      id="diamond"
                      value={state.truck.rewardDiamonds}
                      size={18}
                      label={`다이아 ${state.truck.rewardDiamonds}`}
                    />
                  ) : null}
                </span>
              </div>
            ) : (
              <p className="mt-2 text-xs font-bold text-slate-600">돌아오면 새 주문과 보상이 표시됩니다</p>
            )}
            {state.truck.phase === "order" ? (
              <p className="mt-2 text-xs font-bold text-slate-600">
                교환소 판매보다 높은 골드입니다. 재료를 채우면 1시간 뒤 돌아옵니다. 새로고침하면 트럭이 떠나고 1시간을
                기다립니다.
              </p>
            ) : null}
            {state.truck.phase === "order" ? (
              <div className="yk-truck-actions">
                <button
                  type="button"
                  className="yk-truck-refresh"
                  disabled={!state}
                  onClick={() => void actTruck("refresh")}
                >
                  새로고침
                </button>
                <button
                  type="button"
                  className="yk-info-action"
                  disabled={!canAfford(stock, state.truck.want)}
                  onClick={() => void actTruck("fill")}
                >
                  재료 채우기
                </button>
              </div>
            ) : null}
            {state.truck.phase === "ready" ? (
              <button
                type="button"
                className="yk-info-action mt-3 w-full"
                onClick={() => void actTruck("claim")}
              >
                보상 받기
              </button>
            ) : null}
            {error ? <p className="mt-2 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {selectedBuilding ? (
          <div className="yk-panel yk-machine-panel yk-info-panel mb-2 overflow-y-auto px-4 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black">{BUILDING_META[selectedBuilding.id].name}</h2>
                <p className="text-xs text-slate-700">{BUILDING_META[selectedBuilding.id].promo}</p>
              </div>
              <button className="yk-info-close" type="button" onClick={() => setSelected(null)}>
                닫기
              </button>
            </div>
            <p className="mt-2 text-sm font-bold">
              {selectedBuilding.built
                ? selectedBuilding.id === "exchange"
                  ? "자원과 골드를 교환합니다"
                  : `레벨 ${selectedBuilding.level} / 최대 ${selectedBuilding.maxLevel}`
                : selectedBuilding.id === "exchange" && state.yard.officeLevel < 5
                  ? "사무소 5레벨부터 지을 수 있습니다"
                  : "빈 기초"}
            </p>
            {selectedBuilding.built &&
            selectedBuilding.id !== "office" &&
            selectedBuilding.id !== "exchange" &&
            selectedBuilding.id !== "diamondPlant" ? (
              <p className="text-xs font-bold text-slate-600">
                최대 레벨은 사무소 Lv과 같습니다. 사무소를 올리면 한도가 풀립니다.
              </p>
            ) : null}
            {selectedBuilding.built && selectedBuilding.id === "diamondPlant" ? (
              <p className="text-xs font-bold text-slate-600">
                다이아 생산소는 최대 Lv5입니다. 레벨이 하루 생산량과 같습니다.
              </p>
            ) : null}
            {selectedBuilding.built && selectedBuilding.id === "goldPlant" ? (
              <p className="mt-1 text-sm font-bold">
                하루 {state.goldIdle.perDay}골드 · 쌓임 {liveGold}/{state.goldIdle.pileCap}
              </p>
            ) : null}
            {selectedBuilding.built && selectedBuilding.id === "diamondPlant" ? (
              <p className="mt-1 text-sm font-bold">
                하루 {state.diamondIdle.perDay}개 · 쌓임 {liveDiamond}/{state.diamondIdle.pileCap}
              </p>
            ) : null}
            {selectedBuilding.built &&
            (selectedBuilding.id === "goldPlant" || selectedBuilding.id === "diamondPlant") ? (
              <button
                className="yk-btn yk-info-action mt-2 w-full text-sm"
                type="button"
                onClick={() => void collect(selectedBuilding.id === "goldPlant" ? "gold" : "diamond")}
              >
                {selectedBuilding.id === "goldPlant" ? "골드 수거" : "다이아 수거"}
              </button>
            ) : null}
            {isWarehouseId(selectedBuilding.id) ? (
              <p className="mt-1 text-sm font-bold">
                {MATERIAL_META[warehouseMaterial(selectedBuilding.id)].name} 보유 한도{" "}
                {selectedBuilding.built
                  ? `${
                      warehouseMaterial(selectedBuilding.id) === "gravel"
                        ? state.yard.gravel
                        : warehouseMaterial(selectedBuilding.id) === "steel"
                          ? state.yard.steel
                          : state.yard.dirt
                    }/${state.yard.caps[warehouseMaterial(selectedBuilding.id)]}`
                  : `미건설 · ${state.yard.caps[warehouseMaterial(selectedBuilding.id)]}`}
              </p>
            ) : null}
            {preview && selectedBuilding?.id !== "goldPlant" && selectedBuilding?.id !== "diamondPlant" ? (
              <Compare preview={preview} />
            ) : null}
            {selectedBuilding.built && selectedBuilding.reqs.length > 0 ? (
              <ul className="mt-2 grid gap-1 text-xs">
                <li className="font-black text-slate-800">연계 조건</li>
                {selectedBuilding.reqs.map((req) => (
                  <li
                    key={req.buildingId}
                    className={req.met ? "font-bold text-emerald-800" : "font-bold text-amber-800"}
                  >
                    {req.met ? "충족" : "필요"} · {req.name} Lv{req.minLevel}
                    <span className="ml-1 font-semibold text-slate-600">
                      (현재 {req.current > 0 ? `Lv${req.current}` : "미건설"})
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            {selectedBuilding.upgradingUntil ? (
              <>
                <p className="text-sm">
                  {selectedBuilding.constructing ? "건설 중" : "업그레이드 중"} ·{" "}
                  {waitLabel(Math.max(0, Date.parse(selectedBuilding.upgradingUntil) - now))}
                </p>
                <button
                  className="yk-btn yk-info-action mt-2 w-full text-sm"
                  type="button"
                  disabled={!selectedBuilding.canRush}
                  onClick={() => void rushBuild()}
                >
                  {selectedBuilding.canRush ? (
                    <>
                      즉시 완료 <GameIcon id="diamond" size={16} /> {selectedBuilding.rushDiamonds}
                    </>
                  ) : (
                    <>
                      즉시 완료 <GameIcon id="diamond" size={16} /> {selectedBuilding.rushDiamonds} 필요
                    </>
                  )}
                </button>
                <p className="mt-1 text-[11px] font-bold text-slate-600">
                  기다리면 무료로 끝납니다. 다이아는 긴급현장과 다이아 생산소에서 얻고, 쓰지 않아도 줄지 않습니다.
                </p>
              </>
            ) : selectedBuilding.built && selectedBuilding.id === "exchange" ? (
              <button
                className="yk-btn yk-info-action mt-2 w-full"
                type="button"
                onClick={() => {
                  setSelected(null);
                  setExchangeOpen(true);
                }}
              >
                교환하기
              </button>
            ) : selectedBuilding.built ? (
              <>
                {!selectedBuilding.atMax ? (
                  <p className="mt-2 text-xs font-bold text-slate-700">
                    다음 업그레이드 {waitLabel(selectedBuilding.durationMs)} · 기다리면 무료입니다.
                  </p>
                ) : null}
                <button
                  className="yk-btn yk-info-action mt-2 w-full"
                  type="button"
                  disabled={
                    selectedBuilding.atMax ||
                    !selectedBuilding.reqsMet ||
                    !selectedBuilding.affordable ||
                    workBusy
                  }
                  onClick={() => void upgrade()}
                >
                  {selectedBuilding.atMax
                    ? selectedBuilding.id === "office" || selectedBuilding.id === "diamondPlant"
                      ? `최대 레벨 Lv${selectedBuilding.maxLevel}`
                      : `사무소 한도 · 최대 Lv${selectedBuilding.maxLevel}`
                    : workBusy
                      ? "다른 작업 진행 중"
                      : !selectedBuilding.reqsMet
                        ? "연계 조건 미충족"
                        : !selectedBuilding.affordable
                          ? (
                            <>
                              재료 부족 · <CostIcons cost={selectedBuilding.cost} />
                            </>
                          )
                          : (
                            <>
                              업그레이드 · <CostIcons cost={selectedBuilding.cost} /> · {waitLabel(selectedBuilding.durationMs)}
                            </>
                          )}
                </button>
              </>
            ) : (
              <>
                <p className="mt-2 text-xs font-bold text-slate-700">
                  건설 {waitLabel(selectedBuilding.durationMs)} · 기다리면 무료입니다.
                </p>
                <button
                  className="yk-btn yk-btn-red yk-info-action mt-2 w-full"
                  type="button"
                  disabled={
                    workBusy ||
                    (selectedBuilding.id === "exchange" && state.yard.officeLevel < 5) ||
                    (selectedBuilding.id === "goldPlant" && state.yard.officeLevel < 5) ||
                    (selectedBuilding.id === "diamondPlant" && state.yard.officeLevel < 6)
                  }
                  onClick={() => void build()}
                >
                  {selectedBuilding.id === "exchange" && state.yard.officeLevel < 5
                    ? "사무소 5레벨 필요"
                    : selectedBuilding.id === "goldPlant" && state.yard.officeLevel < 5
                      ? "사무소 5레벨 필요"
                      : selectedBuilding.id === "diamondPlant" && state.yard.officeLevel < 6
                        ? "사무소 6레벨 필요"
                        : workBusy
                          ? "다른 작업 진행 중"
                          : (
                            <>
                              건설 · <CostIcons cost={selectedBuilding.cost} /> · {waitLabel(selectedBuilding.durationMs)}
                            </>
                          )}
                </button>
              </>
            )}
            {selectedBuilding.id === "hangar" && selectedBuilding.built ? (
              <div className="mt-2 grid max-h-72 gap-2 overflow-y-auto">
                <p className="text-[11px] font-bold text-slate-700">
                  보유 라인업입니다. 다음 브랜드는 기지 미션을 완료하면 들어옵니다.
                </p>
                {state.machines
                  .filter((machine) => machine.brandId !== "yanmar")
                  .map((machine) => (
                    <button
                      key={machine.brandId}
                      type="button"
                      className="rounded-xl border-2 border-slate-800 px-2 py-2 text-left"
                      onClick={() => {
                        setSelected(null);
                        setSelectedMachineId(machine.brandId);
                      }}
                    >
                      <p className="text-xs font-black">
                        {machine.brandKo} {machine.category} · Lv.{machine.level}
                      </p>
                      <p className="text-[11px] text-slate-700">업그레이드 효과 보기</p>
                    </button>
                  ))}
              </div>
            ) : null}
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {missionsOpen ? (
          <div className="yk-panel yk-shop-panel yk-mission-panel mb-2 px-3 py-3">
            <div className="yk-mission-head">
              <h2 className="text-lg font-black">미션</h2>
              <button className="text-sm font-black" type="button" onClick={() => setMissionsOpen(false)}>
                닫기
              </button>
            </div>
            <div className="yk-mission-body">
              {(state.missions ?? [])
                .filter((mission) => mission.active)
                .map((mission) => {
                  const met = mission.requirements.filter((req) => req.met).length;
                  const total = mission.requirements.length;
                  return (
                    <div
                      key={mission.id}
                      className={`yk-mission-card is-active${mission.ready ? " is-ready" : ""}`}
                    >
                      <div className="yk-mission-card-top">
                        <p className="yk-mission-card-title">{mission.title}</p>
                        <span className={`yk-mission-meter${mission.ready ? " is-ready" : ""}`}>
                          {met}/{total}
                        </span>
                      </div>
                      <div className="yk-mission-bar" aria-hidden>
                        <i style={{ width: `${total ? Math.round((met / total) * 100) : 0}%` }} />
                      </div>
                      <ul className="yk-mission-reqs">
                        {mission.requirements.map((req) => (
                          <li key={req.label}>
                            <button
                              type="button"
                              className={`yk-mission-req${req.met ? " is-met" : ""}`}
                              onClick={() => {
                                if (!req.met) goMissionJump(req.jump);
                              }}
                            >
                              {req.met ? "✓" : "○"} {req.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                      <div className="yk-mission-foot">
                        <span className="yk-mission-reward">
                          {mission.unlockBrand ? (
                            <>
                              <img src={`/images/play/${mission.unlockBrand.id}.webp`} alt="" />
                              <b>{mission.unlockBrand.brandKo}</b>
                            </>
                          ) : (
                            <b>{mission.id === "kleemann-finish" ? "라인업" : "완료"}</b>
                          )}
                        </span>
                        <button
                          type="button"
                          className={`yk-btn yk-mission-claim${mission.ready ? "" : " is-go"}`}
                          onClick={() => {
                            if (mission.ready) {
                              void claimMission(mission.id);
                              return;
                            }
                            goMissionJump(mission.nextJump);
                          }}
                        >
                          {mission.ready ? "수령" : "이동"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              {(state.repeatGoals ?? []).length ? (
                <div className="yk-mission-repeat">
                  <p className="yk-mission-section">반복</p>
                  {(state.repeatGoals ?? []).map((goal) => {
                    const shortTitle =
                      goal.id === "collect" ? "수거" : goal.id === "jobs" ? "현장" : "웨이브";
                    const ratio = goal.target > 0 ? Math.min(1, goal.current / goal.target) : 0;
                    return (
                      <div
                        key={goal.id}
                        className={`yk-mission-card yk-mission-repeat-card${goal.ready ? " is-ready" : ""}`}
                      >
                        <div className="yk-mission-card-top">
                          <p className="yk-mission-card-title">{shortTitle}</p>
                          <span className={`yk-mission-meter${goal.ready ? " is-ready" : ""}`}>
                            {goal.current}/{goal.target}
                          </span>
                        </div>
                        <div className="yk-mission-bar" aria-hidden>
                          <i style={{ width: `${Math.round(ratio * 100)}%` }} />
                        </div>
                        <div className="yk-mission-foot">
                          <span className="yk-mission-reward">
                            <GameIcon id="gold" size={16} />
                            <b>{goal.gold}</b>
                            {goal.boxes ? (
                              <>
                                <img src="/images/shop/gacha-standard.webp" alt="" />
                                <b>{goal.boxes}</b>
                              </>
                            ) : null}
                          </span>
                          <button
                            type="button"
                            className="yk-btn yk-mission-claim"
                            disabled={!goal.ready}
                            onClick={() => void claimRepeat(goal.id)}
                          >
                            {goal.ready ? "수령" : "진행"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="yk-mission-lock">
                  <span>반복</span>
                  <b>
                    {(state.missions ?? []).filter((mission) => mission.completed).length}/
                    {(state.missions ?? []).length || 12}
                  </b>
                </div>
              )}
              <button
                type="button"
                className="yk-mission-history-toggle"
                onClick={() => setMissionHistoryOpen((open) => !open)}
              >
                {missionHistoryOpen ? "접기" : "기록"}
              </button>
              {missionHistoryOpen ? (
                <div className="yk-mission-history">
                  {(state.missions ?? [])
                    .filter((mission) => !mission.active)
                    .map((mission) => (
                      <div
                        key={mission.id}
                        className={`yk-mission-log${mission.completed ? " is-done" : " is-locked"}`}
                      >
                        <p>{mission.title}</p>
                        <span>{mission.completed ? "완료" : "잠김"}</span>
                      </div>
                    ))}
                </div>
              ) : null}
            </div>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {jobsOpen ? (
          <div className="yk-panel yk-jobs-panel mb-2 overflow-y-auto px-3 py-3">
            <div className="yk-jobs-head">
              <h2 className="text-lg font-black">자원수집</h2>
              <div className="yk-jobs-head-side">
                <span
                  className="yk-jobs-stamina"
                  aria-label={`보유 행동력 ${state.energy.stamina}/${state.energy.staminaMax}`}
                >
                  보유 행동력
                  <IconCount
                    id="stamina"
                    value={state.energy.stamina}
                    cap={state.energy.staminaMax}
                    size={16}
                    label={`보유 행동력 ${state.energy.stamina}/${state.energy.staminaMax}`}
                  />
                </span>
                <button className="text-sm font-black" type="button" onClick={() => setJobsOpen(false)}>
                  닫기
                </button>
              </div>
            </div>
            <p className="mt-1 text-[11px] font-bold text-slate-700">
              흙 {state.idle.stage ?? 0}단계 · 골재 {state.gravelIdle.stage ?? 0}단계 · 철근 {state.steelIdle.stage ?? 0}단계.
              작업을 끝내면 자동생산이 시작되고, 단계를 올릴수록 생산량이 늘어납니다.
            </p>
            <div className="mt-2 grid gap-2">
              {state.jobs.map((job) => {
                const playable = job.unlocked && state.energy.stamina >= state.energy.jobCost;
                const body = (
                  <>
                    <img src={`/images/play/${job.brandId}.webp`} alt="" />
                    <span className="yk-job-card-body">
                      <strong>
                        {job.name} · Lv.{job.level}
                      </strong>
                      <span className="yk-job-xp">
                        {job.level >= job.maxLevel ? "XP 최대" : `XP ${job.xp}/${job.xpNeed}`}
                      </span>
                      <JobRewardRange min={job.rewardMin} max={job.rewardMax} />
                      <span className="yk-job-cost">
                        <IconCount
                          id="stamina"
                          value={state.energy.jobCost}
                          size={16}
                          label={`행동력 ${state.energy.jobCost}`}
                        />
                      </span>
                    </span>
                  </>
                );
                return playable ? (
                  <Link
                    key={job.id}
                    href={`/job/${job.id}`}
                    className="yk-job-card"
                    onClick={() => clearPlayHistoryBlock()}
                  >
                    {body}
                  </Link>
                ) : (
                  <div key={job.id} className="yk-job-card is-locked">
                    {body}
                  </div>
                );
              })}
            </div>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {selectedMachine ? (
          <MachineUpgradePanel
            machine={selectedMachine}
            gold={state.yard.gold}
            now={now}
            equipmentBusy={equipmentBusy}
            error={error}
            onClose={() => setSelectedMachineId(null)}
            onUpgradePart={(part) => void upgradePart(selectedMachine.brandId, part)}
          />
        ) : null}

        {fleetOpen ? (
          <div className="yk-panel yk-shop-panel yk-fleet-panel mb-2 px-3 py-3">
            <div className="yk-fleet-head">
              <h2 className="text-lg font-black">보유 중장비</h2>
              <button className="text-sm font-black" type="button" onClick={() => setFleetOpen(false)}>
                닫기
              </button>
            </div>
            {fleetFocus ? (
              <div className={`yk-fleet-info${fleetFocus.brandId === "yanmar" ? " is-yanmar" : ""}`}>
                <img src={`/images/play/${fleetFocus.brandId}.webp`} alt="" />
                <div className="yk-fleet-info-body">
                  <p className="yk-fleet-info-title">
                    {fleetFocus.brandKo} {fleetFocus.category}
                  </p>
                  <p className="yk-fleet-info-meta">
                    {fleetFocus.brandEn} · 장비 Lv.{fleetFocus.level}
                  </p>
                  {fleetFocus.blurb ? <p className="yk-fleet-info-blurb">{fleetFocus.blurb}</p> : null}
                  <p className="yk-fleet-info-parts">
                    {fleetFocus.parts
                      .map((part) => `${PART_LABEL[part.id] ?? part.id} ${part.level}`)
                      .join(" · ")}
                  </p>
                  <button
                    type="button"
                    className="yk-btn mt-1 w-full text-[11px]"
                    onClick={() => {
                      setFleetOpen(false);
                      setSelected(null);
                      setSelectedMachineId(fleetFocus.brandId);
                    }}
                  >
                    업그레이드
                  </button>
                </div>
              </div>
            ) : null}
            <div className="yk-fleet-inv" aria-label="중장비 인벤토리">
              {Array.from({ length: Math.max(8, state.machines.length) }, (_, index) => {
                const machine = state.machines[index];
                if (!machine) {
                  return <div key={`empty-${index}`} className="yk-fleet-inv-slot is-empty" aria-hidden />;
                }
                const active = fleetFocus?.brandId === machine.brandId;
                return (
                  <button
                    key={machine.brandId}
                    type="button"
                    className={`yk-fleet-inv-slot${active ? " is-on" : ""}${
                      machine.brandId === "yanmar" ? " is-yanmar" : ""
                    }`}
                    aria-label={`${machine.brandKo} ${machine.category} Lv.${machine.level}`}
                    aria-pressed={active}
                    onClick={() => setFleetFocusId(machine.brandId)}
                  >
                    <img src={`/images/play/${machine.brandId}.webp`} alt="" />
                    <span className="yk-fleet-inv-name">{machine.brandKo}</span>
                    <span className="yk-fleet-inv-meta">Lv.{machine.level}</span>
                  </button>
                );
              })}
            </div>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {shopOpen ? (
          <div className="yk-panel yk-shop-panel yk-gear-panel mb-2 px-3 py-3">
            <div className="yk-gear-head">
              <h2 className="text-lg font-black">부품</h2>
              <button className="text-sm font-black" type="button" onClick={() => setShopOpen(false)}>
                닫기
              </button>
            </div>
            {(() => {
              const gearRows = state.gear ?? [];
              const selected =
                gearRows.find((item) => `${item.gearId}:${item.grade}` === selectedGearKey) ??
                gearRows.find((item) => !item.locked) ??
                gearRows[0];
              const selectedProgress = selected ? gearSlotProgress(selected) : null;
              return (
                <>
                  {selected ? (
                    <div
                      className={`yk-gear-detail${selected.locked ? " is-locked" : ""}`}
                      style={{ borderColor: selected.gradeColor, ["--gear-grade" as string]: selected.gradeColor }}
                    >
                      <div className="yk-gear-detail-art">
                        <Image src={selected.image} alt={selected.name} width={220} height={220} />
                      </div>
                      <div className="yk-gear-detail-body">
                        <p className="yk-gear-detail-kicker" style={{ color: selected.gradeColor }}>
                          {selected.gradeName} · {selected.locked ? "미수집" : `Lv.${selected.level}`}
                        </p>
                        <h3 className="yk-gear-detail-name">{selected.partName}</h3>
                        <p className="yk-gear-detail-desc">{selected.description || selected.effect}</p>
                        <div className="yk-gear-markers" aria-label="부품 효과">
                          {(selected.effects ?? []).map((marker) => (
                            <span key={marker.key} className="yk-gear-marker">
                              {marker.label} {marker.value}
                              {marker.delta ? <em>{marker.delta}</em> : null}
                            </span>
                          ))}
                        </div>
                        <div className="yk-gear-detail-progress">
                          <span>{selectedProgress?.label}</span>
                          <i>
                            <b style={{ width: `${Math.round((selectedProgress?.ratio ?? 0) * 100)}%` }} />
                          </i>
                        </div>
                        {!selected.locked && !selected.maxed ? (
                          <p className="yk-gear-detail-cost">
                            중복 {selected.needCopies} · <GameIcon id="gold" size={14} /> {selected.needGold}
                          </p>
                        ) : null}
                        <button
                          type="button"
                          className="yk-gear-upgrade"
                          disabled={!selected.canUpgrade}
                          onClick={() => void upgradeGear(selected.gearId, selected.grade)}
                        >
                          {selected.locked ? "수집 필요" : selected.maxed ? "최대 강화" : "강화"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="yk-gear-detail-empty">부품을 고르면 정보가 나옵니다.</p>
                  )}
                  <div className="yk-gear-inventory">
                    {GEAR_GRADES.map((grade) => {
                      const rows = gearRows.filter((item) => item.grade === grade);
                      if (!rows.length) return null;
                      const gradeName = rows[0]?.gradeName ?? grade;
                      const gradeColor = rows[0]?.gradeColor;
                      return (
                        <div key={grade} className="yk-gear-grade">
                          <p className="yk-gear-grade-title" style={{ color: gradeColor }}>
                            {gradeName}
                          </p>
                          <div className="yk-gear-inv-grid">
                            {rows.map((item) => {
                              const key = `${item.gearId}:${item.grade}`;
                              const progress = gearSlotProgress(item);
                              const selectedKey = selected ? `${selected.gearId}:${selected.grade}` : selectedGearKey;
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  aria-label={item.name}
                                  className={`yk-gear-inv-slot${item.locked ? " is-locked" : ""}${
                                    selectedKey === key ? " is-on" : ""
                                  }`}
                                  style={{ borderColor: item.locked ? "#9ca3af" : item.gradeColor }}
                                  onClick={() => setSelectedGearKey(key)}
                                >
                                  <Image src={item.image} alt="" width={96} height={64} />
                                  <span className="yk-gear-slot-count">{progress.label}</span>
                                  <span className="yk-gear-slot-bar" aria-hidden>
                                    <i style={{ width: `${Math.round(progress.ratio * 100)}%` }} />
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {marketOpen ? (
          <div className="yk-panel yk-shop-panel yk-market-panel mb-2 overflow-y-auto">
            <div className="yk-market-head">
              <div>
                <p className="yk-market-kicker">YK BASE SHOP</p>
                <h2>부품 상점</h2>
                <p>골드나 다이아로 상자를 사고, 보유한 상자를 열어 부품을 모읍니다.</p>
              </div>
              <button
                className="yk-market-close"
                type="button"
                onClick={() => {
                  setBuyBoxId(null);
                  setMarketOpen(false);
                }}
              >
                닫기
              </button>
            </div>
            <div className="yk-market-wallet">
              <span>
                <GameIcon id="gold" size={16} /> {state.yard.gold}
              </span>
              <span>
                <GameIcon id="diamond" size={16} /> {state.yard.diamonds}
              </span>
            </div>
            {lastPull ? (
              <div className="yk-market-pull">
                <Image src={lastPull.image} alt={lastPull.name} width={96} height={64} />
                <div>
                  <p>방금 나온 부품</p>
                  <strong>
                    {lastPull.name} · {lastPull.gradeName}
                  </strong>
                  <span>{lastPull.duplicate ? `중복 ${lastPull.copies}` : "첫 수집"}</span>
                </div>
              </div>
            ) : null}
            <div className="yk-market-boxes">
              {(state.shop ?? []).map((box) => (
                <article key={box.boxId} className={`yk-market-box${box.boxId === "premium" ? " is-premium" : ""}`}>
                  <div className="yk-market-box-art">
                    <Image src={box.image} alt={box.name} width={180} height={180} />
                    <em>{box.held > 0 ? `보유 ${box.held}` : "미보유"}</em>
                  </div>
                  <div className="yk-market-box-body">
                    <div className="yk-market-box-title">
                      <h3>{box.name}</h3>
                      <span>{box.boxId === "premium" ? "상급" : "일반"}</span>
                    </div>
                    <p>{box.hint}</p>
                    <div className="yk-market-rates">
                      {box.rates.map((rate) => (
                        <span key={rate.grade} style={{ borderColor: rate.color }}>
                          <i style={{ background: rate.color }} />
                          {rate.name} {rate.weight}%
                        </span>
                      ))}
                    </div>
                    <div className="yk-market-box-actions">
                      <button type="button" className="yk-market-buy" onClick={() => setBuyBoxId(box.boxId)}>
                        구매
                      </button>
                      {box.held > 0 ? (
                        <button type="button" className="yk-market-open" onClick={() => void openGearBox(box.boxId)}>
                          상자 열기 · {box.held}개
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {error ? <p className="yk-market-error">{error}</p> : null}
          </div>
        ) : null}

        {exchangeOpen ? (
          <div className="yk-panel yk-shop-panel mb-2 overflow-y-auto px-3 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black">교환소</h2>
                <p className="text-xs text-slate-700">
                  자원과 골드를 바꿉니다. 거래마다 수수료 {state.exchange?.feePercent ?? 30}%가 붙어,
                  같은 양을 팔고 다시 사면 골드가 줄어듭니다.
                </p>
              </div>
              <button className="text-sm font-black" type="button" onClick={() => setExchangeOpen(false)}>
                닫기
              </button>
            </div>
            <p className="mt-2 text-[11px] font-bold text-slate-700">
              보유 골드 <GameIcon id="gold" size={14} /> {state.yard.gold}
            </p>
            <div className="yk-market-list mt-2">
              {(state.market ?? []).map((item) => (
                <div key={item.material} className="yk-market-card">
                  <p className="text-xs font-black">
                    <IconCount id={item.material} value={item.held} label={`${item.name} 보유 ${item.held}`} />
                  </p>
                  <p className="mt-1 text-[11px] font-bold text-slate-600">
                    기준 골드 {item.baseGold} · 판매 {item.sellGold} · 구매 {item.buyGold}
                  </p>
                  {item.open ? (
                    <div className="mt-1 grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        className="yk-btn text-[11px]"
                        disabled={!item.canSell}
                        onClick={() =>
                          void tradeMarket("sell", item.material, item.name, item.amount, item.sellGold)
                        }
                      >
                        판매 {item.amount} · <GameIcon id="gold" size={14} /> {item.sellGold}
                      </button>
                      <button
                        type="button"
                        className="yk-btn text-[11px]"
                        disabled={!item.canBuy}
                        onClick={() =>
                          void tradeMarket("buy", item.material, item.name, item.amount, item.buyGold)
                        }
                      >
                        구매 {item.amount} · <GameIcon id="gold" size={14} /> {item.buyGold}
                      </button>
                    </div>
                  ) : (
                    <p className="mt-1 text-[11px] font-bold text-slate-600">{item.lockHint}</p>
                  )}
                </div>
              ))}
            </div>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        <div className="yk-game-dock pointer-events-auto">
          <button
            type="button"
            className={`yk-dock-btn${missionsOpen ? " is-on" : ""}`}
            aria-label={
              claimableMissionCount > 0 ? `미션, 수령 ${claimableMissionCount}` : "미션"
            }
            onClick={() => {
              setSelected(null);
              setSelectedMachineId(null);
              setShopOpen(false);
              setFleetOpen(false);
              setMarketOpen(false);
              setExchangeOpen(false);
              setJobsOpen(false);
              setRankingOpen(false);
              setEmergencyOpen(false);
              setMenuOpen(false);
              setMissionsOpen((open) => !open);
            }}
          >
            <span className="yk-dock-icon">
              <img src="/images/ui/dock-mission.webp?v=premium1" alt="" />
              {claimableMissionCount > 0 ? <em>{claimableMissionCount}</em> : null}
            </span>
            <span className="yk-dock-label">미션</span>
          </button>
          <button
            type="button"
            className={`yk-dock-btn${shopOpen ? " is-on" : ""}`}
            onClick={() => {
              setSelected(null);
              setSelectedMachineId(null);
              setMissionsOpen(false);
              setFleetOpen(false);
              setMarketOpen(false);
              setExchangeOpen(false);
              setJobsOpen(false);
              setRankingOpen(false);
              setEmergencyOpen(false);
              setMenuOpen(false);
              setShopOpen((open) => !open);
            }}
          >
            <span className="yk-dock-icon">
              <img src="/images/ui/dock-gear.webp?v=premium1" alt="" />
            </span>
            <span className="yk-dock-label">부품</span>
          </button>
          <button
            type="button"
            className={`yk-dock-btn${fleetOpen ? " is-on" : ""}`}
            onClick={() => {
              setSelected(null);
              setSelectedMachineId(null);
              setMissionsOpen(false);
              setShopOpen(false);
              setMarketOpen(false);
              setExchangeOpen(false);
              setJobsOpen(false);
              setRankingOpen(false);
              setEmergencyOpen(false);
              setMenuOpen(false);
              setFleetOpen((open) => {
                if (!open) {
                  setFleetFocusId((current) =>
                    state.machines.some((machine) => machine.brandId === current)
                      ? current
                      : (state.machines[0]?.brandId ?? null),
                  );
                }
                return !open;
              });
            }}
          >
            <span className="yk-dock-icon">
              <img src="/images/ui/dock-machine.webp?v=fleet1" alt="" />
            </span>
            <span className="yk-dock-label">중장비</span>
          </button>
          <button
            type="button"
            className={`yk-dock-btn${jobsOpen ? " is-on" : ""}`}
            onClick={() => {
              setSelected(null);
              setSelectedMachineId(null);
              setMissionsOpen(false);
              setShopOpen(false);
              setFleetOpen(false);
              setMarketOpen(false);
              setExchangeOpen(false);
              setRankingOpen(false);
              setEmergencyOpen(false);
              setMenuOpen(false);
              setJobsOpen((open) => !open);
            }}
          >
            <span className="yk-dock-icon">
              <img src="/images/ui/dock-collect.webp?v=premium1" alt="" />
              {openJobs.length ? <em>{openJobs.length}</em> : null}
            </span>
            <span className="yk-dock-label">자원수집</span>
          </button>
          {state.energy.tickets > 0 ? (
            <button
              type="button"
              className={`yk-dock-btn${emergencyOpen ? " is-on" : ""}`}
              onClick={() => {
                if (emergencyOpen) {
                  setEmergencyOpen(false);
                  return;
                }
                openEmergency();
              }}
            >
              <span className="yk-dock-icon">
                <img src="/images/ui/dock-emergency.webp?v=premium1" alt="" />
                <em>{state.energy.tickets}</em>
              </span>
              <span className="yk-dock-label">긴급현장</span>
            </button>
          ) : (
            <button type="button" className="yk-dock-btn" disabled>
              <span className="yk-dock-icon">
                <img src="/images/ui/dock-emergency.webp?v=premium1" alt="" />
              </span>
              <span className="yk-dock-label">긴급현장</span>
              <span className="yk-dock-wait">{waitLabel(state.energy.ticketNextMs)}</span>
            </button>
          )}
          <button
            type="button"
            className={`yk-dock-btn${marketOpen ? " is-on" : ""}`}
            onClick={() => {
              setSelected(null);
              setSelectedMachineId(null);
              setMissionsOpen(false);
              setShopOpen(false);
              setFleetOpen(false);
              setJobsOpen(false);
              setExchangeOpen(false);
              setRankingOpen(false);
              setEmergencyOpen(false);
              setMenuOpen(false);
              setBuyBoxId(null);
              setMarketOpen((open) => !open);
            }}
          >
            <span className="yk-dock-icon">
              <img src="/images/ui/dock-shop.webp?v=premium1" alt="" />
            </span>
            <span className="yk-dock-label">상점</span>
          </button>
        </div>
      </div>

      {marketOpen && buyBoxId
        ? (() => {
            const box = (state.shop ?? []).find((item) => item.boxId === buyBoxId);
            if (!box) return null;
            return (
              <div className="yk-shop-buy-backdrop" role="presentation" onClick={() => setBuyBoxId(null)}>
                <div
                  className={`yk-shop-buy${box.boxId === "premium" ? " is-premium" : ""}`}
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${box.name} 구매`}
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="yk-shop-buy-art">
                    <Image src={box.image} alt={box.name} width={220} height={220} />
                  </div>
                  <p className="yk-shop-buy-kicker">{box.boxId === "premium" ? "상급 부품상자" : "일반 부품상자"}</p>
                  <h2>{box.name}</h2>
                  <p className="yk-shop-buy-hint">{box.hint}</p>
                  <div className="yk-market-rates">
                    {box.rates.map((rate) => (
                      <span key={rate.grade} style={{ borderColor: rate.color }}>
                        <i style={{ background: rate.color }} />
                        {rate.name} {rate.weight}%
                      </span>
                    ))}
                  </div>
                  <div className="yk-shop-buy-pays">
                    <button
                      type="button"
                      className="yk-shop-pay is-gold"
                      disabled={!box.canBuyGold}
                      onClick={() => void buyGearBox(box.boxId, "gold")}
                    >
                      <span>골드로 구매</span>
                      <strong>
                        <GameIcon id="gold" size={18} /> {box.goldCost}
                      </strong>
                      <em>
                        보유 {state.yard.gold}
                        {box.canBuyGold ? ` · 구매 후 ${state.yard.gold - box.goldCost}` : " · 골드 부족"}
                      </em>
                    </button>
                    <button
                      type="button"
                      className="yk-shop-pay is-diamond"
                      disabled={!box.canBuyDiamond}
                      onClick={() => void buyGearBox(box.boxId, "diamond")}
                    >
                      <span>다이아로 구매</span>
                      <strong>
                        <GameIcon id="diamond" size={18} /> {box.diamondCost}
                      </strong>
                      <em>
                        보유 {state.yard.diamonds}
                        {box.canBuyDiamond ? ` · 구매 후 ${state.yard.diamonds - box.diamondCost}` : " · 다이아 부족"}
                      </em>
                    </button>
                  </div>
                  <button type="button" className="yk-shop-buy-cancel" onClick={() => setBuyBoxId(null)}>
                    취소
                  </button>
                </div>
              </div>
            );
          })()
        : null}

      {pullReveal ? (
        <div
          className="yk-pull-backdrop"
          role="presentation"
          onClick={() => setPullReveal(null)}
        >
          <div
            className={`yk-pull${pullReveal.duplicate ? " is-dup" : " is-new"}`}
            role="dialog"
            aria-modal="true"
            aria-label={`${pullReveal.name} 획득`}
            style={{ ["--pull" as string]: pullReveal.gradeColor }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="yk-pull-rays" aria-hidden />
            <div className="yk-pull-sparks" aria-hidden>
              {Array.from({ length: 10 }, (_, index) => (
                <i key={index} style={{ ["--i" as string]: index }} />
              ))}
            </div>
            <p className="yk-pull-kicker">{pullReveal.duplicate ? "중복 획득" : "부품 획득"}</p>
            <div className="yk-pull-stage">
              <span className="yk-pull-ring" aria-hidden />
              <Image src={pullReveal.image} alt={pullReveal.name} width={220} height={160} />
            </div>
            <p className="yk-pull-grade">{pullReveal.gradeName}</p>
            <h2>{pullReveal.name}</h2>
            <p className="yk-pull-meta">
              {pullReveal.duplicate
                ? `중복 ${pullReveal.copies}개 · Lv.${pullReveal.level}`
                : `첫 수집 · Lv.${pullReveal.level}`}
            </p>
            <button type="button" className="yk-pull-ok" onClick={() => setPullReveal(null)}>
              확인
            </button>
          </div>
        </div>
      ) : null}

      {emergencyOpen ? (
        <DefenseDifficultyModal
          onClose={() => setEmergencyOpen(false)}
          onRanking={() => {
            setEmergencyOpen(false);
            openRanking();
          }}
          onEnter={enterEmergency}
        />
      ) : null}

      {rankingOpen ? (
        <div className="yk-sheet-backdrop" role="presentation" onClick={() => setRankingOpen(false)}>
          <div
            className="yk-sheet yk-rank-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="긴급현장 랭킹"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300" />
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-black text-[var(--yk-red)]">YK건기 긴급 현장</p>
                <h2 className="text-2xl font-black">긴급현장 랭킹</h2>
                <p className="mt-1 text-xs font-bold text-slate-700">
                  누적 점수로 순위를 매깁니다. 기지에서 바로 확인할 수 있습니다.
                </p>
              </div>
              <button
                className="shrink-0 whitespace-nowrap text-sm font-black"
                type="button"
                onClick={() => setRankingOpen(false)}
              >
                닫기
              </button>
            </div>
            <div className="yk-rank-sheet-body mt-3">
              <RankingBoard compact />
            </div>
          </div>
        </div>
      ) : null}

      {sheetOpen && unlockTarget ? (
        <div className="yk-sheet-backdrop" role="presentation" onClick={() => !unlocking && setSheetOpen(false)}>
          <div
            className="yk-sheet"
            role="dialog"
            aria-label="새 구역 개방"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300" />
            <p className="text-xs font-black text-[var(--yk-red)]">새 구역 개방</p>
            <h2 className="text-2xl font-black">{unlockTarget.name}</h2>
            <p className="mt-1 text-sm text-slate-700">{unlockTarget.hint}</p>
            <ul className="mt-3 grid gap-1 text-sm font-bold">
              {unlockTarget.opens.map((item) => (
                <li key={item}>· {item}</li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-600">
              상태 {statusLabel(unlockTarget.status)} · 부지 정리 <CostIcons cost={unlockTarget.cost} />
              {!canAfford(stock, unlockTarget.cost) ? " · 재료 부족" : ""}
            </p>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
            <button
              type="button"
              className="yk-btn yk-btn-red mt-4 w-full"
              disabled={unlocking || !canAfford(stock, unlockTarget.cost)}
              onClick={() => void confirmUnlock()}
            >
              {unlocking ? (
                "개방 중..."
              ) : (
                <>
                  새 구역 개방 · <CostIcons cost={unlockTarget.cost} />
                </>
              )}
            </button>
            <button
              type="button"
              className="mt-2 w-full py-2 text-sm font-black text-slate-600"
              disabled={unlocking}
              onClick={() => setSheetOpen(false)}
            >
              나중에
            </button>
          </div>
        </div>
      ) : null}

      {guideStep != null ? (
        <div className="yk-sheet-backdrop" role="presentation">
          <div className="yk-sheet" role="dialog" aria-modal="true" aria-label="첫 방문 안내">
            <p className="text-xs font-black text-[var(--yk-red)]">
              첫 방문 안내 {guideStep + 1}/{GUIDE_STEPS.length}
            </p>
            <h2 className="mt-1 text-2xl font-black">{GUIDE_STEPS[guideStep].title}</h2>
            <p className="mt-2 text-sm font-bold text-slate-700">{GUIDE_STEPS[guideStep].body}</p>
            <button
              type="button"
              className="yk-btn yk-btn-red mt-4 w-full"
              onClick={() => {
                if (guideStep >= GUIDE_STEPS.length - 1) finishGuide();
                else setGuideStep(guideStep + 1);
              }}
            >
              {guideStep >= GUIDE_STEPS.length - 1 ? "기지로 가기" : "다음"}
            </button>
            <button type="button" className="mt-2 w-full py-2 text-sm font-black text-slate-600" onClick={finishGuide}>
              건너뛰기
            </button>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function MachineUpgradePanel({
  machine,
  gold,
  now,
  equipmentBusy,
  error,
  onClose,
  onUpgradePart,
}: {
  machine: YardState["machines"][number] | null;
  gold: number;
  now: number;
  equipmentBusy: boolean;
  error: string;
  onClose: () => void;
  onUpgradePart: (part: string) => void;
}) {
  if (!machine) return null;
  return (
    <div className="yk-panel yk-machine-panel yk-machine-upgrade mb-2 overflow-y-auto px-3 py-3">
      <div className="yk-machine-upgrade-head">
        <img src={`/images/play/${machine.brandId}.webp`} alt="" />
        <div>
          <p className="yk-machine-upgrade-kicker">중장비 업그레이드</p>
          <h2>
            {machine.brandKo} {machine.category}
          </h2>
          <p>
            {machine.brandEn} · 장비 Lv.{machine.level}
          </p>
        </div>
        <button className="yk-info-close" type="button" onClick={onClose}>
          닫기
        </button>
      </div>

      <div className="yk-upgrade-list">
        {machine.parts.map((part) => {
          const remain = part.upgradingUntil
            ? Math.max(0, Date.parse(part.upgradingUntil) - now)
            : 0;
          return (
            <section key={part.id} className="yk-upgrade-card">
              <div className="yk-upgrade-card-top">
                <strong>{PART_LABEL[part.id] ?? part.id}</strong>
                <span>
                  Lv.{part.level}
                  {part.max ? " · 최대" : ` → ${part.level + 1}`}
                </span>
              </div>
              {part.effects.map((effect) => (
                <p key={effect.label} className="yk-upgrade-effect">
                  <span>{effect.label}</span>
                  <b>
                    {effect.now} → {effect.next}
                  </b>
                </p>
              ))}
              {part.max ? (
                <p className="yk-upgrade-note">최대 레벨</p>
              ) : part.upgradingUntil ? (
                <p className="yk-upgrade-note">강화 중 · {waitLabel(remain)}</p>
              ) : equipmentBusy ? (
                <p className="yk-upgrade-note">다른 장비 업그레이드가 끝난 뒤 시작할 수 있습니다</p>
              ) : (
                <button
                  type="button"
                  className="yk-info-action yk-upgrade-go"
                  disabled={!part.affordable}
                  onClick={() => onUpgradePart(part.id)}
                >
                  <span>강화 · {waitLabel(part.durationMs)}</span>
                  <span className="yk-upgrade-cost">
                    <CostIcons cost={part.cost} />
                    <IconCount id="gold" value={part.goldCost} size={16} label={`골드 ${part.goldCost}`} />
                  </span>
                </button>
              )}
              {!part.max && !part.affordable && gold < part.goldCost ? (
                <p className="yk-upgrade-note">골드가 부족합니다</p>
              ) : null}
            </section>
          );
        })}
      </div>
      {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
    </div>
  );
}

function Compare({ preview }: { preview: Preview }) {
  return (
    <div className="yk-info-stats mt-2 grid grid-cols-3 gap-1 text-center text-[11px] font-bold">
      <div className="yk-info-stat">
        생산 {preview.now.ratePerMin}→{preview.next.ratePerMin}/분
      </div>
      <div className="yk-info-stat">
        창 {preview.now.perfectPct}→{preview.next.perfectPct}%
      </div>
      <div className="yk-info-stat">
        {lookName(preview.now.look)}→{lookName(preview.next.look)}
      </div>
    </div>
  );
}
