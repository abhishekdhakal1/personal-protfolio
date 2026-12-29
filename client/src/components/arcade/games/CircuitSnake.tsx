import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { PALETTE } from "../palette";
import type { GameProps } from "../types";
import { BoardOverlay, GameButton, GameFrame, Stat } from "../ui";
import { directionFromKey, isOnButton, shouldIgnoreKey, useSwipe } from "./controls";
import type { Direction } from "./controls";

const GRID = 17;
const START_STEP_MS = 130;
const MIN_STEP_MS = 75;
const SPEEDUP_MS = 2;
const MAX_FRAME_MS = 100;
const MAX_QUEUED_TURNS = 2;
/** Stops the last frantic key press of a run from skipping the result. */
const RESTART_GUARD_MS = 500;

interface Cell {
  x: number;
  y: number;
}

interface Part extends Cell {
  kind: "resistor" | "chip";
}

interface World {
  /** Head first. */
  snake: Cell[];
  previousTail: Cell;
  heading: Direction;
  turns: Direction[];
  part: Part | null;
  /** Part collected on the latest step, still drawn while the head reaches it. */
  eaten: Part | null;
  score: number;
  elapsed: number;
  /** How far the drawing has moved from the previous step to the current one. */
  progress: number;
}

type Phase = "idle" | "running" | "paused" | "over" | "won";

const DELTA: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const sameCell = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

const lerp = (from: Cell, to: Cell, t: number): Cell => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
});

const stepDuration = (score: number) =>
  Math.max(MIN_STEP_MS, START_STEP_MS - score * SPEEDUP_MS);

/** Returns null when the board is full. */
function placePart(snake: Cell[], kind: Part["kind"]): Part | null {
  const taken = new Set(snake.map((cell) => cell.y * GRID + cell.x));
  const free: number[] = [];
  for (let index = 0; index < GRID * GRID; index++) {
    if (!taken.has(index)) free.push(index);
  }
  if (free.length === 0) return null;
  const index = free[Math.floor(Math.random() * free.length)];
  return { x: index % GRID, y: Math.floor(index / GRID), kind };
}

function createWorld(heading: "left" | "right" = "right"): World {
  const centre = Math.floor(GRID / 2);
  const back = heading === "right" ? -1 : 1;
  const snake = [0, 1, 2, 3].map((i) => ({ x: centre + back * i, y: centre }));
  return {
    snake,
    previousTail: snake[snake.length - 1],
    heading,
    turns: [],
    part: placePart(snake, "resistor"),
    eaten: null,
    score: 0,
    // A full step is already due, so the first frame moves without a jump back.
    elapsed: START_STEP_MS,
    progress: 1,
  };
}

function queueTurn(world: World, direction: Direction) {
  if (world.turns.length >= MAX_QUEUED_TURNS) return;
  const facing = world.turns[world.turns.length - 1] ?? world.heading;
  if (direction === facing || direction === OPPOSITE[facing]) return;
  world.turns.push(direction);
}

