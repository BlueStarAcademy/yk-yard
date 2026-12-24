"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

export type JobGuideSlide = {
  title: string;
  body: string;
  image: string;
};

export function JobGuideDeck({ slides, mode }: { slides: JobGuideSlide[]; mode: string }) {
  const [index, setIndex] = useState(0);
  const startX = useRef<number | null>(null);

  useEffect(() => {
    setIndex(0);
  }, [mode]);

  function go(next: number) {
    if (slides.length === 0) return;
    const wrapped = ((next % slides.length) + slides.length) % slides.length;
    setIndex(wrapped);
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button")) {
      startX.current = null;
      return;
    }
    startX.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (startX.current == null) return;
    const delta = event.clientX - startX.current;
    startX.current = null;
    if (Math.abs(delta) < 36) return;
    go(delta < 0 ? index + 1 : index - 1);
  }

  const slide = slides[index];
  if (!slide) return null;

  return (
    <div className="yk-job-guide" role="group" aria-roledescription="carousel" aria-label="게임 방식">
      <div
        className="yk-job-guide-stage"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          startX.current = null;
        }}
      >
        <img src={slide.image} alt="" draggable={false} />
        <button type="button" className="yk-job-guide-nav is-prev" aria-label="이전 설명" onClick={() => go(index - 1)}>
          ‹
        </button>
        <button type="button" className="yk-job-guide-nav is-next" aria-label="다음 설명" onClick={() => go(index + 1)}>
          ›
        </button>
        <span className="yk-job-guide-step">
          {index + 1}/{slides.length}
        </span>
      </div>
      <div className="yk-job-guide-copy" aria-live="polite">
        <strong>{slide.title}</strong>
        <p>{slide.body}</p>
      </div>
      <div className="yk-job-guide-dots" role="tablist" aria-label="설명 단계">
        {slides.map((item, slideIndex) => (
          <button
            key={item.title}
            type="button"
            role="tab"
            aria-selected={slideIndex === index}
            className={slideIndex === index ? "is-on" : undefined}
            aria-label={`${slideIndex + 1}단계 ${item.title}`}
            onClick={() => setIndex(slideIndex)}
          />
        ))}
      </div>
    </div>
  );
}
