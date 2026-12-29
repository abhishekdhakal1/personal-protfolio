import type { Direction } from "./controls";

export const SIZE = 4;
const GOAL = 2048;

export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
  /** Fixed for the life of the tile, so its entrance animation never replays. */
  origin: "spawn" | "merge";
}

export interface Game {
  tiles: Tile[];
  /** Tiles consumed by the last move, kept only while they slide into place. */
  ghosts: Tile[];
  score: number;
  status: "playing" | "won" | "over";
  keptGoing: boolean;
  nextId: number;
}

function spawn(tiles: Tile[], id: number): Tile[] {
  const taken = new Set(tiles.map((tile) => tile.row * SIZE + tile.col));
  const free: number[] = [];
  for (let cell = 0; cell < SIZE * SIZE; cell++) {
    if (!taken.has(cell)) free.push(cell);
  }
  if (free.length === 0) return tiles;

  const cell = free[Math.floor(Math.random() * free.length)];
  return [
    ...tiles,
    {
      id,
      value: Math.random() < 0.9 ? 2 : 4,
      row: Math.floor(cell / SIZE),
      col: cell % SIZE,
      origin: "spawn",
    },
  ];
}

function canMove(tiles: Tile[]): boolean {
  if (tiles.length < SIZE * SIZE) return true;
  return tiles.some((a) =>
    tiles.some(
      (b) =>
        a.value === b.value &&
        Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1,
    ),
  );
}

/** Pass the previous game's `nextId` on restart so React keys are never reused. */
export function createGame(firstId = 1): Game {
  return {
    tiles: spawn(spawn([], firstId), firstId + 1),
    ghosts: [],
    score: 0,
    status: "playing",
    keptGoing: false,
    nextId: firstId + 2,
  };
}

/** Returns the same object when the move changes nothing. */
export function move(game: Game, direction: Direction): Game {
  if (game.status !== "playing") return game;

  const vertical = direction === "up" || direction === "down";
  const towardsEnd = direction === "down" || direction === "right";
  const slotOf = (tile: Tile) => {
    const offset = vertical ? tile.row : tile.col;
    return towardsEnd ? SIZE - 1 - offset : offset;
  };

  const tiles: Tile[] = [];
  const ghosts: Tile[] = [];
  let { score, nextId } = game;
  let changed = false;
  let reachedGoal = false;

  for (let line = 0; line < SIZE; line++) {
    const place = (tile: Tile, slot: number): Tile => {
      const offset = towardsEnd ? SIZE - 1 - slot : slot;
      const row = vertical ? offset : line;
      const col = vertical ? line : offset;
      return tile.row === row && tile.col === col ? tile : { ...tile, row, col };
    };

    const queue = game.tiles
      .filter((tile) => (vertical ? tile.col : tile.row) === line)
      .sort((a, b) => slotOf(a) - slotOf(b));

    let slot = 0;
    let mergeable: Tile | null = null;

    for (const tile of queue) {
      if (mergeable && mergeable.value === tile.value) {
        const value = tile.value * 2;
        const absorbed = place(tile, slot - 1);
        tiles.pop();
        ghosts.push(mergeable, absorbed);
        tiles.push({
          id: nextId++,
          value,
          row: absorbed.row,
          col: absorbed.col,
          origin: "merge",
        });
        score += value;
        if (value === GOAL) reachedGoal = true;
        changed = true;
        mergeable = null;
      } else {
        const placed = place(tile, slot);
        if (placed !== tile) changed = true;
        tiles.push(placed);
        mergeable = placed;
        slot++;
      }
    }
  }

  if (!changed) return game;

  const nextTiles = spawn(tiles, nextId++);
  let status: Game["status"] = "playing";
  if (reachedGoal && !game.keptGoing) status = "won";
  else if (!canMove(nextTiles)) status = "over";

  return { ...game, tiles: nextTiles, ghosts, score, status, nextId };
}

export function keepGoing(game: Game): Game {
  return {
    ...game,
    keptGoing: true,
    status: canMove(game.tiles) ? "playing" : "over",
  };
}

export function describeBoard(tiles: Tile[]): string {
  const rows = Array.from({ length: SIZE }, (_, row) => {
    const cells = Array.from(
      { length: SIZE },
      (_, col) =>
        tiles.find((tile) => tile.row === row && tile.col === col)?.value ?? "empty",
    );
    return `Row ${row + 1}: ${cells.join(", ")}.`;
  });
  return `2048 board. ${rows.join(" ")}`;
}