function advance(world: World): "moved" | "ate" | "over" | "won" {
  world.heading = world.turns.shift() ?? world.heading;
  const { snake, part } = world;
  const delta = DELTA[world.heading];
  const next = { x: snake[0].x + delta.x, y: snake[0].y + delta.y };
  const eaten = part && sameCell(next, part) ? part : null;

  // The tail leaves its cell during this step unless the trace is growing.
  const body = eaten ? snake : snake.slice(0, -1);
  const outside = next.x < 0 || next.y < 0 || next.x >= GRID || next.y >= GRID;
  if (outside || body.some((cell) => sameCell(cell, next))) return "over";

  world.previousTail = snake[snake.length - 1];
  world.snake = [next, ...body];
  world.eaten = eaten;
  if (!eaten) return "moved";

  world.score += 1;
  world.part = placePart(world.snake, eaten.kind === "resistor" ? "chip" : "resistor");
  return world.part ? "ate" : "won";
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawPart(ctx: CanvasRenderingContext2D, part: Part, scale: number) {
  if (scale <= 0) return;
  ctx.save();
  ctx.translate(part.x, part.y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = PALETTE.charcoal;
  ctx.lineWidth = 0.08;

  if (part.kind === "resistor") {
    line(ctx, -0.48, 0, 0.48, 0);
    ctx.strokeStyle = PALETTE.clay;
    ctx.lineWidth = 0.4;
    line(ctx, -0.14, 0, 0.14, 0);
    const bands = [PALETTE.terracottaDeep, PALETTE.charcoal, PALETTE.cream];
    bands.forEach((colour, i) => {
      ctx.fillStyle = colour;
      ctx.fillRect(-0.2 + i * 0.16, -0.2, 0.08, 0.4);
    });
  } else {
    for (const y of [-0.2, 0, 0.2]) line(ctx, -0.45, y, 0.45, y);
    ctx.fillStyle = PALETTE.charcoal;
    ctx.fillRect(-0.28, -0.32, 0.56, 0.64);
    ctx.strokeRect(-0.28, -0.32, 0.56, 0.64);
    ctx.fillStyle = PALETTE.cream;
    disc(ctx, -0.16, -0.2, 0.06);
  }
  ctx.restore();
}

/** Draws in cell units, with whole numbers at cell centres. */
function drawWorld(ctx: CanvasRenderingContext2D, world: World) {
  const { snake, previousTail, part, eaten, progress } = world;
  const cellPx = ctx.canvas.width / GRID;
  ctx.setTransform(cellPx, 0, 0, cellPx, cellPx / 2, cellPx / 2);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(-0.5, -0.5, GRID, GRID);

  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      ctx.moveTo(x + 0.07, y);
      ctx.arc(x, y, 0.07, 0, Math.PI * 2);
    }
  }
  ctx.fill();

  if (eaten) drawPart(ctx, eaten, 1 - progress);
  if (part) drawPart(ctx, part, eaten ? progress : 1);

  const head = lerp(snake[1], snake[0], progress);
  const tail = lerp(previousTail, snake[snake.length - 1], progress);

  ctx.strokeStyle = PALETTE.terracotta;
  ctx.lineWidth = 0.46;
  ctx.beginPath();
  ctx.moveTo(head.x, head.y);
  for (let i = 1; i < snake.length; i++) ctx.lineTo(snake[i].x, snake[i].y);
  ctx.lineTo(tail.x, tail.y);
  ctx.stroke();

  const facing = DELTA[world.heading];
  ctx.fillStyle = PALETTE.terracottaDeep;
  disc(ctx, head.x, head.y, 0.42);
  ctx.fillStyle = PALETTE.cream;
  disc(ctx, head.x + facing.x * 0.1, head.y + facing.y * 0.1, 0.16);
}

