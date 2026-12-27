"use client";

import { MATERIAL_IDS, MATERIAL_META, type Cost } from "@/src/lib/materials";
import { GameIcon } from "../GameIcon";

const EMPTY_COST: Cost = { dirt: 0, gravel: 0, steel: 0 };

export function JobLootChips({
  rewards,
  bonus,
}: {
  rewards?: Cost;
  bonus?: Cost;
}) {
  const got = rewards ?? EMPTY_COST;
  const extra = bonus ?? EMPTY_COST;
  const loot = MATERIAL_IDS.filter((id) => got[id] > 0);
  return (
    <div className="yk-job-result-loot" aria-label="획득 재료">
      {loot.length ? (
        loot.map((id) => (
          <span key={id} className="yk-job-loot">
            <GameIcon id={id} size={36} label={MATERIAL_META[id].name} />
            <strong>{got[id].toLocaleString("ko-KR")}</strong>
            {extra[id] > 0 ? <em>+({extra[id].toLocaleString("ko-KR")})</em> : null}
          </span>
        ))
      ) : (
        <span className="yk-job-loot is-empty">획득 재료 없음</span>
      )}
    </div>
  );
}
