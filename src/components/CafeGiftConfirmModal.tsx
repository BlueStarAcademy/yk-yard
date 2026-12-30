"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import styles from "./CafeGiftConfirmModal.module.css";

export function CafeGiftConfirmModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelRef.current?.focus({ preventScroll: true });
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        onCancelRef.current();
      } else if (event.key === "Tab") {
        event.preventDefault();
        event.stopImmediatePropagation();
        const buttons = Array.from(dialogRef.current?.querySelectorAll("button") ?? []);
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const step = event.shiftKey ? -1 : 1;
        buttons[(index + step + buttons.length) % buttons.length]?.focus({ preventScroll: true });
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div
      className={styles.backdrop}
      role="presentation"
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        data-modal="cafe-confirm"
        className={styles.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cafe-confirm-title"
        aria-describedby="cafe-confirm-text"
      >
        <h2 id="cafe-confirm-title" data-modal-header className={styles.title}>
          선물 수령 확인
        </h2>
        <div data-modal-scroll className={styles.body}>
          <img src="/images/ui/cafe-gift-elite.webp?v=5" alt="" draggable={false} />
          <p id="cafe-confirm-text">가득 차있는 재료 및 행동력, 티켓등이 있어서 선물이 유실될 수 있습니다.</p>
        </div>
        <div className={styles.actions}>
          <button ref={cancelRef} type="button" className={styles.cancel} onClick={onCancel}>
            취소
          </button>
          <button type="button" className={styles.confirm} onClick={onConfirm}>
            선물수령
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
