"use client";

export function PlayStageChip({
  stage,
  hint,
  status,
  failed = false,
  tone = "play",
}: {
  stage: number;
  hint?: string;
  status?: string;
  failed?: boolean;
  tone?: "play" | "result";
}) {
  const label = [`${stage}스테이지`, hint, status].filter(Boolean).join(" · ");
  return (
    <div
      className={`yk-play-stage-chip${tone === "result" ? " is-result" : ""}${hint ? " has-hint" : ""}${failed ? " is-fail" : ""}`}
      aria-label={label}
    >
      <small>스테이지</small>
      <b>{stage}</b>
      {hint ? <span>{hint}</span> : null}
      {status ? <em>{status}</em> : null}
    </div>
  );
}
