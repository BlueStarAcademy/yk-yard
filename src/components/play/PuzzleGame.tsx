"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  PLAN_ART,
  PLAN_PUZZLE,
  boxStyle,
  puzzleEdges,
  puzzlePieceBox,
  puzzleSprite,
} from "@/src/game/play/plan";
import {
  PUZZLE_LIMIT_MS,
  PUZZLE_MAX_DISPATCH,
  boardForDispatch,
  hintMove,
  slidePiece,
  vanCanExit,
  type PuzzlePiece,
} from "@/src/game/play/puzzle";
import { PlanPause, PlanStage } from "./PlanChrome";
import { PlayCastStage } from "./PlayCastStage";
import { usePlayClock } from "./usePlayClock";

export function PuzzleGame({
  onDone,
}: {
  onDone: (result: { loads: number; score: number; clearedMs: number; label: string }) => void;
}) {
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef, pausedRef } = usePlayClock(paused);
  const [dispatch, setDispatch] = useState(0);
  const [pieces, setPieces] = useState<PuzzlePiece[]>(() => boardForDispatch(0).pieces);
  const [hintId, setHintId] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);
  const dispatchRef = useRef(0);
  const drag = useRef<{ id: string; x: number; y: number } | null>(null);
  const idleAt = useRef(0);
  const done = useRef(false);
  const board = useMemo(() => boardForDispatch(dispatch), [dispatch]);
  const advancing = useRef(false);
  const exitTimer = useRef<number | null>(null);

  function finish(count: number) {
    if (done.current) return;
    done.current = true;
    onDone({
      loads: count,
      score: count,
      clearedMs: elapsedRef.current,
      label: `출동 ${count}대`,
    });
  }

  useEffect(() => {
    if (paused || done.current) return;
    if (elapsed >= PUZZLE_LIMIT_MS) finish(dispatchRef.current);
    if (elapsed - idleAt.current > 5000) {
      const hint = hintMove(board, pieces);
      setHintId(hint?.id ?? null);
    }
  }, [board, elapsed, paused, pieces]);

  useEffect(() => {
    if (advancing.current || exiting || !vanCanExit(board, pieces) || done.current || paused) return;
    advancing.current = true;
    setExiting(true);
    exitTimer.current = window.setTimeout(() => {
      const next = dispatch + 1;
      dispatchRef.current = next;
      setDispatch(next);
      setExiting(false);
      if (next >= PUZZLE_MAX_DISPATCH) {
        finish(next);
        return;
      }
      setPieces(boardForDispatch(next).pieces.map((piece) => ({ ...piece })));
      setHintId(null);
      idleAt.current = elapsedRef.current;
      advancing.current = false;
    }, 560);
  }, [board, dispatch, exiting, paused, pieces]);

  useEffect(() => {
    return () => {
      if (exitTimer.current != null) window.clearTimeout(exitTimer.current);
    };
  }, []);

  function apply(id: string, delta: number) {
    if (pausedRef.current || advancing.current || done.current) return;
    const next = slidePiece(board, pieces, id, delta);
    if (next === pieces) return;
    setPieces(next);
    setHintId(null);
    idleAt.current = elapsedRef.current;
  }

  const edges = puzzleEdges(board.size);
  const showFineGrid = board.size !== 4;

  return (
    <PlanStage bg={PLAN_ART.puzzlePlay} className="yk-plan-puzzle">
      <span className="yk-plan-cover is-puzzle-time">{Math.ceil(Math.max(0, PUZZLE_LIMIT_MS - elapsed) / 1000)}초</span>
      <span className="yk-plan-cover is-puzzle-count">출동 {dispatch}대</span>
      <span className="yk-plan-cover is-puzzle-place">{board.name}</span>
      {showFineGrid
        ? edges.xs.map((x, index) => (
            <i
              key={`vx-${index}`}
              className="yk-plan-puzzle-line is-v"
              style={{
                left: `${(x / PLAN_PUZZLE.w) * 100}%`,
                top: `${(edges.ys[0] / PLAN_PUZZLE.h) * 100}%`,
                height: `${((edges.ys[edges.ys.length - 1] - edges.ys[0]) / PLAN_PUZZLE.h) * 100}%`,
              }}
            />
          ))
        : null}
      {showFineGrid
        ? edges.ys.map((y, index) => (
            <i
              key={`hy-${index}`}
              className="yk-plan-puzzle-line is-h"
              style={{
                top: `${(y / PLAN_PUZZLE.h) * 100}%`,
                left: `${(edges.xs[0] / PLAN_PUZZLE.w) * 100}%`,
                width: `${((edges.xs[edges.xs.length - 1] - edges.xs[0]) / PLAN_PUZZLE.w) * 100}%`,
              }}
            />
          ))
        : null}
      {pieces.map((piece) => {
        const box = puzzlePieceBox(piece, board.size);
        const sprite = puzzleSprite(piece);
        const rotate = !piece.service && sprite.native !== piece.dir;
        return (
          <button
            key={piece.id}
            type="button"
            className={`yk-plan-puzzle-piece is-${piece.dir}${hintId === piece.id ? " is-hint" : ""}${piece.service ? " is-van" : ""}${piece.service && exiting ? " is-exit" : ""}`}
            style={boxStyle(box, PLAN_PUZZLE)}
            onPointerDown={(event) => {
              if (pausedRef.current) return;
              drag.current = { id: piece.id, x: event.clientX, y: event.clientY };
            }}
            onPointerUp={(event) => {
              const start = drag.current;
              drag.current = null;
              if (!start || start.id !== piece.id || piece.service) return;
              const dx = event.clientX - start.x;
              const dy = event.clientY - start.y;
              const cell = piece.dir === "h" ? dx : dy;
              if (Math.abs(cell) < 18) return;
              const span = (event.currentTarget.parentElement?.clientWidth ?? 280) * 0.76;
              const delta = Math.round(cell / (span / board.size));
              apply(piece.id, delta === 0 ? (cell > 0 ? 1 : -1) : delta);
            }}
          >
            {piece.service || piece.brandId === "van" ? (
              <img
                className={`yk-plan-sprite${rotate ? " is-rot" : ""}`}
                src={sprite.src}
                alt=""
                draggable={false}
              />
            ) : (
              <PlayCastStage brandId={piece.brandId} working driving={piece.dir === "h"} className="yk-puzzle-cast" />
            )}
          </button>
        );
      })}
      <button
        type="button"
        className="yk-plan-hit is-puzzle-hint"
        aria-label="힌트"
        onClick={() => {
          if (pausedRef.current) return;
          const hint = hintMove(board, pieces);
          if (!hint) return;
          setHintId(hint.id);
          apply(hint.id, hint.delta);
        }}
      >
        힌트
      </button>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}
