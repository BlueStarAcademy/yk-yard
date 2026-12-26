import { scoopLabel, scoopPoints } from "./scoop";

export const EXPO_BEST_KEY = "yk-expo-scoop-best";
export const EXPO_RANK_KEY = "yk-expo-scoop-rank";
export const EXPO_RANK_LIMIT = 10;

export type ExpoScoopEntry = {
  kg: number;
  points: number;
  clearedMs: number;
  label: string;
  at: number;
};

export type ExpoScoopBoard = {
  v: 2;
  entries: ExpoScoopEntry[];
  cumulative: number;
  plays: number;
};

function emptyBoard(): ExpoScoopBoard {
  return { v: 2, entries: [], cumulative: 0, plays: 0 };
}

function asNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseEntry(raw: unknown): ExpoScoopEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const kg = asNumber(row.kg) ?? asNumber(row.score);
  if (kg == null) return null;
  return {
    kg,
    points: asNumber(row.points) ?? scoopPoints(kg),
    clearedMs: asNumber(row.clearedMs) ?? 0,
    label: typeof row.label === "string" ? row.label : scoopLabel(kg),
    at: asNumber(row.at) ?? 0,
  };
}

function compareEntries(a: ExpoScoopEntry, b: ExpoScoopEntry) {
  if (b.points !== a.points) return b.points - a.points;
  if (a.clearedMs !== b.clearedMs) return a.clearedMs - b.clearedMs;
  return a.at - b.at;
}

function persistBest(entry: ExpoScoopEntry) {
  window.localStorage.setItem(
    EXPO_BEST_KEY,
    JSON.stringify({
      score: entry.kg,
      kg: entry.kg,
      points: entry.points,
      clearedMs: entry.clearedMs,
      label: entry.label,
      at: entry.at,
    }),
  );
}

function persistBoard(board: ExpoScoopBoard) {
  window.localStorage.setItem(EXPO_RANK_KEY, JSON.stringify(board));
}

export function readExpoRank(): ExpoScoopBoard {
  if (typeof window === "undefined") return emptyBoard();
  try {
    const raw = window.localStorage.getItem(EXPO_RANK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ExpoScoopBoard>;
      const entries = Array.isArray(parsed.entries)
        ? parsed.entries
            .map(parseEntry)
            .filter((row): row is ExpoScoopEntry => !!row)
            .sort(compareEntries)
            .slice(0, EXPO_RANK_LIMIT)
        : [];
      return {
        v: 2,
        entries,
        cumulative: asNumber(parsed.cumulative) ?? entries.reduce((sum, row) => sum + row.points, 0),
        plays: asNumber(parsed.plays) ?? entries.length,
      };
    }
    const legacy = window.localStorage.getItem(EXPO_BEST_KEY);
    if (legacy) {
      const entry = parseEntry(JSON.parse(legacy));
      if (entry) {
        const board: ExpoScoopBoard = { v: 2, entries: [entry], cumulative: entry.points, plays: 1 };
        persistBoard(board);
        persistBest(entry);
        return board;
      }
    }
  } catch {
    /* ignore broken storage */
  }
  return emptyBoard();
}

export function recordExpoRun(next: { kg: number; clearedMs: number; label?: string }): ExpoScoopBoard {
  const entry: ExpoScoopEntry = {
    kg: next.kg,
    points: scoopPoints(next.kg),
    clearedMs: next.clearedMs,
    label: next.label ?? scoopLabel(next.kg),
    at: Date.now(),
  };
  const prev = readExpoRank();
  const entries = [...prev.entries, entry].sort(compareEntries).slice(0, EXPO_RANK_LIMIT);
  const board: ExpoScoopBoard = {
    v: 2,
    entries,
    cumulative: prev.cumulative + entry.points,
    plays: prev.plays + 1,
  };
  persistBoard(board);
  if (entries[0]) persistBest(entries[0]);
  return board;
}
