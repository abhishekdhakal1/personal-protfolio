import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { useReducedMotion } from "framer-motion";
import { PALETTE } from "../palette";
import { GameButton, Stat } from "../ui";
import { createBoard, findPath, reshapeBoard, sortSteps } from "./dsaAlgorithms";
import type { Board, PathAlgorithm, PathTrace, SortAlgorithm, SortRun } from "./dsaAlgorithms";

const MAX_FRAME_MS = 100;

type RunStatus = "idle" | "running" | "paused" | "done";

/**
 * Calls `onStep` at `rate` steps per second until it returns false, and
 * `onFrame` once per animation frame in which anything advanced. Both callbacks
 * must be stable. With `reduced`, the whole run completes in a single frame.
 */
function useStepper({
  rate,
  reduced,
  onStep,
  onFrame,
}: {
  rate: number;
  reduced: boolean;
  onStep: () => boolean;
  onFrame: () => void;
}) {
  // An object, so that a stop and restart batched together still restarts the loop.
  const [run, setRun] = useState<{ status: RunStatus }>({ status: "idle" });
  const statusRef = useRef<RunStatus>("idle");
  const rateRef = useRef(rate);

  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  const change = useCallback((status: RunStatus) => {
    if (status === statusRef.current) return;
    statusRef.current = status;
    setRun({ status });
  }, []);

  const play = useCallback(() => change("running"), [change]);
  const pause = useCallback(() => change("paused"), [change]);
  const stop = useCallback(() => change("idle"), [change]);

  useEffect(() => {
    if (run.status !== "running") return;
    let raf = 0;
    let last: number | null = null;
    let due = 1;

    const frame = (now: number) => {
      if (statusRef.current !== "running") return;
      if (last !== null) due += (Math.min(now - last, MAX_FRAME_MS) * rateRef.current) / 1000;
      last = now;

      const advancing = reduced || due >= 1;
      let more = true;
      while (more && (reduced || due >= 1)) {
        due -= 1;
        more = onStep();
      }
      if (advancing) onFrame();
      if (more) raf = requestAnimationFrame(frame);
      else change("done");
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [run, reduced, onStep, onFrame, change]);

  return { status: run.status, play, pause, stop };
}

/** Sizes the canvas backing store to its box. `draw` works in device pixels and must be stable. */
function useCanvas(
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number, ratio: number) => void,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    draw(ctx, width, height, ratio);
  }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    // Zooming can change the pixel ratio while the box keeps its size.
    window.addEventListener("resize", paint);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", paint);
    };
  }, [paint]);

  return { canvasRef, paint };
}

