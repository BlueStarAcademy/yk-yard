"use client";

import dynamic from "next/dynamic";
import {
  WORKSTATIONS,
  workstationMachineName,
  workstationUnlocked,
  type WorkstationKind,
} from "@/src/lib/workstations";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BUILDING_MARKS, BUILDING_META, COLLECT_COOLDOWN_MS, isWarehouseId, warehouseMaterial, type BuildingId, type JobId } from "@/src/lib/balance";
import { cafeGiftHint, type CafeGiftGrant } from "@/src/lib/cafe";
import { GEAR_BOXES, GEAR_GRADES } from "@/src/lib/gear";
import { truckDurationLabel } from "@/src/lib/truck";
import { BRAND_LINEUP, COMPANY } from "@/src/lib/company";
import { LOTS, REGION_META, type RegionId, type RegionStatus } from "@/src/lib/layout";
import { MATERIAL_META, canAfford, isMaterialId, COLLECT_KINDS, type CollectKind, type Cost } from "@/src/lib/materials";
import { clearPlayHistoryBlock } from "@/src/lib/play-history";
import type { CameraCue } from "@/src/game/yard/YardCamera";
import type { SelectTarget } from "@/src/game/yard/YardCanvas";
import Image from "next/image";
import { BrandLogo } from "./BrandLogo";
import { PwaInstallMenuButton } from "./PwaInstallMenuButton";
import { ExchangeShop } from "./ExchangeTradeCard";
import { ProfileAvatar } from "./ProfileAvatar";
import { RankingBoard } from "./RankingBoard";
import { DefenseDifficultyModal } from "./DefenseDifficultyModal";
import { CostIcons, GameIcon, IconCount } from "./GameIcon";
import CafeGiftModal from "./CafeGiftModal";
import { CafeGiftConfirmModal } from "./CafeGiftConfirmModal";
import shortage from "./CostShortage.module.css";
import upgradeStyles from "./MachineUpgrade.module.css";
import { RewardModal, resourceRewards, useRewardModal, type RewardItem } from "./RewardModal";
import { WorkSlotPanel, type WorkSlotItem } from "./WorkSlotPanel";
import orderStyles from "./CommissionOrder.module.css";
import BuildingLevelUp, { BuildingLevelUpButton } from "./BuildingLevelUp";
import { PartUpgradeBadge, PartUpgradeDot } from "./PartUpgradeBadge";
import { canUpgradeGear, getPartUpgradeAvailability } from "@/src/lib/partUpgradeAvailability";
import type { DefenseDifficulty } from "@/src/lib/defense";
import { DEFENSE_SESSION_KEY, prepareDefenseEntry } from "@/src/lib/defense-entry";
import { yardMonthInfo, type YardMonth } from "@/src/game/look/yardSeason";

const YardCanvas = dynamic(
  () => import("@/src/game/yard/YardCanvas").then((mod) => mod.YardCanvas),
  { ssr: false },
);

const OfficeLevelPreview = dynamic(
  () => import("./OfficeLevelPreview").then((mod) => mod.OfficeLevelPreview),
  { ssr: false },
);
const OfficeCurrentImage = dynamic(
  () => import("./OfficeLevelPreview").then((mod) => mod.OfficeCurrentImage),
  { ssr: false },
);
const OfficeYardPreviewBanner = dynamic(
  () => import("./OfficeLevelPreview").then((mod) => mod.OfficeYardPreviewBanner),
  { ssr: false },
);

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
  | { kind: "market" }
  | { kind: "defense" };

type MissionTab = "main" | "daily" | "weekly" | "repeat";

type PeriodMissionView = {
  id: string;
  title: string;
  summary: string;
  current: number;
  target: number;
  ready: boolean;
  claimed: boolean;
  gold: number;
  diamonds: number;
  jump: MissionJump;
};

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
    cafeLevel: number;
    parkingLevel: number;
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
    cafeBuilt: boolean;
    parkingBuilt: boolean;
    siteWorks?: Record<string, { built: boolean; level: number; upgradeAt: string | null }>;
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
      cafe: string | null;
      parking: string | null;
      excavator: string | null;
    };
  };
  idle: {
    bank: number;
    ratePerSec: number;
    pileCap: number;
    paused: boolean;
    lastIdleAt: string;
    lastCollectedAt: string;
    collectCooldownMs: number;
    fillSec: number;
    ratePerMin: number;
    stage: number;
  };
  collect?: Record<CollectKind, { lastAt: string | null; cooldownMs: number }>;
  gravelIdle: IdleBank;
  steelIdle: IdleBank;
  goldIdle: IdleBank & { perDay: number };
  diamondIdle: IdleBank & { perDay: number };
  truck: {
    open: boolean;
    phase: "order" | "away" | "ready";
    trip: "" | "deliver" | "skip";
    grade: string;
    gradeName: string;
    gradeColor: string;
    durationMs: number;
    note?: string;
    refreshCount: number;
    refreshCost: number;
    want: Cost;
    rewardGold: number;
    rewardDiamonds: number;
    returnAt: string | null;
    waitMs: number;
  };
  cafeGift: {
    open: boolean;
    ready: boolean;
    waitMs: number;
    nextAt: string | null;
    lastAt: string | null;
    cooldownMs: number;
    overflowRisk?: boolean;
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
    attackRole?: { advantage: string; trait: string; detail: string };
    summary: Array<{ key: string; label: string; value: string; group?: "defense" | "yard" }>;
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
      effects: Array<{ label: string; now: string; next: string; group?: "defense" | "yard" }>;
    }>;
  }>;
  shop: Array<{
    boxId: "standard" | "premium";
    name: string;
    hint: string;
    image: string;
    held: number;
    payWith: "gold" | "diamond";
    priceOne: number;
    priceTen: number;
    canBuyOne: boolean;
    canBuyTen: boolean;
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
  lastPulls?: Array<{
    gearId: string;
    grade: string;
    name: string;
    gradeName: string;
    gradeColor: string;
    image: string;
    duplicate: boolean;
    copies: number;
    level: number;
  }>;
  exchange: {
    unlocked: boolean;
    built: boolean;
    feeRate: number;
    feePercent: number;
  };
  market: Array<{
    material: "dirt" | "gravel" | "steel";
    name: string;
    unitWorth: number;
    sellGold: number;
    buyGold: number;
    open: boolean;
    held: number;
    room: number;
    maxSell: number;
    maxBuy: number;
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
    clearedStage: number;
    stageMax: number;
    stageCap?: number;
    nextStage: number;
    nextRewardMin: Cost;
    nextRewardMax: Cost;
    rewardMul: number;
    nextRewardMul: number;
    lockLabel: string;
    hint: string;
    rewardMin: Cost;
    rewardMax: Cost;
    goldMin?: number;
    goldMax?: number;
    diamondMin?: number;
    diamondMax?: number;
    diamondChance?: number;
  }>;
  parking: {
    level: number;
    slots: number;
    used: number;
    lineup: Array<{
      id: string;
      brandKo: string;
      category: string;
      owned: boolean;
      hangarOk: boolean;
      missionOk: boolean;
      slotOk: boolean;
      canUnlock: boolean;
      lockLabel: string;
    }>;
  };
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
    gold?: number;
    diamonds?: number;
    unlockBrand: { id: string; brandKo: string; brandEn: string; category: string } | null;
  }>;
  dailyMissions?: PeriodMissionView[];
  weeklyMissions?: PeriodMissionView[];
  missionReset?: { timezone: string; dailyKey: string; weeklyKey: string };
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

function buildPreviewSrc(id: BuildingId) {
  if (id === "office" || id === "exchange") return "/images/play/office.webp";
  if (id === "hangar") return "/images/play/hangar.webp";
  if (id === "workshop") return "/images/play/workshop.webp";
  if (id === "goldPlant") return "/images/icons/gold.webp";
  if (id === "diamondPlant") return "/images/icons/diamond.webp";
  if (id === "cafe") return "/images/play/cafe.webp";
  if (id === "parking") return "/images/play/warehouse.webp";
  return "/images/play/warehouse.webp";
}

function waitLabel(ms: number) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const min = Math.floor((sec % 3600) / 60);
  const rest = sec % 60;
  if (days > 0) return hours > 0 ? `${days}일 ${hours}시간` : `${days}일`;
  if (hours > 0) return min > 0 ? `${hours}시간 ${min}분` : `${hours}시간`;
  return min > 0 ? `${min}분 ${rest}초` : `${rest}초`;
}

function cafeCountdownLabel(ms: number) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `선물수령까지 ${Math.floor(sec / 60)}분 ${sec % 60}초`;
}

function materialIcon(id: "dirt" | "gravel" | "steel") {
  if (id === "gravel") return "/images/ui/icon-gravel.webp";
  if (id === "steel") return "/images/ui/icon-steel.webp";
  return "/images/ui/icon-dirt.webp";
}

function regionPreviewSrc(region: RegionRow) {
  if (region.foundation === "goldPlant") return "/images/icons/gold.webp";
  if (region.foundation === "diamondPlant") return "/images/icons/diamond.webp";
  if (region.foundation) return buildPreviewSrc(region.foundation);
  if (region.id === "outer") return "/images/play/truck.webp?v=dump4";
  return "/images/play/yard.webp";
}

function regionRole(region: RegionRow) {
  if (region.foundation) return `${BUILDING_META[region.foundation].name} 기초`;
  if (region.id === "outer") return "브랜드 전시와 YK갤러리 Cafe";
  return "기지 확장 부지";
}

function BuildingMarks({ id }: { id: BuildingId }) {
  return (
    <span className="yk-build-marks">
      {BUILDING_MARKS[id].map((mark) => (
        <span key={mark} className="yk-build-mark">
          {mark}
        </span>
      ))}
    </span>
  );
}

