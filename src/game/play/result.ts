export type PlayDonePayload = {
  loads: number;
  score: number;
  clearedMs: number;
  label: string;
  successes?: number;
  misses?: number;
};
