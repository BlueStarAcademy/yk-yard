"use client";

import type { ExpoScoopBoard } from "@/src/game/play/expoRank";

export function ExpoRankBoard({ board }: { board: ExpoScoopBoard }) {
  const best = board.entries[0];
  return (
    <>
      <p>랭킹</p>
      <h2>{best ? `${best.points.toLocaleString("ko-KR")}점` : "첫 기록"}</h2>
      <div className="yk-expo-rank-sum">
        <span>
          <em>최고</em>
          <b>{best ? `${best.points.toLocaleString("ko-KR")}점` : "—"}</b>
        </span>
        <span>
          <em>누적</em>
          <b>{board.cumulative.toLocaleString("ko-KR")}점</b>
        </span>
      </div>
      <p className="yk-expo-rank-note">
        {board.plays > 0
          ? `${board.plays}판 · 순위는 한 판 최고점 기준`
          : "아직 등록된 기록이 없습니다."}
      </p>
      {board.entries.length ? (
        <ol className="yk-expo-rank-list">
          {board.entries.map((entry, index) => (
            <li key={`${entry.at}-${entry.kg}-${entry.points}-${index}`}>
              <b>{index + 1}위</b>
              <span>
                {entry.points.toLocaleString("ko-KR")}점
                <small>{entry.label}</small>
              </span>
              <em>{entry.kg}kg</em>
            </li>
          ))}
        </ol>
      ) : null}
    </>
  );
}
