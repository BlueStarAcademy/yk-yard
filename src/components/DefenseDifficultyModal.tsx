"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DEFENSE_DIFFICULTY_META,
  DEFENSE_WAVES,
  defenseMaxClearReward,
  type DefenseDifficulty,
} from "@/src/lib/defense";
import { GameIcon, IconCount } from "@/src/components/GameIcon";

type DefenseLobby = {
  tickets: number;
  ticketMax?: number;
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

const REWARD_ROWS = [
  { key: "dirt", icon: "dirt", label: "흙" },
  { key: "gravel", icon: "gravel", label: "골재" },
  { key: "steel", icon: "steel", label: "철근" },
  { key: "gold", icon: "gold", label: "골드" },
  { key: "diamonds", icon: "diamond", label: "다이아" },
] as const;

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
  const ticketLabel = lobby
    ? lobby.ticketMax != null
      ? `보유 티켓 ${lobby.tickets}/${lobby.ticketMax}`
      : `보유 티켓 ${lobby.tickets}`
    : "보유 티켓";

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
          <div className="yk-diff-head-actions">
            {lobby ? (
              <p className="yk-diff-tickets" aria-label={ticketLabel}>
                <GameIcon id="ticket" size={18} label="" />
                <span>보유</span>
                <strong>
                  {lobby.tickets}
                  {lobby.ticketMax != null ? `/${lobby.ticketMax}` : ""}
                </strong>
              </p>
            ) : null}
            <button type="button" className="yk-diff-close" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>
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
              const rewards = defenseMaxClearReward(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`yk-diff-card is-${item.id}${item.unlocked ? "" : " is-locked"}${active ? " is-selected" : ""}`}
                  disabled={!item.unlocked}
                  aria-pressed={active}
                  onClick={() => setSelected(item.id)}
                >
                  <span className="yk-diff-card-top">
                    <span className="yk-diff-name">{item.name}</span>
                    <span className={`yk-diff-lock${item.unlocked ? " is-open" : ""}`}>
                      {item.unlocked ? "해금" : "잠금"}
                    </span>
                  </span>
                  <span className="yk-diff-reward">
                    <span className="yk-diff-reward-kicker">{DEFENSE_WAVES}웨이브 최대</span>
                    <span className="yk-diff-reward-row">
                      {REWARD_ROWS.map((row) => (
                        <span key={row.key} className="yk-diff-reward-chip" title={row.label}>
                          <IconCount
                            id={row.icon}
                            value={rewards[row.key]}
                            size={16}
                            label={`${row.label} ${rewards[row.key]}`}
                          />
                        </span>
                      ))}
                    </span>
                  </span>
                  <span className="yk-diff-condition">{condition}</span>
                </button>
              );
            })}
          </div>
        ) : null}
        {lobby && lobby.tickets <= 0 ? <p className="yk-diff-status">출동 티켓이 부족합니다</p> : null}
        {lobby && lobby.tickets > 0 ? (
          <p className="yk-diff-status">긴급 현장에 입장하면 출동 티켓 1장을 사용합니다</p>
        ) : null}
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
