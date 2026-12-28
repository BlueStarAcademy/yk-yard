"use client";

import styles from "./PartUpgradeBadge.module.css";

export function PartUpgradeBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  const label = `업그레이드 가능한 부품 ${count}개`;
  return (
    <span
      className={styles.badge}
      role="img"
      aria-label={label}
      title={label}
      data-part-upgrade-count={count}
    >
      {count}
    </span>
  );
}

export function PartUpgradeDot({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return <span className={styles.dot} aria-hidden="true" data-part-upgrade-dot="" />;
}
