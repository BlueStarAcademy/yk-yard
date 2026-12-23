"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";

const FreeTrialCanvas = dynamic(() => import("./FreeTrialCanvas").then((mod) => mod.FreeTrialCanvas), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-slate-700">모델을 불러오는 중…</div>,
});

export const FREE_TRIAL_MODELS = [
  {
    id: "yanmar",
    label: "얀마 굴착기",
    file: "/models/free-trial/cute-yanmar-excavator.glb?v=glb65",
    note: "다시 만든 빨간 미니 굴착기, 캡 옆에서 곧게 오른 뒤 휘는 붐, 두꺼운 검은 프레임과 입 있는 눈",
    yaw: -0.98,
  },
  {
    id: "johndeere",
    label: "존디어 트랙터",
    file: "/models/free-trial/cute-johndeere-tractor.glb?v=glb22",
    note: "초록 차체와 노란 줄무늬, 노란 림과 검은 타이어, 유리 캡 앞유리의 큰 눈",
    yaw: -1.18,
  },
  {
    id: "truck",
    label: "덤프트럭",
    file: "/models/free-trial/cute-dump-truck.glb?v=glb17",
    note: "파란 캡과 노란 적재함, 앞유리에 붙인 눈",
    yaw: 0.38,
  },
  {
    id: "hamm",
    label: "함 롤러",
    file: "/models/free-trial/cute-hamm-roller.glb?v=glb27",
    note: "갓 칠한 진한 주황 차체, 투명한 유리 캡과 앞유리의 큰 눈",
    yaw: -1.12,
  },
  {
    id: "manitou",
    label: "매니토우 텔레핸들러",
    file: "/models/free-trial/cute-manitou-telehandler.glb?v=glb23",
    note: "가운데 유리 캡과 뒤쪽 높은 빨간 엔진룸에서 나온 검은 붐, 빨간 포크, 검은 타이어와 밝은 림",
    yaw: -1.12,
  },
  {
    id: "voegle",
    label: "보겔 페이버",
    file: "/models/free-trial/cute-voegle-paver.glb?v=glb32",
    note: "갓 칠한 청록 차체와 노란 지붕, 바닥에 가까운 넓은 앞 호퍼, 앞유리의 큰 눈",
    yaw: -1.12,
  },
  {
    id: "gehl",
    label: "겔 스키드",
    file: "/models/free-trial/cute-gehl-skid.glb?v=glb34",
    note: "다시 만든 노란 스키드 차체, 노란 림과 검은 타이어, 깨끗한 캡 옆과 뒤 패널, 앞유리의 큰 눈",
    yaw: -1.12,
  },
  {
    id: "wirtgen",
    label: "비르트겐 플래너",
    file: "/models/free-trial/cute-wirtgen-planer.glb?v=glb24",
    note: "흰 차체와 주황 줄무늬, 검은 트랙, 앞유리에 붙인 큰 눈",
    yaw: -1.12,
  },
  {
    id: "kleemann",
    label: "클레이만 크러셔",
    file: "/models/free-trial/cute-kleemann-crusher.glb?v=glb28",
    note: "밝은 파란 차체, 뒤로 늘인 차체와 등 뒤 호퍼·레일, 앞 컨베이어와 큰 눈",
    yaw: -0.22,
  },
] as const;

export function FreeTrialPreview() {
  const [id, setId] = useState<(typeof FREE_TRIAL_MODELS)[number]["id"]>("yanmar");
  const current = useMemo(() => FREE_TRIAL_MODELS.find((item) => item.id === id) ?? FREE_TRIAL_MODELS[0], [id]);

  return (
    <div className="yk-shell min-h-dvh px-4 py-5 text-slate-800">
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <header className="yk-panel px-5 py-4">
          <p className="text-xs font-bold tracking-wide text-red-700">FREE TRIAL · 저장 데이터와 분리</p>
          <h1 className="mt-1 text-2xl font-black">무료 중장비 미리보기</h1>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            원본과 다른 기종은 형태부터 다시 맞추고, 눈은 GLB 안의 캡 유리에 붙여 둔 시험 화면입니다. 야드 저장과
            localdev 데이터는 바꾸지 않습니다.
          </p>
        </header>

        <div className="flex flex-wrap gap-2">
          {FREE_TRIAL_MODELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setId(item.id)}
              className={`rounded-full border-2 px-3 py-1.5 text-sm font-bold ${
                item.id === current.id ? "border-slate-900 bg-amber-300" : "border-slate-400 bg-white/80"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <section className="yk-panel overflow-hidden">
          <div className="h-[68vh] min-h-[420px] bg-[#9adcf8]">
            <FreeTrialCanvas key={current.id} model={current} />
          </div>
          <div className="border-t-2 border-slate-800 px-5 py-3 text-sm">
            <strong>{current.label}</strong>
            <span className="ml-2 text-slate-600">{current.note}</span>
          </div>
        </section>
      </div>
    </div>
  );
}
