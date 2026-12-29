"use client";

import { MATERIAL_IDS, MATERIAL_META, type Cost } from "@/src/lib/materials";
import { GameIcon } from "../GameIcon";

const EMPTY_COST: Cost = { dirt: 0, gravel: 0, steel: 0 };

export function JobLootChips({
  rewards,
  bonus,
  gold = 0,
  diamonds = 0,
}: {
  rewards?: Cost;
  bonus?: Cost;
  gold?: number;
  diamonds?: number;
}) {
  const got = rewards ?? EMPTY_COST;
  const extra = bonus ?? EMPTY_COST;
  const loot = MATERIAL_IDS.filter((id) => got[id] > 0);
  const premium = gold > 0 || diamonds > 0;
  return (
    <div className="yk-job-result-loot" aria-label="획득 재료">
      {loot.map((id) => (
        <span key={id} className="yk-job-loot">
          <GameIcon id={id} size={36} label={MATERIAL_META[id].name} />
          <strong>{got[id].toLocaleString("ko-KR")}</strong>
          {extra[id] > 0 ? <em>+({extra[id].toLocaleString("ko-KR")})</em> : null}
        </span>
      ))}
      {gold > 0 ? (
        <span className="yk-job-loot">
          <GameIcon id="gold" size={36} label="골드" />
          <strong>{gold.toLocaleString("ko-KR")}</strong>
        </span>
      ) : null}
      {diamonds > 0 ? (
        <span className="yk-job-loot">
          <GameIcon id="diamond" size={36} label="다이아" />
          <strong>{diamonds.toLocaleString("ko-KR")}</strong>
        </span>
      ) : null}
      {!loot.length && !premium ? <span className="yk-job-loot is-empty">획득 재료 없음</span> : null}
    </div>
  );
}
