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
  slideLimit,
  slidePiece,
  vanCanExit,
  type PuzzlePiece,
} from "@/src/game/play/puzzle";
import { PlanPause, PlanStage } from "./PlanChrome";
import { PlayCastStage } from "./PlayCastStage";
import { LuxHud } from "./PlayLux";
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
  onDone,
}: {
  brandId?: string;
  onDone: (result: PlayDonePayload) => void;
}) {
  const [paused, setPaused] = useState(false);
  const { elapsed, elapsedRef, pausedRef } = usePlayClock(paused);
  const [dispatch, setDispatch] = useState(0);
  const [pieces, setPieces] = useState<PuzzlePiece[]>(() => boardForDispatch(0).pieces);
  const [hintId, setHintId] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pushDelta, setPushDelta] = useState(0);
  const dispatchRef = useRef(0);
  const piecesRef = useRef(pieces);
  const drag = useRef<DragState | null>(null);
  const idleAt = useRef(0);
  const done = useRef(false);
  const board = useMemo(() => boardForDispatch(dispatch), [dispatch]);
  const boardRef = useRef(board);
  const advancing = useRef(false);
  const exitTimer = useRef<number | null>(null);
  const resultTimer = useRef<number | null>(null);
  const missRef = useRef(0);
  const { beat, title, detail, flash } = usePlayBeat();
  piecesRef.current = pieces;
  boardRef.current = board;

  function finish(count: number) {
    if (done.current) return;
    done.current = true;
    const won = count >= 4;
    flash(won ? "win" : "lose", won ? "성공!" : "실패!", `출동 ${count}대`);
    resultTimer.current = window.setTimeout(() => {
      onDone({
        loads: count,
        score: count,
        clearedMs: elapsedRef.current,
        label: `출동 ${count}대`,
        successes: count,
        misses: missRef.current,
      });
    }, PLAY_RESULT_MS);
  }

  useEffect(() => {
    if (paused || done.current) return;
    if (elapsed >= PUZZLE_LIMIT_MS) finish(dispatchRef.current);
    if (elapsed - idleAt.current > 5000) {
      const hint = hintMove(board, pieces);
      const nextHint = hint?.id ?? null;
      setHintId((current) => (current === nextHint ? current : nextHint));
    }
  }, [board, elapsed, paused, pieces]);

  useEffect(() => {
    if (advancing.current || exiting || !vanCanExit(board, pieces) || done.current || paused) return;
    advancing.current = true;
    setExiting(true);
    flash("ok", "성공", "서비스 차량 출동");
    exitTimer.current = window.setTimeout(() => {
      const next = dispatch + 1;
      dispatchRef.current = next;
      setDispatch(next);
      setExiting(false);
      setActiveId(null);
      setPushDelta(0);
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
      if (resultTimer.current != null) window.clearTimeout(resultTimer.current);
    };
  }, []);

  function apply(id: string, delta: number) {
    if (pausedRef.current || advancing.current || done.current) return;
    const next = slidePiece(boardRef.current, piecesRef.current, id, delta);
    if (next === piecesRef.current) {
      missRef.current += 1;
      flash("bad", "실패", "더 밀 수 없습니다");
      return;
    }
    piecesRef.current = next;
    setPieces(next);
    setHintId(null);
    setActiveId(id);
    setPushDelta(delta);
    idleAt.current = elapsedRef.current;
    window.setTimeout(() => {
      setActiveId((current) => (current === id ? null : current));
      setPushDelta(0);
    }, 280);
  }

  function cellSize(piece: PuzzlePiece, target: HTMLElement) {
    const box = puzzlePieceBox(piece, boardRef.current.size);
    const stage = target.closest(".yk-plan-stage") ?? target.parentElement;
    const stageBox = stage?.getBoundingClientRect();
    if (!stageBox) return 48;
    return piece.dir === "h"
      ? (box.w / PLAN_PUZZLE.w) * stageBox.width / piece.len
      : (box.h / PLAN_PUZZLE.h) * stageBox.height / piece.len;
  }

  function beginDrag(piece: PuzzlePiece, event: React.PointerEvent<HTMLButtonElement>) {
    if (pausedRef.current || advancing.current || done.current || piece.service) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* capture is optional */
    }
    const current = piecesRef.current;
    const currentBoard = boardRef.current;
    drag.current = {
      id: piece.id,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      cell: Math.max(18, cellSize(piece, event.currentTarget)),
      min: -slideLimit(currentBoard, current, piece.id, -1),
      max: slideLimit(currentBoard, current, piece.id, 1),
    };
    setActiveId(piece.id);
    setPushDelta(0);
  }

  function moveDrag(piece: PuzzlePiece, event: React.PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || start.id !== piece.id || start.pointerId !== event.pointerId) return;
    const raw = piece.dir === "h" ? event.clientX - start.x : event.clientY - start.y;
    const cells = Math.max(start.min, Math.min(start.max, raw / start.cell));
    setPushDelta(cells);
  }

  function endDrag(piece: PuzzlePiece, event: React.PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    drag.current = null;
    if (!start || start.id !== piece.id || piece.service) {
      setActiveId(null);
      setPushDelta(0);
      return;
    }
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const raw = piece.dir === "h" ? dx : dy;
    let delta = Math.round(raw / start.cell);
    if (delta === 0 && Math.abs(raw) >= 12) delta = raw > 0 ? 1 : -1;
    if (delta === 0 && Math.abs(dx) < 12 && Math.abs(dy) < 12) {
      const rect = event.currentTarget.getBoundingClientRect();
      const along = piece.dir === "h" ? event.clientX - (rect.left + rect.width / 2) : event.clientY - (rect.top + rect.height / 2);
      delta = along >= 0 ? 1 : -1;
    }
    delta = Math.max(start.min, Math.min(start.max, delta));
    setPushDelta(0);
    if (delta !== 0) apply(piece.id, delta);
    else {
      missRef.current += 1;
      flash("bad", "실패", "밀리지 않았습니다");
      setActiveId(null);
    }
  }

  const edges = puzzleEdges(board.size);
  const pushing = pieces.find((piece) => piece.id === activeId) ?? null;
  const pusherBox = pushing ? puzzlePieceBox(pushing, board.size) : null;
  const pusherShift = pushing && pusherBox
    ? pushing.dir === "h"
      ? { x: pushDelta * (pusherBox.w / pushing.len), y: 0 }
      : { x: 0, y: pushDelta * (pusherBox.h / pushing.len) }
    : { x: 0, y: 0 };

  return (
    <PlanStage bg={PLAN_ART.puzzlePlay} className="yk-plan-puzzle yk-lux">
      <LuxHud
        items={[
          { label: "남은 시간", value: `${Math.ceil(Math.max(0, PUZZLE_LIMIT_MS - elapsed) / 1000)}초` },
          { label: "출동", value: `${dispatch}대`, gold: true },
          { label: "목적지", value: board.name },
        ]}
      />
      {edges.xs.map((x, index) => (
            <i
              key={`vx-${index}`}
              className="yk-plan-puzzle-line is-v"
              style={{
                left: `${(x / PLAN_PUZZLE.w) * 100}%`,
                top: `${(edges.ys[0] / PLAN_PUZZLE.h) * 100}%`,
                height: `${((edges.ys[edges.ys.length - 1] - edges.ys[0]) / PLAN_PUZZLE.h) * 100}%`,
              }}
            />
          ))}
      {edges.ys.map((y, index) => (
            <i
              key={`hy-${index}`}
              className="yk-plan-puzzle-line is-h"
              style={{
                top: `${(y / PLAN_PUZZLE.h) * 100}%`,
                left: `${(edges.xs[0] / PLAN_PUZZLE.w) * 100}%`,
                width: `${((edges.xs[edges.xs.length - 1] - edges.xs[0]) / PLAN_PUZZLE.w) * 100}%`,
              }}
            />
          ))}
      <PlayVerdict beat={beat} title={title} detail={detail} />
      {pusherBox && pushing ? (
        <div
          className={`yk-puzzle-pusher${pushing.dir === "v" ? " is-v" : " is-h"}${beat === "ok" || beat === "win" ? " is-ok" : ""}${beat === "bad" || beat === "lose" ? " is-bad" : ""}`}
          style={{
            left: `${((pusherBox.x + pusherShift.x) / PLAN_PUZZLE.w) * 100}%`,
            top: `${((pusherBox.y + pusherShift.y) / PLAN_PUZZLE.h) * 100}%`,
            width: `${(pusherBox.w / PLAN_PUZZLE.w) * 100}%`,
            height: `${(pusherBox.h / PLAN_PUZZLE.h) * 100}%`,
          }}
        >
          <PlayCastStage brandId={brandId} working driving className="yk-puzzle-cast" />
        </div>
      ) : (
        <div className={`yk-puzzle-pusher is-idle${beat === "ok" || beat === "win" ? " is-ok" : ""}${beat === "bad" || beat === "lose" ? " is-bad" : ""}`}>
          <PlayCastStage brandId={brandId} working={false} driving className="yk-puzzle-cast" />
        </div>
      )}
      {pieces.map((piece) => {
        const box = puzzlePieceBox(piece, board.size);
        const sprite = puzzleSprite(piece);
        const rotate = !piece.service && sprite.native !== piece.dir;
        const dragging = activeId === piece.id;
        const shift = dragging
          ? piece.dir === "h"
            ? `translateX(${(pushDelta / piece.len) * 100}%)`
            : `translateY(${(pushDelta / piece.len) * 100}%)`
          : undefined;
        return (
          <button
            key={piece.id}
            type="button"
            className={`yk-plan-puzzle-piece is-${piece.dir}${hintId === piece.id ? " is-hint" : ""}${piece.service ? " is-van" : ""}${piece.service && exiting ? " is-exit" : ""}${dragging ? " is-push" : ""}${piece.service && (beat === "ok" || beat === "win") ? " is-ok" : ""}${piece.service && (beat === "bad" || beat === "lose") ? " is-bad" : ""}`}
            style={{ ...boxStyle(box, PLAN_PUZZLE), transform: shift }}
            onPointerDown={(event) => beginDrag(piece, event)}
            onPointerMove={(event) => moveDrag(piece, event)}
            onPointerUp={(event) => endDrag(piece, event)}
            onPointerCancel={(event) => endDrag(piece, event)}
          >
            {piece.service || piece.brandId === "van" ? (
              <img
                className={`yk-plan-sprite${rotate ? " is-rot" : ""}`}
                src={sprite.src}
                alt=""
                draggable={false}
              />
            ) : (
              <PlayCastStage
                brandId={piece.brandId}
                working={dragging}
                driving={dragging || piece.dir === "h"}
                className="yk-puzzle-cast"
              />
            )}
          </button>
        );
      })}
      <button
        type="button"
        className="yk-lux-cta yk-lux-hint"
        aria-label="힌트"
        onClick={() => {
          if (pausedRef.current) return;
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