function Segmented<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: readonly { id: T; name: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className="flex w-fit rounded-xl bg-surface p-0.5">
        {options.map((option) => (
          <label
            key={option.id}
            className="relative flex min-h-10 min-w-14 cursor-pointer items-center justify-center rounded-[10px] px-3 text-[13px] font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground has-checked:bg-background has-checked:text-accent-foreground has-focus-visible:outline-2 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={option.id === value}
              onChange={() => onChange(option.id)}
              className="sr-only"
            />
            {option.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  display,
  valueText,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  display: string;
  valueText: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex min-w-0 flex-1 basis-full items-center gap-2 font-mono text-[11px] text-muted-foreground sm:basis-0">
      {label}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        aria-valuetext={valueText}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-10 min-w-0 flex-1 cursor-pointer accent-primary disabled:cursor-default disabled:opacity-50"
      />
      <span aria-hidden="true" className="w-[5ch] text-right tabular-nums text-foreground">
        {display}
      </span>
    </label>
  );
}

/** Exponential, so that both ends of the slider are useful. */
const toRate = (position: number, slowest: number, fastest: number) =>
  Math.round(slowest * (fastest / slowest) ** (position / 100));

function SpeedSlider({
  position,
  rate,
  disabled,
  onChange,
}: {
  position: number;
  rate: number;
  disabled: boolean;
  onChange: (position: number) => void;
}) {
  return (
    <Slider
      label="Speed"
      min={0}
      max={100}
      value={position}
      display={`${rate}/s`}
      valueText={`${rate} steps per second`}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

function Legend({ items }: { items: readonly { label: string; swatch: ReactNode }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-muted-foreground">
      {items.map(({ label, swatch }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="flex h-3 w-3 shrink-0">
            {swatch}
          </span>
          {label}
        </li>
      ))}
    </ul>
  );
}

/* ---------------------------------- Pathfinding ---------------------------------- */

const WIDE = { cols: 29, rows: 11 };
const COMPACT = { cols: 13, rows: 13 };
const COMPACT_BELOW_PX = 440;

const FRONTIER = 1;
const VISITED = 2;
const PATH = 3;

const PATH_ALGORITHMS: readonly { id: PathAlgorithm; name: string }[] = [
  { id: "bfs", name: "BFS" },
  { id: "dfs", name: "DFS" },
  { id: "astar", name: "A*" },
];

const PATH_NOTES: Record<PathAlgorithm, string> = {
  bfs: "Explores level by level. Guarantees a shortest path.",
  dfs: "Follows one branch to its end, then backs up. Does not guarantee a shortest path.",
  astar: "Guided by Manhattan distance to the end. Guarantees a shortest path.",
};

interface PathRun {
  trace: PathTrace;
  index: number;
  marks: Uint8Array;
}

type StrokeMode = "wall" | "erase" | "start" | "end";

interface Point {
  x: number;
  y: number;
}

/** Bresenham. The result is 8-connected, which 4-neighbour moves cannot slip through. */
function cellsBetween(from: Point, to: Point): Point[] {
  const dx = Math.abs(to.x - from.x);
  const dy = -Math.abs(to.y - from.y);
  const stepX = from.x < to.x ? 1 : -1;
  const stepY = from.y < to.y ? 1 : -1;
  const cells: Point[] = [];
  let { x, y } = from;
  let error = dx + dy;
  for (;;) {
    cells.push({ x, y });
    if (x === to.x && y === to.y) return cells;
    const doubled = error * 2;
    if (doubled >= dy) {
      error += dy;
      x += stepX;
    }
    if (doubled <= dx) {
      error += dx;
      y += stepY;
    }
  }
}

function setWalls(board: Board, points: Point[], wall: boolean): Board {
  const value = wall ? 1 : 0;
  const walls = board.walls.slice();
  let changed = false;
  for (const { x, y } of points) {
    if (x < 0 || y < 0 || x >= board.cols || y >= board.rows) continue;
    const cell = y * board.cols + x;
    if (cell === board.start || cell === board.end || walls[cell] === value) continue;
    walls[cell] = value;
    changed = true;
  }
  return changed ? { ...board, walls, edited: true } : board;
}

/** Returns the same board when the cell is taken by either node. */
function placeNode(board: Board, node: "start" | "end", cell: number): Board {
  if (cell === board.start || cell === board.end) return board;
  const walls = board.walls.slice();
  walls[cell] = 0;
  return { ...board, walls, [node]: cell, edited: true };
}

function describeCell(board: Board, cell: number): string {
  if (cell === board.start) return "start";
  if (cell === board.end) return "end";
  return board.walls[cell] ? "wall" : "empty";
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  ratio: number,
  board: Board,
  run: PathRun | null,
  cursor: number | null,
) {
  const { cols, rows, walls, start, end } = board;
  const left = (col: number) => Math.round((col * width) / cols);
  const top = (row: number) => Math.round((row * height) / rows);
  const cellSize = Math.min(width / cols, height / rows);

  const box = (cell: number) => {
    const col = cell % cols;
    const row = Math.floor(cell / cols);
    const x = left(col);
    const y = top(row);
    return { x, y, w: left(col + 1) - x, h: top(row + 1) - y };
  };
  const fill = (cell: number, colour: string) => {
    const { x, y, w, h } = box(cell);
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  };
  const outline = (cell: number, inset: number, thickness: number, colour: string) => {
    const { x, y, w, h } = box(cell);
    ctx.strokeStyle = colour;
    ctx.lineWidth = thickness;
    ctx.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2);
  };

  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(0, 0, width, height);

  for (let cell = 0; cell < walls.length; cell++) {
    const mark = run?.marks[cell];
    if (walls[cell]) fill(cell, PALETTE.charcoal);
    else if (mark === VISITED) fill(cell, PALETTE.sandDeep);
    else if (mark === PATH) fill(cell, PALETTE.terracotta);
    else if (mark === FRONTIER) {
      outline(cell, cellSize * 0.24, Math.max(1.5 * ratio, cellSize * 0.12), PALETTE.clay);
    }
  }

  const hairline = Math.max(1, Math.round(ratio));
  ctx.fillStyle = PALETTE.line;
  for (let col = 1; col < cols; col++) ctx.fillRect(left(col), 0, hairline, height);
  for (let row = 1; row < rows; row++) ctx.fillRect(0, top(row), width, hairline);

  fill(start, PALETTE.terracottaDeep);
  fill(end, PALETTE.terracottaDeep);
  ctx.fillStyle = PALETTE.cream;
  ctx.strokeStyle = PALETTE.cream;

  const from = box(start);
  const startX = from.x + from.w / 2;
  const startY = from.y + from.h / 2;
  ctx.beginPath();
  ctx.moveTo(startX - cellSize * 0.18, startY - cellSize * 0.26);
  ctx.lineTo(startX + cellSize * 0.28, startY);
  ctx.lineTo(startX - cellSize * 0.18, startY + cellSize * 0.26);
  ctx.closePath();
  ctx.fill();

  const to = box(end);
  const endX = to.x + to.w / 2;
  const endY = to.y + to.h / 2;
  ctx.lineWidth = cellSize * 0.1;
  ctx.beginPath();
  ctx.arc(endX, endY, cellSize * 0.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(endX, endY, cellSize * 0.1, 0, Math.PI * 2);
  ctx.fill();

  if (cursor !== null) {
    // Two tones, so the cursor shows on both walls and empty cells.
    outline(cursor, 2 * ratio, 4 * ratio, PALETTE.cream);
    outline(cursor, ratio, 2 * ratio, PALETTE.charcoal);
  }
}

const PATH_LEGEND = [
  {
    label: "Start",
    swatch: (
      <svg viewBox="0 0 12 12" className="h-3 w-3">
        <rect width="12" height="12" fill={PALETTE.terracottaDeep} />
        <path d="M4 3l5 3-5 3z" fill={PALETTE.cream} />
      </svg>
    ),
  },
  {
    label: "End",
    swatch: (
      <svg viewBox="0 0 12 12" className="h-3 w-3">
        <rect width="12" height="12" fill={PALETTE.terracottaDeep} />
        <circle cx="6" cy="6" r="3.2" fill="none" stroke={PALETTE.cream} strokeWidth="1.2" />
        <circle cx="6" cy="6" r="1.2" fill={PALETTE.cream} />
      </svg>
    ),
  },
  { label: "Wall", swatch: <span className="flex-1 bg-foreground" /> },
  { label: "Frontier", swatch: <span className="flex-1 border-2 border-clay" /> },
  { label: "Visited", swatch: <span className="flex-1 bg-surface-raised" /> },
  { label: "Path", swatch: <span className="flex-1 bg-primary" /> },
];

const countMoves = (moves: number) => `${moves} ${moves === 1 ? "move" : "moves"}`;

function describeResult(algorithm: PathAlgorithm, moves: number | null) {
  if (moves === null) return "No path. Walls cut the end off from the start.";
  if (algorithm === "dfs") {
    return `Path found: ${countMoves(moves)}. DFS does not guarantee it is the shortest.`;
  }
  return `Shortest path found: ${countMoves(moves)}.`;
}

function Pathfinding({
  board,
  onBoardChange,
}: {
  board: Board;
  onBoardChange: (board: Board) => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const gridId = useId();
  const [algorithm, setAlgorithm] = useState<PathAlgorithm>("bfs");
  const [speed, setSpeed] = useState(55);
  const [visited, setVisited] = useState(0);
  const [moves, setMoves] = useState<number | null>(null);
  const [cursor, setCursor] = useState(board.start);
  const [cursorShown, setCursorShown] = useState(false);

  // Pointer events can arrive faster than renders, so the refs hold the latest values.
  const boardRef = useRef(board);
  const runRef = useRef<PathRun | null>(null);
  const cursorRef = useRef<number | null>(null);
  const strokeRef = useRef<{ id: number; mode: StrokeMode; last: Point } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, ratio: number) =>
      drawBoard(ctx, width, height, ratio, boardRef.current, runRef.current, cursorRef.current),
    [],
  );
  const { canvasRef, paint } = useCanvas(draw);

  const onStep = useCallback(() => {
    const run = runRef.current;
    if (!run) return false;
    const { expansions, path } = run.trace;
    if (run.index < expansions.length) {
      const { cell, opened } = expansions[run.index];
      run.marks[cell] = VISITED;
      for (const next of opened) run.marks[next] = FRONTIER;
    } else if (path) {
      run.marks[path[run.index - expansions.length]] = PATH;
    }
    run.index += 1;
    return run.index < expansions.length + (path?.length ?? 0);
  }, []);

  const onFrame = useCallback(() => {
    const run = runRef.current;
    if (run) setVisited(Math.min(run.index, run.trace.expansions.length));
    paint();
  }, [paint]);

  const rate = toRate(speed, 4, 400);
  const { status, play, pause, stop } = useStepper({ rate, reduced, onStep, onFrame });

  const clearPath = useCallback(() => {
    stop();
    runRef.current = null;
    setVisited(0);
    setMoves(null);
    paint();
  }, [stop, paint]);

  const commit = useCallback(
    (next: Board) => {
      if (next === boardRef.current) return;
      boardRef.current = next;
      clearPath();
      onBoardChange(next);
    },
    [clearPath, onBoardChange],
  );

  useLayoutEffect(() => {
    cursorRef.current = cursorShown ? cursor : null;
    paint();
  }, [cursor, cursorShown, paint]);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const fit = () => {
      const width = grid.clientWidth;
      const shape = width < COMPACT_BELOW_PX ? COMPACT : WIDE;
      const current = boardRef.current;
      if (width === 0 || current.cols === shape.cols) return;
      const next = current.edited ? reshapeBoard(current, shape) : createBoard(shape);
      strokeRef.current = null;
      setCursor(next.start);
      commit(next);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [commit]);

  const run = () => {
    clearPath();
    const trace = findPath(boardRef.current, algorithm);
    runRef.current = { trace, index: 0, marks: new Uint8Array(boardRef.current.walls.length) };
    setMoves(trace.path ? trace.path.length - 1 : null);
    play();
  };

  const changeAlgorithm = (next: PathAlgorithm) => {
    clearPath();
    setAlgorithm(next);
  };

  const clearWalls = () => {
    const current = boardRef.current;
    commit({ ...current, walls: new Uint8Array(current.walls.length), edited: true });
  };

  /** Can lie outside the board while a captured pointer is dragged past its edge. */
  const pointAt = (event: ReactPointerEvent<HTMLElement>): Point | null => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return null;
    const { cols, rows } = boardRef.current;
    return {
      x: Math.floor(((event.clientX - rect.left) / rect.width) * cols),
      y: Math.floor(((event.clientY - rect.top) / rect.height) * rows),
    };
  };

  const cellNear = ({ x, y }: Point) => {
    const { cols, rows } = boardRef.current;
    const col = Math.min(Math.max(x, 0), cols - 1);
    const row = Math.min(Math.max(y, 0), rows - 1);
    return row * cols + col;
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    const point = pointAt(event);
    if (!point) return;
    event.currentTarget.setPointerCapture(event.pointerId);

    const current = boardRef.current;
    const cell = cellNear(point);
    let mode: StrokeMode = current.walls[cell] ? "erase" : "wall";
    if (cell === current.start) mode = "start";
    if (cell === current.end) mode = "end";
    strokeRef.current = { id: event.pointerId, mode, last: point };

    setCursor(cell);
    setCursorShown(false);
    clearPath();
    if (mode === "wall" || mode === "erase") commit(setWalls(current, [point], mode === "wall"));
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const stroke = strokeRef.current;
    if (!stroke || stroke.id !== event.pointerId) return;
    const point = pointAt(event);
    if (!point || (point.x === stroke.last.x && point.y === stroke.last.y)) return;

    const current = boardRef.current;
    if (stroke.mode === "wall" || stroke.mode === "erase") {
      commit(setWalls(current, cellsBetween(stroke.last, point), stroke.mode === "wall"));
    } else {
      // Dragging a node across walls passes over them instead of erasing them.
      const cell = cellNear(point);
      if (!current.walls[cell]) commit(placeNode(current, stroke.mode, cell));
    }
    stroke.last = point;
  };

  const endStroke = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (strokeRef.current?.id === event.pointerId) strokeRef.current = null;
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const current = boardRef.current;
    const x = cursor % current.cols;
    const y = Math.floor(cursor / current.cols);
    let next = cursor;

    switch (event.key) {
      case "ArrowUp":
        next = cellNear({ x, y: y - 1 });
        break;
      case "ArrowDown":
        next = cellNear({ x, y: y + 1 });
        break;
      case "ArrowLeft":
        next = cellNear({ x: x - 1, y });
        break;
      case "ArrowRight":
        next = cellNear({ x: x + 1, y });
        break;
      case " ":
      case "Enter":
        if (!event.repeat) commit(setWalls(current, [{ x, y }], !current.walls[cursor]));
        break;
      case "s":
      case "S":
        commit(placeNode(current, "start", cursor));
        break;
      case "e":
      case "E":
        commit(placeNode(current, "end", cursor));
        break;
      default:
        return;
    }
    event.preventDefault();
    setCursor(next);
    setCursorShown(true);
  };

  const done = status === "done";
  const noPath = done && moves === null;
  const result = done ? describeResult(algorithm, moves) : "";
  const cursorCell = describeCell(board, cursor);
  // The state is part of the id, so toggling a wall is announced as a new active cell.
  const cursorId = `${gridId}-${cursor}-${cursorCell}`;
  const cursorRow = Math.floor(cursor / board.cols) + 1;
  const cursorCol = (cursor % board.cols) + 1;

  let pathValue: ReactNode = "--";
  if (done) pathValue = moves ?? "None";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          legend="Pathfinding algorithm"
          options={PATH_ALGORITHMS}
          value={algorithm}
          onChange={changeAlgorithm}
        />
        <div className="flex gap-2">
          <Stat label="Visited" value={visited} />
          <Stat label="Path" value={pathValue} />
        </div>
      </div>

      <div
        ref={gridRef}
        role="grid"
        tabIndex={0}
        aria-label="Pathfinding grid"
        aria-describedby={`${gridId}-help`}
        aria-rowcount={board.rows}
        aria-colcount={board.cols}
        aria-activedescendant={cursorId}
        style={{ aspectRatio: `${board.cols} / ${board.rows}` }}
        className="relative w-full cursor-crosshair touch-none select-none overflow-hidden rounded-xl border border-border bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
        onLostPointerCapture={endStroke}
        onKeyDown={handleKeyDown}
        onFocus={(event) => setCursorShown(event.currentTarget.matches(":focus-visible"))}
        onBlur={() => setCursorShown(false)}
      >
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        <div role="row" aria-rowindex={cursorRow} className="sr-only">
          <div key={cursorId} id={cursorId} role="gridcell" aria-colindex={cursorCol}>
            {`Row ${cursorRow}, column ${cursorCol}, ${cursorCell}`}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto">
          <GameButton
            className="whitespace-nowrap px-1.5! sm:min-w-[88px] sm:px-4!"
            onClick={status === "running" ? pause : status === "paused" ? play : run}
          >
            {status === "running" ? "Pause" : status === "paused" ? "Resume" : "Run"}
          </GameButton>
          <GameButton
            variant="quiet"
            className="whitespace-nowrap px-1.5! sm:px-4!"
            onClick={clearPath}
          >
            Clear path
          </GameButton>
          <GameButton
            variant="quiet"
            className="whitespace-nowrap px-1.5! sm:px-4!"
            onClick={clearWalls}
          >
            Clear walls
          </GameButton>
        </div>
        <SpeedSlider position={speed} rate={rate} disabled={reduced} onChange={setSpeed} />
      </div>

      <p
        className={`min-h-10 text-[13px] leading-5 sm:min-h-5 ${
          noPath ? "font-medium text-accent-foreground" : "text-foreground"
        }`}
      >
        {done ? result : PATH_NOTES[algorithm]}
      </p>
      <div className="flex flex-col gap-2">
        <Legend items={PATH_LEGEND} />
        <p id={`${gridId}-help`} className="font-mono text-[11px] text-muted-foreground">
          Drag to draw walls or move the ends. Keys: arrows, Space, S, E.
        </p>
      </div>
      <p aria-live="polite" className="sr-only">
        {done ? `${result} ${visited} cells visited.` : ""}
      </p>
    </div>
  );
}

/* ------------------------------------ Sorting ------------------------------------ */

const MIN_SIZE = 8;
const MAX_SIZE = 64;
const DEFAULT_SIZE = 32;
const MAX_VALUE = 100;
const MIN_VALUE = 6;

const SORT_ALGORITHMS: readonly { id: SortAlgorithm; name: string }[] = [
  { id: "bubble", name: "Bubble" },
  { id: "quick", name: "Quick" },
  { id: "merge", name: "Merge" },
];

const SORT_DETAILS: Record<
  SortAlgorithm,
  { best: string; average: string; worst: string; space: string; moves: string }
> = {
  bubble: { best: "O(n)", average: "O(n²)", worst: "O(n²)", space: "O(1)", moves: "Swaps" },
  quick: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n²)",
    space: "O(log n)",
    moves: "Swaps",
  },
  merge: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n log n)",
    space: "O(n)",
    moves: "Writes",
  },
};

