"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  PLAN_ART,
  PLAN_PUZZLE,
  PUZZLE_BOARD_PX,
  boxStyle,
  puzzleEdges,
  puzzleLabel,
  puzzlePieceBox,
  puzzleSprite,
} from "@/src/game/play/plan";
import { puzzleStageSpec } from "@/src/lib/job-stages";
import {
  boardForStage,
  hintMove,
  isTargetExited,
  slideLimit,
  slidePiece,
  type PuzzlePiece,
} from "@/src/game/play/puzzle";
import { PlanPause, PlanStage } from "./PlanChrome";
import { PlayBoard } from "./PlayBoard";
import { LuxHud } from "./PlayLux";
import { PlayStageChip } from "./PlayStageChip";
import { PLAY_RESULT_MS, PlayVerdict, usePlayBeat } from "./PlayVerdict";
import { usePlayClock } from "./usePlayClock";
import type { PlayDonePayload } from "@/src/game/play/result";

type DragState = {
  id: string;
  pointerId: number;
  x: number;
  y: number;
  cell: number;
  min: number;
  max: number;
};

export function PuzzleGame({
  brandId = "manitou",
  stage = 1,
  onDone,
}: {
  brandId?: string;
  stage?: number;
  onDone: (result: PlayDonePayload) => void;
}) {
  const spec = puzzleStageSpec(stage);
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef, pausedRef } = usePlayClock(paused);
  const [dispatch, setDispatch] = useState(0);
  const [pieces, setPieces] = useState<PuzzlePiece[]>(() => boardForStage(stage, brandId).pieces);
  const [hintId, setHintId] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [pushDelta, setPushDelta] = useState(0);
  const dispatchRef = useRef(0);
  const piecesRef = useRef(pieces);
  const drag = useRef<DragState | null>(null);
  const idleAt = useRef(0);
  const done = useRef(false);
  const board = useMemo(() => boardForStage(stage, brandId), [brandId, stage]);
  const boardRef = useRef(board);
  const boardEl = useRef<HTMLDivElement | null>(null);
  const advancing = useRef(false);
  const exitTimer = useRef<number | null>(null);
  const resultTimer = useRef<number | null>(null);
  const missRef = useRef(0);
  const hintKey = useRef("");
  const { beat, title, detail, flash } = usePlayBeat();

  useEffect(() => {
    piecesRef.current = pieces;
    boardRef.current = board;
  }, [board, pieces]);

  const finish = useCallback((count: number) => {
    if (done.current) return;
    done.current = true;
    const won = count >= 1;
    flash(won ? "win" : "lose", won ? "성공!" : "실패!", won ? `${stage}스테이지 클리어` : "출구까지 못 갔습니다");
    resultTimer.current = window.setTimeout(() => {
      onDone({
        loads: count,
        score: count,
        clearedMs: elapsedRef.current,
        label: won ? `${stage}스테이지 클리어` : "출구까지 못 갔습니다",
        successes: count,
        misses: missRef.current,
      });
    }, PLAY_RESULT_MS);
  }, [elapsedRef, flash, onDone, stage]);

  const advanceBoard = useCallback(() => {
    if (advancing.current || done.current) return;
    advancing.current = true;
    setExiting(true);
    flash("ok", "출동", "텔레핸들러가 출구로 나갔습니다");
    exitTimer.current = window.setTimeout(() => {
      const next = dispatchRef.current + 1;
      dispatchRef.current = next;
      setDispatch(next);
      setExiting(false);
      setDragId(null);
      setPushDelta(0);
      finish(next);
    }, 560);
  }, [finish, flash]);

  useEffect(() => {
    if (paused || done.current) return;
    if (elapsed >= spec.limitMs) finish(dispatchRef.current);
    if (elapsed - idleAt.current > 5000) {
      const key = `${dispatch}:${pieces.map((piece) => `${piece.id}:${piece.x}:${piece.y}`).join("|")}`;
      if (hintKey.current === key) return;
      hintKey.current = key;
      const hint = hintMove(board, pieces);
      const nextHint = hint?.id ?? null;
      setHintId((current) => (current === nextHint ? current : nextHint));
    }
  }, [board, dispatch, elapsed, finish, paused, pieces, spec.limitMs]);

  useEffect(() => {
    if (advancing.current || exiting || done.current || paused) return;
    if (isTargetExited(board, pieces)) advanceBoard();
  }, [advanceBoard, board, exiting, paused, pieces]);

  useEffect(() => {
    return () => {
      if (exitTimer.current != null) window.clearTimeout(exitTimer.current);
      if (resultTimer.current != null) window.clearTimeout(resultTimer.current);
    };
  }, []);

  function apply(id: string, delta: number) {
    if (pausedRef.current || advancing.current || done.current) return false;
    const next = slidePiece(boardRef.current, piecesRef.current, id, delta);
    if (next === piecesRef.current) {
      missRef.current += 1;
      flash("bad", "실패", "그쪽으로는 움직일 수 없습니다");
      return false;
    }
    piecesRef.current = next;
    setPieces(next);
    setHintId(null);
    setPushDelta(0);
    idleAt.current = elapsedRef.current;
    hintKey.current = "";
    return true;
  }

  function cellSize(piece: PuzzlePiece) {
    const box = boardEl.current?.getBoundingClientRect();
    const size = boardRef.current.size;
    if (!box || size <= 0) return 48;
    return piece.dir === "h" ? box.width / size : box.height / size;
  }

  function beginDrag(piece: PuzzlePiece, event: React.PointerEvent<HTMLButtonElement>) {
    if (pausedRef.current || advancing.current || done.current || exiting) return;
    event.preventDefault();
    event.stopPropagation();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* capture is optional */
    }
    const current = piecesRef.current;
    const currentBoard = boardRef.current;
    const live = current.find((item) => item.id === piece.id) ?? piece;
    drag.current = {
      id: live.id,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      cell: Math.max(18, cellSize(live)),
      min: -slideLimit(currentBoard, current, live.id, -1),
      max: slideLimit(currentBoard, current, live.id, 1),
    };
    setDragId(live.id);
    setPushDelta(0);
  }

  function moveDrag(piece: PuzzlePiece, event: React.PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || start.id !== piece.id || start.pointerId !== event.pointerId) return;
    const live = piecesRef.current.find((item) => item.id === piece.id) ?? piece;
    const raw = live.dir === "h" ? event.clientX - start.x : event.clientY - start.y;
    const cells = Math.max(start.min, Math.min(start.max, raw / start.cell));
    setPushDelta(cells);
  }

  function endDrag(piece: PuzzlePiece, event: React.PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    drag.current = null;
    setDragId(null);
    if (!start || start.id !== piece.id) {
      setPushDelta(0);
      return;
    }
    const live = piecesRef.current.find((item) => item.id === piece.id) ?? piece;
    const raw = live.dir === "h" ? event.clientX - start.x : event.clientY - start.y;
    const delta = Math.max(start.min, Math.min(start.max, Math.round(raw / start.cell)));
    setPushDelta(0);
    if (delta !== 0) apply(live.id, delta);
  }

  const edges = puzzleEdges(board.size);
  const exitBox = {
    x: PUZZLE_BOARD_PX.right + 14,
    y: edges.ys[board.exitRow] ?? PUZZLE_BOARD_PX.top,
    w: 54,
    h: (edges.ys[board.exitRow + 1] ?? PUZZLE_BOARD_PX.bottom) - (edges.ys[board.exitRow] ?? PUZZLE_BOARD_PX.top),
  };

  return (
    <PlanStage bg={PLAN_ART.puzzlePlay} className="yk-plan-puzzle yk-lux">
      <LuxHud
        items={[
          { label: "남은 시간", value: `${Math.ceil(Math.max(0, spec.limitMs - elapsed) / 1000)}초` },
          { label: "목적지", value: "출구", gold: true },
        ]}
      />
      <PlayStageChip stage={stage} />
      <PlayBoard mode="puzzle" />
      <div
        ref={boardEl}
        className="yk-plan-puzzle-board"
        style={{
          left: `${(PUZZLE_BOARD_PX.left / PLAN_PUZZLE.w) * 100}%`,
          top: `${(PUZZLE_BOARD_PX.top / PLAN_PUZZLE.h) * 100}%`,
          width: `${((PUZZLE_BOARD_PX.right - PUZZLE_BOARD_PX.left) / PLAN_PUZZLE.w) * 100}%`,
          height: `${((PUZZLE_BOARD_PX.bottom - PUZZLE_BOARD_PX.top) / PLAN_PUZZLE.h) * 100}%`,
          ["--yk-puzzle-n" as string]: String(board.size),
        }}
      />
      <i
        className="yk-plan-puzzle-exit"
        style={{
          left: `${(exitBox.x / PLAN_PUZZLE.w) * 100}%`,
          top: `${(exitBox.y / PLAN_PUZZLE.h) * 100}%`,
          width: `${(exitBox.w / PLAN_PUZZLE.w) * 100}%`,
          height: `${(exitBox.h / PLAN_PUZZLE.h) * 100}%`,
        }}
      >
        출구
      </i>
      <PlayVerdict beat={beat} title={title} detail={detail} />
      {pieces.map((piece) => {
        const box = puzzlePieceBox(piece, board.size);
        const sprite = puzzleSprite(piece);
        const dragging = dragId === piece.id;
        const shift = dragging
          ? piece.dir === "h"
            ? `translateX(${(pushDelta / piece.len) * 100}%)`
            : `translateY(${(pushDelta / piece.len) * 100}%)`
          : piece.service && exiting
            ? "translateX(42%)"
            : undefined;
        return (
          <button
            key={piece.id}
            type="button"
            aria-label={puzzleLabel(piece)}
            className={`yk-plan-puzzle-piece is-${piece.dir} is-len-${piece.len}${hintId === piece.id ? " is-hint" : ""}${piece.service ? " is-target" : ""}${piece.service && exiting ? " is-exit" : ""}${dragging ? " is-push" : ""}${piece.service && (beat === "ok" || beat === "win") ? " is-ok" : ""}${piece.service && (beat === "bad" || beat === "lose") ? " is-bad" : ""}`}
            style={{ ...boxStyle(box, PLAN_PUZZLE), transform: shift }}
            onPointerDown={(event) => beginDrag(piece, event)}
            onPointerMove={(event) => moveDrag(piece, event)}
            onPointerUp={(event) => endDrag(piece, event)}
            onPointerCancel={(event) => endDrag(piece, event)}
          >
            <span className="yk-plan-puzzle-art">
              <img className="yk-plan-sprite" src={sprite.src} alt="" draggable={false} />
            </span>
          </button>
        );
      })}
      <button
        type="button"
        className="yk-lux-cta yk-lux-hint"
        aria-label="힌트"
        onClick={() => {
          if (pausedRef.current || advancing.current || done.current) return;
          const hint = hintMove(board, pieces);
          if (!hint) return;
          setHintId(hint.id);
          apply(hint.id, hint.delta);
        }}
      >
        힌트 보기
      </button>
      <PlanPause paused={paused} onToggle={() => setPaused((value) => !value)} />
    </PlanStage>
  );
}
