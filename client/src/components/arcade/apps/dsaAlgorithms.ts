export type PathAlgorithm = "bfs" | "dfs" | "astar";
export type SortAlgorithm = "bubble" | "quick" | "merge";

/** Cells are row-major indices: `row * cols + col`. */
export interface Board {
  cols: number;
  rows: number;
  /** 1 marks a wall. Treated as immutable. */
  walls: Uint8Array;
  start: number;
  end: number;
  edited: boolean;
}

export interface Expansion {
  cell: number;
  /** Neighbours added to the frontier while expanding `cell`. */
  opened: number[];
}

export interface PathTrace {
  expansions: Expansion[];
  /** Start to end inclusive, or null when the end is unreachable. */
  path: number[] | null;
}

export function createBoard({ cols, rows }: { cols: number; rows: number }): Board {
  const walls = new Uint8Array(cols * rows);
  const left = Math.floor(cols / 3);
  const right = cols - 1 - left;
  for (let row = 0; row < rows; row++) {
    if (row < rows - 3) walls[row * cols + left] = 1;
    if (row >= 3) walls[row * cols + right] = 1;
  }
  const inset = Math.floor(cols * 0.15);
  const middle = Math.floor(rows / 2) * cols;
  return {
    cols,
    rows,
    walls,
    start: middle + inset,
    end: middle + cols - 1 - inset,
    edited: false,
  };
}

/** Keeps whatever still fits when the grid switches between its wide and compact shapes. */
export function reshapeBoard(board: Board, { cols, rows }: { cols: number; rows: number }): Board {
  const walls = new Uint8Array(cols * rows);
  for (let row = 0; row < Math.min(rows, board.rows); row++) {
    for (let col = 0; col < Math.min(cols, board.cols); col++) {
      walls[row * cols + col] = board.walls[row * board.cols + col];
    }
  }
  const clamp = (cell: number) =>
    Math.min(Math.floor(cell / board.cols), rows - 1) * cols +
    Math.min(cell % board.cols, cols - 1);
  const start = clamp(board.start);
  let end = clamp(board.end);
  if (end === start) end = (start + 1) % walls.length;
  walls[start] = 0;
  walls[end] = 0;
  return { cols, rows, walls, start, end, edited: true };
}

function neighbours({ cols, rows, walls }: Board, cell: number): number[] {
  const col = cell % cols;
  const row = Math.floor(cell / cols);
  const open: number[] = [];
  if (row > 0 && !walls[cell - cols]) open.push(cell - cols);
  if (col < cols - 1 && !walls[cell + 1]) open.push(cell + 1);
  if (row < rows - 1 && !walls[cell + cols]) open.push(cell + cols);
  if (col > 0 && !walls[cell - 1]) open.push(cell - 1);
  return open;
}

function tracePath(cameFrom: number[], { start, end }: Board): number[] {
  const path = [end];
  while (path[path.length - 1] !== start) path.push(cameFrom[path[path.length - 1]]);
  return path.reverse();
}

function breadthFirst(board: Board): PathTrace {
  const cameFrom = new Array<number>(board.walls.length).fill(-1);
  const expansions: Expansion[] = [];
  const queue = [board.start];
  cameFrom[board.start] = board.start;

  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    const opened: number[] = [];
    expansions.push({ cell, opened });
    if (cell === board.end) return { expansions, path: tracePath(cameFrom, board) };

    for (const next of neighbours(board, cell)) {
      if (cameFrom[next] !== -1) continue;
      cameFrom[next] = cell;
      queue.push(next);
      opened.push(next);
    }
  }
  return { expansions, path: null };
}

function depthFirst(board: Board): PathTrace {
  // A cell can be stacked several times, so its parent is only fixed once it is popped.
  const cameFrom = new Array<number>(board.walls.length).fill(-1);
  const expansions: Expansion[] = [];
  const stack = [{ cell: board.start, parent: board.start }];

  for (let top = stack.pop(); top; top = stack.pop()) {
    const { cell, parent } = top;
    if (cameFrom[cell] !== -1) continue;
    cameFrom[cell] = parent;

    const opened: number[] = [];
    expansions.push({ cell, opened });
    if (cell === board.end) return { expansions, path: tracePath(cameFrom, board) };

    // Reversed so that the first neighbour is the next one popped.
    for (const next of neighbours(board, cell).reverse()) {
      if (cameFrom[next] !== -1) continue;
      stack.push({ cell: next, parent: cell });
      opened.push(next);
    }
  }
  return { expansions, path: null };
}

interface HeapNode {
  cell: number;
  /** Estimated total cost through this cell. */
  f: number;
  /** Estimated cost left. Breaks ties towards the goal. */
  h: number;
}

const comesBefore = (a: HeapNode, b: HeapNode) => a.f < b.f || (a.f === b.f && a.h < b.h);

function heapPush(heap: HeapNode[], node: HeapNode) {
  let index = heap.length;
  heap.push(node);
  while (index > 0) {
    const parent = (index - 1) >> 1;
    if (!comesBefore(node, heap[parent])) break;
    heap[index] = heap[parent];
    index = parent;
  }
  heap[index] = node;
}

function heapPop(heap: HeapNode[]): HeapNode | undefined {
  const top = heap[0];
  const last = heap.pop();
  if (last === undefined || heap.length === 0) return top;

  let index = 0;
  for (;;) {
    let child = index * 2 + 1;
    if (child >= heap.length) break;
    if (child + 1 < heap.length && comesBefore(heap[child + 1], heap[child])) child += 1;
    if (!comesBefore(heap[child], last)) break;
    heap[index] = heap[child];
    index = child;
  }
  heap[index] = last;
  return top;
}

