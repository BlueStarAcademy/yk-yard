"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BUILDING_META, type BuildingId, type JobId } from "@/src/lib/balance";
import { COMPANY } from "@/src/lib/company";
import { LOTS, REGION_META, type RegionId, type RegionStatus } from "@/src/lib/layout";
import { canAfford, type CollectKind, type Cost } from "@/src/lib/materials";
import type { CameraCue } from "@/src/game/yard/YardCamera";
import type { SelectTarget } from "@/src/game/yard/YardCanvas";
import Image from "next/image";
import { BrandLogo } from "./BrandLogo";
import { ResourceBar } from "./ResourceBar";

const YardCanvas = dynamic(
  () => import("@/src/game/yard/YardCanvas").then((mod) => mod.YardCanvas),
  { ssr: false },
);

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
    gearId: string;
    name: string;
    effect: string;
    defenseEffect: string;
    image: string;
    cost: Cost;
    costLabel: string;
    affordable: boolean;
    owned: number;
    level: number;
    copies: number;
  }>;
  gear: Array<{
    gearId: string;
    name: string;
    effect: string;
    defenseEffect: string;
    image: string;
    level: number;
    copies: number;
    owned: number;
    maxed: boolean;
    needCopies: number;
    needGold: number;
    needDiamonds: number;
    canUpgrade: boolean;
  }>;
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
  const min = Math.floor(sec / 60);
  const rest = sec % 60;
  return min > 0 ? `${min}분 ${rest}초` : `${rest}초`;
}

const PART_LABEL: Record<string, string> = {
  engine: "엔진",
  hydraulics: "유압",
  attachment: "작업장치",
  drive: "주행부",
};

function liveCount(bank: number, lastAt: string, rate: number, cap: number, paused: boolean, now: number) {
  if (paused || rate <= 0) return bank;
  const extra = Math.floor(((now - Date.parse(lastAt)) / 1000) * rate);
  return Math.min(cap, bank + Math.max(0, extra));
}

