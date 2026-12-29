import { memo, useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { GameProps } from "../types";
import { BoardOverlay, GameButton, GameFrame, Stat } from "../ui";
import { directionFromKey, shouldIgnoreKey, useSwipe } from "./controls";
import type { Direction } from "./controls";
import { SIZE, createGame, describeBoard, keepGoing, move } from "./logic2048";
import type { Game, Tile } from "./logic2048";

const SLIDE_MS = 110;
const ENTER_DELAY = 0.09;

const mix = (token: string, percent: number, base: string) =>
  `color-mix(in srgb, var(${token}) ${percent}%, var(${base}))`;

const DARK_TEXT = "var(--foreground)";
const LIGHT_TEXT = "var(--primary-foreground)";

interface TileLook {
  background: string;
  color: string;
  boxShadow?: string;
}

const TILE_LOOK: Partial<Record<number, TileLook>> = {
  2: { background: "var(--surface-raised)", color: DARK_TEXT },
  4: { background: mix("--clay", 40, "--surface-raised"), color: DARK_TEXT },
  8: { background: "var(--clay)", color: DARK_TEXT },
  16: { background: mix("--primary", 50, "--clay"), color: DARK_TEXT },
  32: { background: "var(--primary)", color: LIGHT_TEXT },
  64: { background: mix("--accent-foreground", 50, "--primary"), color: LIGHT_TEXT },
  128: { background: "var(--accent-foreground)", color: LIGHT_TEXT },
  256: { background: mix("--foreground", 30, "--accent-foreground"), color: LIGHT_TEXT },
  512: { background: mix("--foreground", 55, "--accent-foreground"), color: LIGHT_TEXT },
  1024: { background: mix("--foreground", 78, "--accent-foreground"), color: LIGHT_TEXT },
};

const TOP_TILE_LOOK: TileLook = {
  background: "var(--foreground)",
  color: LIGHT_TEXT,
  boxShadow: "inset 0 0 0 3px var(--primary)",
};

function fontClass(value: number) {
  const digits = String(value).length;
  if (digits <= 2) return "text-3xl sm:text-4xl";
  if (digits === 3) return "text-2xl sm:text-3xl";
  if (digits === 4) return "text-xl sm:text-2xl";
  return "text-base sm:text-lg";
}

const TileView = memo(function TileView({
  tile,
  reduced,
}: {
  tile: Tile;
  reduced: boolean;
}) {
  const merged = tile.origin === "merge";
  return (
    <div
      className="absolute left-0 top-0 h-1/4 w-1/4 p-1"
      style={{
        transform: `translate(${tile.col * 100}%, ${tile.row * 100}%)`,
        transition: reduced ? "none" : `transform ${SLIDE_MS}ms ease-out`,
      }}
    >
      <motion.div
        className={`flex h-full w-full items-center justify-center rounded-xl font-display font-semibold leading-none tabular-nums ${fontClass(tile.value)}`}
        style={TILE_LOOK[tile.value] ?? TOP_TILE_LOOK}
        initial={reduced ? false : { opacity: 0, scale: merged ? 0.8 : 0.5 }}
        animate={{ opacity: 1, scale: merged && !reduced ? [0.8, 1.1, 1] : 1 }}
        transition={{
          duration: 0.16,
          delay: ENTER_DELAY,
          // A merged tile appears at once, on top of the pair that just arrived.
          opacity: { duration: merged ? 0.01 : 0.12, delay: ENTER_DELAY },
        }}
      >
        {tile.value}
      </motion.div>
    </div>
  );
});

export default function Game2048({ best, onScore }: GameProps) {
  const reduced = useReducedMotion() ?? false;
  const [game, setGame] = useState<Game>(() => createGame());
  // Moves are computed from the ref, so key presses between renders all count.
  const gameRef = useRef(game);
  const boardRef = useRef<HTMLDivElement>(null);
  const reportedScore = useRef(0);

  const commit = useCallback((next: Game) => {
    if (next === gameRef.current) return;
    gameRef.current = next;
    setGame(next);
  }, []);

  const play = useCallback(
    (direction: Direction) => commit(move(gameRef.current, direction)),
    [commit],
  );

  const restart = () => {
    commit(createGame(gameRef.current.nextId));
    boardRef.current?.focus({ preventScroll: true });
  };

  const resume = () => {
    commit(keepGoing(gameRef.current));
    boardRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreKey(event)) return;
      const direction = directionFromKey(event);
      if (!direction) return;
      event.preventDefault();
      play(direction);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [play]);

  useEffect(() => {
    if (game.score > reportedScore.current) onScore(game.score);
    reportedScore.current = game.score;
  }, [game.score, onScore]);

  useEffect(() => {
    if (game.ghosts.length === 0) return;
    const timer = window.setTimeout(
      () => commit({ ...gameRef.current, ghosts: [] }),
      SLIDE_MS + 60,
    );
    return () => window.clearTimeout(timer);
  }, [game.ghosts, commit]);

  const swipe = useSwipe(play);

  // Sorted by id: moving a DOM node would cut its slide short, and a merged
  // tile (newest id) has to paint above the pair it came from.
  const visible = (reduced ? [...game.tiles] : [...game.ghosts, ...game.tiles]).sort(
    (a, b) => a.id - b.id,
  );

  let announcement = "";
  if (game.status === "won") announcement = `You made 2048. Score ${game.score}.`;
  if (game.status === "over") announcement = `Game over. Score ${game.score}.`;

  return (
    <GameFrame
      stats={
        <>
          <Stat label="Score" value={game.score} />
          <Stat label="Best" value={best ?? "--"} />
        </>
      }
      actions={
        <GameButton variant="quiet" onClick={restart}>
          New game
        </GameButton>
      }
      hint="Arrows, WASD or swipe to slide. Equal tiles merge."
    >
      <div
        ref={boardRef}
        tabIndex={-1}
        className="relative mx-auto aspect-square w-full max-w-[min(100%,400px,52dvh)] touch-none select-none rounded-2xl bg-surface outline-none"
        {...swipe}
      >
        <div
          role="img"
          aria-label={describeBoard(game.tiles)}
          className="absolute inset-1.5"
        >
          <div className="absolute inset-0 grid grid-cols-4 grid-rows-4">
            {Array.from({ length: SIZE * SIZE }, (_, cell) => (
              <div key={cell} className="p-1">
                <div className="h-full rounded-xl bg-background/60" />
              </div>
            ))}
          </div>
          {visible.map((tile) => (
            <TileView key={tile.id} tile={tile} reduced={reduced} />
          ))}
        </div>

        {game.status === "won" && (
          <BoardOverlay>
            <p className="font-display text-2xl font-semibold text-foreground">
              You made 2048
            </p>
            <p className="text-sm text-muted-foreground">Score {game.score}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <GameButton autoFocus onClick={resume}>
                Keep going
              </GameButton>
              <GameButton variant="quiet" onClick={restart}>
                New game
              </GameButton>
            </div>
          </BoardOverlay>
        )}
        {game.status === "over" && (
          <BoardOverlay>
            <p className="font-display text-2xl font-semibold text-foreground">
              No moves left
            </p>
            <p className="text-sm text-muted-foreground">Score {game.score}</p>
            <GameButton autoFocus onClick={restart}>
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
