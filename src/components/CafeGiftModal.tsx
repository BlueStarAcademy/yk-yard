"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { CafeGiftGrant } from "@/src/lib/cafe";
import { GameIcon } from "./GameIcon";
import styles from "./CafeGiftModal.module.css";

const RESOURCES = [
  { id: "dirt", name: "흙", leftover: "leftoverDirt" },
  { id: "gravel", name: "골재", leftover: "leftoverGravel" },
  { id: "steel", name: "철근", leftover: "leftoverSteel" },
  { id: "gold", name: "골드", leftover: null },
  { id: "diamonds", name: "다이아", leftover: null },
  { id: "stamina", name: "행동력", leftover: "leftoverStamina" },
] as const;

const SPARKS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const distance = i % 2 === 0 ? 145 : 105;
  return {
    "--x": `${Math.round(Math.cos(angle) * distance)}px`,
    "--y": `${Math.round(Math.sin(angle) * distance)}px`,
    "--delay": `${(i % 4) * 45}ms`,
  } as CSSProperties;
});

export default function CafeGiftModal({
  reward,
  error,
  onClose,
}: {
  reward: CafeGiftGrant | null;
  error: string | null;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<"closed" | "opening" | "revealed">("closed");
  const dialogRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const canClose = Boolean(error) || phase === "revealed";
  const canCloseRef = useRef(canClose);

  useEffect(() => {
    onCloseRef.current = onClose;
    canCloseRef.current = canClose;
  }, [onClose, canClose]);

  useEffect(() => {
    if (!reward || error) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const open = window.setTimeout(() => setPhase("opening"), reduced ? 150 : 1100);
    const reveal = window.setTimeout(() => setPhase("revealed"), reduced ? 350 : 1950);
    return () => {
      window.clearTimeout(open);
      window.clearTimeout(reveal);
    };
  }, [reward, error]);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (canCloseRef.current) onCloseRef.current();
      } else if (event.key === "Tab") {
        const buttons = Array.from(
          dialogRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [],
        );
        event.preventDefault();
        if (buttons.length === 0) {
          dialogRef.current?.focus();
          return;
        }
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = event.shiftKey
          ? (index <= 0 ? buttons.length - 1 : index - 1)
          : (index + 1) % buttons.length;
        buttons[next]?.focus();
      }
    }

    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  useEffect(() => {
    if (canClose) confirmRef.current?.focus({ preventScroll: true });
  }, [canClose]);

  const revealed = phase === "revealed" && reward && !error ? reward : null;
  const leftovers = revealed
    ? RESOURCES.flatMap((item) => {
        if (!item.leftover) return [];
        const amount = revealed[item.leftover];
        return amount > 0 ? [`${item.name} ${amount}`] : [];
      })
    : [];
  const resources = revealed ? RESOURCES.filter((item) => revealed[item.id] > 0) : [];

  return createPortal(
    <div
      className={styles.backdrop}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget && canClose) onClose();
      }}
    >
      <div
        ref={dialogRef}
        data-modal="cafe-gift"
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cafe-gift-modal-title"
        tabIndex={-1}
        data-phase={error ? "error" : phase}
      >
        <div data-modal-header className={styles.header}>
          <h2 id="cafe-gift-modal-title">
            {error ? "선물을 수령하지 못했습니다" : revealed ? "선물을 받았습니다" : "특급 선물상자"}
          </h2>
          {canClose ? (
            <button type="button" className={styles.close} aria-label="선물 창 닫기" onClick={onClose}>
              ×
            </button>
          ) : null}
        </div>

        {error ? (
          <div data-modal-scroll className={styles.error} role="alert">
            <p>{error}</p>
          </div>
        ) : (
          <>
            <div className={`${styles.stage} ${styles[phase]}`}>
              <div className={styles.rays} aria-hidden="true" />
              <div className={styles.glow} aria-hidden="true" />
              <div className={styles.ring} aria-hidden="true" />
              <div className={styles.box}>
                <img
                  className={styles.closedBox}
                  src="/images/ui/cafe-gift-elite.webp?v=5"
                  alt="닫힌 특급 선물상자"
                  draggable={false}
                />
                <img
                  className={styles.openBox}
                  src="/images/ui/cafe-gift-elite-open.webp?v=3"
                  alt="열린 특급 선물상자"
                  draggable={false}
                />
              </div>
              {phase !== "closed" ? (
                <div className={styles.sparks} aria-hidden="true">
                  {SPARKS.map((style, index) => (
                    <i key={index} style={style} />
                  ))}
                </div>
              ) : null}
              <div className={styles.flash} aria-hidden="true" />
            </div>

            <div data-modal-scroll className={styles.content} aria-live="polite">
              {revealed ? (
                <>
                  <ul className={styles.rewards} aria-label="받은 선물">
                    {resources.map((item, index) => (
                      <li
                        key={item.id}
                        className={styles.reward}
                        style={{ "--delay": `${index * 110}ms` } as CSSProperties}
                      >
                        <span className={styles.icon}>
                          <GameIcon id={item.id === "diamonds" ? "diamond" : item.id} size={32} />
                        </span>
                        <span className={styles.name}>{item.name}</span>
                        <strong className={styles.amount}>+{revealed[item.id].toLocaleString("ko-KR")}</strong>
                      </li>
                    ))}
                    {revealed.gear ? (
                      <li
                        className={`${styles.reward} ${styles.gear}`}
                        style={
                          {
                            "--delay": `${resources.length * 110}ms`,
                            "--grade": revealed.gearGradeColor ?? "#e8c77e",
                          } as CSSProperties
                        }
                      >
                        <span className={styles.icon}>
                          {revealed.gearImage ? (
                            <img src={revealed.gearImage} alt="" draggable={false} />
                          ) : (
                            <GameIcon id="part" size={32} />
                          )}
                        </span>
                        <span className={styles.name}>
                          {revealed.gearName ?? "부품"}
                          {revealed.gearGradeName ? (
                            <small className={styles.grade}>{revealed.gearGradeName} 부품</small>
                          ) : null}
                        </span>
                        <strong className={styles.amount}>+1</strong>
                      </li>
                    ) : null}
                  </ul>
                  {resources.length === 0 && !revealed.gear ? (
                    <p className={styles.note}>보관 공간이 가득 차 받은 선물이 없습니다.</p>
                  ) : null}
                  {leftovers.length > 0 ? (
                    <p className={styles.note}>
                      창고나 행동력이 가득 차 일부 선물을 받지 못했습니다. ({leftovers.join(" · ")})
                    </p>
                  ) : null}
                </>
              ) : (
                <p className={styles.waiting}>
                  {phase === "opening" ? "선물상자가 열립니다..." : "선물을 준비하고 있습니다..."}
                </p>
              )}
            </div>
          </>
        )}

        <div className={styles.footer}>
          {canClose ? (
            <button ref={confirmRef} type="button" className={styles.confirm} onClick={onClose}>
              {error ? "닫기" : "확인"}
            </button>
          ) : (
            <div className={styles.footerSpace} aria-hidden="true" />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