function aStar(board: Board): PathTrace {
  const { cols, start, end, walls } = board;
  const manhattan = (cell: number) =>
    Math.abs((cell % cols) - (end % cols)) +
    Math.abs(Math.floor(cell / cols) - Math.floor(end / cols));

  const cost = new Array<number>(walls.length).fill(Infinity);
  const cameFrom = new Array<number>(walls.length).fill(-1);
  const closed = new Uint8Array(walls.length);
  const expansions: Expansion[] = [];
  const heap: HeapNode[] = [];
  cost[start] = 0;
  heapPush(heap, { cell: start, f: manhattan(start), h: manhattan(start) });

  for (let top = heapPop(heap); top; top = heapPop(heap)) {
    const { cell } = top;
    if (closed[cell]) continue;
    closed[cell] = 1;

    const opened: number[] = [];
    expansions.push({ cell, opened });
    if (cell === end) return { expansions, path: tracePath(cameFrom, board) };

    for (const next of neighbours(board, cell)) {
      const nextCost = cost[cell] + 1;
      if (nextCost >= cost[next]) continue;
      cost[next] = nextCost;
      cameFrom[next] = cell;
      const h = manhattan(next);
      heapPush(heap, { cell: next, f: nextCost + h, h });
      opened.push(next);
    }
  }
  return { expansions, path: null };
}

export function findPath(board: Board, algorithm: PathAlgorithm): PathTrace {
  switch (algorithm) {
    case "bfs":
      return breadthFirst(board);
    case "dfs":
      return depthFirst(board);
    case "astar":
      return aStar(board);
  }
}

/** Every operation except `sorted` counts as one step. */
export type SortOp =
  | { type: "compare"; i: number; j: number }
  | { type: "swap"; i: number; j: number }
  | { type: "write"; i: number; value: number }
  | { type: "sorted"; from: number; to: number };

export type SortRun = Generator<SortOp, void, undefined>;

function swap(a: number[], i: number, j: number): SortOp {
  [a[i], a[j]] = [a[j], a[i]];
  return { type: "swap", i, j };
}

function* bubbleSort(a: number[]): SortRun {
  for (let end = a.length - 1; end >= 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      yield { type: "compare", i, j: i + 1 };
      if (a[i] > a[i + 1]) {
        yield swap(a, i, i + 1);
        swapped = true;
      }
    }
    if (!swapped) {
      yield { type: "sorted", from: 0, to: end };
      return;
    }
    yield { type: "sorted", from: end, to: end };
  }
}

function* quickSort(a: number[]): SortRun {
  const ranges: [number, number][] = [[0, a.length - 1]];

  for (let range = ranges.pop(); range; range = ranges.pop()) {
    const [lo, hi] = range;
    if (lo > hi) continue;
    if (lo === hi) {
      yield { type: "sorted", from: lo, to: lo };
      continue;
    }

    // The middle element as pivot keeps already sorted input fast.
    const middle = lo + ((hi - lo) >> 1);
    if (middle !== lo) yield swap(a, lo, middle);
    const pivot = a[lo];

    // Both scans stop on values equal to the pivot, which keeps duplicates balanced.
    let i = lo;
    let j = hi + 1;
    for (;;) {
      for (i++; i <= hi; i++) {
        yield { type: "compare", i, j: lo };
        if (a[i] >= pivot) break;
      }
      for (j--; j > lo; j--) {
        yield { type: "compare", i: j, j: lo };
        if (a[j] <= pivot) break;
      }
      if (i >= j) break;
      yield swap(a, i, j);
    }
    if (j !== lo) yield swap(a, lo, j);
    yield { type: "sorted", from: j, to: j };

    // Taking the smaller side first bounds the stack at O(log n).
    const left: [number, number] = [lo, j - 1];
    const right: [number, number] = [j + 1, hi];
    if (j - lo < hi - j) ranges.push(right, left);
    else ranges.push(left, right);
  }
}

function* mergeRange(a: number[], buffer: number[], lo: number, hi: number): SortRun {
  if (lo >= hi) return;
  const middle = lo + ((hi - lo) >> 1);
  yield* mergeRange(a, buffer, lo, middle);
  yield* mergeRange(a, buffer, middle + 1, hi);

  for (let k = lo; k <= hi; k++) buffer[k] = a[k];
  const isFinalMerge = lo === 0 && hi === a.length - 1;
  let i = lo;
  let j = middle + 1;
  for (let k = lo; k <= hi; k++) {
    let takeLeft = j > hi;
    if (i <= middle && j <= hi) {
      yield { type: "compare", i, j };
      takeLeft = buffer[i] <= buffer[j];
    }
    a[k] = takeLeft ? buffer[i++] : buffer[j++];
    yield { type: "write", i: k, value: a[k] };
    if (isFinalMerge) yield { type: "sorted", from: k, to: k };
  }
}

function* mergeSort(a: number[]): SortRun {
  if (a.length === 1) yield { type: "sorted", from: 0, to: 0 };
  yield* mergeRange(a, new Array<number>(a.length), 0, a.length - 1);
}

const SORTS: Record<SortAlgorithm, (a: number[]) => SortRun> = {
  bubble: bubbleSort,
  quick: quickSort,
  merge: mergeSort,
};

/** Works on a copy, so replaying the yielded operations on `values` reproduces the sort. */
export function sortSteps(values: readonly number[], algorithm: SortAlgorithm): SortRun {
  return SORTS[algorithm]([...values]);
}
