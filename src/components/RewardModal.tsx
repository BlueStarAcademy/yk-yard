"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { GameIcon, type GameIconId } from "./GameIcon";
import styles from "./RewardModal.module.css";

export type RewardItem = {
  key: string;
  name: string;
  amount: number;
  icon?: GameIconId;
  image?: string;
  color?: string;
};

const RESOURCE_NAMES: Partial<Record<GameIconId, string>> = {
  dirt: "흙",
  gravel: "골재",
  steel: "철근",
  gold: "골드",
  diamond: "다이아",
  stamina: "행동력",
  ticket: "출동 티켓",
};

export function resourceRewards(gains: Partial<Record<GameIconId, number>>): RewardItem[] {
  return (Object.keys(RESOURCE_NAMES) as GameIconId[]).flatMap((icon) => {
    const amount = Math.floor(gains[icon] ?? 0);
    return amount > 0 ? [{ key: icon, icon, name: RESOURCE_NAMES[icon] ?? icon, amount }] : [];
  });
}

export function mergeRewards(current: RewardItem[], next: RewardItem[]) {
  const merged = current.map((item) => ({ ...item }));
  for (const item of next) {
    if (item.amount <= 0) continue;
    const same = merged.find((row) => row.key === item.key);
    if (same) same.amount += item.amount;
    else merged.push({ ...item });
  }
  return merged;
}

/** 확인을 누르기 전에 들어온 획득분은 같은 창에 합친다. */
export function useRewardModal() {
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const showRewards = useCallback((items: RewardItem[]) => {
    if (!items.some((item) => item.amount > 0)) return false;
    setRewards((current) => mergeRewards(current, items));
    return true;
  }, []);
  const closeRewards = useCallback(() => setRewards([]), []);
  return { rewards, showRewards, closeRewards };
}

export function RewardGrid({
  items,
  showNames = true,
  label = "획득 보상",
}: {
  items: RewardItem[];
  showNames?: boolean;
  label?: string;
}) {
  return (
    <ul className={styles.grid} aria-label={label}>
      {items.map((item, index) => (
        <li
          key={item.key}
          className={`${styles.tile}${item.color ? ` ${styles.graded}` : ""}`}
          style={{ "--delay": `${Math.min(index, 8) * 50}ms`, "--grade": item.color } as CSSProperties}
          aria-label={`${item.name} ${item.amount}`}
          title={item.name}
        >
          <span className={styles.art}>
            {item.image ? (
              <img src={item.image} alt="" draggable={false} />
            ) : (
              <GameIcon id={item.icon ?? "part"} size={40} />
            )}
          </span>
          <strong>{item.amount.toLocaleString("ko-KR")}</strong>
          {showNames ? <span className={styles.name}>{item.name}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export function RewardModal({ items, onConfirm }: { items: RewardItem[]; onConfirm: () => void }) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    confirmRef.current?.focus({ preventScroll: true });
    function onKey(event: KeyboardEvent) {
      if (event.key === "Tab" || event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        confirmRef.current?.focus({ preventScroll: true });
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className={styles.backdrop} role="presentation" onClick={(event) => event.stopPropagation()}>
      <div
        data-modal="reward"
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reward-modal-title"
      >
        <h2 id="reward-modal-title" data-modal-header className={styles.title}>
          보상 획득
        </h2>
        <div data-modal-scroll className={styles.body} aria-live="polite">
          <RewardGrid items={items} />
        </div>
        <button ref={confirmRef} type="button" className={styles.confirm} onClick={onConfirm}>
          확인
        </button>
      </div>
    </div>,
    document.body,
  );
}
