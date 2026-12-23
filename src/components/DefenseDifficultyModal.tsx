"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DEFENSE_DIFFICULTY_META,
  DEFENSE_WAVES,
  type DefenseDifficulty,
} from "@/src/lib/defense";
import { IconCount } from "@/src/components/GameIcon";

type DefenseLobby = {
  tickets: number;
  difficulties: Array<{
    id: DefenseDifficulty;
    name: string;
    summary: string;
    rewardMul: number;
    rewardHint: string;
    unlocked: boolean;
    cleared: boolean;
    lockHint: string;
  }>;
  error?: string;
};

function unlockCondition(id: DefenseDifficulty) {
  const after = DEFENSE_DIFFICULTY_META[id].unlockAfter;
  if (!after) return "처음부터 해금";
  return `${DEFENSE_DIFFICULTY_META[after].name} ${DEFENSE_WAVES}웨이브 클리어 시 해금`;
}

export function DefenseDifficultyModal({
  onClose,
  onRanking,
  onEnter,
}: {
  onClose: () => void;
  onRanking: () => void;
  onEnter: (difficulty: DefenseDifficulty) => void;
}) {
  const [lobby, setLobby] = useState<DefenseLobby | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<DefenseDifficulty | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetch("/api/defense");
      const data = (await res.json()) as DefenseLobby;
      if (cancelled) return;
      if (!res.ok) {
        setError(data.error ?? "긴급 현장 정보를 불러오지 못했습니다.");
        return;
      }
      setLobby(data);
      const first = data.difficulties.find((item) => item.unlocked);
      setSelected(first?.id ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const chosen = useMemo(
    () => lobby?.difficulties.find((item) => item.id === selected) ?? null,
    [lobby, selected],
  );
  const canEnter = Boolean(chosen?.unlocked && (lobby?.tickets ?? 0) > 0);

  return (
    <div className="yk-sheet-backdrop yk-diff-backdrop" role="presentation" onClick={onClose}>
      <div
        className="yk-sheet yk-diff-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="긴급 현장 난이도 선택"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="yk-diff-head">
          <div>
            <p className="yk-diff-kicker">YK건기 긴급 현장</p>
            <h2>난이도 선택</h2>
          </div>
          <button type="button" className="yk-diff-close" onClick={onClose}>
            닫기
          </button>
        </div>
        {lobby ? (
          <p className="yk-diff-tickets">
            <IconCount id="ticket" value={lobby.tickets} size={18} label={`티켓 ${lobby.tickets}`} />
          </p>
        ) : null}
        {!lobby && !error ? <p className="yk-diff-status">난이도를 불러오는 중...</p> : null}
        {lobby ? (
          <div className="yk-diff-grid">
            {lobby.difficulties.map((item) => {
              const active = selected === item.id;
              const condition = item.unlocked
                ? item.cleared
                  ? `${unlockCondition(item.id)} · 클리어`
                  : unlockCondition(item.id)
                : item.lockHint || unlockCondition(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`yk-diff-card is-${item.id}${item.unlocked ? "" : " is-locked"}${active ? " is-selected" : ""}`}
                  disabled={!item.unlocked}
                  aria-pressed={active}
                  onClick={() => setSelected(item.id)}
                >
                  <span className="yk-diff-name">{item.name}</span>
                  <span className={`yk-diff-lock${item.unlocked ? " is-open" : ""}`}>
                    {item.unlocked ? "해금" : "잠금"}
                  </span>
                  <span className="yk-diff-condition">{condition}</span>
                </button>
              );
            })}
          </div>
        ) : null}
        {lobby && lobby.tickets <= 0 ? <p className="yk-diff-status">출동 티켓이 부족합니다</p> : null}
        {error ? <p className="yk-diff-status is-error">{error}</p> : null}
        <div className="yk-diff-actions">
          <button type="button" className="yk-btn" onClick={onRanking}>
            랭킹 보기
          </button>
          <button
            type="button"
            className="yk-btn yk-btn-red"
            disabled={!canEnter}
            onClick={() => {
              if (chosen?.unlocked) onEnter(chosen.id);
            }}
          >
            긴급 현장 진입
          </button>
        </div>
      </div>
    </div>
  );
}
