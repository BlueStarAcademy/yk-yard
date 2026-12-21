"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BUILDING_META, type BuildingId } from "@/src/lib/balance";
import { COMPANY } from "@/src/lib/company";
import { LOTS, REGION_META, type RegionId, type RegionStatus } from "@/src/lib/layout";
import type { CameraCue } from "@/src/game/yard/YardCamera";
import type { SelectTarget } from "@/src/game/yard/YardCanvas";
import { BrandLogo } from "./BrandLogo";

const YardCanvas = dynamic(
  () => import("@/src/game/yard/YardCanvas").then((mod) => mod.YardCanvas),
  { ssr: false },
);

type Preview = {
  now: { ratePerMin: number; cap: number; perfectPct: number; look: number };
  next: { ratePerMin: number; cap: number; perfectPct: number; look: number };
};

type RegionRow = {
  id: RegionId;
  name: string;
  status: RegionStatus;
  unlocked: boolean;
  unlockable: boolean;
  cost: number;
  opens: string[];
  foundation: BuildingId | null;
  hint: string;
};

type YardState = {
  yard: {
    materials: number;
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
  buildings: Array<{
    id: BuildingId;
    built: boolean;
    constructing: boolean;
    level: number;
    cost: number;
    durationMs: number;
    upgradingUntil: string | null;
    preview: Preview | null;
  }>;
  excavator: {
    level: number;
    cost: number;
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
  unlockedBrands: Array<{ id: string; brandKo: string; brandEn: string; category: string; blurb: string }>;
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

export function YardClient({ nickname }: { nickname: string }) {
  const [state, setState] = useState<YardState | null>(null);
  const [selected, setSelected] = useState<SelectTarget | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(Date.now());
  const [celebrate, setCelebrate] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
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
      window.location.href = "/login";
      return;
    }
    applyState((await res.json()) as YardState);
  }, [applyState]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      setNow(Date.now());
      void load();
    }, 2000);
    return () => {
      window.clearInterval(timer);
      clearTimers();
    };
  }, [load, clearTimers]);

  const liveBank = useMemo(() => {
    if (!state) return 0;
    if (state.idle.paused) return state.idle.bank;
    const extra = Math.floor(
      ((now - Date.parse(state.idle.lastIdleAt)) / 1000) * state.idle.ratePerSec,
    );
    return Math.min(state.idle.pileCap, state.idle.bank + Math.max(0, extra));
  }, [now, state]);

  const selectedBuilding = useMemo(
    () =>
      selected && selected !== "excavator" && selected !== "collector"
        ? state?.buildings.find((item) => item.id === selected) ?? null
        : null,
    [selected, state],
  );

  const unlockTarget = useMemo(() => {
    if (!state?.unlockableRegion) return null;
    return state.regions.find((r) => r.id === state.unlockableRegion) ?? null;
  }, [state]);

  async function post(url: string, body?: unknown) {
    setError("");
    const res = await fetch(url, {
      method: "POST",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json()) as YardState & {
      error?: string;
      collected?: number;
      state?: YardState;
    };
    if (!res.ok) {
      setError(data.error ?? "요청 실패");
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

  async function upgradeExcavator() {
    const data = await post("/api/yard/excavator");
    if (data) applyState(data as YardState);
  }

  async function collect() {
    const data = await post("/api/yard/collect");
    if (!data) return;
    if (data.state) applyState(data.state);
    if ((data.collected ?? 0) > 0) showToast(`자동 굴착 자재 +${data.collected}`);
    else if (data.state?.idle.paused || state?.idle.paused) showToast("창고가 가득 찼습니다. 자재는 그대로입니다.");
    else showToast("아직 쌓인 흙이 적습니다.");
  }

  async function confirmUnlock() {
    if (!unlockTarget || unlocking) return;
    setUnlocking(true);
    setError("");
    const regionId = unlockTarget.id;
    const foundation = unlockTarget.foundation;
    // 해금 전: 잠긴 구역을 보여 주기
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
      void collect();
      return;
    }
    setSelected(id);
  }

  if (!state) {
    return <main className="yk-shell grid min-h-dvh place-items-center font-black">기지 준비 중...</main>;
  }

  const nextMeta = state.nextBuild ? BUILDING_META[state.nextBuild] : null;
  const preview =
    selected === "excavator" ? state.excavator.preview : selectedBuilding?.preview ?? null;
  const unlockableIds = state.regions.filter((r) => r.unlockable).map((r) => r.id);

  return (
    <main className="relative mx-auto h-dvh w-full max-w-md overflow-hidden bg-[#8ed0f0]">
      <div className="absolute inset-0">
        <YardCanvas
          yard={state.yard}
          idleFill={liveBank / Math.max(1, state.idle.pileCap)}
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
        <div className="yk-hud pointer-events-auto flex items-center justify-between px-3 py-2">
          <BrandLogo className="h-7 w-auto" />
          <div className="text-right text-xs font-black">
            <div>{nickname} 소장</div>
            <div>
              자재 {state.yard.materials}/{state.yard.cap}
            </div>
            <div className="text-[10px] text-slate-600">
              자동 {state.idle.ratePerMin}/분 {state.idle.paused ? "· 창고 가득" : ""}
            </div>
          </div>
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

        <button
          type="button"
          className="yk-collect pointer-events-auto mt-2"
          onClick={() => void collect()}
        >
          수거 더미 {liveBank}
          {state.idle.paused ? " · 생산 일시정지" : " · 탭해서 싣기"}
        </button>

        {unlockTarget ? (
          <button
            type="button"
            className="yk-unlock-banner pointer-events-auto mt-2"
            onClick={() => setSheetOpen(true)}
          >
            <span className="yk-unlock-eyebrow">새 구역 개방</span>
            <span className="yk-unlock-title">{unlockTarget.name}</span>
            <span className="yk-unlock-cta">탭해서 열기 · 자재 {unlockTarget.cost}</span>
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
          <div className="yk-panel mb-2 px-4 py-3">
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
            {state.excavator.upgradingUntil ? (
              <p className="text-sm">
                강화 중 · {Math.max(0, Math.ceil((Date.parse(state.excavator.upgradingUntil) - now) / 1000))}초
              </p>
            ) : (
              <button className="yk-btn mt-2 w-full" type="button" onClick={() => void upgradeExcavator()}>
                장비 강화 · 자재 {state.excavator.cost}
              </button>
            )}
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        {selectedBuilding ? (
          <div className="yk-panel mb-2 px-4 py-3">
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
              {selectedBuilding.built ? `레벨 ${selectedBuilding.level}` : "빈 기초"}
            </p>
            {preview ? <Compare preview={preview} /> : null}
            {selectedBuilding.upgradingUntil ? (
              <p className="text-sm">
                {selectedBuilding.constructing ? "건설 중" : "업그레이드 중"} ·{" "}
                {Math.max(0, Math.ceil((Date.parse(selectedBuilding.upgradingUntil) - now) / 1000))}초
              </p>
            ) : selectedBuilding.built ? (
              <button className="yk-btn mt-2 w-full" type="button" onClick={() => void upgrade()}>
                업그레이드 · 자재 {selectedBuilding.cost}
              </button>
            ) : (
              <button className="yk-btn yk-btn-red mt-2 w-full" type="button" onClick={() => void build()}>
                이 땅에 건설 · 자재 {selectedBuilding.cost}
              </button>
            )}
            {selectedBuilding.id === "hangar" && selectedBuilding.built ? (
              <div className="mt-2 grid gap-1">
                {state.unlockedBrands.map((brand) => (
                  <p key={brand.id} className="text-xs">
                    <strong>
                      {brand.brandEn} {brand.category}
                    </strong>{" "}
                    — {brand.blurb}
                  </p>
                ))}
              </div>
            ) : null}
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2">
          <Link href="/job/load-dirt" className="yk-btn yk-btn-red flex items-center justify-center">
            현장 출동
          </Link>
          <a
            href={COMPANY.homepage}
            target="_blank"
            rel="noreferrer"
            className="yk-btn yk-btn-blue flex items-center justify-center"
          >
            YK건기
          </a>
        </div>
        <p className="mt-2 text-center text-xs font-bold text-slate-800">
          {state.job.rivalName} 기록 {(state.job.rivalMs / 1000).toFixed(1)}초
          {state.job.bestMs ? ` · 내 최고 ${(state.job.bestMs / 1000).toFixed(1)}초` : ""}
          {` · 퍼펙트 창 ${Math.round(state.job.perfectWindow * 100)}%`}
        </p>
        <p className="text-center text-[10px] font-bold text-slate-700">
          한 손가락으로 밀고, 두 손가락 또는 휠로 확대·축소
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
              상태 {statusLabel(unlockTarget.status)} · 부지 정리 자재 {unlockTarget.cost}
              {state.yard.materials < unlockTarget.cost ? " · 자재 부족" : ""}
            </p>
            {error ? <p className="mt-1 text-sm font-bold text-red-700">{error}</p> : null}
            <button
              type="button"
              className="yk-btn yk-btn-red mt-4 w-full"
              disabled={unlocking || state.yard.materials < unlockTarget.cost}
              onClick={() => void confirmUnlock()}
            >
              {unlocking ? "개방 중..." : `새 구역 개방 · 자재 ${unlockTarget.cost}`}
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
