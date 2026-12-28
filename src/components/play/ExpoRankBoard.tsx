"use client";

import { ProfileAvatar } from "@/src/components/ProfileAvatar";

export type ExpoRankRow = {
  loginId: string;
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
  me?: { loginId: string; cumulative: number; rank?: number | null } | null;
  onClose: () => void;
}) {
  const listed = me ? entries.findIndex((entry) => entry.loginId === me.loginId) + 1 : 0;
  const myRank = me?.rank && me.rank > 0 ? me.rank : listed;

  return (
    <div className="yk-rank-backdrop" role="presentation" onClick={onClose}>
      <div
        data-modal="ranking"
        className="yk-rank-modal"
        role="dialog"
        aria-modal="true"
        aria-label="퍼펙트 로드 랭킹"
        onClick={(event) => event.stopPropagation()}
      >
        <div data-modal-header className="yk-rank-modal-head">
          <h2>퍼펙트 로드 랭킹</h2>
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
                  <em>누적</em>
                  <b>{me.cumulative.toLocaleString("ko-KR")}</b>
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
                      key={entry.loginId}
                      className={`yk-rank-row${me?.loginId === entry.loginId ? " is-me" : ""}${rank <= 3 ? ` is-top is-${rank}` : ""}`}
                    >
                      <RankMark rank={rank} />
                      <ProfileAvatar nickname={entry.loginId} size={38} />
                      <span className="yk-rank-copy">
                        <strong>{entry.loginId}</strong>
                      </span>
                      <span className="yk-rank-score">
                        <em>누적</em>
                        <b>{entry.cumulative.toLocaleString("ko-KR")}</b>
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