interface SortModel {
  /** The order before the run, restored by every reset and replay. */
  input: number[];
  values: number[];
  sorted: Uint8Array;
  active: { kind: "compare" | "move"; cells: number[] } | null;
  ops: SortRun | null;
  comparisons: number;
  moves: number;
}

const createSortModel = (input: number[]): SortModel => ({
  input,
  values: [...input],
  sorted: new Uint8Array(input.length),
  active: null,
  ops: null,
  comparisons: 0,
  moves: 0,
});

const randomValues = (size: number) =>
  Array.from(
    { length: size },
    () => MIN_VALUE + Math.floor(Math.random() * (MAX_VALUE - MIN_VALUE + 1)),
  );

function shuffled(values: readonly number[]): number[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Applies operations up to and including the next countable one. */
function advanceSort(model: SortModel): boolean {
  while (model.ops) {
    const next = model.ops.next();
    if (next.done) break;
    const op = next.value;
    switch (op.type) {
      case "sorted":
        model.sorted.fill(1, op.from, op.to + 1);
        continue;
      case "compare":
        model.comparisons += 1;
        model.active = { kind: "compare", cells: [op.i, op.j] };
        return true;
      case "swap": {
        const { values } = model;
        [values[op.i], values[op.j]] = [values[op.j], values[op.i]];
        model.moves += 1;
        model.active = { kind: "move", cells: [op.i, op.j] };
        return true;
      }
      case "write":
        model.values[op.i] = op.value;
        model.moves += 1;
        model.active = { kind: "move", cells: [op.i] };
        return true;
    }
  }
  model.ops = null;
  model.active = null;
  return false;
}

function drawBars(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  ratio: number,
  { values, sorted, active }: SortModel,
) {
  ctx.clearRect(0, 0, width, height);
  const slot = width / values.length;
  const gap = Math.max(1, Math.round(slot > 8 * ratio ? 2 * ratio : ratio));

  values.forEach((value, i) => {
    const x = Math.round(i * slot);
    const barWidth = Math.max(1, Math.round((i + 1) * slot) - x - gap);
    const barHeight = Math.round((value / MAX_VALUE) * height);
    const kind = active?.cells.includes(i) ? active.kind : null;

    if (kind === "move") {
      ctx.fillStyle = PALETTE.sandDeep;
      ctx.fillRect(x, 0, barWidth, height);
      ctx.fillStyle = PALETTE.clay;
    } else if (kind === "compare") {
      ctx.fillStyle = PALETTE.charcoal;
    } else {
      ctx.fillStyle = sorted[i] ? PALETTE.terracottaDeep : PALETTE.terracotta;
    }
    ctx.fillRect(x, height - barHeight, barWidth, barHeight);
  });
}

const NO_COUNTS = { comparisons: 0, moves: 0 };

function Sorting() {
  const reduced = useReducedMotion() ?? false;
  const [algorithm, setAlgorithm] = useState<SortAlgorithm>("bubble");
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [speed, setSpeed] = useState(60);
  const [counts, setCounts] = useState(NO_COUNTS);
  const [initialModel] = useState(() => createSortModel(randomValues(DEFAULT_SIZE)));
  const modelRef = useRef(initialModel);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, ratio: number) =>
      drawBars(ctx, width, height, ratio, modelRef.current),
    [],
  );
  const { canvasRef, paint } = useCanvas(draw);

  const onStep = useCallback(() => advanceSort(modelRef.current), []);
  const onFrame = useCallback(() => {
    const { comparisons, moves } = modelRef.current;
    setCounts({ comparisons, moves });
    paint();
  }, [paint]);

  const rate = toRate(speed, 2, 600);
  const { status, play, pause, stop } = useStepper({ rate, reduced, onStep, onFrame });

  useLayoutEffect(() => paint(), [paint]);

  const reset = (input: number[]) => {
    stop();
    modelRef.current = createSortModel(input);
    setCounts(NO_COUNTS);
    paint();
  };

  const run = () => {
    const { input } = modelRef.current;
    reset(input);
    modelRef.current.ops = sortSteps(input, algorithm);
    play();
  };

  const changeAlgorithm = (next: SortAlgorithm) => {
    reset(modelRef.current.input);
    setAlgorithm(next);
  };

  const changeSize = (next: number) => {
    reset(randomValues(next));
    setSize(next);
  };

  const details = SORT_DETAILS[algorithm];
  const { comparisons, moves } = counts;
  const steps = comparisons + moves;
  const runLabel = { idle: "Run", running: "Pause", paused: "Resume", done: "Replay" }[status];

  const legend = [
    { label: "Unsorted", swatch: <span className="flex-1 bg-primary" /> },
    { label: "Compared", swatch: <span className="flex-1 bg-foreground" /> },
    {
      label: algorithm === "merge" ? "Written" : "Swapped",
      swatch: (
        <span className="flex flex-1 items-end bg-surface-raised">
          <span className="h-2 flex-1 bg-clay" />
        </span>
      ),
    },
    { label: "Sorted", swatch: <span className="flex-1 bg-accent-foreground" /> },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          legend="Sorting algorithm"
          options={SORT_ALGORITHMS}
          value={algorithm}
          onChange={changeAlgorithm}
        />
        <div className="flex flex-wrap gap-2">
          <Stat label="Steps" value={steps} />
          <Stat label="Comparisons" value={comparisons} />
          <Stat label={details.moves} value={moves} />
        </div>
      </div>

      <div className="h-[200px] rounded-xl border border-border p-3 sm:h-[236px]">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Bar chart of the ${size} values being sorted`}
          className="block h-full w-full"
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <GameButton
            className="sm:min-w-[88px]"
            onClick={status === "running" ? pause : status === "paused" ? play : run}
          >
            {runLabel}
          </GameButton>
          <GameButton variant="quiet" onClick={() => reset(shuffled(modelRef.current.input))}>
            Shuffle
          </GameButton>
        </div>
        <Slider
          label="Size"
          min={MIN_SIZE}
          max={MAX_SIZE}
          value={size}
          display={String(size)}
          valueText={`${size} values`}
          onChange={changeSize}
        />
        <SpeedSlider position={speed} rate={rate} disabled={reduced} onChange={setSpeed} />
      </div>

      <Legend items={legend} />

      <div
        role="group"
        aria-label="Time and space complexity"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        <Stat label="Best time" value={details.best} />
        <Stat label="Average time" value={details.average} />
        <Stat label="Worst time" value={details.worst} />
        <Stat label="Space" value={details.space} />
      </div>
      <p aria-live="polite" className="sr-only">
        {status === "done"
          ? `Sorted ${size} values in ${steps} steps: ${comparisons} comparisons and ${moves} ${details.moves.toLowerCase()}.`
          : ""}
      </p>
    </div>
  );
}

const TABS = [
  { id: "path", name: "Pathfinding" },
  { id: "sort", name: "Sorting" },
];

export default function DsaSolver() {
  // Held here because the inactive tab unmounts, which would discard the drawn walls.
  const [board, setBoard] = useState(() => createBoard(WIDE));

  return (
    <Tabs.Root defaultValue="path" className="mx-auto w-full max-w-[672px] text-foreground">
      <Tabs.List aria-label="Visualiser" className="flex gap-1 border-b border-border">
        {TABS.map(({ id, name }) => (
          <Tabs.Trigger
            key={id}
            value={id}
            className="-mb-px min-h-10 cursor-pointer border-b-2 border-transparent px-3 text-[13px] font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:-outline-offset-2 data-[state=active]:border-primary data-[state=active]:text-foreground"
          >
            {name}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value="path" tabIndex={-1} className="pt-3 outline-none">
        <Pathfinding board={board} onBoardChange={setBoard} />
      </Tabs.Content>
      <Tabs.Content value="sort" tabIndex={-1} className="pt-3 outline-none">
        <Sorting />
      </Tabs.Content>
    </Tabs.Root>
  );
}