function BuildingCostRow({
  cost,
  stock,
}: {
  cost: Cost;
  stock: { dirt: number; gravel: number; steel: number };
}) {
  const rows = (["dirt", "gravel", "steel"] as const).filter((id) => cost[id] > 0);
  if (!rows.length) return null;
  return (
    <div className="yk-build-cost">
      {rows.map((id) => {
        const short = stock[id] < cost[id];
        return (
          <span
            key={id}
            className={`yk-build-cost-item${short ? ` is-short ${shortage.chip}` : ""}`}
            data-short={short || undefined}
            aria-label={`${MATERIAL_META[id].name} ${stock[id]} / ${cost[id]}`}
          >
            <img src={materialIcon(id)} alt="" />
            <strong>{stock[id]}</strong>
            <em>{cost[id]}</em>
          </span>
        );
      })}
    </div>
  );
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

function HudBar({
  id,
  value,
  cap,
  fill,
  label,
  tone,
}: {
  id: string;
  value: string | number;
  cap?: string | number;
  fill?: number;
  label: string;
  tone: "gold" | "diamond" | "dirt" | "gravel" | "steel" | "stamina" | "ticket";
}) {
  const ratio = fill == null ? null : Math.min(1, Math.max(0, fill));
  return (
    <div className={`yk-coc-bar is-${tone}`} aria-label={label}>
      <span className="yk-coc-bar-track">
        {ratio != null ? <i style={{ width: `${Math.round(ratio * 100)}%` }} /> : null}
        <strong>
          {value}
          {cap != null ? <small>/{cap}</small> : null}
        </strong>
      </span>
      <GameIcon id={id} size={32} />
    </div>
  );
}

const PART_LABEL: Record<string, string> = {
  engine: "엔진",
  hydraulics: "유압",
  attachment: "작업장치",
  drive: "주행부",
};

function rangeLabel(low: number, high: number) {
  return low === high ? String(low) : `${low}~${high}`;
}

function JobRewardRange({
  min,
  max,
  goldMin = 0,
  goldMax = 0,
  diamondMin = 0,
  diamondMax = 0,
  diamondChance = 0,
}: {
  min: Cost;
  max: Cost;
  goldMin?: number;
  goldMax?: number;
  diamondMin?: number;
  diamondMax?: number;
  diamondChance?: number;
}) {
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
          <b>{rangeLabel(low, high)}</b>
        </span>
      ))}
      {goldMax > 0 ? (
        <span>
          <GameIcon id="gold" size={16} />
          <b>{rangeLabel(goldMin, goldMax)}</b>
        </span>
      ) : null}
      {diamondMax > 0 ? (
        <span>
          <GameIcon id="diamond" size={16} />
          <b>
            {rangeLabel(diamondMin, diamondMax)}
            {diamondChance > 0 && diamondChance < 1 ? ` (${Math.round(diamondChance * 100)}%)` : ""}
          </b>
        </span>
      ) : null}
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
  bgMonth = null,
  toastFontClass = "",
}: {
  nickname: string;
  profileImage?: string | null;
  bgMonth?: YardMonth | null;
  toastFontClass?: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<YardState | null>(null);
  const [selected, setSelected] = useState<SelectTarget | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(Date.now());
  const completionBusyRef = useRef(new Set<BuildingId>());
  const mutationRef = useRef(0);
  const { rewards, showRewards, closeRewards } = useRewardModal();
  const [celebrate, setCelebrate] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [fleetOpen, setFleetOpen] = useState(false);
  const [fleetFocusId, setFleetFocusId] = useState<string | null>(null);
  const [selectedGearKey, setSelectedGearKey] = useState<string | null>(null);
  const [lastPull, setLastPull] = useState<YardState["lastPull"] | null>(null);
  const [pullReveal, setPullReveal] = useState<YardState["lastPull"] | null>(null);
  const [packReveal, setPackReveal] = useState<NonNullable<YardState["lastPulls"]> | null>(null);
  const [packDetail, setPackDetail] = useState<YardState["lastPull"] | null>(null);
  const [cafeReward, setCafeReward] = useState<CafeGiftGrant | null>(null);
  const [cafeGiftModal, setCafeGiftModal] = useState<{
    reward: CafeGiftGrant | null;
    error: string | null;
  } | null>(null);
  const [cafeConfirm, setCafeConfirm] = useState(false);
  const cafeBusyRef = useRef(false);
  const [marketOpen, setMarketOpen] = useState(false);
  const [buyConfirm, setBuyConfirm] = useState<{ boxId: "standard" | "premium"; pack: "one" | "ten" } | null>(null);
  const [shopBusy, setShopBusy] = useState(false);
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [jobsOpen, setJobsOpen] = useState(false);
  const [rankingOpen, setRankingOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [missionTab, setMissionTab] = useState<MissionTab>("main");
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [dismissedTip, setDismissedTip] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [cameraCue, setCameraCue] = useState<CameraCue | null>(null);
  const [revealRegion, setRevealRegion] = useState<string | null>(null);
  const [emphasizeRegion, setEmphasizeRegion] = useState<string | null>(null);
  const [highlightLot, setHighlightLot] = useState<BuildingId | null>(null);
  const cueToken = useRef(0);
  const prevRef = useRef<YardState | null>(null);
  const timers = useRef<number[]>([]);
  const collectingRef = useRef(false);
  const harvestPopSeq = useRef(0);
  const [harvestPops, setHarvestPops] = useState<Array<{ id: number; kind: CollectKind; amount: number }>>([]);
  const [rushConfirm, setRushConfirm] = useState(false);
  const [enhanceFx, setEnhanceFx] = useState<{
    kind: "gear" | "part";
    title: string;
    phase: "gauge" | "done";
    rows: Array<{ label: string; from: string; to: string }>;
  } | null>(null);
  const [truckSwap, setTruckSwap] = useState<{ phase: "out" | "in"; token: number } | null>(null);
  const truckBusyRef = useRef(false);
  const truckSwapRef = useRef(0);
  const truckDepartLoaded = useRef(false);
  const truckDepartToast = useRef("");
  const [truckDeparting, setTruckDeparting] = useState(false);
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

  const focusOfficePreview = useCallback((id: BuildingId = "office") => {
    cueToken.current += 1;
    setCameraCue({
      token: cueToken.current,
      lookAt: [LOTS[id].x, LOTS[id].z + 0.4],
      distanceFactor: 0,
      distance: 24,
      freePan: true,
      interactive: true,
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
        for (const machine of next.machines) {
          const old = prev.machines.find((item) => item.brandId === machine.brandId);
          if (!old) continue;
          for (const part of machine.parts) {
            const before = old.parts.find((item) => item.id === part.id);
            if (before && part.level > before.level) {
              setEnhanceFx({
                kind: "part",
                title: `${machine.brandKo} ${PART_LABEL[part.id] ?? part.id} 강화 성공`,
                phase: "done",
                rows: before.effects.map((effect) => ({
                  label: effect.label,
                  from: effect.now,
                  to: effect.next,
                })),
              });
            }
          }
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
    const mutation = mutationRef.current;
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
    // 요청 도중 플레이어 행동이 반영됐으면 늦게 도착한 이전 상태를 버린다.
    if (mutation !== mutationRef.current) return;
    applyState(data);
  }, [applyState, router]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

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

  const harvestKey = state
    ? [
        liveDirt,
        state.idle.pileCap,
        liveGravel,
        state.gravelIdle.pileCap,
        liveSteel,
        state.steelIdle.pileCap,
        liveGold,
        state.goldIdle.pileCap,
        liveDiamond,
        state.diamondIdle.pileCap,
      ].join("|")
    : "";
  const collectWaitLeftMs = useMemo(() => {
    const wait: Record<CollectKind, number> = {
      dirt: 0,
      gravel: 0,
      steel: 0,
      gold: 0,
      diamond: 0,
    };
    if (!state) return wait;
    for (const kind of COLLECT_KINDS) {
      const lastAt = state.collect?.[kind]?.lastAt;
      if (!lastAt) continue;
      const last = Date.parse(lastAt);
      if (!Number.isFinite(last)) {
        wait[kind] = Math.max(0, state.collect?.[kind]?.cooldownMs ?? 0);
        continue;
      }
      wait[kind] = Math.max(0, COLLECT_COOLDOWN_MS - (now - last));
    }
    return wait;
  }, [now, state]);
  const harvestReady: Record<CollectKind, boolean> = {
    dirt: collectWaitLeftMs.dirt <= 0,
    gravel: collectWaitLeftMs.gravel <= 0,
    steel: collectWaitLeftMs.steel <= 0,
    gold: collectWaitLeftMs.gold <= 0,
    diamond: collectWaitLeftMs.diamond <= 0,
  };
  const harvestReadyKey = COLLECT_KINDS.map((kind) => (harvestReady[kind] ? "1" : "0")).join("");
  const canvasHarvest = useMemo(() => {
    if (!harvestKey) return undefined;
    const [dirt, dirtCap, gravel, gravelCap, steel, steelCap, gold, goldCap, diamond, diamondCap] =
      harvestKey.split("|").map(Number);
    return {
      dirt: { amount: dirt, cap: dirtCap, ready: harvestReady.dirt },
      gravel: { amount: gravel, cap: gravelCap, ready: harvestReady.gravel },
      steel: { amount: steel, cap: steelCap, ready: harvestReady.steel },
      gold: { amount: gold, cap: goldCap, ready: harvestReady.gold },
      diamond: { amount: diamond, cap: diamondCap, ready: harvestReady.diamond },
    };
  }, [harvestKey, harvestReadyKey, harvestReady.dirt, harvestReady.gravel, harvestReady.steel, harvestReady.gold, harvestReady.diamond]);

  const selectedBuilding = useMemo(
    () =>
      selected &&
      selected !== "excavator" &&
      selected !== "collector" &&
      selected !== "truck" &&
      selected !== "gravel" &&
      selected !== "steel"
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

  const claimableMissionCount = useMemo(() => {
    if (!state) return 0;
    const missionReady = (state.missions ?? []).filter((mission) => mission.ready && !mission.completed).length;
    const dailyReady = (state.dailyMissions ?? []).filter((mission) => mission.ready).length;
    const weeklyReady = (state.weeklyMissions ?? []).filter((mission) => mission.ready).length;
    const repeatReady = (state.repeatGoals ?? []).filter((goal) => goal.ready).length;
    return missionReady + dailyReady + weeklyReady + repeatReady;
  }, [state]);

  const activeWorks = useMemo(() => {
    const items: Array<{
      key: string;
      title: string;
      until: string;
      durationMs: number;
      buildingId?: BuildingId;
      machineId?: string;
      excavator?: boolean;
    }> = [];
    if (!state) return { buildings: items, machines: [] };
    for (const building of state.buildings) {
      if (!building.upgradingUntil) continue;
      items.push({
        key: `building-${building.id}`,
        title: BUILDING_META[building.id].name,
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
          until: part.upgradingUntil,
          durationMs: part.durationMs,
          machineId: machine.brandId,
        });
      }
    }
    items.sort((a, b) => Date.parse(a.until) - Date.parse(b.until));
    return { buildings: items, machines: machineWorks };
  }, [state]);
  const partUpgrades = useMemo(() => getPartUpgradeAvailability(state), [state]);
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
    setBuyConfirm(null);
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

  async function enterEmergency(difficulty: DefenseDifficulty) {
    const resumeId =
      typeof window !== "undefined" ? window.sessionStorage.getItem(DEFENSE_SESSION_KEY) : null;
    await prepareDefenseEntry(difficulty, resumeId);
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
    if (jump.kind === "market") {
      setMarketOpen(true);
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
      const message = data?.error ?? "요청 실패";
      if (url === "/api/yard/collect" && message.includes("다시 모을 수 있습니다")) return null;
      setError(message);
      return null;
    }
    mutationRef.current += 1;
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
    const machine = state?.machines.find((item) => item.brandId === brandId);
    const picked = machine?.parts.find((item) => item.id === part);
    if (!machine || !picked || picked.max || picked.upgradingUntil) return;
    setEnhanceFx({
      kind: "part",
      title: `${machine.brandKo} ${PART_LABEL[part] ?? part}`,
      phase: "gauge",
      rows: picked.effects.map((effect) => ({ label: effect.label, from: effect.now, to: effect.next })),
    });
    await new Promise((resolve) => window.setTimeout(resolve, 3000));
    const data = await post("/api/yard/part", { brandId, part });
    if (data) applyState(data as YardState);
    setEnhanceFx(null);
  }

  async function unlockMachine(brandId: string) {
    const data = await post("/api/yard/unlock-machine", { brandId });
    if (data) applyState(data as YardState);
  }

  function showGearPulls(data: YardState) {
    const pulls = data.lastPulls?.length ? data.lastPulls : data.lastPull ? [data.lastPull] : [];
    const latest = pulls[pulls.length - 1] ?? null;
    setLastPull(latest);
    setPackDetail(null);
    if (pulls.length > 1) {
      setPackReveal(pulls);
      setPullReveal(null);
      return;
    }
    setPackReveal(null);
    setPullReveal(latest);
    if (latest) setSelectedGearKey(`${latest.gearId}:${latest.grade}`);
  }

  async function buyGearBox(boxId: "standard" | "premium", pack: "one" | "ten") {
    if (shopBusy) return;
    setShopBusy(true);
    try {
      const data = await post("/api/yard/shop", { action: "buy", boxId, pack });
      if (!data) return;
      applyState(data as YardState);
      setBuyConfirm(null);
      showGearPulls(data as YardState);
    } finally {
      setShopBusy(false);
    }
  }

  function requestRushBuild() {
    if (!selectedBuilding?.upgradingUntil) return;
    setRushConfirm(true);
  }

  async function rushBuild() {
    if (!selectedBuilding?.upgradingUntil) return;
    setRushConfirm(false);
    const data = await post("/api/yard/rush", { buildingId: selectedBuilding.id });
    if (data) {
      applyState(data as YardState);
      setNow(Date.now());
      showToast("공사가 끝났습니다. 완료 버튼을 눌러 주세요.");
    }
  }

  async function completeBuild(id: BuildingId) {
    if (completionBusyRef.current.has(id)) return false;
    completionBusyRef.current.add(id);
    try {
      const data = await post("/api/yard/complete", { buildingId: id });
      if (!data) {
        void load();
        return false;
      }
      applyState(data as YardState);
      setSelected(null);
      return true;
    } catch {
      setError("건설 완료를 처리하지 못했습니다. 다시 시도해 주세요.");
      void load();
      return false;
    } finally {
      completionBusyRef.current.delete(id);
    }
  }

  async function openGearBox(boxId: string) {
    if (shopBusy) return;
    setShopBusy(true);
    try {
      const data = await post("/api/yard/shop", { action: "open", boxId });
      if (!data) return;
      applyState(data as YardState);
      showGearPulls(data as YardState);
    } finally {
      setShopBusy(false);
    }
  }

  async function upgradeGear(gearId: string, grade: string) {
    const current = state?.gear.find((item) => item.gearId === gearId && item.grade === grade);
    if (!current) return;
    const before = current.effects.map((marker) => ({
      label: marker.label,
      from: marker.value,
      to: marker.delta ? `${marker.value} ${marker.delta}` : marker.value,
    }));
    setEnhanceFx({
      kind: "gear",
      title: current.name,
      phase: "gauge",
      rows: before,
    });
    await new Promise((resolve) => window.setTimeout(resolve, 3000));
    const data = await post("/api/yard/gear", { gearId, grade });
    if (!data) {
      setEnhanceFx(null);
      return;
    }
    applyState(data as YardState);
    const next = (data as YardState).gear.find((item) => item.gearId === gearId && item.grade === grade);
    const rows = (next?.effects ?? current.effects).map((marker, index) => ({
      label: marker.label,
      from: before[index]?.from ?? marker.value,
      to: marker.value,
    }));
    setEnhanceFx({
      kind: "gear",
      title: `${current.name} 강화 성공`,
      phase: "done",
      rows,
    });
  }

  async function tradeMarket(side: "sell" | "buy", material: string, amount: number, gold: number) {
    const data = await post("/api/yard/trade", { side, material, amount });
    if (data) {
      applyState(data as YardState);
      if (side === "sell") showRewards(resourceRewards({ gold }));
      else if (isMaterialId(material)) showRewards(resourceRewards({ [material]: amount }));
    }
  }

  async function exchangeMarket(from: string, to: string, give: number, receive: number) {
    const data = await post("/api/yard/trade", { side: "exchange", from, to, amount: give });
    if (data) {
      applyState(data as YardState);
      if (isMaterialId(to)) showRewards(resourceRewards({ [to]: receive }));
    }
  }

  async function claimRepeat(goalId: string) {
    const goal = state?.repeatGoals?.find((item) => item.id === goalId);
    const data = await post("/api/missions/repeat", { goalId });
    if (!data) return;
    applyState(data as YardState);
    setCelebrate(true);
    window.setTimeout(() => setCelebrate(false), 900);
    const gained = resourceRewards({ gold: goal?.gold ?? 0 });
    if (goal?.boxes) {
      gained.push({ key: "box:standard", name: GEAR_BOXES.standard.name, image: GEAR_BOXES.standard.image, amount: goal.boxes });
    }
    if (!showRewards(gained)) showToast("반복 목표 완료");
  }

  async function claimMission(missionId: string) {
    const data = await post("/api/missions/claim", { missionId });
    if (!data) return;
    applyState(data as YardState);
    const next = data as YardState;
    const mission = next.missions?.find((item) => item.id === missionId);
    const period =
      next.dailyMissions?.find((item) => item.id === missionId) ??
      next.weeklyMissions?.find((item) => item.id === missionId) ??
      state?.dailyMissions?.find((item) => item.id === missionId) ??
      state?.weeklyMissions?.find((item) => item.id === missionId);
    const unlock = mission?.unlockBrand;
    setCelebrate(true);
    window.setTimeout(() => setCelebrate(false), 900);
    const gained: RewardItem[] = resourceRewards({
      gold: (period ?? mission)?.gold ?? 0,
      diamond: (period ?? mission)?.diamonds ?? 0,
    });
    if (unlock) {
      gained.unshift({
        key: `machine:${unlock.id}`,
        name: `${unlock.brandKo} ${unlock.category}`,
        image: `/images/play/${unlock.id}.webp`,
        amount: 1,
      });
      setSelectedMachineId(unlock.id);
    }
    if (!showRewards(gained)) showToast("미션 완료");
  }

  const showHarvestPop = useCallback((kind: CollectKind, amount: number) => {
    if (amount <= 0) {
      setHarvestPops((prev) => prev.filter((pop) => pop.kind !== kind));
      return 0;
    }
    const id = ++harvestPopSeq.current;
    setHarvestPops((prev) => [...prev.filter((pop) => pop.kind !== kind), { id, kind, amount }]);
    window.setTimeout(() => {
      setHarvestPops((prev) => prev.filter((pop) => pop.id !== id));
    }, 1700);
    return id;
  }, []);

  function collectWaitMs(kind: CollectKind) {
    return collectWaitLeftMs[kind] ?? 0;
  }

  async function collect(kind: CollectKind) {
    if (collectingRef.current) return 0;
    if (collectWaitMs(kind) > 0) return 0;
    collectingRef.current = true;
    try {
      const data = await post("/api/yard/collect", { kind });
      if (!data) return 0;
      if (data.state) applyState(data.state);
      const gained = data.collected ?? 0;
      if (gained <= 0) showToast(data.label ?? "아직 쌓인 재료가 적습니다.");
      else if (kind === "gold" || kind === "diamond") showRewards(resourceRewards({ [kind]: gained }));
      return gained;
    } finally {
      collectingRef.current = false;
    }
  }

  function requestCafeGift() {
    if (cafeBusyRef.current) return;
    const gift = state?.cafeGift;
    const ready = gift?.open && (gift.ready || (gift.nextAt != null && Date.parse(gift.nextAt) <= now));
    if (ready && gift?.overflowRisk) {
      cafeBusyRef.current = true;
      setCafeConfirm(true);
      return;
    }
    void claimCafeGift(false);
  }

  function cancelCafeGift() {
    setCafeConfirm(false);
    cafeBusyRef.current = false;
  }

  function confirmCafeGift() {
    setCafeConfirm(false);
    void claimCafeGift(true);
  }

  async function claimCafeGift(confirmed: boolean) {
    if (cafeBusyRef.current && !confirmed) return;
    cafeBusyRef.current = true;
    setError("");
    setCafeGiftModal({ reward: null, error: null });

    const fail = (message: string) => {
      setCafeGiftModal({ reward: null, error: message });
      void load().catch(() => {});
    };

    try {
      const res = await fetch("/api/yard/cafe-gift", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmOverflow: confirmed }),
      });
      const raw = await res.text();
      let payload:
        | (YardState & { error?: string; needsConfirm?: boolean; reward?: CafeGiftGrant; state?: YardState })
        | null = null;
      try {
        payload = raw ? JSON.parse(raw) : null;
      } catch {
        fail("서버 응답을 해석하지 못했습니다.");
        return;
      }
      if (!res.ok || !payload) {
        fail(payload?.error ?? "선물상자 수령에 실패했습니다.");
        return;
      }
      if (payload.needsConfirm) {
        if (payload.state) applyState(payload.state);
        setCafeGiftModal(null);
        setCafeConfirm(true);
        return;
      }
      if (!payload.reward) {
        fail("서버에서 선물 정보를 받지 못했습니다.");
        return;
      }
      const reward = payload.reward;
      setCafeReward(reward);
      setCafeGiftModal({ reward, error: null });
      if (payload.state) applyState(payload.state);
      else applyState(payload);
      setNow(Date.now());
    } catch {
      // The server may already have granted the reward before a state refresh failed.
      setCafeGiftModal((current) =>
        current?.reward
          ? current
          : { reward: null, error: "서버와 연결하지 못해 선물 수령 결과를 확인하지 못했습니다." },
      );
      void load().catch(() => {});
    }
  }

  function closeCafeGiftModal() {
    setCafeGiftModal(null);
    cafeBusyRef.current = false;
  }

  async function actTruck(action: "fill" | "refresh" | "claim") {
    if (truckBusyRef.current) return;
    truckBusyRef.current = true;
    const order = state?.truck;
    try {
      if (action === "refresh") setTruckSwap((current) => ({ phase: "out", token: current?.token ?? 0 }));
      const [data] = await Promise.all([
        post("/api/yard/truck", { action }),
        action === "refresh" ? new Promise((resolve) => window.setTimeout(resolve, 240)) : null,
      ]);
      if (!data) {
        if (action === "refresh") setTruckSwap(null);
        return;
      }
      applyState(data);
      if (action === "fill") {
        truckDepartLoaded.current = true;
        truckDepartToast.current = "트럭이 재료를 싣고 떠났습니다";
        setTruckDeparting(true);
        setSelected(null);
      }
      if (action === "refresh") {
        const token = ++truckSwapRef.current;
        setTruckSwap({ phase: "in", token });
        window.setTimeout(() => {
          setTruckSwap((current) => (current?.phase === "in" && current.token === token ? null : current));
        }, 800);
      }
      if (action === "claim") {
        showRewards(resourceRewards({ gold: order?.rewardGold ?? 0, diamond: order?.rewardDiamonds ?? 0 }));
      }
    } catch {
      setTruckSwap(null);
      setError("서버와 연결하지 못했습니다.");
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
  const onHarvestRef = useRef<(kind: CollectKind) => Promise<number>>(async () => 0);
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
        state.yard.cafeLevel,
        state.yard.parkingLevel,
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
        state.yard.cafeBuilt ? 1 : 0,
        state.yard.parkingBuilt ? 1 : 0,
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
        state.yard.upgrades.cafe ?? "",
        state.yard.upgrades.parking ?? "",
        state.yard.upgrades.excavator ?? "",
        JSON.stringify(state.yard.siteWorks ?? {}),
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
      void collect("dirt").then((gained) => {
        if (gained > 0) showHarvestPop("dirt", gained);
      });
      return;
    }
    if (id === "truck") {
      if (!state?.truck.open) return;
      setExchangeOpen(false);
      setSelected("truck");
      return;
    }
    if (id === "gravel") {
      void collect("gravel").then((gained) => {
        if (gained > 0) showHarvestPop("gravel", gained);
      });
      return;
    }
    if (id === "steel") {
      void collect("steel").then((gained) => {
        if (gained > 0) showHarvestPop("steel", gained);
      });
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
  onHarvestRef.current = (kind) => collect(kind);

  if (!state) {
    return (
      <main className="yk-shell grid min-h-dvh place-items-center px-4 text-center font-black">
        {error || "기지 준비 중..."}
      </main>
    );
  }

  const nextMeta = state.nextBuild ? BUILDING_META[state.nextBuild] : null;
  const yardTip = nextMeta
    ? `다음 건설 · ${nextMeta.name}`
    : state.yard.officeLevel < 2
      ? "사무소를 키우면 정비 마당을 열 수 있습니다"
      : state.yard.officeLevel < 3
        ? "정비동과 주차장을 2레벨로 올리면 석재를 열 수 있습니다"
        : state.yard.officeLevel < 4
          ? "사무소 4레벨이 되면 철근 마당을 열 수 있습니다"
          : state.yard.officeLevel < 5
            ? "사무소 5레벨이 되면 골드 마당을 열 수 있습니다"
            : state.yard.officeLevel < 6
              ? "사무소 6레벨이 되면 다이아 마당을 열 수 있습니다"
              : null;
  const preview =
    selected === "excavator" ? state.excavator.preview : selectedBuilding?.preview ?? null;
  const unlockableIds = state.regions.filter((r) => r.unlockable).map((r) => r.id);
  const stock = { dirt: state.yard.dirt, gravel: state.yard.gravel, steel: state.yard.steel };
  const openJobs = state.jobs.filter((job) => job.unlocked);
  const cafeWaitMs = state.cafeGift.ready
    ? 0
    : Math.max(
        0,
        state.cafeGift.nextAt ? Date.parse(state.cafeGift.nextAt) - now : state.cafeGift.waitMs,
      );
  const cafeReady = Boolean(state.cafeGift.open && (state.cafeGift.ready || cafeWaitMs <= 0));

  return (
    <main className="yk-yard-shell relative mx-auto h-dvh w-full max-w-md overflow-hidden bg-[#8ed0f0]">
      <div className="yk-yard-canvas absolute inset-0">
        <OfficeYardPreviewBanner />
        <YardCanvas
          bgMonth={bgMonth}
          yard={canvasYard ?? state.yard}
          idleFill={liveDirt / Math.max(1, state.idle.pileCap)}
          truckOpen={state.truck.open}
          truckDeparting={truckDeparting}
          truckLoaded={state.truck.trip === "deliver"}
          truckMaterials={state.truck.want}
          onTruckDeparted={() => {
            setTruckDeparting(false);
            if (truckDepartToast.current) {
              showToast(truckDepartToast.current);
              truckDepartToast.current = "";
            }
          }}
          truckAway={state.truck.phase === "away" && !truckDeparting}
          truckCue={
            !state.truck.open || truckDeparting
              ? ""
              : state.truck.phase === "away"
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
          truckReward={
            state.truck.open && !truckDeparting && state.truck.phase === "ready"
              ? { gold: state.truck.rewardGold, diamonds: state.truck.rewardDiamonds }
              : null
          }
          gravelFill={liveGravel / Math.max(1, state.gravelIdle.pileCap)}
          steelFill={liveSteel / Math.max(1, state.steelIdle.pileCap)}
          cafeGiftOpen={state.cafeGift.open}
          cafeGiftReady={cafeReady}
          cafeGiftCountdown={cafeCountdownLabel(cafeWaitMs)}
          onClaimCafeGift={requestCafeGift}
          ownedBrandIds={ownedBrandIds}
          harvest={canvasHarvest}
          onHarvest={stableHarvest}
          harvestPops={harvestPops}
          onHarvestPop={showHarvestPop}
          upgradeReady={canvasUpgradeReady}
          onCompleteConstruction={completeBuild}
          nextBuild={state.nextBuild}
          cameraLimits={canvasCamera ?? state.camera}
          cameraCue={cameraCue}
          unlockableRegions={canvasUnlockable}
          revealRegion={revealRegion}
          emphasizeRegion={emphasizeRegion}
          highlightLot={highlightLot}
          worldUiHidden={Boolean(
            cafeGiftModal ||
            cafeConfirm ||
            rewards.length > 0 ||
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
              sheetOpen,
          )}
          onSelect={stableSelect}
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
          </div>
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
              <div className="yk-modal-menu-content">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openRanking();
                }}
              >
                최후의 현장 랭킹
              </button>
              <Link href="/yard/maps" onClick={() => setMenuOpen(false)}>
                월별 배경 미리보기
              </Link>
              <a href={COMPANY.homepage} target="_blank" rel="noreferrer">
                YK건기 홈페이지
              </a>
              <p className="yk-play-menu-note">
                <GameIcon id="diamond" size={14} /> 다이아는 최후의 현장 · 생산소 · 상자 · 즉시 완료
              </p>
              <PwaInstallMenuButton />
              <button
                type="button"
                className="is-logout"
                onClick={() => void signOut({ callbackUrl: "/login" })}
              >
                로그아웃
              </button>
              </div>
            </nav>
          </>
        ) : null}

        {bgMonth ? (
          <div className="yk-month-preview-banner pointer-events-auto">
            <span>
              {yardMonthInfo(bgMonth).title} {yardMonthInfo(bgMonth).season} 배경 미리보기
            </span>
            <Link href="/yard/maps">목록</Link>
            <Link href="/yard">이번 달</Link>
          </div>
        ) : null}

        <div className="yk-resource-hud pointer-events-auto" aria-label="보유 자원">
          <HudBar
            id="gold"
            tone="gold"
            value={formatHudAmount(state.yard.gold ?? 0)}
            label={`골드 ${state.yard.gold ?? 0}`}
          />
          <HudBar
            id="diamond"
            tone="diamond"
            value={formatHudAmount(state.yard.diamonds ?? 0)}
            label={`다이아 ${state.yard.diamonds ?? 0}`}
          />
          <HudBar
            id="dirt"
            tone="dirt"
            value={formatHudAmount(state.yard.dirt)}
            cap={formatHudAmount(state.yard.caps.dirt)}
            fill={state.yard.dirt / Math.max(1, state.yard.caps.dirt)}
            label={`흙 ${state.yard.dirt}/${state.yard.caps.dirt}`}
          />
          <HudBar
            id="gravel"
            tone="gravel"
            value={formatHudAmount(state.yard.gravel)}
            cap={formatHudAmount(state.yard.caps.gravel)}
            fill={state.yard.gravel / Math.max(1, state.yard.caps.gravel)}
            label={`골재 ${state.yard.gravel}/${state.yard.caps.gravel}`}
          />
          <HudBar
            id="steel"
            tone="steel"
            value={formatHudAmount(state.yard.steel)}
            cap={formatHudAmount(state.yard.caps.steel)}
            fill={state.yard.steel / Math.max(1, state.yard.caps.steel)}
            label={`철근 ${state.yard.steel}/${state.yard.caps.steel}`}
          />
          <HudBar
            id="stamina"
            tone="stamina"
            value={state.energy.stamina}
            cap={state.energy.staminaMax}
            fill={state.energy.stamina / Math.max(1, state.energy.staminaMax)}
            label={
              state.energy.stamina < state.energy.staminaMax
                ? `행동력 ${state.energy.stamina}/${state.energy.staminaMax} · ${waitLabel(state.energy.staminaNextMs)}`
                : `행동력 ${state.energy.stamina}/${state.energy.staminaMax}`
            }
          />
          <HudBar
            id="ticket"
            tone="ticket"
            value={state.energy.tickets}
            cap={state.energy.ticketMax}
            fill={state.energy.tickets / Math.max(1, state.energy.ticketMax)}
            label={
              state.energy.tickets < state.energy.ticketMax
                ? `출동 티켓 ${state.energy.tickets}/${state.energy.ticketMax} · ${waitLabel(state.energy.ticketNextMs)}`
                : `출동 티켓 ${state.energy.tickets}/${state.energy.ticketMax}`
            }
          />
        </div>

        <div className="yk-yard-status">
          <div className="yk-work-rail" aria-label="작업 중">
            <WorkSlotPanel
              now={now}
              timeLabel={waitLabel}
              buildings={activeWorks.buildings.map((work): WorkSlotItem => ({
                ...work,
                awaitsConfirm: true,
                onOpen: () => {
                  closeSheets();
                  if (work.buildingId) setSelected(work.buildingId);
                },
              }))}
              machines={activeWorks.machines.map((work): WorkSlotItem => ({
                ...work,
                onOpen: () => {
                  closeSheets();
                  if (work.excavator) setSelected("excavator");
                  else if (work.machineId) setSelectedMachineId(work.machineId);
                },
              }))}
            />
          </div>
        </div>
      </div>

      {celebrate ? <div className="yk-burst pointer-events-none" /> : null}
      {toast ? <div className={`yk-toast ${toastFontClass}`} role="status" aria-live="polite">{toast}</div> : null}
      {selectedBuilding ? (
        <button
          type="button"
          className="yk-hall-backdrop"
          aria-label="건물 창 닫기"
          onClick={() => setSelected(null)}
        />
      ) : null}

      <div className="yk-bottom-stack pointer-events-none absolute inset-x-0 bottom-0 p-3">
        {!selected && !selectedMachineId && !missionsOpen && !shopOpen && !fleetOpen && !marketOpen && !exchangeOpen && !jobsOpen && !emergencyOpen ? (
          <div className="pointer-events-auto mb-2">
            {unlockTarget ? (
              <button
                type="button"
                className={`yk-unlock-banner${unlockTarget.affordable ? " is-ready" : ""}`}
                onClick={() => {
                  focusRegionView(unlockTarget);
                }}
              >
                <span className="yk-unlock-banner-top">
                  <span>
                    <span className="yk-unlock-eyebrow">새 구역 개방</span>
                    <span className="yk-unlock-title">{unlockTarget.name}</span>
                  </span>
                  <span className="yk-unlock-go">{unlockTarget.affordable ? "개방" : "재료 부족"}</span>
                </span>
                <span className="yk-build-marks">
                  {unlockTarget.opens.map((item) => (
                    <span key={item} className="yk-build-mark">
                      {item}
                    </span>
                  ))}
                </span>
                <span className="yk-unlock-costs">
                  {(["dirt", "gravel", "steel"] as const)
                    .filter((id) => unlockTarget.cost[id] > 0)
                    .map((id) => {
                      const short = stock[id] < unlockTarget.cost[id];
                      return (
                        <span
                          key={id}
                          className={`yk-unlock-cost${short ? " is-short" : ""}`}
                          aria-label={`${MATERIAL_META[id].name} ${unlockTarget.cost[id]}`}
                        >
                          <img src={materialIcon(id)} alt="" />
                          <strong>{unlockTarget.cost[id]}</strong>
                        </span>
                      );
                    })}
                </span>
              </button>
            ) : yardTip && dismissedTip !== yardTip ? (
              <div className="yk-next yk-tip mt-2">
                <span className="yk-tip-mark">게임팁</span>
                <span className="yk-tip-text">{yardTip}</span>
                <button
                  type="button"
                  className="yk-tip-close"
                  aria-label="게임팁 닫기"
                  onClick={() => setDismissedTip(yardTip)}
                >
                  ×
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
        {selected === "excavator" ? (
          <MachineUpgradePanel
            key="yanmar"
            machine={state.machines.find((machine) => machine.brandId === "yanmar") ?? null}
            gold={state.yard.gold}
            stock={stock}
            now={now}
            equipmentBusy={equipmentBusy}
            error={error}
            onClose={() => setSelected(null)}
            onBack={() => {
              setSelected(null);
              setFleetFocusId("yanmar");
              setFleetOpen(true);
            }}
            onUpgradePart={(part) => void upgradePart("yanmar", part)}
          />
        ) : null}

        {selected === "truck" && state.truck.open ? (
          <div data-modal="truck" data-swap={truckSwap?.phase} className="yk-panel yk-truck-panel mb-2 overflow-y-auto px-4 py-3">
            <header data-modal-header className="yk-truck-head">
              <div>
                <h2>의뢰소</h2>
              </div>
              <button className="yk-truck-close" type="button" onClick={() => setSelected(null)}>
                닫기
              </button>
            </header>
            <div className="yk-truck-load">
              <div className={`yk-truck-art ${orderStyles.art}`}>
                <img src="/images/play/truck.webp?v=dump4" alt="" />
              </div>
              <div
                key={truckSwap?.token ?? 0}
                className={`yk-truck-side ${orderStyles.side}`}
                style={{
                  borderColor: state.truck.gradeColor,
                  ["--truck-grade" as string]: state.truck.gradeColor,
                }}
              >
                <span
                  className="yk-truck-grade"
                  style={{ color: state.truck.gradeColor, borderColor: state.truck.gradeColor }}
                >
                  {state.truck.gradeName}
                </span>
                {state.truck.note && state.truck.trip !== "skip" ? (
                  <p className={orderStyles.note}>{state.truck.note}</p>
                ) : null}
                {state.truck.phase === "order" ? (
                  <div className={`yk-truck-needs ${orderStyles.needs}`}>
                    {(["dirt", "gravel", "steel"] as const)
                      .filter((id) => state.truck.want[id] > 0)
                      .map((id) => {
                        const need = state.truck.want[id];
                        const have = id === "dirt" ? state.yard.dirt : state.yard[id];
                        const ready = have >= need;
                        return (
                          <div
                            key={id}
                            className={`yk-truck-need${ready ? " is-ready" : " is-lack"}`}
                            aria-label={`${MATERIAL_META[id].name} ${need}`}
                          >
                            <span className="yk-truck-need-art">
                              <img src={materialIcon(id)} alt="" />
                              <strong>{need}</strong>
                            </span>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <>
                    <p className="yk-truck-status">
                      {state.truck.phase === "ready"
                        ? "트럭이 보상을 가지고 돌아왔습니다"
                        : state.truck.trip === "skip"
                          ? "새 주문을 받으러 갔습니다."
                          : "재료 배달을 나갔습니다."}
                    </p>
                    {state.truck.phase === "away" ? (
                      <p className="yk-truck-return">
                        <span>복귀까지</span>
                        <strong>
                          {waitLabel(
                            Math.max(
                              0,
                              state.truck.returnAt ? Date.parse(state.truck.returnAt) - now : state.truck.waitMs,
                            ),
                          )}
                        </strong>
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            </div>
            {state.truck.phase !== "away" || state.truck.trip === "deliver" ? (
              <div
                key={truckSwap?.token ?? 0}
                className={`${orderStyles.meta}${state.truck.phase === "order" ? "" : ` ${orderStyles.single}`}`}
              >
                <div className={orderStyles.cell}>
                  <small>주문 보상</small>
                  <span className={orderStyles.value}>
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
                {state.truck.phase === "order" ? (
                  <div className={orderStyles.cell}>
                    <small>배달 소요시간</small>
                    <strong className={`${orderStyles.value} ${orderStyles.time}`}>
                      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3.5 2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {truckDurationLabel(state.truck.durationMs)}
                    </strong>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="yk-truck-note">돌아오면 새 주문과 보상이 표시됩니다</p>
            )}
            <div className="yk-modal-footer yk-modal-truck-footer">
            {state.truck.phase === "order" ? (
              <div className="yk-truck-actions">
                <button
                  type="button"
                  className="yk-truck-refresh"
                  disabled={truckSwap?.phase === "out"}
                  onClick={() => void actTruck("refresh")}
                >
                  <span
                    className={`${orderStyles.spin}${truckSwap?.phase === "out" ? ` ${orderStyles.spinning}` : ""}`}
                    aria-hidden="true"
                  >
                    ↻
                  </span>
                  <span>새로고침</span>
                  {state.truck.refreshCost <= 0 ? (
                    <em>무료</em>
                  ) : (
                    <IconCount
                      id="gold"
                      value={state.truck.refreshCost}
                      size={16}
                      label={`골드 ${state.truck.refreshCost}`}
                      short={state.yard.gold < state.truck.refreshCost}
                    />
                  )}
                </button>
                <button
                  type="button"
                  className="yk-truck-depart"
                  disabled={truckSwap?.phase === "out" || !canAfford(stock, state.truck.want)}
                  onClick={() => void actTruck("fill")}
                >
                  트럭 출발
                </button>
              </div>
            ) : null}
            {state.truck.phase === "ready" ? (
              <button
                type="button"
                className="yk-truck-depart mt-3 w-full"
                onClick={() => void actTruck("claim")}
              >
                보상 받기
              </button>
            ) : null}
              {state.truck.phase === "away" ? <p className="yk-modal-placeholder">트럭이 이동 중입니다</p> : null}
            </div>
            {error ? <p data-modal-error className="mt-2 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {selectedBuilding && !selectedBuilding.built && !selectedBuilding.upgradingUntil ? (
          <div data-modal="construction"
            className="yk-panel yk-hall-panel mb-2 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label={BUILDING_META[selectedBuilding.id].name}
          >
            <div data-modal-header className="yk-hall-banner">
              <div>
                <h2>{BUILDING_META[selectedBuilding.id].name}</h2>
              </div>
              <button className="yk-hall-close" type="button" aria-label="닫기" onClick={() => setSelected(null)}>
                ×
              </button>
            </div>
            <div className="yk-build-head">
              <div className="yk-build-side">
                <div className="yk-build-preview">
                  <OfficeCurrentImage key={selectedBuilding.id} id={selectedBuilding.id} level={1} fallback={buildPreviewSrc(selectedBuilding.id)} />
                  <span className="yk-hall-level">미건설</span>
                </div>
              </div>
              <div className="yk-build-copy">
                <p>{BUILDING_META[selectedBuilding.id].role}</p>
                <BuildingMarks id={selectedBuilding.id} />
                <div className="yk-build-time">
                  <span>건설 시간</span>
                  <strong>{waitLabel(selectedBuilding.durationMs)}</strong>
                </div>
              </div>
            </div>
            <OfficeLevelPreview
                key={selectedBuilding.id}
                id={selectedBuilding.id}
                currentLevel={1}
                onShowYard={() => {
                  setSelected(null);
                  clearTimers();
                  focusOfficePreview(selectedBuilding.id);
                }}
              />
            <div className="yk-build-foot">
              <BuildingCostRow cost={selectedBuilding.cost} stock={stock} />
              <button
                className="yk-build-go"
                type="button"
                disabled={
                  !selectedBuilding.affordable ||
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
                      : "건설"}
              </button>
            </div>
            {error ? <p data-modal-error className="yk-build-error">{error}</p> : null}
          </div>
        ) : null}

        {selectedBuilding && (selectedBuilding.built || selectedBuilding.upgradingUntil) ? (
          <div data-modal="building"
            className="yk-panel yk-machine-panel yk-hall-panel mb-2 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label={BUILDING_META[selectedBuilding.id].name}
          >
            <div data-modal-header className="yk-hall-banner">
              <div className="yk-hall-title">
                <div className="yk-hall-title-row">
                  <h2>{BUILDING_META[selectedBuilding.id].name}</h2>
                  {selectedBuilding.upgradingUntil ? (
                    <p className="yk-hall-work-chip">
                      <span>
                        {Date.parse(selectedBuilding.upgradingUntil) <= now
                          ? "공사 종료"
                          : selectedBuilding.constructing
                            ? "건설중"
                            : "업그레이드중"}
                      </span>
                      <strong>
                        {Date.parse(selectedBuilding.upgradingUntil) <= now
                          ? "완료 대기"
                          : waitLabel(Math.max(0, Date.parse(selectedBuilding.upgradingUntil) - now))}
                      </strong>
                    </p>
                  ) : null}
                </div>
              </div>
              <button className="yk-hall-close" type="button" aria-label="닫기" onClick={() => setSelected(null)}>
                ×
              </button>
            </div>
            <div className="yk-hall-head">
              <div className="yk-build-side">
                <div className="yk-build-preview">
                  <OfficeCurrentImage key={selectedBuilding.id} id={selectedBuilding.id} level={selectedBuilding.level} fallback={buildPreviewSrc(selectedBuilding.id)} />
                  <span className="yk-hall-level">
                    {selectedBuilding.built
                      ? `Lv.${selectedBuilding.level}${selectedBuilding.atMax ? " (Max)" : ""}`
                      : "건설 중"}
                  </span>
                </div>
              </div>
              <div className="yk-build-copy">
                <p>{BUILDING_META[selectedBuilding.id].role}</p>
                <BuildingMarks id={selectedBuilding.id} />
                {isWarehouseId(selectedBuilding.id) ? (
                  <div className="yk-hall-fact">
                    <span>{MATERIAL_META[warehouseMaterial(selectedBuilding.id)].name} 보관</span>
                    <strong>
                      {warehouseMaterial(selectedBuilding.id) === "gravel"
                        ? state.yard.gravel
                        : warehouseMaterial(selectedBuilding.id) === "steel"
                          ? state.yard.steel
                          : state.yard.dirt}
                      /{state.yard.caps[warehouseMaterial(selectedBuilding.id)]}
                    </strong>
                  </div>
                ) : null}
                {preview && selectedBuilding.built && !selectedBuilding.atMax ? (
                  <div className="yk-hall-fact">
                    <span>다음 레벨</span>
                    <strong>
                      {isWarehouseId(selectedBuilding.id)
                        ? `한도 ${preview.now.cap} → ${preview.next.cap}`
                        : selectedBuilding.id === "workshop"
                          ? `골재 생산 ${preview.now.ratePerMin} → ${preview.next.ratePerMin}/분`
                          : `생산 ${preview.now.ratePerMin} → ${preview.next.ratePerMin}/분`}
                    </strong>
                  </div>
                ) : null}
                {selectedBuilding.id === "workshop" && selectedBuilding.built && (state.gravelIdle.stage ?? 0) <= 0 ? (
                  <p className="yk-hall-note">
                    정비동과 주차장을 2레벨로 올리고 햄 롤러를 해금하면 골재 작업장이 가동됩니다.
                  </p>
                ) : null}
                {isWarehouseId(selectedBuilding.id) ? (() => {
                  const material = warehouseMaterial(selectedBuilding.id);
                  const kind: WorkstationKind = material === "gravel" ? "gravel" : material === "steel" ? "steel" : "dirt";
                  const unlocked = workstationUnlocked(kind, ownedBrandIds);
                  return (
                    <p className="yk-hall-note">
                      {WORKSTATIONS[kind].name} · {workstationMachineName(kind)}
                      {unlocked ? " 배치됨" : " 해금 필요"}
                    </p>
                  );
                })() : null}
                {selectedBuilding.id === "parking" && selectedBuilding.built ? (
                  <div className="yk-hall-fact">
                    <span>주차 칸</span>
                    <strong>
                      {state.parking.used}/{state.parking.slots}
                    </strong>
                  </div>
                ) : null}
              {selectedBuilding.built && selectedBuilding.reqs.some((req) => !req.met) ? (
                <div className="yk-hall-reqs">
                  {selectedBuilding.reqs
                    .filter((req) => !req.met)
                    .map((req) => (
                      <p key={req.buildingId}>
                        {req.name} Lv.{req.minLevel} 필요
                        <span>현재 {req.current > 0 ? `Lv.${req.current}` : "미건설"}</span>
                      </p>
                    ))}
                </div>
              ) : null}
              </div>
            </div>

            {selectedBuilding.id === "goldPlant" || selectedBuilding.id === "diamondPlant" || selectedBuilding.id === "cafe" || selectedBuilding.id === "hangar" || selectedBuilding.id === "parking" ? (
              <div className="yk-modal-building-details" data-modal-scroll data-modal-card>
                {!selectedBuilding.built ? <p className="yk-modal-placeholder">건설이 완료되면 건물 정보가 표시됩니다.</p> : null}
              {selectedBuilding.id === "goldPlant" || selectedBuilding.id === "diamondPlant" ? (
              <div className="yk-hall-facts">
                {selectedBuilding.id === "goldPlant" && selectedBuilding.built ? (
                  <>
                    <div className="yk-hall-fact">
                      <span>하루 생산</span>
                      <strong>
                        <GameIcon id="gold" size={16} /> {state.goldIdle.perDay}
                      </strong>
                    </div>
                    <div className="yk-hall-fact">
                      <span>쌓인 골드</span>
                      <strong>
                        {liveGold}/{state.goldIdle.pileCap}
                      </strong>
                    </div>
                  </>
                ) : null}
                {selectedBuilding.id === "diamondPlant" && selectedBuilding.built ? (
                  <>
                    <div className="yk-hall-fact">
                      <span>하루 생산</span>
                      <strong>
                        <GameIcon id="diamond" size={16} /> {state.diamondIdle.perDay}
                      </strong>
                    </div>
                    <div className="yk-hall-fact">
                      <span>쌓인 다이아</span>
                      <strong>
                        {liveDiamond}/{state.diamondIdle.pileCap}
                      </strong>
                    </div>
                  </>
                ) : null}
              </div>
              ) : null}

              {selectedBuilding.id === "cafe" && selectedBuilding.built ? (
                <div className="yk-cafe-gift">
                  <div className="yk-hall-facts">
                    <div className="yk-hall-fact">
                      <span>선물상자</span>
                      <strong>{cafeReady ? "수령 가능" : cafeCountdownLabel(cafeWaitMs)}</strong>
                    </div>
                  </div>
                  <p className="yk-hall-note">{cafeGiftHint(selectedBuilding.level)}</p>
                  {cafeReward ? (
                    <div className="yk-cafe-reward" aria-live="polite">
                      <p>방금 연 선물상자</p>
                      <div className="yk-cafe-reward-row">
                        {cafeReward.dirt > 0 ? (
                          <span>
                            <GameIcon id="dirt" size={18} /> 흙 {cafeReward.dirt}
                          </span>
                        ) : null}
                        {cafeReward.gravel > 0 ? (
                          <span>
                            <GameIcon id="gravel" size={18} /> 골재 {cafeReward.gravel}
                          </span>
                        ) : null}
                        {cafeReward.steel > 0 ? (
                          <span>
                            <GameIcon id="steel" size={18} /> 철근 {cafeReward.steel}
                          </span>
                        ) : null}
                        {cafeReward.gold > 0 ? (
                          <span>
                            <GameIcon id="gold" size={18} /> 골드 {cafeReward.gold}
                          </span>
                        ) : null}
                        {cafeReward.diamonds > 0 ? (
                          <span>
                            <GameIcon id="diamond" size={18} /> 다이아 {cafeReward.diamonds}
                          </span>
                        ) : null}
                        {cafeReward.stamina > 0 ? (
                          <span>
                            <GameIcon id="stamina" size={18} /> 행동력 {cafeReward.stamina}
                          </span>
                        ) : null}
                        {cafeReward.gear && cafeReward.gearImage ? (
                          <span>
                            <img src={cafeReward.gearImage} alt="" />
                            {cafeReward.gearName}
                          </span>
                        ) : null}
                      </div>
                      {cafeReward.leftoverDirt + cafeReward.leftoverGravel + cafeReward.leftoverSteel + cafeReward.leftoverStamina >
                      0 ? (
                        <p className="yk-hall-note">창고나 행동력이 가득 차 일부 보상은 들어가지 않았습니다.</p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {(selectedBuilding.id === "hangar" || selectedBuilding.id === "parking") && selectedBuilding.built ? (
                <div className="yk-parking-board">
                  <div className="yk-parking-slots" aria-label="주차 칸">
                    {Array.from({ length: Math.max(state.parking.slots, state.parking.used) }, (_, index) => {
                      const machine = state.machines[index];
                      return (
                        <div
                          key={machine?.brandId ?? `slot-${index}`}
                          className={`yk-parking-slot${machine ? " is-filled" : ""}${index >= state.parking.slots ? " is-extra" : ""}`}
                        >
                          {machine ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelected(null);
                                setSelectedMachineId(machine.brandId);
                              }}
                            >
                              <img src={`/images/play/${machine.brandId}.webp`} alt="" />
                              <span>{machine.brandKo}</span>
                            </button>
                          ) : (
                            <span>빈 칸</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="yk-hall-fleet">
                    {state.parking.lineup.map((brand) => {
                      const machine = state.machines.find((item) => item.brandId === brand.id);
                      if (brand.owned && machine) {
                        return (
                          <button
                            key={brand.id}
                            type="button"
                            onClick={() => {
                              setSelected(null);
                              setSelectedMachineId(machine.brandId);
                            }}
                          >
                            <strong>
                              {brand.brandKo} {brand.category}
                            </strong>
                            <span>Lv.{machine.level}</span>
                          </button>
                        );
                      }
                      return (
                        <button
                          key={brand.id}
                          type="button"
                          disabled={!brand.canUnlock}
                          onClick={() => {
                            if (!brand.canUnlock) {
                              setError(brand.lockLabel || "아직 해금할 수 없습니다.");
                              return;
                            }
                            void unlockMachine(brand.id);
                          }}
                        >
                          <strong>
                            {brand.brandKo} {brand.category}
                          </strong>
                          <span>{brand.canUnlock ? "해금" : brand.lockLabel || "잠김"}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              </div>
            ) : null}

            <div className="yk-modal-building-tools">
              <OfficeLevelPreview
                  key={selectedBuilding.id}
                  id={selectedBuilding.id}
                  currentLevel={selectedBuilding.level}
                  onShowYard={() => {
                    setSelected(null);
                    clearTimers();
                    focusOfficePreview(selectedBuilding.id);
                  }}
                />
              {selectedBuilding.built && !selectedBuilding.upgradingUntil && ((selectedBuilding.id === "goldPlant" && harvestReady.gold) || (selectedBuilding.id === "diamondPlant" && harvestReady.diamond)) ? (
                <button
                  className="yk-hall-sub"
                  type="button"
                  onClick={() => void collect(selectedBuilding.id === "goldPlant" ? "gold" : "diamond")}
                >
                  {selectedBuilding.id === "goldPlant" ? "골드 수거" : "다이아 수거"}
                </button>
              ) : null}
              {selectedBuilding.upgradingUntil && selectedBuilding.built && (selectedBuilding.id === "goldPlant" || selectedBuilding.id === "diamondPlant") ? (
                <div className="yk-modal-reserved" aria-hidden="true" />
              ) : null}
              {selectedBuilding.id === "cafe" && selectedBuilding.built ? (
                <button
                  className="yk-hall-sub"
                  type="button"
                  disabled={!cafeReady}
                  onClick={requestCafeGift}
                >
                  {cafeReady ? "선물상자 열기" : cafeCountdownLabel(cafeWaitMs)}
                </button>
              ) : null}
            </div>

            <div className="yk-modal-building-footer">
              {selectedBuilding.upgradingUntil ? (
                <BuildingLevelUp
                  cost={null}
                  stock={stock}
                  emptyMaterials="재료 사용 완료"
                  timeLabel={selectedBuilding.constructing ? "남은 건설 시간" : "남은 레벨업 시간"}
                  time={
                    Date.parse(selectedBuilding.upgradingUntil) <= now
                      ? "완료 대기"
                      : waitLabel(Math.max(0, Date.parse(selectedBuilding.upgradingUntil) - now))
                  }
                >
                  {Date.parse(selectedBuilding.upgradingUntil) <= now ? (
                    <BuildingLevelUpButton
                      variant="complete"
                      label={selectedBuilding.constructing ? "건설 완료" : "업그레이드 완료"}
                      onClick={() => void completeBuild(selectedBuilding.id as BuildingId)}
                    />
                  ) : (
                    <BuildingLevelUpButton
                      variant="rush"
                      label="즉시 완료"
                      disabled={!selectedBuilding.canRush}
                      onClick={() => requestRushBuild()}
                    >
                      <span
                        className={`${shortage.part}${!selectedBuilding.canRush ? ` ${shortage.chip}` : ""}`}
                        data-short={!selectedBuilding.canRush || undefined}
                      >
                        <GameIcon id="diamond" size={16} />
                        <strong>{selectedBuilding.rushDiamonds}</strong>
                      </span>
                    </BuildingLevelUpButton>
                  )}
                </BuildingLevelUp>
              ) : selectedBuilding.built ? (
                <>
                  {selectedBuilding.id === "exchange" ? (
                    <div className="yk-build-foot">
                      <button
                        className="yk-build-go"
                        type="button"
                        onClick={() => {
                          setSelected(null);
                          setExchangeOpen(true);
                        }}
                      >
                        교환하기
                      </button>
                    </div>
                  ) : (
                    <BuildingLevelUp
                      cost={selectedBuilding.atMax ? null : selectedBuilding.cost}
                      stock={stock}
                      emptyMaterials={selectedBuilding.atMax ? "현재 레벨 한도" : "필요재료 없음"}
                      time={selectedBuilding.atMax ? "—" : waitLabel(selectedBuilding.durationMs)}
                    >
                      <BuildingLevelUpButton
                        disabled={
                          selectedBuilding.atMax ||
                          !selectedBuilding.reqsMet ||
                          !selectedBuilding.affordable
                        }
                        onClick={() => void upgrade()}
                        label={
                          selectedBuilding.atMax
                            ? selectedBuilding.id === "office" ||
                              selectedBuilding.id === "diamondPlant" ||
                              selectedBuilding.id === "parking"
                              ? `최대 레벨 Lv.${selectedBuilding.maxLevel}`
                              : `사무소 한도 · Lv.${selectedBuilding.maxLevel}`
                            : !selectedBuilding.reqsMet
                                ? "연계 조건 필요"
                                : !selectedBuilding.affordable
                                  ? "재료 부족"
                                  : "레벨업"
                        }
                        detail={
                          selectedBuilding.atMax
                            ? `현재 Lv.${selectedBuilding.level}`
                            : `Lv.${selectedBuilding.level} → Lv.${selectedBuilding.level + 1}`
                        }
                      />
                    </BuildingLevelUp>
                  )}
                </>
              ) : null}
            </div>
            {error ? <p data-modal-error className="yk-build-error">{error}</p> : null}
          </div>
        ) : null}

        {missionsOpen ? (
          <div data-modal="missions" className="yk-panel yk-shop-panel yk-mission-panel mb-2 px-3 py-3">
            <div data-modal-header className="yk-mission-head">
              <div className="yk-mission-head-copy">
                <h2 className="text-lg font-black">미션</h2>
                <span className="yk-mission-count">
                  {(state.missions ?? []).filter((mission) => mission.completed).length}/
                  {(state.missions ?? []).length}
                </span>
              </div>
              <button className="text-sm font-black" type="button" onClick={() => setMissionsOpen(false)}>
                닫기
              </button>
            </div>
            <div className="yk-mission-tabs" role="tablist" aria-label="미션 종류">
              {(
                [
                  ["main", "메인"],
                  ["daily", "일일"],
                  ["weekly", "주간"],
                  ["repeat", "반복"],
                ] as const
              ).map(([id, label]) => {
                const readyCount =
                  id === "main"
                    ? (state.missions ?? []).filter((mission) => mission.ready && !mission.completed).length
                    : id === "daily"
                      ? (state.dailyMissions ?? []).filter((mission) => mission.ready).length
                      : id === "weekly"
                        ? (state.weeklyMissions ?? []).filter((mission) => mission.ready).length
                        : (state.repeatGoals ?? []).filter((goal) => goal.ready).length;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={missionTab === id}
                    className={`yk-mission-tab${missionTab === id ? " is-on" : ""}`}
                    onClick={() => setMissionTab(id)}
                  >
                    {label}
                    {readyCount > 0 ? <em>{readyCount}</em> : null}
                  </button>
                );
              })}
            </div>
            <div className="yk-mission-body">
              {missionTab === "daily" || missionTab === "weekly" ? (
                <p className="yk-mission-reset">
                  {missionTab === "daily" ? "매일 00:00 리셋" : "월요일 00:00 리셋"}
                  {state.missionReset?.timezone ? ` · ${state.missionReset.timezone}` : ""}
                </p>
              ) : null}
              <div key={missionTab} className="yk-mission-list" data-modal-scroll>
                {missionTab === "main"
                  ? (() => {
                      const rows = state.missions ?? [];
                      const openRows = rows.filter((mission) => !mission.completed);
                      const doneRows = rows.filter((mission) => mission.completed);
                      const renderMain = (mission: (typeof rows)[number]) => {
                        const met = mission.requirements.filter((req) => req.met).length;
                        const total = mission.requirements.length;
                        return (
                          <div
                            key={mission.id}
                            className={`yk-mission-card${mission.active ? " is-active" : ""}${mission.ready ? " is-ready" : ""}${mission.completed ? " is-done" : ""}${mission.locked ? " is-locked" : ""}`}
                          >
                            <div className="yk-mission-card-top">
                              <p className="yk-mission-card-title">
                                {mission.active ? <em>진행</em> : null}
                                {mission.title}
                              </p>
                              <span className={`yk-mission-meter${mission.ready ? " is-ready" : ""}`}>
                                {mission.completed ? "완료" : mission.locked ? "잠김" : `${met}/${total}`}
                              </span>
                            </div>
                            {mission.completed ? null : (
                              <>
                                {mission.active ? <p className="yk-mission-card-sub">{mission.summary}</p> : null}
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
                                          if (!req.met && !mission.locked) goMissionJump(req.jump);
                                        }}
                                      >
                                        {req.met ? "✓" : "○"} {req.label}
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              </>
                            )}
                            <div className="yk-mission-foot">
                              <span className="yk-mission-reward">
                                {mission.unlockBrand ? (
                                  <>
                                    <img src={`/images/play/${mission.unlockBrand.id}.webp`} alt="" />
                                    <b>{mission.unlockBrand.brandKo}</b>
                                  </>
                                ) : null}
                                {mission.gold ? (
                                  <>
                                    <GameIcon id="gold" size={16} />
                                    <b>{mission.gold}</b>
                                  </>
                                ) : null}
                              </span>
                              {mission.completed ? (
                                <span className="yk-mission-done-label">완료</span>
                              ) : (
                                <button
                                  type="button"
                                  className={`yk-btn yk-mission-claim${mission.ready ? "" : " is-go"}`}
                                  disabled={mission.locked && !mission.ready}
                                  onClick={() => {
                                    if (mission.ready) {
                                      void claimMission(mission.id);
                                      return;
                                    }
                                    if (!mission.locked) goMissionJump(mission.nextJump);
                                  }}
                                >
                                  {mission.locked ? "잠김" : mission.ready ? "수령" : "이동"}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      };
                      return (
                        <>
                          {openRows.map(renderMain)}
                          {doneRows.length ? <p className="yk-mission-section">완료</p> : null}
                          {doneRows.map(renderMain)}
                        </>
                      );
                    })()
                  : null}
                {missionTab === "daily" || missionTab === "weekly"
                  ? ((missionTab === "daily" ? state.dailyMissions : state.weeklyMissions) ?? []).map((mission) => {
                      const ratio = mission.target > 0 ? Math.min(1, mission.current / mission.target) : 0;
                      return (
                        <div
                          key={mission.id}
                          className={`yk-mission-card${mission.ready ? " is-ready" : ""}${mission.claimed ? " is-done" : ""}`}
                        >
                          <div className="yk-mission-card-top">
                            <p className="yk-mission-card-title">{mission.title}</p>
                            <span className={`yk-mission-meter${mission.ready ? " is-ready" : ""}`}>
                              {mission.claimed ? "완료" : `${mission.current}/${mission.target}`}
                            </span>
                          </div>
                          <p className="yk-mission-card-sub">{mission.summary}</p>
                          <div className="yk-mission-bar" aria-hidden>
                            <i style={{ width: `${Math.round(ratio * 100)}%` }} />
                          </div>
                          <div className="yk-mission-foot">
                            <span className="yk-mission-reward">
                              <GameIcon id="gold" size={16} />
                              <b>{mission.gold}</b>
                              <GameIcon id="diamond" size={16} />
                              <b>{mission.diamonds}</b>
                            </span>
                            {mission.claimed ? (
                              <span className="yk-mission-done-label">완료</span>
                            ) : (
                              <button
                                type="button"
                                className={`yk-btn yk-mission-claim${mission.ready ? "" : " is-go"}`}
                                onClick={() => {
                                  if (mission.ready) {
                                    void claimMission(mission.id);
                                    return;
                                  }
                                  goMissionJump(mission.jump);
                                }}
                              >
                                {mission.ready ? "수령" : "이동"}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  : null}
                {missionTab === "repeat" ? (
                  (state.repeatGoals ?? []).length ? (
                    (state.repeatGoals ?? []).map((goal) => {
                      const ratio = goal.target > 0 ? Math.min(1, goal.current / goal.target) : 0;
                      return (
                        <div
                          key={goal.id}
                          className={`yk-mission-card yk-mission-repeat-card${goal.ready ? " is-ready" : ""}`}
                        >
                          <div className="yk-mission-card-top">
                            <p className="yk-mission-card-title">{goal.title}</p>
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
                    })
                  ) : (
                    <div className="yk-mission-lock">
                      <span>메인 미션 완료 후 개방</span>
                      <b>
                        {(state.missions ?? []).filter((mission) => mission.completed).length}/
                        {(state.missions ?? []).length}
                      </b>
                    </div>
                  )
                ) : null}
              </div>
            </div>
            {error ? <p data-modal-error className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {jobsOpen ? (
          <div data-modal="jobs" className="yk-panel yk-jobs-panel yk-hall-panel mb-2 overflow-y-auto">
            <div data-modal-header className="yk-jobs-head">
              <h2>자원수집</h2>
              <div className="yk-jobs-head-side">
                <span
                  className="yk-jobs-stamina"
                  aria-label={`행동력 ${state.energy.stamina}/${state.energy.staminaMax}`}
                >
                  <IconCount
                    id="stamina"
                    value={state.energy.stamina}
                    cap={state.energy.staminaMax}
                    size={18}
                    label={`행동력 ${state.energy.stamina}/${state.energy.staminaMax}`}
                  />
                </span>
                <button className="yk-hall-close" type="button" aria-label="닫기" onClick={() => setJobsOpen(false)}>
                  ×
                </button>
              </div>
            </div>
            <div data-modal-scroll className="yk-jobs-list">
              {state.jobs.map((job) => {
                const playable = job.unlocked;
                const body = (
                  <>
                    <span className="yk-job-card-art">
                      <img src={`/images/play/${job.brandId}.webp`} alt="" />
                    </span>
                    <span className="yk-job-card-body">
                      <span className="yk-job-card-top">
                        <strong>{job.name}</strong>
                        <em>{job.nextStage ?? 1}스테이지</em>
                      </span>
                      <span className="yk-job-card-meta">
                        <span>클리어 {job.clearedStage ?? 0}/{job.stageMax ?? 30}</span>
                        <JobRewardRange
                          min={job.rewardMin}
                          max={job.rewardMax}
                          goldMin={job.goldMin}
                          goldMax={job.goldMax}
                          diamondMin={job.diamondMin}
                          diamondMax={job.diamondMax}
                          diamondChance={job.diamondChance}
                        />
                      </span>
                      <span className="yk-job-dispatch">
                        {job.unlocked ? job.dispatch.label : job.lockLabel}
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
            {error ? <p data-modal-error className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {selectedMachine ? (
          <MachineUpgradePanel
            key={selectedMachine.brandId}
            machine={selectedMachine}
            gold={state.yard.gold}
            stock={stock}
            now={now}
            equipmentBusy={equipmentBusy}
            error={error}
            onClose={() => setSelectedMachineId(null)}
            onBack={() => {
              setFleetFocusId(selectedMachine.brandId);
              setSelectedMachineId(null);
              setFleetOpen(true);
            }}
            onUpgradePart={(part) => void upgradePart(selectedMachine.brandId, part)}
          />
        ) : null}

        {fleetOpen ? (
          <div data-modal="fleet" className="yk-panel yk-shop-panel yk-fleet-panel mb-2 px-3 py-3">
            <div data-modal-header className="yk-fleet-head">
              <h2 className="text-lg font-black">보유 중장비</h2>
              <button className="text-sm font-black" type="button" onClick={() => setFleetOpen(false)}>
                닫기
              </button>
            </div>
            {fleetFocus ? (
              <div className="yk-fleet-info">
                <img src={`/images/play/${fleetFocus.brandId}.webp`} alt="" />
                <div className="yk-fleet-info-body">
                  <div className="yk-modal-detail-scroll" data-modal-scroll>
                  <p className="yk-fleet-info-title">
                    {fleetFocus.brandKo} {fleetFocus.category}
                  </p>
                  <p className="yk-fleet-info-meta">장비 Lv.{fleetFocus.level}</p>
                  {fleetFocus.blurb ? <p className="yk-fleet-info-blurb">{fleetFocus.blurb}</p> : null}
                  <p className="yk-fleet-info-parts">
                    {fleetFocus.parts
                      .map((part) => `${PART_LABEL[part.id] ?? part.id} ${part.level}`)
                      .join(" · ")}
                  </p>
                  </div>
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
            <div data-modal-scroll className="yk-fleet-inv" aria-label="중장비 인벤토리">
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
                    className={`yk-fleet-inv-slot${active ? " is-on" : ""}`}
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
            {error ? <p data-modal-error className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {shopOpen ? (
          <div data-modal="gear" className="yk-panel yk-shop-panel yk-gear-panel mb-2 px-3 py-3">
            <div data-modal-header className="yk-gear-head">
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
                        <div className="yk-modal-detail-scroll" data-modal-scroll>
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
                        <p className="yk-gear-detail-cost">
                          {!selected.locked && !selected.maxed ? (
                            <>
                              <span
                                className={`${shortage.part}${selected.copies < selected.needCopies ? ` ${shortage.short}` : ""}`}
                                data-short={selected.copies < selected.needCopies || undefined}
                              >
                                중복 {selected.needCopies}
                              </span>
                              ·
                              <span
                                className={`${shortage.part}${state.yard.gold < selected.needGold ? ` ${shortage.short}` : ""}`}
                                data-short={state.yard.gold < selected.needGold || undefined}
                              >
                                <GameIcon id="gold" size={14} /> {selected.needGold}
                              </span>
                            </>
                          ) : (
                            <span aria-hidden>&nbsp;</span>
                          )}
                        </p>
                        </div>
                        <button
                          type="button"
                          className="yk-gear-upgrade"
                          disabled={!canUpgradeGear(selected, state.yard.gold)}
                          onClick={() => void upgradeGear(selected.gearId, selected.grade)}
                        >
                          {selected.locked ? "수집 필요" : selected.maxed ? "최대 강화" : "강화"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="yk-gear-detail-empty">부품을 고르면 정보가 나옵니다.</p>
                  )}
                  <div data-modal-scroll className="yk-gear-inventory">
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
                                  aria-label={`${item.name}${partUpgrades.gear.has(key) ? ", 업그레이드 가능" : ""}`}
                                  className={`yk-gear-inv-slot${item.locked ? " is-locked" : ""}${
                                    selectedKey === key ? " is-on" : ""
                                  }`}
                                  style={{ borderColor: item.locked ? "#9ca3af" : item.gradeColor }}
                                  onClick={() => setSelectedGearKey(key)}
                                >
                                  <PartUpgradeDot visible={partUpgrades.gear.has(key)} />
                                  <Image src={item.image} alt="" width={48} height={32} />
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
            {error ? <p data-modal-error className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {marketOpen ? (
          <div data-modal="shop" className="yk-panel yk-shop-panel yk-market-panel mb-2 overflow-y-auto">
            <div data-modal-header className="yk-market-head">
              <div>
                <p className="yk-market-kicker">YK BASE SHOP</p>
                <h2>부품 상점</h2>
              </div>
              <div className="yk-market-head-side">
                <div className="yk-market-wallet">
                  <span>
                    <GameIcon id="gold" size={16} /> {state.yard.gold}
                  </span>
                  <span>
                    <GameIcon id="diamond" size={16} /> {state.yard.diamonds}
                  </span>
                </div>
                <button
                  className="yk-market-close"
                  type="button"
                  onClick={() => {
                    setBuyConfirm(null);
                    setMarketOpen(false);
                  }}
                >
                  닫기
                </button>
              </div>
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
            ) : (
              <div className="yk-market-pull yk-modal-market-empty">
                <p className="yk-modal-placeholder">상자를 열면 획득한 부품이 여기에 표시됩니다.</p>
              </div>
            )}
            <div data-modal-scroll className="yk-market-boxes">
              {(state.shop ?? []).map((box) => (
                <article key={box.boxId} className={`yk-market-box${box.boxId === "premium" ? " is-premium" : ""}`}>
                  <div className="yk-market-box-art">
                    <Image src={box.image} alt={box.name} width={180} height={180} />
                    {box.held > 0 ? <em>보유 {box.held}</em> : null}
                  </div>
                  <div className="yk-market-box-body">
                    <div className="yk-market-box-title">
                      <h3>{box.name}</h3>
                      <span>{box.boxId === "premium" ? "상급" : "일반"}</span>
                    </div>
                    <div className="yk-market-rates">
                      {box.rates.map((rate) => (
                        <span key={rate.grade} style={{ borderColor: rate.color }}>
                          <i style={{ background: rate.color }} />
                          {rate.name} {rate.weight}%
                        </span>
                      ))}
                    </div>
                    <div className="yk-market-box-actions">
                      <button
                        type="button"
                        className={`yk-market-buy${box.canBuyOne ? "" : ` ${shortage.button}`}`}
                        data-short={!box.canBuyOne || undefined}
                        disabled={!box.canBuyOne || shopBusy}
                        onClick={() => setBuyConfirm({ boxId: box.boxId, pack: "one" })}
                      >
                        <span>1개</span>
                        <strong>
                          <GameIcon id={box.payWith} size={16} /> {box.priceOne}
                        </strong>
                      </button>
                      <button
                        type="button"
                        className={`yk-market-buy is-bundle${box.canBuyTen ? "" : ` ${shortage.button}`}`}
                        data-short={!box.canBuyTen || undefined}
                        disabled={!box.canBuyTen || shopBusy}
                        onClick={() => setBuyConfirm({ boxId: box.boxId, pack: "ten" })}
                      >
                        <span>10+1</span>
                        <strong>
                          <GameIcon id={box.payWith} size={16} /> {box.priceTen}
                        </strong>
                      </button>
                    </div>
                    {box.held > 0 ? (
                      <button
                        type="button"
                        className="yk-market-open"
                        disabled={shopBusy}
                        onClick={() => void openGearBox(box.boxId)}
                      >
                        보유 상자 열기 · {box.held}개
                      </button>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
            {error ? <p data-modal-error className="yk-market-error">{error}</p> : null}
          </div>
        ) : null}

        {exchangeOpen ? (
          <div data-modal="exchange" className="yk-panel yk-shop-panel mb-2 overflow-y-auto px-3 py-3">
            <div data-modal-header className="yk-modal-exchange-head flex items-center justify-between gap-2">
              <h2 className="text-lg font-black">교환소</h2>
              <button className="text-sm font-black" type="button" onClick={() => setExchangeOpen(false)}>
                닫기
              </button>
            </div>
            <ExchangeShop
              items={state.market ?? []}
              gold={state.yard.gold}
              onTrade={(side, material, _name, amount, gold) => {
                void tradeMarket(side, material, amount, gold);
              }}
              onExchange={(from, to, _fromName, _toName, give, receive) => {
                void exchangeMarket(from, to, give, receive);
              }}
            />
            {error ? <p data-modal-error className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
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
              <PartUpgradeBadge count={partUpgrades.gearTotal} />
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
              <span className="yk-dock-label">최후의 현장</span>
            </button>
          ) : (
            <button type="button" className="yk-dock-btn" disabled>
              <span className="yk-dock-icon">
                <img src="/images/ui/dock-emergency.webp?v=premium1" alt="" />
              </span>
              <span className="yk-dock-label">최후의 현장</span>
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
              setBuyConfirm(null);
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

      {marketOpen && buyConfirm
        ? (() => {
            const box = (state.shop ?? []).find((item) => item.boxId === buyConfirm.boxId);
            if (!box) return null;
            const price = buyConfirm.pack === "ten" ? box.priceTen : box.priceOne;
            const balance = box.payWith === "diamond" ? state.yard.diamonds : state.yard.gold;
            const currencyName = box.payWith === "diamond" ? "다이아" : "골드";
            const enough = balance >= price;
            return (
              <div className="yk-shop-buy-backdrop" role="presentation" onClick={() => !shopBusy && setBuyConfirm(null)}>
                <div data-modal="purchase"
                  className={`yk-shop-buy yk-shop-confirm${box.payWith === "diamond" ? " is-premium" : ""}`}
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${currencyName} 사용 확인`}
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="yk-modal-title" data-modal-header>
                  <p className="yk-shop-buy-kicker">{box.name}</p>
                  <h2>{buyConfirm.pack === "ten" ? "10+1개 구매" : "1개 구매"}</h2>
                  </div>
                  <div className="yk-modal-content" data-modal-scroll>
                  <p className={`yk-shop-confirm-cost${enough ? "" : ` ${shortage.short}`}`} data-short={!enough || undefined}>
                    <GameIcon id={box.payWith} size={28} />
                    <strong>{price}</strong>
                  </p>
                  <p className="yk-shop-buy-hint">
                    {currencyName} {price}을 사용합니다.
                    <br />
                    보유 {balance}
                    {enough ? ` · 사용 후 ${balance - price}` : ` · ${currencyName} 부족`}
                  </p>
                  {error ? <p className="yk-market-error">{error}</p> : null}
                  </div>
                  <div className="yk-modal-footer">
                  <button
                    type="button"
                    className={`yk-shop-pay ${box.payWith === "diamond" ? "is-diamond" : "is-gold"}${enough ? "" : ` ${shortage.button}`}`}
                    disabled={!enough || shopBusy}
                    onClick={() => void buyGearBox(box.boxId, buyConfirm.pack)}
                  >
                    <strong>
                      <GameIcon id={box.payWith} size={18} /> {price}
                    </strong>
                    <span>{shopBusy ? "여는 중" : "구매"}</span>
                  </button>
                  <button
                    type="button"
                    className="yk-shop-buy-cancel"
                    disabled={shopBusy}
                    onClick={() => setBuyConfirm(null)}
                  >
                    취소
                  </button>
                  </div>
                </div>
              </div>
            );
          })()
        : null}

      {packReveal ? (
        <div className="yk-pack-backdrop" role="presentation" onClick={() => !packDetail && setPackReveal(null)}>
          <div data-modal="pack"
            className="yk-pack"
            role="dialog"
            aria-modal="true"
            aria-label="부품상자 10+1 결과"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="yk-modal-title" data-modal-header>
            <p className="yk-pull-kicker">10+1 개봉</p>
            <h2>나온 부품</h2>
            </div>
            <div data-modal-scroll className="yk-pack-grid">
              {packReveal.map((pull, index) => (
                <button
                  key={`${pull.gearId}:${pull.grade}:${index}`}
                  type="button"
                  className="yk-pack-slot"
                  style={{ borderColor: pull.gradeColor }}
                  aria-label={`${index + 1}번째 ${pull.name}`}
                  onClick={() => setPackDetail(pull)}
                >
                  <Image src={pull.image} alt="" width={72} height={52} />
                  <span>{index + 1}</span>
                </button>
              ))}
            </div>
            <button type="button" className="yk-pull-ok" onClick={() => setPackReveal(null)}>
              확인
            </button>
          </div>
        </div>
      ) : null}

      {pullReveal || packDetail
        ? (() => {
            const shown = packDetail ?? pullReveal;
            if (!shown) return null;
            const row = (state.gear ?? []).find((item) => item.gearId === shown.gearId && item.grade === shown.grade);
            const closeDetail = () => {
              if (packDetail) setPackDetail(null);
              else setPullReveal(null);
            };
            return (
              <div
                className={`yk-pull-backdrop${packDetail ? " is-over" : ""}`}
                role="presentation"
                onClick={closeDetail}
              >
                <div data-modal="pull"
                  className={`yk-pull${shown.duplicate ? " is-dup" : " is-new"}`}
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${shown.name} 상세`}
                  style={{ ["--pull" as string]: shown.gradeColor }}
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="yk-pull-rays" aria-hidden />
                  <div className="yk-pull-sparks" aria-hidden>
                    {Array.from({ length: 10 }, (_, index) => (
                      <i key={index} style={{ ["--i" as string]: index }} />
                    ))}
                  </div>
                  <p data-modal-header className="yk-pull-kicker">{shown.duplicate ? "중복 획득" : "부품 획득"}</p>
                  <div className="yk-pull-stage">
                    <span className="yk-pull-ring" aria-hidden />
                    <Image src={shown.image} alt={shown.name} width={220} height={160} />
                  </div>
                  <div className="yk-modal-content yk-modal-pull-details" data-modal-scroll>
                  <p className="yk-pull-grade">{shown.gradeName}</p>
                  <h2>{row?.partName ?? shown.name}</h2>
                  <p className="yk-pull-meta">
                    {shown.duplicate
                      ? `중복 ${shown.copies}개 · Lv.${shown.level}`
                      : `첫 수집 · Lv.${shown.level}`}
                  </p>
                  {row?.description ? <p className="yk-pull-desc">{row.description}</p> : null}
                  {row?.effects?.length ? (
                    <div className="yk-pull-effects">
                      {row.effects.map((marker) => (
                        <span key={marker.key}>
                          {marker.label} {marker.value}
                        </span>
                      ))}
                    </div>
                  ) : row?.effect ? (
                    <p className="yk-pull-desc">{row.effect}</p>
                  ) : null}
                  {row?.defenseEffect ? <p className="yk-pull-desc">{row.defenseEffect}</p> : null}
                  </div>
                  <button type="button" className="yk-pull-ok" onClick={closeDetail}>
                    확인
                  </button>
                </div>
              </div>
            );
          })()
        : null}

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
        <div className="yk-rank-backdrop" role="presentation" onClick={() => setRankingOpen(false)}>
          <div data-modal="ranking"
            className="yk-rank-modal"
            role="dialog"
            aria-modal="true"
            aria-label="최후의 현장 랭킹"
            onClick={(event) => event.stopPropagation()}
          >
            <div data-modal-header className="yk-rank-modal-head">
              <div>
                <p className="yk-rank-kicker">YK건기 Games</p>
                <h2>최후의 현장 랭킹</h2>
              </div>
              <button
                className="yk-rank-close"
                type="button"
                aria-label="닫기"
                onClick={() => setRankingOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="yk-rank-modal-body">
              <RankingBoard compact />
            </div>
          </div>
        </div>
      ) : null}

      {sheetOpen && unlockTarget ? (
        <div className="yk-unlock-backdrop" role="presentation" onClick={() => !unlocking && setSheetOpen(false)}>
          <div data-modal="unlock"
            className="yk-panel yk-hall-panel yk-unlock-panel"
            role="dialog"
            aria-modal="true"
            aria-label="새 구역 개방"
            onClick={(event) => event.stopPropagation()}
          >
            <div data-modal-header className="yk-hall-banner">
              <div>
                <p className="yk-hall-kicker">새 구역 개방</p>
                <h2>{unlockTarget.name}</h2>
              </div>
              <button
                className="yk-hall-close"
                type="button"
                aria-label="닫기"
                disabled={unlocking}
                onClick={() => setSheetOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="yk-build-head">
              <div className="yk-build-side">
                <div className="yk-build-preview">
                  <img
                    className={unlockTarget.foundation || unlockTarget.id === "outer" ? undefined : "is-land"}
                    src={regionPreviewSrc(unlockTarget)}
                    alt=""
                  />
                </div>
              </div>
              <div className="yk-build-copy">
                <p>{regionRole(unlockTarget)}</p>
                <span className="yk-build-marks">
                  {unlockTarget.opens.map((item) => (
                    <span key={item} className="yk-build-mark">
                      {item}
                    </span>
                  ))}
                </span>
              </div>
            </div>
            <div className="yk-build-foot">
              <BuildingCostRow cost={unlockTarget.cost} stock={stock} />
              <button
                className="yk-build-go"
                type="button"
                disabled={unlocking || !canAfford(stock, unlockTarget.cost)}
                onClick={() => void confirmUnlock()}
              >
                {unlocking ? "개방 중" : canAfford(stock, unlockTarget.cost) ? "구역 개방" : "재료 부족"}
              </button>
            </div>
            {error ? <p data-modal-error className="yk-build-error">{error}</p> : null}
          </div>
        </div>
      ) : null}
      {rushConfirm && selectedBuilding ? (
        <div className="yk-confirm-backdrop" role="presentation" onClick={() => setRushConfirm(false)}>
          <div
            data-modal="rush-confirm"
            className="yk-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="rush-confirm-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="rush-confirm-title">즉시 완료 확인</h2>
            <p>
              다이아 {selectedBuilding.rushDiamonds}개를 사용해 {BUILDING_META[selectedBuilding.id as BuildingId].name}{" "}
              {selectedBuilding.constructing ? "건설" : "레벨업"}을 바로 끝낼까요?
            </p>
            <div className="yk-confirm-actions">
              <button type="button" className="yk-confirm-cancel" onClick={() => setRushConfirm(false)}>
                취소
              </button>
              <button type="button" className="yk-confirm-ok" onClick={() => void rushBuild()}>
                즉시 완료
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {enhanceFx ? (
        <div className="yk-enhance-layer" role="dialog" aria-modal="true" aria-label={enhanceFx.title}>
          {enhanceFx.phase === "gauge" ? (
            <div className="yk-enhance-gauge-card">
              <strong>{enhanceFx.title} 강화 중</strong>
              <div className="yk-enhance-gauge" aria-hidden="true">
                <i />
              </div>
              <span>3초</span>
            </div>
          ) : (
            <div className="yk-enhance-result-card">
              <h2>{enhanceFx.title}</h2>
              <ul>
                {enhanceFx.rows.map((row) => (
                  <li key={row.label}>
                    <span>{row.label}</span>
                    <b>
                      {row.from} → {row.to}
                    </b>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => setEnhanceFx(null)}>
                확인
              </button>
            </div>
          )}
        </div>
      ) : null}
      {cafeConfirm ? <CafeGiftConfirmModal onConfirm={confirmCafeGift} onCancel={cancelCafeGift} /> : null}
      {cafeGiftModal ? (
        <CafeGiftModal
          reward={cafeGiftModal.reward}
          error={cafeGiftModal.error}
          onClose={closeCafeGiftModal}
        />
      ) : null}
      {rewards.length > 0 && !cafeGiftModal && !cafeConfirm ? <RewardModal items={rewards} onConfirm={closeRewards} /> : null}
    </main>
  );
}

function MachineUpgradePanel({
  machine,
  gold,
  stock,
  now,
  equipmentBusy,
  error,
  onClose,
  onBack,
  onUpgradePart,
}: {
  machine: YardState["machines"][number] | null;
  gold: number;
  stock: Cost;
  now: number;
  equipmentBusy: boolean;
  error: string;
  onClose: () => void;
  onBack: () => void;
  onUpgradePart: (part: string) => void;
}) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  if (!machine) return null;

  const picked =
    machine.parts.find((part) => part.id === pickedId) ??
    machine.parts.find((part) => part.upgradingUntil) ??
    machine.parts.find((part) => !part.max) ??
    machine.parts[0] ??
    null;
  // 이미 치른 비용은 부족으로 표시하지 않는다.
  const showShortage = Boolean(picked && !picked.upgradingUntil);
  const previewByLabel = new Map(
    picked && !picked.max ? picked.effects.map((effect) => [effect.label, effect.next]) : [],
  );
  const summary = machine.summary?.length
    ? machine.summary
    : machine.parts.flatMap((part) =>
        part.effects.map((effect) => ({
          key: `${part.id}-${effect.label}`,
          label: effect.label.replace(/^긴급현장\s*/, ""),
          value: effect.now,
          group: effect.group ?? (effect.label.includes("긴급현장") || /작업능력|작업효율|사거리/.test(effect.label) ? "defense" : "yard"),
        })),
      );
  const remain = picked?.upgradingUntil ? Math.max(0, Date.parse(picked.upgradingUntil) - now) : 0;
  const canUpgrade = Boolean(picked && !picked.max && !picked.upgradingUntil && !equipmentBusy && picked.affordable);

  return (
    <div data-modal="upgrade"
      className="yk-panel yk-machine-panel yk-machine-upgrade yk-hall-panel mb-2 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${machine.brandKo} ${machine.category} 업그레이드`}
    >
      <div data-modal-header className="yk-upgrade-topbar">
        <button className="yk-upgrade-back" type="button" aria-label="중장비 선택으로" onClick={onBack}>
          ‹
        </button>
        <p className="yk-hall-kicker">중장비 업그레이드</p>
        <button className="yk-hall-close" type="button" aria-label="닫기" onClick={onClose}>
          ×
        </button>
      </div>

      <div className="yk-upgrade-hero">
        <div className={`yk-upgrade-art ${upgradeStyles.art}`}>
          <img src={`/images/play/${machine.brandId}.webp`} alt="" />
          <h2 className={upgradeStyles.name}>
            {machine.brandKo} {machine.category}
          </h2>
          <span className={upgradeStyles.level} aria-label={`장비 레벨 ${machine.level}`}>
            Lv.{machine.level}
          </span>
        </div>
        <section data-modal-scroll className="yk-upgrade-info" aria-label="중장비 능력 요약">
          {machine.attackRole ? (
            <div className={upgradeStyles.role} title={machine.attackRole.detail}>
              <small>최후의 현장</small>
              <strong>{machine.attackRole.advantage}</strong>
              <span>{machine.attackRole.trait}</span>
            </div>
          ) : null}
          <div className="yk-upgrade-summary-head">
            <p className="yk-upgrade-summary-kicker">능력 요약</p>
            <span>{picked ? "선택 항목 미리보기" : "현재 능력"}</span>
          </div>
          <div className="yk-upgrade-summary-grid">
            {summary.map((row) => {
              const next = previewByLabel.get(row.label) ?? previewByLabel.get(`긴급현장 ${row.label}`);
              const preview = Boolean(next && next !== row.value);
              const defense = row.group === "defense" || (!row.group && /작업능력|작업효율|사거리/.test(row.label));
              return (
                <p
                  key={row.key}
                  className={`yk-upgrade-stat${defense ? " is-defense" : ""}${preview ? " is-preview" : ""}`}
                >
                  <span>{row.label.replace(/^긴급현장\s*/, "")}</span>
                  <b>{preview ? `${row.value} → ${next}` : row.value}</b>
                </p>
              );
            })}
          </div>
        </section>
      </div>

      <section data-modal-scroll className="yk-upgrade-kind-panel" aria-label="업그레이드 종류">
        <div className="yk-upgrade-kinds" role="list">
          {machine.parts.map((part) => {
            const selected = picked?.id === part.id;
            return (
              <button
                key={part.id}
                type="button"
                role="listitem"
                className={`yk-upgrade-kind${selected ? " is-selected" : ""}${part.upgradingUntil ? " is-busy" : ""}`}
                onClick={() => setPickedId(part.id)}
              >
                <strong>{PART_LABEL[part.id] ?? part.id}</strong>
                <span>
                  Lv.{part.level}
                  {part.max ? " · 최대" : ` → ${part.level + 1}`}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="yk-upgrade-confirm">
        <div className="yk-upgrade-action-row">
          <button
            type="button"
            className={`yk-info-action yk-upgrade-go${picked?.upgradingUntil ? " is-busy" : ""}`}
            disabled={!canUpgrade}
            onClick={() => picked && onUpgradePart(picked.id)}
          >
            {picked?.upgradingUntil ? (
              <>
                <span>업그레이드중</span>
                <b>{waitLabel(remain)}</b>
              </>
            ) : (
              "업그레이드"
            )}
          </button>
          <div className="yk-upgrade-bill">
            <span className="yk-upgrade-bill-time">
              <em>소요</em>
              <strong>
                {picked?.upgradingUntil ? waitLabel(remain) : picked ? waitLabel(picked.durationMs) : "—"}
              </strong>
            </span>
            <span className="yk-upgrade-bill-cost">
              <em>재료</em>
              {picked && !picked.max ? (
                <>
                  <CostIcons cost={picked.cost} stock={showShortage ? stock : undefined} />
                  <IconCount
                    id="gold"
                    value={picked.goldCost}
                    size={16}
                    label={`골드 ${picked.goldCost}`}
                    short={showShortage && gold < picked.goldCost}
                  />
                </>
              ) : (
                <strong>{picked?.max ? "최대" : "—"}</strong>
              )}
            </span>
          </div>
        </div>
        {picked?.max ? (
          <p className="yk-upgrade-note">최대 레벨입니다</p>
        ) : picked && !picked.upgradingUntil && !picked.affordable && gold < picked.goldCost ? (
          <p className="yk-upgrade-note">골드가 부족합니다</p>
        ) : null}
      </div>
      {error ? <p data-modal-error className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
    </div>
  );
}
