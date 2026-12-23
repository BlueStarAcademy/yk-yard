"use client";

import type { CSSProperties, ReactNode } from "react";

export function PlanStage({
  bg,
  className,
  children,
  ...rest
}: {
  bg: string;
  className?: string;
  children: ReactNode;
} & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`yk-plan-stage${className ? ` ${className}` : ""}`}
      style={{ backgroundImage: `url(${bg})` }}
      {...rest}
    >
      {children}
    </div>
  );
}

export function PlanPause({
  paused,
  onToggle,
}: {
  paused: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <button
        type="button"
        className="yk-plan-hit is-pause"
        aria-label={paused ? "계속하기" : "일시정지"}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onToggle();
        }}
      >
        {paused ? "계속" : "정지"}
      </button>
      {paused ? (
        <div className="yk-plan-pause">
          <strong>일시정지</strong>
          <button type="button" className="yk-play-action" onClick={onToggle}>
            계속하기
          </button>
        </div>
      ) : null}
    </>
  );
}

export function PlanSprite({
  src,
  style,
  className,
}: {
  src: string;
  style?: CSSProperties;
  className?: string;
}) {
  return <img className={`yk-plan-sprite${className ? ` ${className}` : ""}`} src={src} alt="" draggable={false} style={style} />;
}
