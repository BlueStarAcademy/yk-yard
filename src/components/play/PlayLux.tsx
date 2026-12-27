"use client";

import type { ReactNode } from "react";

export function LuxHud({
  items,
}: {
  items: Array<{ label: string; value: string; gold?: boolean }>;
}) {
  return (
    <header className={`yk-lux-hud${items.length === 2 ? " is-pair" : ""}${items.length === 4 ? " is-quad" : ""}`}>
      {items.map((item) => (
        <div key={item.label} className={`yk-lux-chip${item.gold ? " is-gold" : ""}`}>
          <small>{item.label}</small>
          <strong>{item.value}</strong>
        </div>
      ))}
    </header>
  );
}

export function LuxDock({ children }: { children: ReactNode }) {
  return <div className="yk-lux-dock">{children}</div>;
}
