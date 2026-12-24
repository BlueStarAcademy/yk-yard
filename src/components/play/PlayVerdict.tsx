"use client";

import { useEffect, useRef, useState } from "react";

export type PlayBeat = "ok" | "bad" | "win" | "lose" | null;

export const PLAY_RESULT_MS = 1400;

export function PlayVerdict({
  beat,
  title,
  detail,
}: {
  beat: PlayBeat;
  title: string;
  detail?: string;
}) {
  if (!beat) return null;
  return (
    <div className={`yk-play-verdict is-${beat}`} role="status" aria-live="assertive">
      <strong>{title}</strong>
      {detail ? <span>{detail}</span> : null}
    </div>
  );
}

export function usePlayBeat() {
  const [beat, setBeat] = useState<PlayBeat>(null);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current != null) window.clearTimeout(timer.current);
    };
  }, []);

  function flash(next: Exclude<PlayBeat, null>, nextTitle: string, nextDetail = "", hold = 1600) {
    setBeat(next);
    setTitle(nextTitle);
    setDetail(nextDetail);
    if (timer.current != null) window.clearTimeout(timer.current);
    if (next === "ok" || next === "bad") {
      timer.current = window.setTimeout(() => setBeat(null), hold);
    }
  }

  return { beat, title, detail, flash };
}
