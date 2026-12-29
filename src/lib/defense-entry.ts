import { defenseBackgroundOf, type DefenseDifficulty, type DefenseLoadout } from "./defense";

export const DEFENSE_SESSION_KEY = "yk-defense-session";
export const DEFENSE_ENTRY_KEY = "yk-defense-entry";

export type DefenseEntryStash = {
  sessionId: string;
  loadout: DefenseLoadout;
};

export function readDefenseEntry(): DefenseEntryStash | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DEFENSE_ENTRY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DefenseEntryStash;
    if (!parsed?.sessionId || !parsed.loadout) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeDefenseEntry(entry: DefenseEntryStash) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(DEFENSE_SESSION_KEY, entry.sessionId);
  window.sessionStorage.setItem(DEFENSE_ENTRY_KEY, JSON.stringify(entry));
}

export function clearDefenseEntry() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(DEFENSE_SESSION_KEY);
  window.sessionStorage.removeItem(DEFENSE_ENTRY_KEY);
}

export function preloadDefenseMapImage(src: string) {
  if (typeof window === "undefined") return Promise.resolve();
  return new Promise<void>((resolve) => {
    const image = new Image();
    const done = () => resolve();
    image.onload = done;
    image.onerror = done;
    image.src = src;
    if (image.complete) {
      if (typeof image.decode === "function") {
        void image.decode().then(done).catch(done);
        return;
      }
      done();
    }
  });
}

export async function prepareDefenseEntry(
  difficulty: DefenseDifficulty,
  resumeSessionId?: string | null,
): Promise<DefenseEntryStash> {
  const res = await fetch("/api/defense/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ difficulty, sessionId: resumeSessionId || undefined }),
  });
  if (res.status === 401) {
    throw new Error("로그인이 필요합니다.");
  }
  const data = (await res.json()) as {
    sessionId?: string;
    loadout?: DefenseLoadout;
    error?: string;
  };
  if (!res.ok || !data.sessionId || !data.loadout) {
    throw new Error(data.error ?? "최후의 현장을 시작할 수 없습니다.");
  }
  const entry = { sessionId: data.sessionId, loadout: data.loadout };
  writeDefenseEntry(entry);
  const backgroundId = data.loadout.backgroundId;
  await preloadDefenseMapImage(defenseBackgroundOf(backgroundId).src);
  return entry;
}
