"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  YARD_MONTH_INFO,
  yardMonthInfo,
  yardMonthNow,
  type YardMonth,
} from "@/src/game/look/yardSeason";

type MapSize = { width: number; height: number };

export function YardMapPreviewClient() {
  const current = yardMonthNow();
  const [selected, setSelected] = useState<YardMonth>(current);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizes, setSizes] = useState<Partial<Record<YardMonth, MapSize>>>({});
  const info = yardMonthInfo(selected);
  const size = sizes[selected];

  return (
    <main className="yk-map-preview">
      <header className="yk-panel yk-map-preview-head">
        <p className="yk-map-preview-kicker">YK BASE 배경</p>
        <h1>월별 기지 배경 맵</h1>
        <p>
          서울 달력 기준 매월 1일에 그달 배경으로 바뀝니다. 지금은 {yardMonthInfo(current).title}{" "}
          {yardMonthInfo(current).season} 맵입니다. 그림을 누르면 원본 해상도로 확대해 선명도를 확인할 수
          있습니다.
        </p>
        <div className="yk-map-preview-actions">
          <Link href="/yard" className="yk-btn">
            기지로 돌아가기
          </Link>
          <Link href={`/yard?bgMonth=${selected}`} className="yk-btn yk-btn-blue">
            이 달 배경으로 기지 보기
          </Link>
        </div>
      </header>

      <section className="yk-map-preview-stage yk-panel" aria-live="polite">
        <div className="yk-map-preview-stage-copy">
          <p className="yk-map-preview-kicker">
            {info.title} · {info.season}
            {selected === current ? " · 이번 달" : ""}
          </p>
          <h2>{info.note}</h2>
          <p>
            {size ? `${size.width}×${size.height} WebP` : "원본 불러오는 중"}
            {" · "}
            초고화질, 가장자리까지 한 장
          </p>
        </div>
        <button type="button" className="yk-map-preview-hero" onClick={() => setZoomOpen(true)}>
          {/* 원본 WebP를 그대로 보여 미리보기에서 다시 압축되지 않게 한다. */}
          <img
            src={info.src}
            alt={`${info.title} ${info.season} 기지 배경 맵`}
            onLoad={(event) => {
              const image = event.currentTarget;
              setSizes((prev) => ({
                ...prev,
                [selected]: { width: image.naturalWidth, height: image.naturalHeight },
              }));
            }}
          />
        </button>
        <div className="yk-map-preview-nav">
          <button type="button" onClick={() => setSelected(selected === 1 ? 12 : ((selected - 1) as YardMonth))}>
            이전 달
          </button>
          <button type="button" onClick={() => setZoomOpen(true)}>
            원본 확대
          </button>
          <button type="button" onClick={() => setSelected(selected === 12 ? 1 : ((selected + 1) as YardMonth))}>
            다음 달
          </button>
        </div>
      </section>

      <section className="yk-map-preview-grid" aria-label="열두 달 배경 맵">
        {YARD_MONTH_INFO.map((month) => (
          <button
            key={month.month}
            type="button"
            className={`yk-map-preview-card${month.month === selected ? " is-selected" : ""}${
              month.month === current ? " is-current" : ""
            }`}
            onClick={() => setSelected(month.month)}
          >
            <img src={month.src} alt="" />
            <span>
              <strong>
                {month.title} {month.season}
              </strong>
              <em>{month.note}</em>
              {month.month === current ? <b>이번 달</b> : null}
            </span>
          </button>
        ))}
      </section>

      {zoomOpen ? (
        <MapZoom
          src={info.src}
          title={`${info.title} ${info.season}`}
          onClose={() => setZoomOpen(false)}
        />
      ) : null}
    </main>
  );
}

function MapZoom({ src, title, onClose }: { src: string; title: string; onClose: () => void }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const [scale, setScale] = useState(1);
  const [native, setNative] = useState<MapSize | null>(null);
  const label = useMemo(() => `${Math.round(scale * 100)}%`, [scale]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function fit() {
    const viewport = viewportRef.current;
    if (!viewport || !native) return;
    const next = Math.min(viewport.clientWidth / native.width, viewport.clientHeight / native.height, 1);
    setScale(next);
    viewport.scrollTo(0, 0);
  }

  return (
    <div data-modal="map" className="yk-map-zoom" role="dialog" aria-modal="true" aria-label={`${title} 원본 확대`}>
      <div data-modal-header className="yk-map-zoom-bar">
        <strong>{title}</strong>
        <span>{native ? `${native.width}×${native.height}` : ""} · {label}</span>
        <button type="button" onClick={() => setScale((value) => Math.max(0.2, Number((value - 0.25).toFixed(2))))}>
          축소
        </button>
        <button type="button" onClick={fit}>
          맞춤
        </button>
        <button type="button" onClick={() => setScale(1)}>
          원본 100%
        </button>
        <button type="button" onClick={() => setScale((value) => Math.min(4, Number((value + 0.25).toFixed(2))))}>
          확대
        </button>
        <button type="button" onClick={onClose}>
          닫기
        </button>
      </div>
      <div
        ref={viewportRef}
        className="yk-map-zoom-view"
        onWheel={(event) => {
          event.preventDefault();
          const direction = event.deltaY > 0 ? -0.15 : 0.15;
          setScale((value) => Math.min(4, Math.max(0.2, Number((value + direction).toFixed(2)))));
        }}
        onPointerDown={(event) => {
          const viewport = viewportRef.current;
          if (!viewport) return;
          viewport.setPointerCapture(event.pointerId);
          dragRef.current = {
            x: event.clientX,
            y: event.clientY,
            left: viewport.scrollLeft,
            top: viewport.scrollTop,
          };
        }}
        onPointerMove={(event) => {
          const viewport = viewportRef.current;
          const drag = dragRef.current;
          if (!viewport || !drag) return;
          viewport.scrollLeft = drag.left - (event.clientX - drag.x);
          viewport.scrollTop = drag.top - (event.clientY - drag.y);
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
      >
        <img
          src={src}
          alt={`${title} 원본`}
          draggable={false}
          style={
            native
              ? { width: native.width * scale, height: native.height * scale }
              : { width: "100%", height: "auto" }
          }
          onLoad={(event) => {
            const image = event.currentTarget;
            setNative({ width: image.naturalWidth, height: image.naturalHeight });
            const viewport = viewportRef.current;
            if (!viewport) return;
            const next = Math.min(
              viewport.clientWidth / image.naturalWidth,
              viewport.clientHeight / image.naturalHeight,
              1,
            );
            setScale(next);
          }}
        />
      </div>
    </div>
  );
}
