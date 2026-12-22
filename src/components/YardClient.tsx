"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BUILDING_META, type BuildingId, type JobId } from "@/src/lib/balance";
import { BRAND_LINEUP, COMPANY } from "@/src/lib/company";
import { LOTS, REGION_META, type RegionId, type RegionStatus } from "@/src/lib/layout";
import { canAfford, type CollectKind, type Cost } from "@/src/lib/materials";
import type { CameraCue } from "@/src/game/yard/YardCamera";
import type { SelectTarget } from "@/src/game/yard/YardCanvas";
import Image from "next/image";
import { BrandLogo } from "./BrandLogo";
import { ProfileAvatar } from "./ProfileAvatar";
import { RankingBoard } from "./RankingBoard";
import { CostIcons, GameIcon, IconCount } from "./GameIcon";

const YardStage2D = dynamic(
  () => import("@/src/game/yard/YardStage2D").then((mod) => mod.YardStage2D),
  { ssr: false },
);

const GUIDE_KEY = "yk-base-guide-v1";
const GUIDE_STEPS = [
  {
    title: "재료 수거",
    body: "더미 위의 수거 표시를 누르면 흙·골재·철근을 모읍니다. 하단의 예전 수거 버튼은 없습니다.",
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
    title: "방어 티켓",
    body: "하단 방어에서 출동 티켓을 써서 기지를 지킵니다. 티켓은 시간이 지나면 다시 차고, 미접속해도 줄지 않습니다.",
  },
] as const;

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
    officeLevel: number;
    hangarLevel: number;
    workshopLevel: number;
    warehouseLevel: number;
    excavatorLevel: number;
    officeBuilt: boolean;
    hangarBuilt: boolean;
    workshopBuilt: boolean;
    warehouseBuilt: boolean;
    unlockedRegions: string[];
    upgrades: {
      office: string | null;
      hangar: string | null;
      workshop: string | null;
      warehouse: string | null;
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
  };
  gravelIdle: IdleBank;
  steelIdle: IdleBank;
  truck: IdleBank;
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
    parts: Array<{
      id: string;
      level: number;
      max: boolean;
      cost: Cost;
      costLabel: string;
      affordable: boolean;
      durationMs: number;
      upgrading: boolean;
      upgradingUntil: string | null;
    }>;
  }>;
  shop: Array<{
    boxId: "standard" | "premium";
    name: string;
    hint: string;
    image: string;
    held: number;
    dirtCost: Cost;
    dirtCostLabel: string;
    goldCost: number;
    diamondCost: number;
    canBuyDirt: boolean;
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
    image: string;
    duplicate: boolean;
    copies: number;
    level: number;
  };
  market: Array<{
    material: "dirt" | "gravel" | "steel";
    name: string;
    amount: number;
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

const PART_LABEL: Record<string, string> = {
  engine: "엔진",
  hydraulics: "유압",
  attachment: "작업장치",
  drive: "주행부",
};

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
  const [gearTab, setGearTab] = useState<"codex" | "box">("codex");
  const [selectedGearKey, setSelectedGearKey] = useState<string | null>(null);
  const [lastPull, setLastPull] = useState<YardState["lastPull"] | null>(null);
  const [marketOpen, setMarketOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [jobsOpen, setJobsOpen] = useState(false);
  const [rankingOpen, setRankingOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [missionHistoryOpen, setMissionHistoryOpen] = useState(false);
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [guideStep, setGuideStep] = useState<number | null>(null);
  const [cameraCue, setCameraCue] = useState<CameraCue | null>(null);
  const [revealRegion, setRevealRegion] = useState<string | null>(null);
  const [emphasizeRegion, setEmphasizeRegion] = useState<string | null>(null);
  const [focusRegion, setFocusRegion] = useState<RegionId | null>(null);
  const [highlightLot, setHighlightLot] = useState<BuildingId | null>(null);
  const cueToken = useRef(0);
  const prevRef = useRef<YardState | null>(null);
  const timers = useRef<number[]>([]);
  const collectingRef = useRef(false);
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
      setFocusRegion(regionId);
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
      setFocusRegion(region.id);
      setEmphasizeRegion(region.unlockable || region.status === "locked" ? region.id : null);
      bumpCue(center, region.unlocked ? 0.46 : 0.82, true);
      if (region.unlockable) {
        setSheetOpen(true);
      } else if (region.status === "locked") {
        showToast(region.hint);
      } else if (region.foundation) {
        const built =
          region.foundation === "workshop"
            ? Boolean(state?.yard.workshopBuilt)
            : region.foundation === "hangar"
              ? Boolean(state?.yard.hangarBuilt)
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
      setFocusRegion(regionId);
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
    const timer = window.setInterval(() => {
      setNow(Date.now());
      void load();
    }, 2000);
    return () => {
      window.clearTimeout(boot);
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

  const liveTruck = useMemo(() => {
    if (!state) return 0;
    return liveCount(
      state.truck.bank,
      state.truck.lastAt,
      state.truck.ratePerSec,
      state.truck.pileCap,
      state.truck.paused,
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

  const activeMission = useMemo(() => {
    if (!state?.missions?.length) return null;
    return state.missions.find((mission) => mission.active) ?? null;
  }, [state]);

  const activeMissionGap = useMemo(() => {
    if (!activeMission) return null;
    return activeMission.requirements.find((req) => !req.met)?.label ?? null;
  }, [activeMission]);

  const readyRepeat = useMemo(() => {
    return (state?.repeatGoals ?? []).find((goal) => goal.ready) ?? state?.repeatGoals?.[0] ?? null;
  }, [state]);

  function closeSheets() {
    setMissionsOpen(false);
    setJobsOpen(false);
    setShopOpen(false);
    setMarketOpen(false);
    setRankingOpen(false);
    setMenuOpen(false);
    setSelected(null);
    setSelectedMachineId(null);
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
      const built =
        jump.buildingId === "office"
          ? state.yard.officeBuilt
          : jump.buildingId === "hangar"
            ? state.yard.hangarBuilt
            : jump.buildingId === "warehouse"
              ? state.yard.warehouseBuilt
              : state.yard.workshopBuilt;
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
      if (state.energy.tickets <= 0) {
        showToast("출동 티켓이 부족합니다");
        return;
      }
      router.push("/defense");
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

  async function buyGearBox(boxId: string, payWith: "dirt" | "gold" | "diamond") {
    const data = await post("/api/yard/shop", { action: "buy", boxId, payWith });
    if (data) {
      applyState(data as YardState);
      showToast(payWith === "diamond" ? "다이아로 장비상자를 샀습니다" : "장비상자를 샀습니다");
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
        showToast(
          pull.duplicate
            ? `${pull.name} 중복 · 중복 ${pull.copies}개`
            : `${pull.name} 수집`,
        );
      }
    }
  }

  async function upgradeGear(gearId: string, grade: string) {
    const data = await post("/api/yard/gear", { gearId, grade });
    if (data) {
      applyState(data as YardState);
      showToast("장비를 강화했습니다");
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

  function onSelect(id: SelectTarget) {
    if (id === "collector") {
      void collect("dirt");
      return;
    }
    if (id === "truck") {
      void collect("truck");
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
    setSelected(id);
  }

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
    <main className="relative mx-auto h-dvh w-full max-w-md overflow-hidden bg-[#4ebaf5]">
      <div className="absolute inset-0">
        <YardStage2D
          yard={state.yard}
          idleFill={liveDirt / Math.max(1, state.idle.pileCap)}
          truckFill={liveTruck / Math.max(1, state.truck.pileCap)}
          gravelFill={liveGravel / Math.max(1, state.gravelIdle.pileCap)}
          steelFill={liveSteel / Math.max(1, state.steelIdle.pileCap)}
          salvageReady={state.salvage.ready || salvageWait <= 0}
          ownedBrandIds={(state.fleet ?? [])
            .filter((brand) => brand.owned)
            .map((brand) => brand.id)}
          harvest={{
            dirt: { amount: liveDirt, cap: state.idle.pileCap },
            truck: { amount: liveTruck, cap: state.truck.pileCap },
            gravel: { amount: liveGravel, cap: state.gravelIdle.pileCap },
            steel: { amount: liveSteel, cap: state.steelIdle.pileCap },
            salvage: {
              amount:
                state.salvage.reward.dirt + state.salvage.reward.gravel + state.salvage.reward.steel,
              cap: Math.max(
                1,
                state.salvage.reward.dirt + state.salvage.reward.gravel + state.salvage.reward.steel,
              ),
            },
          }}
          onHarvest={(kind) => void collect(kind)}
          upgradeReady={Object.fromEntries(
            state.buildings.map((building) => [
              building.id,
              Boolean(building.built && building.canUpgrade && !building.upgradingUntil),
            ]),
          )}
          nextBuild={state.nextBuild}
          cameraLimits={state.camera}
          cameraCue={cameraCue}
          unlockableRegions={unlockableIds}
          revealRegion={revealRegion}
          emphasizeRegion={emphasizeRegion}
          highlightLot={highlightLot}
          worldUiHidden={Boolean(
            selected ||
              selectedMachineId ||
              shopOpen ||
              marketOpen ||
              missionsOpen ||
              jobsOpen ||
              rankingOpen ||
              menuOpen ||
              sheetOpen ||
              guideStep != null,
          )}
          onSelect={onSelect}
        />
      </div>

      <div className="yk-top-hud pointer-events-none absolute inset-x-0 top-0">
        <header className="yk-play-header pointer-events-auto">
          <div className="yk-play-profile">
            <ProfileAvatar nickname={nickname} image={profileImage} />
            <div className="yk-play-identity">
              <strong>{nickname}</strong>
              <span>소장</span>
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
                방어 랭킹
              </button>
              <a href={COMPANY.homepage} target="_blank" rel="noreferrer">
                YK건기 홈페이지
              </a>
              <p className="yk-play-menu-note">
                <GameIcon id="diamond" size={14} /> 다이아는 방어 보상 · 상자 · 즉시 완료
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
          <div className="yk-res-group is-materials" aria-label="재료">
            <span className="yk-res-slot">
              <IconCount
                id="dirt"
                value={state.yard.dirt}
                cap={state.yard.cap}
                size={16}
                label={`흙 ${state.yard.dirt}/${state.yard.cap}`}
              />
            </span>
            <span className="yk-res-slot">
              <IconCount
                id="gravel"
                value={state.yard.gravel}
                cap={state.yard.cap}
                size={16}
                label={`골재 ${state.yard.gravel}/${state.yard.cap}`}
              />
            </span>
            <span className="yk-res-slot">
              <IconCount
                id="steel"
                value={state.yard.steel}
                cap={state.yard.cap}
                size={16}
                label={`철근 ${state.yard.steel}/${state.yard.cap}`}
              />
            </span>
          </div>
          <div className="yk-res-group is-vitals" aria-label="행동력과 티켓">
            <span className="yk-res-slot">
              <IconCount
                id="stamina"
                value={state.energy.stamina}
                cap={state.energy.staminaMax}
                size={16}
                label={`행동력 ${state.energy.stamina}/${state.energy.staminaMax}`}
              />
              <small>
                {state.energy.stamina < state.energy.staminaMax
                  ? waitLabel(state.energy.staminaNextMs)
                  : "가득"}
              </small>
            </span>
            <span className="yk-res-slot">
              <IconCount
                id="ticket"
                value={state.energy.tickets}
                cap={state.energy.ticketMax}
                size={16}
                label={`출동 티켓 ${state.energy.tickets}/${state.energy.ticketMax}`}
              />
              <small>
                {state.energy.tickets < state.energy.ticketMax
                  ? waitLabel(state.energy.ticketNextMs)
                  : "가득"}
              </small>
            </span>
          </div>
          <div className="yk-res-group is-currency" aria-label="재화">
            <span className="yk-res-slot is-gold">
              <IconCount id="gold" value={state.yard.gold ?? 0} size={16} label={`골드 ${state.yard.gold ?? 0}`} />
              <small>골드</small>
            </span>
            <span className="yk-res-slot is-diamond">
              <IconCount
                id="diamond"
                value={state.yard.diamonds ?? 0}
                size={16}
                label={`다이아 ${state.yard.diamonds ?? 0}`}
              />
              <small>다이아</small>
            </span>
          </div>
        </div>

        <div className="yk-play-below">
          <div className="yk-play-mission-slot pointer-events-auto">
            {activeMission ? (
              <button
                type="button"
                className={`yk-mission-strip${activeMission.ready ? " is-ready" : ""}`}
                onClick={() => {
                  if (activeMission.ready) {
                    void claimMission(activeMission.id);
                    return;
                  }
                  goMissionJump(activeMission.nextJump);
                }}
              >
                <span className="yk-mission-strip-eyebrow">
                  {activeMission.ready ? "미션 수령 가능" : "진행 중 미션"}
                </span>
                <span className="yk-mission-strip-title">{activeMission.title}</span>
                <span className="yk-mission-strip-sub">
                  {activeMission.ready
                    ? activeMission.unlockBrand
                      ? `${activeMission.unlockBrand.brandKo} 해제 · 탭해서 수령`
                      : "탭해서 수령"
                    : activeMissionGap
                      ? `다음 · ${activeMissionGap} · 탭해서 이동`
                      : activeMission.summary}
                </span>
              </button>
            ) : readyRepeat ? (
              <button
                type="button"
                className={`yk-mission-strip${readyRepeat.ready ? " is-ready" : ""}`}
                onClick={() => {
                  if (readyRepeat.ready) {
                    void claimRepeat(readyRepeat.id);
                    return;
                  }
                  setMissionsOpen(true);
                }}
              >
                <span className="yk-mission-strip-eyebrow">
                  {readyRepeat.ready ? "반복 목표 수령 가능" : "반복 목표"}
                </span>
                <span className="yk-mission-strip-title">{readyRepeat.title}</span>
                <span className="yk-mission-strip-sub">
                  {readyRepeat.current}/{readyRepeat.target} · {readyRepeat.rewardLabel} · 날짜와 상관없이 기다립니다
                </span>
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {celebrate ? <div className="yk-burst pointer-events-none" /> : null}
      {toast ? <div className="yk-toast">{toast}</div> : null}

      <div className="yk-bottom-stack pointer-events-none absolute inset-x-0 bottom-0 p-3">
        {!selected && !selectedMachineId && !missionsOpen && !shopOpen && !marketOpen && !jobsOpen ? (
          <div className="pointer-events-auto mb-2">
            <div className="yk-region-strip">
              {state.regions.map((region, index) => (
                <button
                  key={region.id}
                  type="button"
                  className={`yk-region-chip yk-region-${region.status}${
                    state.unlockableRegion === region.id ? " yk-region-pulse" : ""
                  }${focusRegion === region.id ? " is-focus" : ""}`}
                  title={region.hint}
                  onClick={() => focusRegionView(region)}
                >
                  <span className="yk-region-dot" />
                  <span className="yk-region-name">{region.name.replace(" 마당", "").replace(" 부지", "")}</span>
                  {index < state.regions.length - 1 ? <span className="yk-region-rail" /> : null}
                </button>
              ))}
            </div>
            {unlockTarget ? (
              <button
                type="button"
                className="yk-unlock-banner mt-2"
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
            ) : null}
          </div>
        ) : null}
        {selected === "excavator" ? (
          <div className="yk-panel yk-machine-panel mb-2 overflow-y-auto px-4 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black">얀마 굴착기</h2>
                <p className="text-xs text-slate-700">YK건기 YANMAR · 자동 굴착과 타이밍 창</p>
              </div>
              <button className="text-sm font-black" type="button" onClick={() => setSelected(null)}>
                닫기
              </button>
            </div>
            <p className="mt-2 text-sm font-bold">장비 레벨 {state.excavator.level}</p>
            <Compare preview={state.excavator.preview} />
            <p className="mt-2 text-xs font-bold text-slate-600">
              수집한 장비는 모든 중장비와 방어에 함께 적용됩니다. 장비 탭의 도감에서 강화하세요.
            </p>
            <div className="mt-2 grid gap-2">
              {(state.machines.find((machine) => machine.brandId === "yanmar")?.parts ?? []).map((part) => (
                <button
                  key={part.id}
                  className="yk-btn w-full text-sm"
                  type="button"
                  disabled={part.max || Boolean(part.upgradingUntil)}
                  onClick={() => void upgradePart("yanmar", part.id)}
                >
                  {part.upgradingUntil
                    ? `${PART_LABEL[part.id]} 강화 중 · ${Math.max(0, Math.ceil((Date.parse(part.upgradingUntil) - now) / 1000))}초`
                    : part.max
                      ? `${PART_LABEL[part.id]} 최대`
                      : (
                        <>
                          {PART_LABEL[part.id]} Lv{part.level} · <CostIcons cost={part.cost} />
                        </>
                      )}
                </button>
              ))}
            </div>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {selectedBuilding ? (
          <div className="yk-panel yk-machine-panel mb-2 overflow-y-auto px-4 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black">{BUILDING_META[selectedBuilding.id].name}</h2>
                <p className="text-xs text-slate-700">{BUILDING_META[selectedBuilding.id].promo}</p>
              </div>
              <button className="text-sm font-black" type="button" onClick={() => setSelected(null)}>
                닫기
              </button>
            </div>
            <p className="mt-2 text-sm font-bold">
              {selectedBuilding.built
                ? `레벨 ${selectedBuilding.level} / 최대 ${selectedBuilding.maxLevel}`
                : "빈 기초"}
            </p>
            {selectedBuilding.built && selectedBuilding.id !== "office" ? (
              <p className="text-xs font-bold text-slate-600">
                최대 레벨은 사무소 Lv과 같습니다. 사무소를 올리면 한도가 풀립니다.
              </p>
            ) : null}
            {preview ? <Compare preview={preview} /> : null}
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
                  className="yk-btn mt-2 w-full text-sm"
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
                  기다리면 무료로 끝납니다. 다이아는 방어에서 얻고, 쓰지 않아도 줄지 않습니다.
                </p>
              </>
            ) : selectedBuilding.built ? (
              <>
                {!selectedBuilding.atMax ? (
                  <p className="mt-2 text-xs font-bold text-slate-700">
                    다음 업그레이드 {waitLabel(selectedBuilding.durationMs)} · 기다리면 무료입니다.
                  </p>
                ) : null}
                <button
                  className="yk-btn mt-2 w-full"
                  type="button"
                  disabled={
                    selectedBuilding.atMax ||
                    !selectedBuilding.reqsMet ||
                    !selectedBuilding.affordable
                  }
                  onClick={() => void upgrade()}
                >
                  {selectedBuilding.atMax
                    ? selectedBuilding.id === "office"
                      ? `최대 레벨 Lv${selectedBuilding.maxLevel}`
                      : `사무소 한도 · 최대 Lv${selectedBuilding.maxLevel}`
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
                <button className="yk-btn yk-btn-red mt-2 w-full" type="button" onClick={() => void build()}>
                  건설 · <CostIcons cost={selectedBuilding.cost} /> · {waitLabel(selectedBuilding.durationMs)}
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
                    <div key={machine.brandId} className="rounded-xl border-2 border-slate-800 px-2 py-2">
                      <p className="text-xs font-black">
                        {machine.brandEn} {machine.category}
                      </p>
                      <p className="text-[11px] text-slate-700">{machine.blurb}</p>
                      <div className="mt-1 grid grid-cols-2 gap-1">
                        {machine.parts.map((part) => (
                          <button
                            key={part.id}
                            className="yk-btn text-[11px]"
                            type="button"
                            disabled={part.max || Boolean(part.upgradingUntil)}
                            onClick={() => void upgradePart(machine.brandId, part.id)}
                          >
                            {part.upgradingUntil
                              ? `${PART_LABEL[part.id]} 중`
                              : `${PART_LABEL[part.id]} ${part.level}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            ) : null}
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {missionsOpen ? (
          <div className="yk-panel yk-mission-panel mb-2 overflow-y-auto px-3 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black">기지 미션</h2>
                <p className="text-xs text-slate-700">
                  얀마는 처음부터 있습니다. 다음 브랜드는 미션을 완료하면 들어옵니다. 외곽과 방어까지 한 줄로 이어집니다.
                </p>
              </div>
              <button className="text-sm font-black" type="button" onClick={() => setMissionsOpen(false)}>
                닫기
              </button>
            </div>
            <div className="mt-2 grid gap-2">
              {(state.missions ?? [])
                .filter((mission) => mission.active)
                .map((mission) => (
                  <div key={mission.id} className="yk-mission-card is-active">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-black">{mission.title}</p>
                        <p className="text-[11px] text-slate-700">{mission.summary}</p>
                      </div>
                      <span className="text-[10px] font-black text-slate-600">
                        {mission.ready ? "수령" : "진행"}
                      </span>
                    </div>
                    {mission.unlockBrand ? (
                      <p className="mt-1 text-[11px] font-bold text-[var(--yk-blue)]">
                        보상 · {mission.unlockBrand.brandKo} {mission.unlockBrand.category}
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] font-bold text-[var(--yk-blue)]">
                        보상 · {mission.id === "kleemann-finish" ? "라인업 완성" : "기지 숙련"}
                      </p>
                    )}
                    <ul className="mt-1 grid gap-0.5">
                      {mission.requirements.map((req) => (
                        <li key={req.label}>
                          <button
                            type="button"
                            className={`text-left text-[11px] font-bold${
                              req.met ? " text-emerald-700" : " text-slate-600"
                            }`}
                            onClick={() => {
                              if (!req.met) goMissionJump(req.jump);
                            }}
                          >
                            {req.met ? "✓" : "○"} {req.label}
                            {!req.met ? " · 바로가기" : ""}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="yk-btn yk-btn-red mt-2 w-full text-sm"
                      disabled={!mission.ready}
                      onClick={() => void claimMission(mission.id)}
                    >
                      {mission.ready
                        ? mission.unlockBrand
                          ? "미션 완료 · 중장비 해제"
                          : "미션 완료"
                        : "조건 진행 중"}
                    </button>
                    {!mission.ready ? (
                      <button
                        type="button"
                        className="yk-btn mt-1 w-full text-sm"
                        onClick={() => goMissionJump(mission.nextJump)}
                      >
                        다음 조건으로 이동
                      </button>
                    ) : null}
                  </div>
                ))}
            </div>
            {(state.repeatGoals ?? []).length ? (
              <div className="mt-3 grid gap-2">
                <p className="text-xs font-black">반복 목표</p>
                <p className="text-[11px] font-bold text-slate-700">
                  미션을 마친 뒤에도 누적으로 이어집니다. 하루를 건너뛰어도 목표가 사라지거나 줄어들지 않습니다.
                </p>
                {(state.repeatGoals ?? []).map((goal) => (
                  <div key={goal.id} className={`yk-mission-card${goal.ready ? " is-active" : ""}`}>
                    <p className="text-sm font-black">{goal.title}</p>
                    <p className="text-[11px] text-slate-700">
                      {goal.current}/{goal.target} · <GameIcon id="gold" size={14} /> {goal.gold}
                      {goal.boxes ? ` · 상자 ${goal.boxes}` : ""}
                    </p>
                    <button
                      type="button"
                      className="yk-btn mt-2 w-full text-sm"
                      disabled={!goal.ready}
                      onClick={() => void claimRepeat(goal.id)}
                    >
                      {goal.ready ? "반복 목표 수령" : "누적 진행 중"}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[11px] font-bold text-slate-600">
                열두 미션을 마치면 누적 반복 목표가 열립니다.
              </p>
            )}
            <button
              type="button"
              className="yk-btn mt-2 w-full text-xs"
              onClick={() => setMissionHistoryOpen((open) => !open)}
            >
              {missionHistoryOpen ? "다른 미션 접기" : "완료·잠긴 미션 보기"}
            </button>
            {missionHistoryOpen ? (
              <div className="mt-2 grid gap-2">
                {(state.missions ?? [])
                  .filter((mission) => !mission.active)
                  .map((mission) => (
                    <div
                      key={mission.id}
                      className={`yk-mission-card${mission.completed ? " is-done" : ""}${
                        mission.locked ? " is-locked" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-black">{mission.title}</p>
                        <span className="text-[10px] font-black text-slate-600">
                          {mission.completed ? "완료" : "잠김"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-700">{mission.summary}</p>
                    </div>
                  ))}
              </div>
            ) : null}
            <div className="mt-3 border-t-2 border-slate-800 pt-2">
              <p className="text-xs font-black">보유 중장비</p>
              <div className="mt-1 grid grid-cols-2 gap-1">
                {(state.fleet ?? state.unlockedBrands).map((brand) => (
                  <button
                    key={brand.id}
                    type="button"
                    className="yk-btn text-[11px]"
                    disabled={"owned" in brand ? !brand.owned : false}
                    onClick={() => {
                      setMissionsOpen(false);
                      setJobsOpen(false);
                      setShopOpen(false);
                      setMarketOpen(false);
                      setRankingOpen(false);
                      setSelected(null);
                      setSelectedMachineId(brand.id);
                    }}
                  >
                    {brand.brandKo}
                    <br />
                    {brand.category}
                  </button>
                ))}
              </div>
            </div>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {jobsOpen ? (
          <div className="yk-panel yk-jobs-panel mb-2 overflow-y-auto px-3 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black">현장 작업</h2>
                <p className="text-xs text-slate-700">
                  <IconCount id="stamina" value={state.energy.jobCost} size={16} label={`행동력 ${state.energy.jobCost}`} /> · 계약 브랜드로 출동
                </p>
              </div>
              <button className="text-sm font-black" type="button" onClick={() => setJobsOpen(false)}>
                닫기
              </button>
            </div>
            <div className="mt-2 grid gap-2">
              {openJobs.length ? (
                openJobs.map((job) =>
                  state.energy.stamina >= state.energy.jobCost ? (
                    <Link
                      key={job.id}
                      href={`/job/${job.id}`}
                      className="yk-btn yk-btn-red flex min-h-12 flex-col items-start justify-center px-3 py-2 text-sm"
                    >
                      <span className="font-black">{job.name}</span>
                      <span className="text-[11px] font-bold opacity-90">{job.dispatch.label}</span>
                    </Link>
                  ) : (
                    <button key={job.id} type="button" className="yk-btn w-full text-left text-sm" disabled>
                      <span className="block font-black">{job.name}</span>
                      <span className="block text-[11px] font-bold">{job.dispatch.label} · 행동력 부족</span>
                    </button>
                  ),
                )
              ) : (
                <p className="text-sm font-bold text-slate-700">열린 현장이 없습니다</p>
              )}
            </div>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {selectedMachine ? (
          <div className="yk-panel yk-machine-panel mb-2 overflow-y-auto px-4 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black">
                  {selectedMachine.brandKo} {selectedMachine.category}
                </h2>
                <p className="text-xs text-slate-700">
                  {selectedMachine.brandEn} · {selectedMachine.blurb}
                </p>
              </div>
              <button
                className="text-sm font-black"
                type="button"
                onClick={() => setSelectedMachineId(null)}
              >
                닫기
              </button>
            </div>
            <p className="mt-2 text-xs font-bold text-slate-600">
              장비 효과는 도감 등급과 레벨로 전체에 적용됩니다.
            </p>
            <p className="mt-2 text-xs font-black">부품 업그레이드</p>
            <div className="mt-1 grid gap-2">
              {selectedMachine.parts.map((part) => (
                <button
                  key={part.id}
                  className="yk-btn w-full text-sm"
                  type="button"
                  disabled={part.max || Boolean(part.upgradingUntil)}
                  onClick={() => void upgradePart(selectedMachine.brandId, part.id)}
                >
                  {part.upgradingUntil
                    ? `${PART_LABEL[part.id]} 강화 중 · ${Math.max(0, Math.ceil((Date.parse(part.upgradingUntil) - now) / 1000))}초`
                    : part.max
                      ? `${PART_LABEL[part.id]} 최대`
                      : (
                        <>
                          {PART_LABEL[part.id]} Lv{part.level} · <CostIcons cost={part.cost} />
                        </>
                      )}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="yk-btn mt-2 w-full text-sm"
              onClick={() => {
                setSelectedMachineId(null);
                setShopOpen(true);
              }}
            >
              장비 도감·상자
            </button>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {shopOpen ? (
          <div className="yk-panel yk-shop-panel mb-2 overflow-y-auto px-3 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black">YK건기 장비 도감</h2>
                <p className="text-xs text-slate-700">
                  장비상자를 열어 붐·암·버켓·브레이커·집게·트랙을 모읍니다. 같은 등급 중복과 골드로 강화합니다.
                  다이아는 방어에서 얻고, 장비상자 구매와 건설 즉시 완료에 씁니다.
                </p>
              </div>
              <button className="text-sm font-black" type="button" onClick={() => setShopOpen(false)}>
                닫기
              </button>
            </div>
            <div className="yk-gear-tabs mt-2">
              <button
                type="button"
                className={`yk-btn text-xs${gearTab === "codex" ? " is-on" : ""}`}
                onClick={() => setGearTab("codex")}
              >
                도감 {state.gearCodex ? `${state.gearCodex.collected}/${state.gearCodex.total}` : ""}
              </button>
              <button
                type="button"
                className={`yk-btn text-xs${gearTab === "box" ? " is-on" : ""}`}
                onClick={() => setGearTab("box")}
              >
                장비상자
              </button>
            </div>
            {gearTab === "codex" ? (
              <>
                <p className="mt-2 text-[11px] font-bold text-slate-700">
                  강화 규칙: 같은 장비·같은 등급의 중복이 필요합니다. 첫 장은 수집이고, 이후 장이 중복입니다.
                  Lv.N에서 다음 레벨로 올릴 때 중복 N개와 골드가 듭니다. 골드는 재료 상점에서 흙을 팔아 모을 수 있습니다.
                </p>
                {(["붐", "암", "버켓", "브레이커", "집게", "트랙"] as const).map((partName) => {
                  const rows = (state.gear ?? []).filter((item) => item.partName === partName);
                  return (
                    <div key={partName} className="yk-codex-group mt-2">
                      <p className="text-xs font-black">{partName}</p>
                      <div className="yk-codex-grid">
                        {rows.map((item) => {
                          const key = `${item.gearId}:${item.grade}`;
                          return (
                            <button
                              key={key}
                              type="button"
                              className={`yk-codex-cell${item.locked ? " is-locked" : ""}${
                                selectedGearKey === key ? " is-on" : ""
                              }`}
                              style={{ borderColor: item.gradeColor }}
                              onClick={() => setSelectedGearKey(key)}
                            >
                              <Image src={item.image} alt={item.name} width={96} height={64} />
                              <span style={{ color: item.gradeColor }}>{item.gradeName}</span>
                              <span>
                                {item.locked ? "미수집" : `Lv.${item.level} · 중복 ${item.copies}`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                {(() => {
                  const selected = (state.gear ?? []).find(
                    (item) => `${item.gearId}:${item.grade}` === selectedGearKey,
                  );
                  if (!selected) {
                    return (
                      <p className="mt-2 text-[11px] font-bold text-slate-600">
                        도감 칸을 누르면 수집 상태와 강화 조건이 나옵니다.
                      </p>
                    );
                  }
                  return (
                    <div className="yk-gear-collect-card mt-2" style={{ borderColor: selected.gradeColor }}>
                      <Image src={selected.image} alt={selected.name} width={96} height={64} />
                      <div>
                        <p className="text-xs font-black" style={{ color: selected.gradeColor }}>
                          {selected.name} · {selected.locked ? "미수집" : `Lv.${selected.level}`}
                        </p>
                        <p className="text-[11px] font-bold text-slate-700">
                          중복 {selected.copies} · {selected.effect} · {selected.defenseEffect}
                        </p>
                        <button
                          type="button"
                          className="yk-btn mt-1 w-full text-[11px]"
                          disabled={!selected.canUpgrade}
                          onClick={() => void upgradeGear(selected.gearId, selected.grade)}
                        >
                          {selected.locked
                            ? "장비상자를 열어 수집"
                            : selected.maxed
                              ? "최대 레벨"
                              : (
                                <>
                                  강화 · 중복 {selected.needCopies} · <GameIcon id="gold" size={14} /> {selected.needGold}
                                </>
                              )}
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </>
            ) : (
              <>
                <p className="mt-2 text-[11px] font-bold text-slate-700">
                  일반 상자는 흙 14 · 골드 18 · 다이아 2, 상급 상자는 골드 72 또는 다이아 5입니다.
                  방어를 마치면 일반 장비상자와 다이아가 들어옵니다. 다이아는 미접속해도 줄지 않습니다.
                </p>
                {lastPull ? (
                  <div className="yk-gear-collect-card mt-2">
                    <Image src={lastPull.image} alt={lastPull.name} width={96} height={64} />
                    <div>
                      <p className="text-xs font-black">방금 나온 장비</p>
                      <p className="text-[11px] font-bold">
                        {lastPull.name} · {lastPull.gradeName} ·{" "}
                        {lastPull.duplicate ? `중복 ${lastPull.copies}` : "첫 수집"}
                      </p>
                    </div>
                  </div>
                ) : null}
                <div className="yk-box-list mt-2">
                  {(state.shop ?? []).map((box) => (
                    <div key={box.boxId} className="yk-box-card">
                      <Image src={box.image} alt={box.name} width={160} height={96} />
                      <div>
                        <p className="text-xs font-black">
                          {box.name} · 보유 {box.held}
                        </p>
                        <p className="text-[11px] font-bold text-slate-700">{box.hint}</p>
                        <p className="text-[11px] font-bold">
                          {box.rates.map((rate) => (
                            <span key={rate.grade} style={{ color: rate.color, marginRight: 6 }}>
                              {rate.name} {rate.weight}%
                            </span>
                          ))}
                        </p>
                        <div className="mt-1 grid gap-1">
                          {box.dirtCostLabel ? (
                            <button
                              type="button"
                              className="yk-btn w-full text-[11px]"
                              disabled={!box.canBuyDirt}
                              onClick={() => void buyGearBox(box.boxId, "dirt")}
                            >
                              사기 <CostIcons cost={box.dirtCost} />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="yk-btn w-full text-[11px]"
                            disabled={!box.canBuyGold}
                            onClick={() => void buyGearBox(box.boxId, "gold")}
                          >
                              사기 <GameIcon id="gold" size={16} /> {box.goldCost}
                          </button>
                          <button
                            type="button"
                            className="yk-btn w-full text-[11px]"
                            disabled={!box.canBuyDiamond}
                            onClick={() => void buyGearBox(box.boxId, "diamond")}
                          >
                            사기 <GameIcon id="diamond" size={16} /> {box.diamondCost}
                          </button>
                          <button
                            type="button"
                            className="yk-btn w-full text-[11px]"
                            disabled={!box.canOpen}
                            onClick={() => void openGearBox(box.boxId)}
                          >
                            {box.held > 0 ? `상자 열기 · ${box.held}개` : "보유 상자 없음"}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {marketOpen ? (
          <div className="yk-panel yk-shop-panel mb-2 overflow-y-auto px-3 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black">YK건기 재료 상점</h2>
                <p className="text-xs text-slate-700">
                  재료를 팔아 골드를 얻거나, 골드로 재료를 삽니다. 판매가가 구매가보다 낮습니다.
                  다이아는 여기서 거래하지 않습니다. 방어에서 모아 장비 탭에서 쓰세요.
                </p>
              </div>
              <button className="text-sm font-black" type="button" onClick={() => setMarketOpen(false)}>
                닫기
              </button>
            </div>
            <div className="yk-market-list mt-2">
              {(state.market ?? []).map((item) => (
                <div key={item.material} className="yk-market-card">
                  <p className="text-xs font-black">
                    <IconCount id={item.material} value={item.held} label={`${item.name} 보유 ${item.held}`} />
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
            className={`yk-btn yk-btn-purple text-xs${missionsOpen ? " is-on" : ""}`}
            onClick={() => {
              setSelected(null);
              setSelectedMachineId(null);
              setShopOpen(false);
              setMarketOpen(false);
              setJobsOpen(false);
              setRankingOpen(false);
              setMenuOpen(false);
              setMissionsOpen((open) => !open);
            }}
          >
            미션
            {activeMission?.ready ? " · 수령" : ""}
          </button>
          <button
            type="button"
            className={`yk-btn text-xs${shopOpen ? " is-on" : ""}`}
            onClick={() => {
              setSelected(null);
              setSelectedMachineId(null);
              setMissionsOpen(false);
              setMarketOpen(false);
              setJobsOpen(false);
              setRankingOpen(false);
              setMenuOpen(false);
              setShopOpen((open) => !open);
            }}
          >
            장비
          </button>
          <button
            type="button"
            className={`yk-btn text-xs${marketOpen ? " is-on" : ""}`}
            onClick={() => {
              setSelected(null);
              setSelectedMachineId(null);
              setMissionsOpen(false);
              setShopOpen(false);
              setJobsOpen(false);
              setRankingOpen(false);
              setMenuOpen(false);
              setMarketOpen((open) => !open);
            }}
          >
            상점
          </button>
          <button
            type="button"
            className={`yk-btn text-xs${jobsOpen ? " is-on" : ""}`}
            onClick={() => {
              setSelected(null);
              setSelectedMachineId(null);
              setMissionsOpen(false);
              setShopOpen(false);
              setMarketOpen(false);
              setRankingOpen(false);
              setMenuOpen(false);
              setJobsOpen((open) => !open);
            }}
          >
            현장
            {openJobs.length ? ` · ${openJobs.length}` : ""}
          </button>
          {state.energy.tickets > 0 ? (
            <Link
              href="/defense"
              className="yk-btn yk-btn-red flex items-center justify-center text-center text-xs"
            >
              방어
              <br />
              <IconCount id="ticket" value={state.energy.tickets} size={16} label={`티켓 ${state.energy.tickets}`} />
            </Link>
          ) : (
            <button type="button" className="yk-btn text-xs" disabled>
              방어
              <br />
              {waitLabel(state.energy.ticketNextMs)}
            </button>
          )}
          <button
            type="button"
            className={`yk-btn yk-btn-blue text-xs${rankingOpen ? " is-on" : ""}`}
            onClick={() => {
              if (rankingOpen) {
                setRankingOpen(false);
                return;
              }
              setMenuOpen(false);
              openRanking();
            }}
          >
            랭킹
          </button>
        </div>
      </div>

      {rankingOpen ? (
        <div className="yk-sheet-backdrop" role="presentation" onClick={() => setRankingOpen(false)}>
          <div
            className="yk-sheet yk-rank-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="방어 랭킹"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300" />
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-black text-[var(--yk-red)]">YK건기 기지 방어</p>
                <h2 className="text-2xl font-black">방어 랭킹</h2>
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

function Compare({ preview }: { preview: Preview }) {
  return (
    <div className="mt-2 grid grid-cols-3 gap-1 text-center text-[11px] font-bold">
      <div className="rounded-xl bg-white/80 px-1 py-1">
        생산 {preview.now.ratePerMin}→{preview.next.ratePerMin}/분
      </div>
      <div className="rounded-xl bg-white/80 px-1 py-1">
        창 {preview.now.perfectPct}→{preview.next.perfectPct}%
      </div>
      <div className="rounded-xl bg-white/80 px-1 py-1">
        {lookName(preview.now.look)}→{lookName(preview.next.look)}
      </div>
    </div>
  );
}
