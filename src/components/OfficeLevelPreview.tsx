"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { OFFICE_LEVELS } from "@/src/game/models/officeModel";
import { releaseOfficePreviewRenderer, renderOfficeImage, type OfficeView } from "@/src/game/models/officePreviewRender";
import { setBuildingYardPreview, useBuildingYardPreview } from "@/src/game/models/OfficeBuilding";
import { BUILDING_META, type BuildingId } from "@/src/lib/balance";
import { facilityInfo, facilityLevel, facilityMaxLevel } from "@/src/game/models/facilityModels";
import styles from "./OfficeLevelPreview.module.css";

export function OfficeCurrentImage({ level, id = "office", fallback = "/images/play/office.webp" }: { level: number; id?: BuildingId; fallback?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setSrc(renderOfficeImage(level, "angle", 256, id));
      } catch {
        setSrc(fallback);
      } finally {
        releaseOfficePreviewRenderer();
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [level, id, fallback]);
  return <img src={src ?? fallback} alt={`${id === "office" ? "사무소" : BUILDING_META[id].name} Lv.${facilityLevel(id, level)}`} />;
}

export function OfficeLevelPreview({ currentLevel, onShowYard, id = "office" }: { currentLevel: number; onShowYard: () => void; id?: BuildingId }) {
  const [open, setOpen] = useState(false);
  const maxLevel = facilityMaxLevel(id);
  const current = facilityLevel(id, currentLevel);
  const levels = useMemo(() => id === "office"
    ? OFFICE_LEVELS
    : Array.from({ length: maxLevel }, (_, i) => facilityInfo(id, i + 1)), [id, maxLevel]);
  const name = id === "office" ? "사무소" : BUILDING_META[id].name;
  const [level, setLevel] = useState(current);
  const [view, setView] = useState<OfficeView>("angle");
  const [images, setImages] = useState<Record<string, string>>({});
  const [error, setError] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let timer = 0;
    const order = [level, ...levels.map((item) => item.level).filter((item) => item !== level)];
    let index = 0;
    const next = () => {
      if (cancelled) return;
      if (index >= order.length) {
        releaseOfficePreviewRenderer();
        return;
      }
      const item = order[index++];
      try {
        const thumb = renderOfficeImage(item, view, 256, id);
        const large = item === level ? renderOfficeImage(item, view, 768, id) : null;
        setImages((prev) => ({
          ...prev,
          [`${view}:${item}`]: large ?? prev[`${view}:${item}`] ?? thumb,
          [`thumb:${view}:${item}`]: thumb,
        }));
        timer = window.setTimeout(next, 16);
      } catch {
        setError(true);
        releaseOfficePreviewRenderer();
      }
    };
    timer = window.setTimeout(next, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      releaseOfficePreviewRenderer();
    };
  }, [open, level, view, id, levels]);

  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
      } else if (event.key === "ArrowLeft") {
        setLevel((value) => Math.max(1, value - 1));
      } else if (event.key === "ArrowRight") {
        setLevel((value) => Math.min(maxLevel, value + 1));
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      trigger?.focus();
    };
  }, [open, maxLevel]);

  const info = levels[level - 1];
  const image = images[`${view}:${level}`];

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.open}
        onClick={() => {
          setLevel(Math.min(maxLevel, current + 1));
          setError(false);
          setOpen(true);
        }}
      >
        레벨별 외형 미리보기
      </button>
      {open ? createPortal(
        <div className={styles.backdrop} onClick={() => setOpen(false)}>
          <section
            data-modal="preview"
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-label={`${name} 레벨별 외형 미리보기`}
            onClick={(event) => event.stopPropagation()}
          >
            <header data-modal-header className={styles.header}>
              <div>
                <h2>레벨별 외형 미리보기</h2>
              </div>
              <button ref={closeRef} type="button" className={styles.close} aria-label="미리보기 닫기" onClick={() => setOpen(false)}>×</button>
            </header>

            <div className={styles.stage}>
              <div className={styles.views} aria-label="미리보기 시점">
                <button type="button" aria-pressed={view === "angle"} onClick={() => setView("angle")}>입체 시점</button>
                <button type="button" aria-pressed={view === "front"} onClick={() => setView("front")}>기지 시점</button>
              </div>
              {error ? <p className={styles.loading}>미리보기 이미지를 불러오지 못했습니다.</p> : image ? (
                <img className={styles.image} src={image} alt={`${name} Lv.${level} ${info.title}`} />
              ) : <p className={styles.loading}>이미지를 준비하는 중...</p>}
              <span className={styles.badge}>Lv.{level}{level === current ? " · 현재" : level === current + 1 ? " · 다음 레벨" : ""}</span>
              <button type="button" className={`${styles.arrow} ${styles.prev}`} aria-label="이전 레벨" disabled={level === 1} onClick={() => setLevel(level - 1)}>‹</button>
              <button type="button" className={`${styles.arrow} ${styles.next}`} aria-label="다음 레벨" disabled={level === maxLevel} onClick={() => setLevel(level + 1)}>›</button>
            </div>

            <div data-modal-scroll className={styles.caption} aria-live="polite">
              <h3>{info.title}</h3>
              <p>{info.detail}</p>
            </div>

            <div data-modal-scroll className={styles.grid} aria-label="사무소 레벨 선택">
              {levels.map((item) => (
                <button
                  type="button"
                  key={item.level}
                  className={styles.thumb}
                  aria-label={`Lv.${item.level} 미리보기`}
                  aria-pressed={level === item.level}
                  onClick={() => setLevel(item.level)}
                >
                  {images[`thumb:${view}:${item.level}`] ? <img src={images[`thumb:${view}:${item.level}`]} alt="" /> : <span className={styles.placeholder} />}
                  <span>Lv.{item.level}</span>
                </button>
              ))}
            </div>

            <div className={styles.footer}>
              <p>미리보기는 실제 레벨과 자원에 영향을 주지 않습니다.</p>
              <button
                type="button"
                className={styles.apply}
                onClick={() => {
                  setBuildingYardPreview(id, level);
                  setOpen(false);
                  onShowYard();
                }}
              >
                기지에서 Lv.{level} 보기
              </button>
            </div>
          </section>
        </div>,
        document.body,
      ) : null}
    </>
  );
}

export function OfficeYardPreviewBanner() {
  const preview = useBuildingYardPreview();
  useEffect(() => () => setBuildingYardPreview("office", null), []);
  if (preview === null) return null;
  const { id, level } = preview;
  const name = id === "office" ? "사무소" : BUILDING_META[id].name;
  return (
    <div className={styles.yardBanner} role="status">
      <div className={styles.yardControls}>
        <button type="button" aria-label="기지 미리보기 이전 레벨" disabled={level <= 1} onClick={() => setBuildingYardPreview(id, level - 1)}>‹</button>
        <span>{name} Lv.{level} 미리보기</span>
        <button type="button" aria-label="기지 미리보기 다음 레벨" disabled={level >= facilityMaxLevel(id)} onClick={() => setBuildingYardPreview(id, level + 1)}>›</button>
      </div>
      <button type="button" className={styles.exit} onClick={() => setBuildingYardPreview(id, null)}>미리보기 종료</button>
    </div>
  );
}
