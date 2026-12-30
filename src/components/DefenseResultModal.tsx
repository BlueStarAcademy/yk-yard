"use client";

import Link from "next/link";
import { DEFENSE_WAVES, difficultyMeta, type DefenseDifficulty } from "@/src/lib/defense";
import {
  GEAR_BOXES,
  GEAR_GRADE_META,
  gearDisplayName,
  gearGradeRank,
  gearImage,
  parseGearRewardToken,
} from "@/src/lib/gear";
import { GameIcon } from "./GameIcon";
import { RewardGrid, mergeRewards, resourceRewards, type RewardItem } from "./RewardModal";
import styles from "./DefenseResultModal.module.css";

export type DefenseResult = {
  success: boolean;
  officeHp: number;
  officeMax?: number;
  wavesCleared: number;
  difficulty?: DefenseDifficulty;
  unlockedNext?: DefenseDifficulty | null;
  score?: number;
  gearDrops?: string[];
  rewards?: { dirt?: number; gravel?: number; steel?: number; gold?: number; diamonds?: number };
  refundedTicket?: boolean;
  state?: { energy?: { tickets?: number } };
  error?: string;
};

function lootOf(result: DefenseResult): RewardItem[] {
  const gains = result.rewards ?? {};
  const items = resourceRewards({
    dirt: gains.dirt,
    gravel: gains.gravel,
    steel: gains.steel,
    gold: gains.gold,
    diamond: gains.diamonds,
    ticket: result.refundedTicket ? 1 : 0,
  });
  const drops = (result.gearDrops ?? []).flatMap((token) => {
    if (token.startsWith("box:")) {
      const box = GEAR_BOXES.standard;
      items.push({ key: "box", name: box.name, image: box.image, amount: Number(token.slice(4)) || 0 });
      return [];
    }
    const parsed = parseGearRewardToken(token);
    return parsed ? [parsed] : [];
  });
  drops.sort((a, b) => gearGradeRank(b.grade) - gearGradeRank(a.grade));
  for (const { gearId, grade } of drops) {
    items.push({
      key: `${gearId}:${grade}`,
      name: gearDisplayName(gearId, grade),
      image: gearImage(gearId, grade),
      color: GEAR_GRADE_META[grade].color,
      amount: 1,
    });
  }
  return mergeRewards([], items);
}

export function DefenseResultModal({
  result,
  difficulty,
  tips,
  retrying,
  retryError,
  onRetry,
  onChangeDifficulty,
}: {
  result: DefenseResult;
  difficulty: DefenseDifficulty;
  tips: string[];
  retrying: boolean;
  retryError: string;
  onRetry: () => void;
  onChangeDifficulty: () => void;
}) {
  const loot = lootOf(result);
  const tickets = result.state?.energy?.tickets;
  const noTicket = tickets != null && tickets <= 0;
  const message = retryError || result.error || (noTicket ? "출동 티켓이 부족합니다." : "");
  return (
    <div className="yk-defense-modal">
      <div
        data-modal="defense-result"
        role="dialog"
        aria-modal="true"
        aria-label="최후의 현장 결과"
        className={styles.dialog}
      >
        <div data-modal-header className={styles.head}>
          <span className={styles.kicker}>{difficultyMeta(difficulty).name}</span>
          <h2 className={result.success ? styles.win : styles.lose}>
            {result.success ? "최후의 현장 성공" : "최후의 현장 종료"}
          </h2>
          <Link href="/ranking" className={styles.rank}>
            랭킹
          </Link>
        </div>

        <dl className={styles.stats}>
          <div>
            <dt>웨이브</dt>
            <dd>
              {result.wavesCleared ?? 0}/{DEFENSE_WAVES}
            </dd>
          </div>
          <div>
            <dt>사무소</dt>
            <dd>
              {result.officeHp ?? 0}
              {result.officeMax ? `/${result.officeMax}` : ""}
            </dd>
          </div>
          <div>
            <dt>점수</dt>
            <dd>{(result.score ?? 0).toLocaleString("ko-KR")}</dd>
          </div>
        </dl>

        {result.unlockedNext ? (
          <p className={styles.unlock}>{difficultyMeta(result.unlockedNext).name} 난이도 해금</p>
        ) : null}

        <div data-modal-scroll className={styles.loot}>
          {loot.length ? (
            <RewardGrid items={loot} showNames={false} />
          ) : (
            <p className={styles.empty}>획득 보상 없음</p>
          )}
        </div>

        {!result.success && tips.length ? (
          <ul className={styles.tips} aria-label="팁">
            {tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        ) : null}

        {message ? (
          <p className={styles.error} role="alert">
            {message}
          </p>
        ) : null}

        <div className={styles.actions}>
          <button type="button" className={styles.primary} disabled={retrying || noTicket} onClick={onRetry}>
            {retrying ? "준비 중" : "재도전"}
            <span className={styles.cost} aria-label="출동 티켓 1장">
              <GameIcon id="ticket" size={16} />1
            </span>
          </button>
          <button type="button" className={styles.sub} disabled={retrying} onClick={onChangeDifficulty}>
            난이도 변경
          </button>
          <Link href="/yard" replace className={styles.sub}>
            기지로 나가기
          </Link>
        </div>
      </div>
    </div>
  );
}
