"use client";

import type { ReactNode } from "react";
import { MATERIAL_META, type Cost } from "@/src/lib/materials";
import styles from "./BuildingLevelUp.module.css";

const ICONS = {
  dirt: "/images/ui/icon-dirt.webp",
  gravel: "/images/ui/icon-gravel.webp",
  steel: "/images/ui/icon-steel.webp",
} as const;

function amount(value: number) {
  if (Math.abs(value) < 10000) return String(value);
  if (Math.abs(value) < 100000000) {
    const man = value / 10000;
    return `${man >= 100 ? Math.floor(man) : man.toFixed(1).replace(/\.0$/, "")}만`;
  }
  return `${(value / 100000000).toFixed(1).replace(/\.0$/, "")}억`;
}

export default function BuildingLevelUp({
  cost,
  stock,
  emptyMaterials,
  timeLabel = "레벨업 시간",
  time,
  children,
}: {
  cost: Cost | null;
  stock: { dirt: number; gravel: number; steel: number };
  emptyMaterials?: string;
  timeLabel?: string;
  time: string;
  children: ReactNode;
}) {
  const rows = cost ? (["dirt", "gravel", "steel"] as const).filter((id) => cost[id] > 0) : [];

  return (
    <div className={styles.root} data-building-levelup>
      <section className={`${styles.section} ${styles.materials}`} data-levelup-section="materials" aria-label="필요재료">
        <div className={styles.materialHead}>
          <span className={styles.label}>필요재료</span>
          {rows.length > 0 ? <span className={styles.legend}>보유 / 필요</span> : null}
        </div>
        {rows.length > 0 ? (
          <div className={styles.cost}>
            {rows.map((id) => {
              const short = stock[id] < cost![id];
              const full = `${MATERIAL_META[id].name} ${stock[id]} / ${cost![id]}`;
              return (
                <span
                  key={id}
                  className={`${styles.item}${short ? ` ${styles.short}` : ""}`}
                  aria-label={full}
                  title={full}
                >
                  <img src={ICONS[id]} alt="" />
                  <span className={styles.amount}>
                    <strong>{amount(stock[id])}</strong>
                    <em>/{amount(cost![id])}</em>
                  </span>
                </span>
              );
            })}
          </div>
        ) : (
          <div className={styles.empty}>{emptyMaterials ?? "—"}</div>
        )}
      </section>

      <section className={`${styles.section} ${styles.time}`} data-levelup-section="time" aria-label={timeLabel}>
        <span className={styles.label}>
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {timeLabel}
        </span>
        <strong className={styles.timeValue}>{time}</strong>
      </section>

      <div className={styles.action} data-levelup-section="action">
        {children}
      </div>
    </div>
  );
}

export function BuildingLevelUpButton({
  label,
  detail,
  disabled,
  onClick,
  variant = "upgrade",
  children,
}: {
  label: string;
  detail?: string;
  disabled?: boolean;
  onClick: () => void;
  variant?: "upgrade" | "rush" | "complete";
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`${styles.button} ${styles[variant]}`}
      disabled={disabled}
      onClick={onClick}
      title={detail ? `${label} · ${detail}` : label}
    >
      {variant === "upgrade" ? (
        <span className={styles.icon} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="3">
            <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      ) : null}
      <span className={styles.buttonText}>
        <strong>{label}</strong>
        {detail ? <small>{detail}</small> : null}
      </span>
      {children}
    </button>
  );
}
