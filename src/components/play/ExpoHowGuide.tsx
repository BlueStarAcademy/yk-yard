"use client";

import { JobGuideDeck, type JobGuideSlide } from "./JobGuideDeck";

const EXPO_GUIDE: JobGuideSlide[] = [
  {
    title: "아무 곳이나 누르기",
    body: "화면 아무 곳이나 누르고 있으면 한 삽의 무게가 오르내립니다.",
    image: "/images/play/guide/job-guide-scoop-1.webp",
  },
  {
    title: "손을 떼면 적재",
    body: "손을 떼면 그 무게로 얀마가 흙을 퍼 덤프트럭에 담습니다.",
    image: "/images/play/guide/job-guide-scoop-2.webp",
  },
  {
    title: "세 삽으로 1,000kg",
    body: "세 삽의 합계를 1,000kg에 맞추세요. 딱 맞으면 1,000점이고, 1kg 차이마다 5점이 깎입니다.",
    image: "/images/play/guide/job-guide-scoop-3.webp",
  },
];

export function ExpoHowGuide({ onConfirm }: { onConfirm: () => void }) {
  return (
    <div data-modal="expo-how" className="yk-job-ready yk-expo-how" role="dialog" aria-modal="true" aria-labelledby="yk-expo-how-title">
      <div className="yk-modal-title" data-modal-header>
      <p className="yk-play-kicker">게임 방법</p>
      <h1 id="yk-expo-how-title">퍼펙트 로드</h1>
      </div>
      <p className="yk-job-ready-hint">목표 · 세 삽 · 1,000kg · 티켓 10장, 10분마다 1장</p>
      <JobGuideDeck slides={EXPO_GUIDE} mode="expo" />
      <button type="button" className="yk-expo-start" onClick={onConfirm}>
        확인
      </button>
    </div>
  );
}
