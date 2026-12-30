"use client";

import { CONSTRUCTION_SLOTS } from "@/src/lib/construction";
import styles from "./WorkSlotPanel.module.css";

export type WorkSlotItem = {
  key: string;
  title: string;
  until: string;
  durationMs: number;
  /** 시간이 다 되면 플레이어가 완료를 눌러야 하는 작업. */
  awaitsConfirm?: boolean;
  onOpen: () => void;
};

function Slot({ work, now, timeLabel }: { work: WorkSlotItem; now: number; timeLabel: (ms: number) => string }) {
  const remain = Math.max(0, Date.parse(work.until) - now);
  const done = Boolean(work.awaitsConfirm) && remain <= 0;
  const progress = work.durationMs > 0 ? Math.min(1, Math.max(0, 1 - remain / work.durationMs)) : 0;
  const time = done ? "완료 대기" : timeLabel(remain);
  return (
    <button
      type="button"
      className={`${styles.slot}${done ? ` ${styles.done}` : ""}`}
      data-work-slot={done ? "done" : "busy"}
      aria-label={`${work.title} ${time}`}
      title={work.title}
      onClick={work.onOpen}
    >
      <span className={styles.line}>
        <strong>{work.title}</strong>
        <span>{time}</span>
      </span>
      <span className={styles.bar} aria-hidden="true">
        <i style={{ width: `${Math.round(progress * 100)}%` }} />
      </span>
    </button>
  );
}

export function WorkSlotPanel({
  buildings,
  machines,
  now,
  timeLabel,
}: {
  buildings: WorkSlotItem[];
  machines: WorkSlotItem[];
  now: number;
  timeLabel: (ms: number) => string;
}) {
  const count = Math.max(CONSTRUCTION_SLOTS, buildings.length);
  return (
    <div className={`yk-work-panel ${styles.panel}${buildings.length || machines.length ? " is-busy" : ""}`}>
      <span className={`yk-work-chip-kicker ${styles.head}`}>
        작업 중
        <b>
          {buildings.length}/{CONSTRUCTION_SLOTS}
        </b>
      </span>
      {Array.from({ length: count }, (_, index) => {
        const work = buildings[index];
        return work ? (
          <Slot key={work.key} work={work} now={now} timeLabel={timeLabel} />
        ) : (
          <div key={`empty-${index}`} className={`${styles.slot} ${styles.empty}`} data-work-slot="empty">
            <span>빈 칸</span>
          </div>
        );
      })}
      {machines.length ? (
        <div className={styles.machines}>
          {machines.map((work) => (
            <Slot key={work.key} work={work} now={now} timeLabel={timeLabel} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