export default function CircuitSnake({ best, onScore }: GameProps) {
  const reduced = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [initialWorld] = useState(() => createWorld());
  const worldRef = useRef(initialWorld);
  const phaseRef = useRef<Phase>("idle");
  const endedAtRef = useRef(-Infinity);
  const boardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const changePhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const paint = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawWorld(ctx, worldRef.current);
  }, []);

  const start = useCallback(
    (direction?: Direction) => {
      const world = createWorld(direction === "left" ? "left" : "right");
      if (direction) queueTurn(world, direction);
      worldRef.current = world;
      setScore(0);
      changePhase("running");
      boardRef.current?.focus({ preventScroll: true });
    },
    [changePhase],
  );

  const pause = useCallback(() => {
    if (phaseRef.current === "running") changePhase("paused");
  }, [changePhase]);

  const resume = useCallback(() => {
    if (phaseRef.current !== "paused") return;
    changePhase("running");
    boardRef.current?.focus({ preventScroll: true });
  }, [changePhase]);

  const canRestart = useCallback(
    () => performance.now() - endedAtRef.current > RESTART_GUARD_MS,
    [],
  );

  const steer = useCallback(
    (direction: Direction) => {
      if (phaseRef.current === "running" || phaseRef.current === "paused") {
        queueTurn(worldRef.current, direction);
        resume();
      } else if (canRestart()) {
        start(direction);
      }
    },
    [canRestart, resume, start],
  );

  useEffect(() => {
    const board = boardRef.current;
    const canvas = canvasRef.current;
    if (!board || !canvas) return;
    const observer = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const size = Math.max(1, Math.round(board.clientWidth * ratio));
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size;
        canvas.height = size;
      }
      paint();
    });
    observer.observe(board);
    return () => observer.disconnect();
  }, [paint]);

  useEffect(() => {
    if (phase !== "running") return;
    let raf = 0;
    let last: number | null = null;

    const frame = (now: number) => {
      if (phaseRef.current !== "running") return;
      const world = worldRef.current;
      if (last !== null) world.elapsed += Math.min(now - last, MAX_FRAME_MS);
      last = now;

      let duration = stepDuration(world.score);
      while (world.elapsed >= duration) {
        world.elapsed -= duration;
        const outcome = advance(world);
        if (outcome === "ate" || outcome === "won") setScore(world.score);
        if (outcome === "over" || outcome === "won") {
          world.progress = 1;
          paint();
          endedAtRef.current = performance.now();
          changePhase(outcome);
          if (world.score > 0) onScore(world.score);
          return;
        }
        duration = stepDuration(world.score);
      }

      world.progress = reduced ? 1 : world.elapsed / duration;
      paint();
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, reduced, paint, changePhase, onScore]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreKey(event)) return;
      const current = phaseRef.current;

      const direction = directionFromKey(event);
      if (direction) {
        event.preventDefault();
        if (!event.repeat || current === "running") steer(direction);
        return;
      }

      const isPauseKey = event.key.toLowerCase() === "p";
      const isSpace = event.key === " ";
      const isEnter = event.key === "Enter";
      if (!isPauseKey && !isSpace && !isEnter) return;
      if (!isPauseKey && isOnButton(event.target)) return;

      if (current === "running") {
        if (isEnter) return;
        event.preventDefault();
        if (!event.repeat) pause();
      } else if (current === "paused") {
        event.preventDefault();
        if (!event.repeat) resume();
      } else if (!isPauseKey) {
        event.preventDefault();
        if (!event.repeat && canRestart()) start();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) pause();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [canRestart, pause, resume, start, steer]);

  const swipe = useSwipe(steer, true);
  const active = phase === "running" || phase === "paused";
  const ended = phase === "over" || phase === "won";

  let announcement = "";
  if (phase === "paused") announcement = "Paused.";
  if (phase === "over") announcement = `Game over. Score ${score}.`;
  if (phase === "won") announcement = `Board complete. Score ${score}.`;

  return (
    <GameFrame
      stats={
        <>
          <Stat label="Score" value={score} />
          <Stat label="Best" value={best ?? "--"} />
        </>
      }
      actions={
        <GameButton
          variant="quiet"
          className="min-w-[88px] disabled:pointer-events-none disabled:opacity-50"
          disabled={!active}
          onClick={phase === "paused" ? resume : pause}
        >
          {phase === "paused" ? "Resume" : "Pause"}
        </GameButton>
      }
      hint="Arrows, WASD or swipe to turn. Space or P to pause."
    >
      <div
        ref={boardRef}
        tabIndex={-1}
        className="relative mx-auto aspect-square w-full max-w-[min(100%,400px,52dvh)] touch-none select-none overflow-hidden rounded-2xl bg-surface outline-none"
        {...swipe}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Circuit board, 17 by 17 cells. Steer the trace to collect parts and avoid the walls and yourself."
          className="absolute inset-0 h-full w-full"
        />

        {phase === "idle" && (
          <BoardOverlay>
            <p className="font-display text-2xl font-semibold text-foreground">
              Route the trace
            </p>
            <p className="max-w-[26ch] text-sm text-muted-foreground">
              Collect parts to grow. Hitting a wall or yourself shorts the board.
            </p>
            <GameButton onClick={() => start()}>Start</GameButton>
          </BoardOverlay>
        )}
        {phase === "paused" && (
          <BoardOverlay>
            <p className="font-display text-2xl font-semibold text-foreground">Paused</p>
            <GameButton autoFocus onClick={resume}>
              Resume
            </GameButton>
          </BoardOverlay>
        )}
        {ended && (
          <BoardOverlay>
            <p className="font-display text-2xl font-semibold text-foreground">
              {phase === "won" ? "Board complete" : "Short circuit"}
            </p>
            <p className="text-sm text-muted-foreground">
              {score} {score === 1 ? "part" : "parts"} collected
            </p>
            <GameButton autoFocus onClick={() => start()}>
              Play again
            </GameButton>
          </BoardOverlay>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </GameFrame>
  );
}
