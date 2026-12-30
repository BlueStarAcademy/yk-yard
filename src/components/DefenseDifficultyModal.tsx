"use client";

import { useEffect, useMemo, useState } from "react";
import { defenseMaxClearReward, defensePartDropHint, type DefenseDifficulty } from "@/src/lib/defense";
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
    lockLabel: string;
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

const DIFF_ART: Record<DefenseDifficulty, string> = {
  normal: "/images/play/defense-bg-normal-01.webp",
  hard: "/images/play/defense-bg-hard-01.webp",
  hell: "/images/play/defense-bg-hell-01.webp",
};

const DIFF_RANK: Record<DefenseDifficulty, string> = {
  normal: "I",
  hard: "II",
  hell: "III",
};

const DIFF_TRAIT: Record<DefenseDifficulty, string> = {
  normal: "기본 80웨이브",
  hard: "웨이브마다 1대 추가",
  hell: "웨이브마다 2대 추가",
};

export function DefenseDifficultyModal({
  onClose,
  onRanking,
  onEnter,
  initial,
}: {
  initial?: DefenseDifficulty;
  onClose: () => void;
  onRanking: () => void;
  onEnter: (difficulty: DefenseDifficulty) => void | Promise<void>;
}) {
  const [lobby, setLobby] = useState<DefenseLobby | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<DefenseDifficulty | null>(null);
  const [entering, setEntering] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetch("/api/defense");
      const data = (await res.json()) as DefenseLobby;
      if (cancelled) return;
      if (!res.ok) {
        setError(data.error ?? "최후의 현장 정보를 불러오지 못했습니다.");
        return;
      }
      setLobby(data);
      const first =
        data.difficulties.find((item) => item.unlocked && item.id === initial) ??
        data.difficulties.find((item) => item.unlocked);
      setSelected(first?.id ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, [initial]);

  const chosen = useMemo(
    () => lobby?.difficulties.find((item) => item.id === selected) ?? null,
    [lobby, selected],
  );
  const canEnter = Boolean(chosen?.unlocked && (lobby?.tickets ?? 0) > 0 && !entering);
  const ticketLabel = lobby
    ? lobby.ticketMax != null
      ? `보유 티켓 ${lobby.tickets}/${lobby.ticketMax}`
      : `보유 티켓 ${lobby.tickets}`
    : "보유 티켓";

  return (
    <div className="yk-sheet-backdrop yk-diff-backdrop" role="presentation" onClick={entering ? undefined : onClose}>
      <div
        data-modal="difficulty"
        className="yk-sheet yk-diff-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="YK건기 최후의 현장(TD) 난이도 선택"
        onClick={(event) => event.stopPropagation()}
      >
        <div data-modal-header className="yk-diff-banner">
          <div>
            <p className="yk-diff-kicker">YK건기</p>
            <h2>YK건기 최후의 현장(TD)</h2>
          </div>
          <div className="yk-diff-head-actions">
            {lobby ? (
              <p
                className={`yk-diff-tickets${lobby.tickets <= 0 ? " is-empty" : ""}`}
                aria-label={ticketLabel}
              >
                <GameIcon id="ticket" size={18} label="" />
                <strong>
                  {lobby.tickets}
                  {lobby.ticketMax != null ? `/${lobby.ticketMax}` : ""}
                </strong>
              </p>
            ) : null}
            <button type="button" className="yk-diff-close" aria-label="닫기" disabled={entering} onClick={onClose}>
              ×
            </button>
          </div>
        </div>
        <p className="yk-diff-lead">난이도를 고르고 출동하세요. 클리어 보상은 최대치입니다.</p>
        <div className="yk-modal-content yk-modal-difficulty-content" data-modal-scroll>
        {lobby ? (
          <div className="yk-diff-grid">
            {lobby.difficulties.map((item) => {
              const active = selected === item.id;
              const rewards = defenseMaxClearReward(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`yk-diff-card is-${item.id}${item.unlocked ? "" : " is-locked"}${active ? " is-selected" : ""}`}
                  aria-pressed={active}
                  aria-label={
                    item.unlocked
                      ? item.name
                      : `${item.name} 잠김, ${item.lockLabel || item.lockHint}`
                  }
                  onClick={() => setSelected(item.id)}
                >
                  <span className="yk-diff-art" aria-hidden>
                    <img src={DIFF_ART[item.id]} alt="" />
                    <span className="yk-diff-rank">{DIFF_RANK[item.id]}</span>
                    {!item.unlocked ? <span className="yk-diff-lock-mark">잠김</span> : null}
                  </span>
                  <span className="yk-diff-body">
                    <span className="yk-diff-card-top">
                      <span className="yk-diff-name">{item.name}</span>
                      {item.unlocked && item.cleared ? (
                        <span className="yk-diff-badge is-clear">클리어</span>
                      ) : active && item.unlocked ? (
                        <span className="yk-diff-badge is-pick">선택</span>
                      ) : null}
                    </span>
                    <span className="yk-diff-trait">{DIFF_TRAIT[item.id]}</span>
                    {!item.unlocked ? (
                      <span className="yk-diff-need">{item.lockLabel || item.lockHint}</span>
                    ) : null}
                    <span className="yk-diff-reward-row">
                      {REWARD_ROWS.map((row) => (
                        <span key={row.key} className="yk-diff-reward-chip" title={row.label}>
                          <IconCount
                            id={row.icon}
                            value={rewards[row.key]}
                            size={15}
                            label={`${row.label} ${rewards[row.key]}`}
                          />
                        </span>
                      ))}
                    </span>
                    <span className="yk-diff-part">{defensePartDropHint(item.id)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : !error ? (
          <p className="yk-diff-status">현장 정보를 불러오는 중입니다.</p>
        ) : null}
        {error ? <p className="yk-diff-status is-error">{error}</p> : null}
        {chosen && !chosen.unlocked ? (
          <p className="yk-diff-status">{chosen.lockLabel || chosen.lockHint}</p>
        ) : chosen && (lobby?.tickets ?? 0) <= 0 ? (
          <p className="yk-diff-status">출동 티켓이 없습니다.</p>
        ) : null}
        </div>
        <div className="yk-diff-actions">
          <button type="button" className="yk-diff-rank-btn" disabled={entering} onClick={onRanking}>
            랭킹
          </button>
          <button
            type="button"
            className="yk-diff-enter"
            disabled={!canEnter}
            onClick={() => {
              if (!chosen?.unlocked || entering) return;
              setEntering(true);
              setError("");
              void Promise.resolve(onEnter(chosen.id)).catch((err: unknown) => {
                setEntering(false);
                setError(err instanceof Error ? err.message : "최후의 현장을 시작할 수 없습니다.");
              });
            }}
          >
            {entering ? "준비 중" : "진입"}
            <GameIcon id="ticket" size={16} label="" />
            1
          </button>
        </div>
      </div>
    </div>
  );
}
