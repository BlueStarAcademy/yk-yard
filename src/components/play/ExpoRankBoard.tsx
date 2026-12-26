"use client";

import { ProfileAvatar } from "@/src/components/ProfileAvatar";

export type ExpoRankRow = {
  loginId: string;
  kg: number;
  points: number;
  clearedMs: number;
  cumulative: number;
};

const TROPHY_SRC: Record<number, string> = {
  1: "/images/ui/rank-trophy-gold.webp",
  2: "/images/ui/rank-trophy-silver.webp",
  3: "/images/ui/rank-trophy-bronze.webp",
};

function RankMark({ rank }: { rank: number }) {
  const trophy = TROPHY_SRC[rank];
  if (trophy) {
    return (
      <span className={`yk-rank-trophy is-${rank}`} aria-label={`${rank}위`}>
        <img src={trophy} alt="" width={42} height={42} />
      </span>
    );
  }
  return <span className="yk-rank-place">{rank}</span>;
}

export function ExpoRankBoard({
  entries,
  me,
  onClose,
}: {
  entries: ExpoRankRow[];
  me?: { loginId: string; cumulative: number; best: number } | null;
  onClose: () => void;
}) {
  const myRank = me ? entries.findIndex((entry) => entry.loginId === me.loginId) + 1 : 0;

  return (
    <div className="yk-rank-backdrop" role="presentation" onClick={onClose}>
      <div
        className="yk-rank-modal"
        role="dialog"
        aria-modal="true"
        aria-label="신의 한 삽 랭킹"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="yk-rank-modal-head">
          <div>
            <p className="yk-rank-kicker">YK PLAY</p>
            <h2>신의 한 삽 랭킹</h2>
          </div>
          <button className="yk-rank-close" type="button" aria-label="닫기" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="yk-rank-modal-body">
          <div className="yk-rank-board is-compact">
            {me ? (
              <section className="yk-rank-me">
                <ProfileAvatar nickname={me.loginId} size={34} />
                <div>
                  <p>{myRank > 0 ? `내 순위 ${myRank}위` : "내 기록"}</p>
                  <strong>{me.loginId}</strong>
                </div>
                <span>
                  <em>최고</em>
                  <b>{me.best.toLocaleString("ko-KR")}</b>
                </span>
              </section>
            ) : null}
            <section className="yk-rank-board-list">
              {!entries.length ? <p className="yk-rank-empty">아직 등록된 기록이 없습니다.</p> : null}
              <ol className="yk-rank-list">
                {entries.map((entry, index) => {
                  const rank = index + 1;
                  return (
                    <li
                      key={`${entry.loginId}-${entry.points}-${index}`}
                      className={`yk-rank-row${me?.loginId === entry.loginId ? " is-me" : ""}${rank <= 3 ? ` is-top is-${rank}` : ""}`}
                    >
                      <RankMark rank={rank} />
                      <ProfileAvatar nickname={entry.loginId} size={38} />
                      <span className="yk-rank-copy">
                        <strong>{entry.loginId}</strong>
                        <span className="yk-rank-meta">
                          <em>{entry.kg}kg</em>
                          <em>{entry.clearedMs ? `${(entry.clearedMs / 1000).toFixed(1)}초` : "기록"}</em>
                        </span>
                      </span>
                      <span className="yk-rank-score">
                        <em>최고</em>
                        <b>{entry.points.toLocaleString("ko-KR")}</b>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