export function YardClient({ nickname }: { nickname: string }) {
  const router = useRouter();
  const [state, setState] = useState<YardState | null>(null);
  const [selected, setSelected] = useState<SelectTarget | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(Date.now());
  const [celebrate, setCelebrate] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [marketOpen, setMarketOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [jobsOpen, setJobsOpen] = useState(false);
  const [missionHistoryOpen, setMissionHistoryOpen] = useState(false);
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [cameraCue, setCameraCue] = useState<CameraCue | null>(null);
  const [revealRegion, setRevealRegion] = useState<string | null>(null);
  const [highlightLot, setHighlightLot] = useState<BuildingId | null>(null);
  const cueToken = useRef(0);
  const prevRef = useRef<YardState | null>(null);
  const timers = useRef<number[]>([]);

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

  const playUnlockSequence = useCallback(
    (regionId: RegionId, foundation: BuildingId | null) => {
      clearTimers();
      const center = REGION_META[regionId].center;
      bumpCue(center, 0.92, true);
      setRevealRegion(regionId);
      showToast(`${REGION_META[regionId].name} 개방!`);

      timers.current.push(
        window.setTimeout(() => {
          bumpCue(center, 0.72, true);
        }, 700),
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
        }, 1600),
      );

      timers.current.push(
        window.setTimeout(() => {
          setCameraCue(null);
          setCelebrate(false);
        }, 3200),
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
            showToast(`${REGION_META[ready].name}을 열 수 있습니다.`);
          }
        }
      }
      prevRef.current = next;
      setState(next);
    },
    [showToast],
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

  function jobLabel(jobId: string) {
    if (jobId === "load-dirt") return "흙 싣기";
    if (jobId === "crush-gravel") return "골재 파쇄";
    if (jobId === "stack-steel") return "철근 적재";
    return "현장 작업";
  }

  function closeSheets() {
    setMissionsOpen(false);
    setJobsOpen(false);
    setShopOpen(false);
    setMarketOpen(false);
    setSelected(null);
    setSelectedMachineId(null);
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

  function pileTone(amount: number, cap: number) {
    const ratio = amount / Math.max(1, cap);
    if (ratio >= 1) return " is-full";
    if (ratio >= 0.7) return " is-high";
    return "";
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

  async function buyGear(gearId: string) {
    const data = await post("/api/yard/shop", { gearId });
    if (data) {
      applyState(data as YardState);
      showToast("장비를 수집했습니다");
    }
  }

  async function upgradeGear(gearId: string) {
    const data = await post("/api/yard/gear", { gearId });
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
    if (state && state.energy.stamina < state.energy.collectCost) {
      showToast("행동력이 부족합니다.");
      return;
    }
    const data = await post("/api/yard/collect", { kind });
    if (!data) return;
    if (data.state) applyState(data.state);
    if ((data.collected ?? 0) > 0) showToast(`${data.label ?? "재료"} 수거`);
    else showToast(data.label ?? "아직 쌓인 재료가 적습니다.");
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
    <main className="relative mx-auto h-dvh w-full max-w-md overflow-hidden bg-[#8ed0f0]">
      <div className="absolute inset-0">
        <YardCanvas
          yard={state.yard}
          idleFill={liveDirt / Math.max(1, state.idle.pileCap)}
          truckFill={liveTruck / Math.max(1, state.truck.pileCap)}
          gravelFill={liveGravel / Math.max(1, state.gravelIdle.pileCap)}
          steelFill={liveSteel / Math.max(1, state.steelIdle.pileCap)}
          salvageReady={state.salvage.ready || salvageWait <= 0}
          nextBuild={state.nextBuild}
          cameraLimits={state.camera}
          cameraCue={cameraCue}
          unlockableRegions={unlockableIds}
          revealRegion={revealRegion}
          highlightLot={highlightLot}
          onSelect={onSelect}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 p-3">
        <div className="yk-hud pointer-events-auto px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <BrandLogo className="h-7 w-auto" />
            <a
              href={COMPANY.homepage}
              target="_blank"
              rel="noreferrer"
              className="yk-home-link"
            >
              YK건기 홈페이지
            </a>
          </div>
          <div className="mt-1 flex items-end justify-between gap-2 text-xs font-black">
            <div className="flex items-center gap-2">
              <span>{nickname} 소장</span>
              <Link href="/ranking" className="yk-rank-link">
                랭킹
              </Link>
            </div>
            <div className="text-right text-[10px] text-slate-600">
              흙 생산 {state.idle.ratePerMin}/분 {state.idle.paused ? "· 창고 가득" : ""}
            </div>
          </div>
          <div className="yk-energy mt-1">
            <span>
              행동력 {state.energy.stamina}/{state.energy.staminaMax}
              {state.energy.stamina < state.energy.staminaMax
                ? ` · ${waitLabel(state.energy.staminaNextMs)}`
                : ""}
            </span>
            <span>
              출동 티켓 {state.energy.tickets}/{state.energy.ticketMax}
              {state.energy.tickets < state.energy.ticketMax
                ? ` · ${waitLabel(state.energy.ticketNextMs)}`
                : ""}
            </span>
          </div>
          <div className="mt-1">
            <ResourceBar
              dirt={state.yard.dirt}
              gravel={state.yard.gravel}
              steel={state.yard.steel}
              cap={state.yard.cap}
              gold={state.yard.gold ?? 0}
              diamonds={state.yard.diamonds ?? 0}
            />
          </div>
          {activeMission ? (
            <button
              type="button"
              className={`yk-mission-strip mt-2${activeMission.ready ? " is-ready" : ""}`}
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
          ) : null}
        </div>

        <div className="yk-region-strip pointer-events-auto mt-2">
          {state.regions.map((region, index) => (
            <div
              key={region.id}
              className={`yk-region-chip yk-region-${region.status}${
                state.unlockableRegion === region.id ? " yk-region-pulse" : ""
              }`}
              title={region.hint}
            >
              <span className="yk-region-dot" />
              <span className="yk-region-name">{region.name.replace(" 마당", "").replace(" 부지", "")}</span>
              {index < state.regions.length - 1 ? <span className="yk-region-rail" /> : null}
            </div>
          ))}
        </div>

        {unlockTarget ? (
          <button
            type="button"
            className="yk-unlock-banner pointer-events-auto mt-2"
            onClick={() => setSheetOpen(true)}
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

      {celebrate ? <div className="yk-burst pointer-events-none" /> : null}
      {toast ? <div className="yk-toast">{toast}</div> : null}

      <div className="absolute inset-x-0 bottom-0 p-3">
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
              수집한 장비는 모든 중장비와 방어에 함께 적용됩니다. 상점 탭에서 강화하세요.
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
                      : `${PART_LABEL[part.id]} Lv${part.level} · ${part.costLabel}`}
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
              <p className="text-sm">
                {selectedBuilding.constructing ? "건설 중" : "업그레이드 중"} ·{" "}
                {Math.max(0, Math.ceil((Date.parse(selectedBuilding.upgradingUntil) - now) / 1000))}초
              </p>
            ) : selectedBuilding.built ? (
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
                      ? `재료 부족 · ${selectedBuilding.costLabel}`
                      : `업그레이드 · ${selectedBuilding.costLabel}`}
              </button>
            ) : (
              <button className="yk-btn yk-btn-red mt-2 w-full" type="button" onClick={() => void build()}>
                이 땅에 건설 · {selectedBuilding.costLabel}
              </button>
            )}
            {selectedBuilding.id === "hangar" && selectedBuilding.built ? (
              <div className="mt-2 grid max-h-72 gap-2 overflow-y-auto">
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
                <p className="text-xs text-slate-700">지금 할 일만 크게, 나머지는 접어둡니다</p>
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
                  행동력 {state.energy.jobCost} · 해금된 미니게임으로 재료를 법니다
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
                      className="yk-btn yk-btn-red flex min-h-12 items-center justify-between px-3 text-sm"
                    >
                      <span>{jobLabel(job.id)}</span>
                      <span className="text-[11px] font-bold opacity-90">출동</span>
                    </Link>
                  ) : (
                    <button key={job.id} type="button" className="yk-btn text-sm" disabled>
                      {jobLabel(job.id)} · 행동력 부족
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
              장비 효과는 수집 레벨로 전체에 적용됩니다.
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
                      : `${PART_LABEL[part.id]} Lv${part.level} · ${part.costLabel}`}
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
              장비 수집·강화
            </button>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {shopOpen ? (
          <div className="yk-panel yk-shop-panel mb-2 overflow-y-auto px-3 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black">YK건기 장비 수집</h2>
                <p className="text-xs text-slate-700">
                  같은 장비를 모아 골드·다이아로 강화합니다. 효과는 모든 중장비에 적용됩니다.
                </p>
              </div>
              <button className="text-sm font-black" type="button" onClick={() => setShopOpen(false)}>
                닫기
              </button>
            </div>
            <div className="yk-gear-collect mt-2">
              {(state.gear ?? []).map((item) => (
                <div key={item.gearId} className="yk-gear-collect-card">
                  <Image src={item.image} alt={item.name} width={96} height={64} />
                  <div>
                    <p className="text-xs font-black">
                      {item.name} · {item.level > 0 ? `Lv.${item.level}` : "미수집"}
                    </p>
                    <p className="text-[11px] font-bold text-slate-700">
                      중복 {item.copies} · {item.effect} · {item.defenseEffect}
                    </p>
                    <button
                      type="button"
                      className="yk-btn mt-1 w-full text-[11px]"
                      disabled={!item.canUpgrade}
                      onClick={() => void upgradeGear(item.gearId)}
                    >
                      {item.level <= 0
                        ? "먼저 수집"
                        : item.maxed
                          ? "최대 레벨"
                          : `강화 · 중복 ${item.needCopies} · 골드 ${item.needGold} · 다이아 ${item.needDiamonds}`}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs font-black">장비 구매</p>
            <div className="yk-gear-grid mt-2">
              {state.shop.map((item) => (
                <div key={item.gearId} className="yk-shop-card">
                  <Image src={item.image} alt={item.name} width={96} height={64} />
                  <span>
                    {item.name} · Lv.{item.level} · 중복 {item.copies}
                  </span>
                  <p>{item.effect}</p>
                  <button
                    type="button"
                    className="yk-btn w-full text-[11px]"
                    disabled={!item.affordable}
                    onClick={() => void buyGear(item.gearId)}
                  >
                    {item.costLabel}
                  </button>
                </div>
              ))}
            </div>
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
                    {item.name} · 보유 {item.held}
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
                        {item.amount}개 판매 · 골드 {item.sellGold}
                      </button>
                      <button
                        type="button"
                        className="yk-btn text-[11px]"
                        disabled={!item.canBuy}
                        onClick={() =>
                          void tradeMarket("buy", item.material, item.name, item.amount, item.buyGold)
                        }
                      >
                        {item.amount}개 구매 · 골드 {item.buyGold}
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

        <div className="yk-collect-row" aria-label="자원 수거">
          <button
            type="button"
            className={`yk-collect${pileTone(liveDirt, state.idle.pileCap)}`}
            disabled={state.energy.stamina < state.energy.collectCost || liveDirt <= 0}
            onClick={() => void collect("dirt")}
          >
            <span className="yk-collect-label">흙 수거</span>
            <span className="yk-collect-value">
              {liveDirt}/{state.idle.pileCap}
            </span>
            <span
              className="yk-collect-fill"
              style={{ width: `${Math.min(100, (liveDirt / Math.max(1, state.idle.pileCap)) * 100)}%` }}
            />
          </button>
          <button
            type="button"
            className={`yk-collect${pileTone(liveTruck, state.truck.pileCap)}`}
            disabled={state.energy.stamina < state.energy.collectCost || liveTruck <= 0}
            onClick={() => void collect("truck")}
          >
            <span className="yk-collect-label">트럭 하역</span>
            <span className="yk-collect-value">
              {liveTruck}/{state.truck.pileCap}
            </span>
            <span
              className="yk-collect-fill"
              style={{ width: `${Math.min(100, (liveTruck / Math.max(1, state.truck.pileCap)) * 100)}%` }}
            />
          </button>
          {state.gravelIdle.open ? (
            <button
              type="button"
              className={`yk-collect${pileTone(liveGravel, state.gravelIdle.pileCap)}`}
              disabled={state.energy.stamina < state.energy.collectCost || liveGravel <= 0}
              onClick={() => void collect("gravel")}
            >
              <span className="yk-collect-label">골재 수거</span>
              <span className="yk-collect-value">
                {liveGravel}/{state.gravelIdle.pileCap}
              </span>
              <span
                className="yk-collect-fill"
                style={{
                  width: `${Math.min(100, (liveGravel / Math.max(1, state.gravelIdle.pileCap)) * 100)}%`,
                }}
              />
            </button>
          ) : null}
          {state.steelIdle.open ? (
            <button
              type="button"
              className={`yk-collect${pileTone(liveSteel, state.steelIdle.pileCap)}`}
              disabled={state.energy.stamina < state.energy.collectCost || liveSteel <= 0}
              onClick={() => void collect("steel")}
            >
              <span className="yk-collect-label">철근 수거</span>
              <span className="yk-collect-value">
                {liveSteel}/{state.steelIdle.pileCap}
              </span>
              <span
                className="yk-collect-fill"
                style={{
                  width: `${Math.min(100, (liveSteel / Math.max(1, state.steelIdle.pileCap)) * 100)}%`,
                }}
              />
            </button>
          ) : null}
          {state.salvage.open ? (
            <button
              type="button"
              className={`yk-collect${salvageWait > 0 ? "" : " is-high"}`}
              disabled={state.energy.stamina < state.energy.collectCost || salvageWait > 0}
              onClick={() => void collect("salvage")}
            >
              <span className="yk-collect-label">부품 회수</span>
              <span className="yk-collect-value">
                {salvageWait > 0 ? `${salvageWait}초` : "준비됨"}
              </span>
            </button>
          ) : null}
        </div>

        <div className="yk-game-dock">
          <button
            type="button"
            className={`yk-btn text-xs${missionsOpen ? " is-on" : ""}`}
            onClick={() => {
              setSelected(null);
              setSelectedMachineId(null);
              setShopOpen(false);
              setMarketOpen(false);
              setJobsOpen(false);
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
              티켓 {state.energy.tickets}
            </Link>
          ) : (
            <button type="button" className="yk-btn text-xs" disabled>
              방어
              <br />
              {waitLabel(state.energy.ticketNextMs)}
            </button>
          )}
        </div>
        <p className="mt-2 text-center text-[10px] font-bold text-slate-700">
          더미·트럭을 눌러 수거 · 현장은 하단 버튼에서
        </p>
      </div>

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
              상태 {statusLabel(unlockTarget.status)} · 부지 정리 {unlockTarget.costLabel}
              {!canAfford(stock, unlockTarget.cost) ? " · 재료 부족" : ""}
            </p>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
            <button
              type="button"
              className="yk-btn yk-btn-red mt-4 w-full"
              disabled={unlocking || !canAfford(stock, unlockTarget.cost)}
              onClick={() => void confirmUnlock()}
            >
              {unlocking ? "개방 중..." : `새 구역 개방 · ${unlockTarget.costLabel}`}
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
