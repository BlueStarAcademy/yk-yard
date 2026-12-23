"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DEFENSE_DIFFICULTY_META,
  DEFENSE_WAVES,
  type DefenseDifficulty,
} from "@/src/lib/defense";
import { GameIcon, IconCount } from "@/src/components/GameIcon";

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

const DIFF_ART: Record<DefenseDifficulty, { piles: number; tint: string }> = {
  normal: { piles: 2, tint: "is-normal" },
  hard: { piles: 4, tint: "is-hard" },
  hell: { piles: 6, tint: "is-hell" },
};

const GAME_RULES = [
  `빈 칸을 눌러 중장비를 소환하세요. 같은 레벨의 같은 장비끼리 끌어 합치면 더 강한 장비가 됩니다.`,
  `일거리는 길을 따라 사무소로 옵니다. 막지 못하면 사무소 체력이 줄고, 체력이 0이 되면 실패합니다.`,
  `시작하기를 누르면 출동 티켓 1장을 쓰고, 10초 동안 배치한 뒤 첫 웨이브가 시작됩니다.`,
  `1웨이브를 막기 전에 나가면 티켓을 돌려줍니다. ${DEFENSE_WAVES}웨이브를 모두 막으면 다음 난이도가 열립니다.`,
] as const;

function Meter({ label, value, max, text }: { label: string; value: number; max: number; text: string }) {
  return (
    <span className="yk-diff-meter">
      <span className="yk-diff-meter-label">{label}</span>
      <span className="yk-diff-meter-track" aria-hidden="true">
        <span style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
      </span>
      <span className="yk-diff-meter-value">{text}</span>
    </span>
  );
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
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300" />
        <p className="text-xs font-black text-[var(--yk-red)]">YK건기 긴급 현장</p>
        <h2 className="text-2xl font-black">난이도 선택</h2>
        <p className="mt-1 text-sm font-bold">
          {DEFENSE_WAVES}웨이브 동안 사무소를 지키는 게임입니다.
          {lobby ? (
            <>
              {" "}
              <IconCount id="ticket" value={lobby.tickets} size={18} label={`티켓 ${lobby.tickets}`} />
            </>
          ) : null}
        </p>
        <ol className="yk-diff-rules">
          {GAME_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
        {!lobby && !error ? <p className="mt-3 text-sm font-bold">난이도를 불러오는 중...</p> : null}
        {lobby ? (
          <div className="yk-diff-grid mt-3">
            {lobby.difficulties.map((item) => {
              const meta = DEFENSE_DIFFICULTY_META[item.id];
              const art = DIFF_ART[item.id];
              const active = selected === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`yk-diff-card${item.unlocked ? "" : " is-locked"}${active ? " is-selected" : ""}`}
                  disabled={!item.unlocked}
                  aria-pressed={active}
                  onClick={() => setSelected(item.id)}
                >
                  <span className={`yk-diff-art ${art.tint}`} aria-hidden="true">
                    <img className="yk-diff-art-office" src="/images/play/office.png?v=v4" alt="" />
                    <img className="yk-diff-art-machine" src="/images/cast/yanmar.png" alt="" />
                    <span className="yk-diff-art-piles">
                      {Array.from({ length: art.piles }, (_, index) => (
                        <GameIcon key={index} id="dirt" size={16} />
                      ))}
                    </span>
                  </span>
                  <span className="yk-diff-copy">
                    <span className="yk-diff-name">
                      {item.name}
                      {item.cleared ? " · 클리어" : ""}
                    </span>
                    <span className="yk-diff-summary">{item.summary}</span>
                    <Meter label="체력" value={meta.hp} max={2.15} text={`${meta.hp}배`} />
                    <Meter label="속도" value={meta.speed} max={1.2} text={`${meta.speed}배`} />
                    <Meter label="피해" value={meta.hit} max={1.45} text={`${meta.hit}배`} />
                    <Meter
                      label="추가"
                      value={meta.extraCount}
                      max={2}
                      text={meta.extraCount ? `+${meta.extraCount}대` : "기본"}
                    />
                    <span className="yk-diff-meta">
                      {item.unlocked ? `${item.rewardHint} · 보상 ${meta.reward}배` : item.lockHint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
        {lobby && lobby.tickets <= 0 ? (
          <p className="mt-2 text-sm font-bold">출동 티켓이 부족합니다</p>
        ) : null}
        {error ? <p className="mt-2 text-sm font-bold text-red-700">{error}</p> : null}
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
