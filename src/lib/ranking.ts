import {
  DEFENSE_WAVES,
  difficultyMeta,
  isDefenseDifficulty,
  type DefenseDifficulty,
} from "./defense";

export type DefenseScoreInput = {
  success: boolean;
  wavesCleared: number;
  cleared: number;
  officeHp: number;
  difficulty: string;
};

export function defenseScore(input: DefenseScoreInput) {
  const difficulty: DefenseDifficulty = isDefenseDifficulty(input.difficulty)
    ? input.difficulty
    : "normal";
  const mul = difficultyMeta(difficulty).reward;
  const waves = Math.max(0, Math.min(DEFENSE_WAVES, Math.floor(input.wavesCleared)));
  const cleared = Math.max(0, Math.floor(input.cleared));
  const officeHp = Math.max(0, Math.floor(input.officeHp));
  return (
    Math.round(waves * 100 * mul) +
    cleared * 3 +
    officeHp * 4 +
    (input.success ? Math.round(2000 * mul) : 0)
  );
}

export type RankedPlayer = {
  userId: string;
  nickname: string;
  profileImage?: string | null;
  totalScore: number;
  bestScore: number;
  bestWaves: number;
  bestDifficulty: DefenseDifficulty;
  runs: number;
};

export function rankPlayers(players: RankedPlayer[]) {
  return [...players].sort((a, b) => {
    if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    if (b.bestWaves !== a.bestWaves) return b.bestWaves - a.bestWaves;
    return a.nickname.localeCompare(b.nickname, "ko");
  });
}
