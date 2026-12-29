import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ComponentType, KeyboardEvent, MouseEvent, PointerEvent, ReactNode, SVGProps } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion, useDragControls, useMotionValue, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { EASE } from "@/app/site/Reveal";
import { APPS } from "./apps/registry";
import { CardsIcon, PulseIcon, SnakeIcon, TilesIcon } from "./icons";
import { ARCADE_THEME } from "./palette";
import type { AppId, GameId, GameProps } from "./types";
import type { BestScores } from "./useBestScores";

interface GameEntry {
  id: GameId;
  name: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  Game: ComponentType<GameProps>;
  formatBest: (value: number) => string;
}

const GAMES: GameEntry[] = [
  {
    id: "snake",
    name: "Circuit Snake",
    Icon: SnakeIcon,
    Game: lazy(() => import("./games/CircuitSnake")),
    formatBest: (value) => `best ${value}`,
  },
  {
    id: "2048",
    name: "2048",
    Icon: TilesIcon,
    Game: lazy(() => import("./games/Game2048")),
    formatBest: (value) => `best ${value}`,
  },
  {
    id: "memory",
    name: "Logic Memory",
    Icon: CardsIcon,
    Game: lazy(() => import("./games/LogicMemory")),
    formatBest: (value) => `${value} moves`,
  },
  {
    id: "reflex",
    name: "Reflex Ping",
    Icon: PulseIcon,
    Game: lazy(() => import("./games/ReflexPing")),
    formatBest: (value) => `${Math.round(value)} ms`,
  },
];

type ItemId = GameId | AppId;

const ITEM_IDS: ItemId[] = [...GAMES, ...APPS].map((item) => item.id);

const DRAG_QUERY = "(min-width: 768px) and (pointer: fine)";

function subscribeToDragQuery(onChange: () => void) {
  const query = window.matchMedia(DRAG_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useCanDrag() {
  return useSyncExternalStore(
    subscribeToDragQuery,
    () => window.matchMedia(DRAG_QUERY).matches,
  );
}

function isOnButton(target: EventTarget) {
  return target instanceof Element && target.closest("button") !== null;
}

class ItemBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <p role="alert" className="text-center text-sm text-muted-foreground">
        This didn’t load. Go back, or reload the page to try again.
      </p>
    );
  }
}

function FolderView({
  best,
  returnTo,
  onSelect,
}: {
  best: BestScores;
  returnTo: ItemId | null;
  onSelect: (id: ItemId) => void;
}) {
  const iconRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useLayoutEffect(() => {
    if (returnTo === null) return;
    iconRefs.current[ITEM_IDS.indexOf(returnTo)]?.focus();
  }, [returnTo]);

  const items = [
    ...GAMES.map(({ id, name, Icon, formatBest }) => {
      const score = best[id];
      return {
        id,
        name,
        Icon,
        caption: score === null ? "not played" : formatBest(score),
        highlight: score !== null,
      };
    }),
    ...APPS.map(({ id, caption, Icon }) => ({ id, name: id, Icon, caption, highlight: false })),
  ];

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const icons = iconRefs.current.filter((el): el is HTMLButtonElement => el !== null);
    const index = icons.findIndex((el) => el === document.activeElement);
    if (index === -1) return;

    // The column count is responsive, so read it from the rendered layout.
    const columns = icons.filter((el) => el.offsetTop === icons[0].offsetTop).length;
    const column = index % columns;

    let next = index;
    switch (event.key) {
      case "ArrowLeft":
        if (column > 0) next = index - 1;
        break;
      case "ArrowRight":
        if (column < columns - 1) next = index + 1;
        break;
      case "ArrowUp":
        next = index - columns;
        break;
      case "ArrowDown":
        next = index + columns;
        break;
      default:
        return;
    }
    event.preventDefault();
    icons[next]?.focus();
  };

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-4" onKeyDown={handleKeyDown}>
          {items.map(({ id, name, Icon, caption, highlight }, index) => (
            <button
              key={id}
              ref={(el) => {
                iconRefs.current[index] = el;
              }}
              type="button"
              onClick={() => onSelect(id)}
              className="group flex cursor-pointer flex-col items-center rounded-2xl px-2 py-3 text-foreground focus-visible:-outline-offset-2"
            >
              <span className="flex h-[72px] w-[72px] items-center justify-center rounded-2xl border border-border bg-surface transition duration-200 group-hover:-translate-y-0.5 group-hover:bg-surface-raised group-active:translate-y-0">
                <Icon />
              </span>
              <span className="mt-3 text-center text-[13px] font-medium leading-tight">{name}</span>
              <span
                className={`mt-1.5 font-mono text-[11px] leading-tight ${
                  highlight ? "text-accent-foreground" : "text-muted-foreground"
                }`}
              >
                {caption}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex h-9 shrink-0 items-center justify-between border-t border-border px-4 font-mono text-[11px] text-muted-foreground sm:px-6">
        <span>{items.length} items</span>
        <span className="hidden md:inline">Ctrl+K or ~ to toggle</span>
      </div>
    </>
  );
}

function GameHost({
  entry: { id, Game },
  best,
  onReport,
}: {
  entry: GameEntry;
  best: number | null;
  onReport: (id: GameId, value: number) => void;
}) {
  const handleScore = useCallback((value: number) => onReport(id, value), [id, onReport]);
  return <Game best={best} onScore={handleScore} />;
}

function ItemView({ label, children }: { label: string; children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Layout effect: focus must land here before Radix notices the clicked icon was removed.
  useLayoutEffect(() => {
    containerRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div
        ref={containerRef}
        tabIndex={-1}
        role="group"
        aria-label={label}
        className="flex min-h-full flex-col justify-center p-4 outline-none sm:p-6"
      >
        <ItemBoundary>
          <Suspense
            fallback={
              <p role="status" className="text-center font-mono text-xs text-muted-foreground">
                loading…
              </p>
            }
          >
            {children}
          </Suspense>
        </ItemBoundary>
      </div>
    </div>
  );
}

/** Mounted once per opening, so the view and the dragged position always start fresh. */
export function ArcadeWindow({
  best,
  onReport,
  onRestoreFocus,
}: {
  best: BestScores;
  onReport: (id: GameId, value: number) => void;
  onRestoreFocus: () => void;
}) {
  const [activeId, setActiveId] = useState<ItemId | null>(null);
  const [returnTo, setReturnTo] = useState<ItemId | null>(null);
  const boundsRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const reduce = useReducedMotion();
  const canDrag = useCanDrag();
  const dragControls = useDragControls();
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  useEffect(() => {
    if (canDrag) return;
    x.set(0);
    y.set(0);
  }, [canDrag, x, y]);

  const game = GAMES.find((entry) => entry.id === activeId);
  const app = APPS.find((entry) => entry.id === activeId);
  const activeName = game?.name ?? app?.id;

  const goBack = () => {
    setReturnTo(activeId);
    setActiveId(null);
  };

  const handleTitlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!canDrag || event.button !== 0 || event.pointerType === "touch") return;
    if (isOnButton(event.target)) return;
    dragControls.start(event);
  };

  // Pressing the title bar would otherwise pull focus away from a running game.
  const handleTitleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (!isOnButton(event.target)) event.preventDefault();
  };

  const hidden = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, x: 10, y: 16 };
  const shown = reduce ? { opacity: 1 } : { opacity: 1, scale: 1, x: 0, y: 0 };

  return (
    <Dialog.Portal forceMount>
      <div className="fixed inset-0 z-[100]">
        <Dialog.Overlay asChild forceMount>
          <motion.div
            className="absolute inset-0 bg-[#1C1B1A]/35"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
          />
        </Dialog.Overlay>

        <div
          ref={boundsRef}
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          {/* Dragging and the open animation both write transforms, so each gets its own element. */}
          <motion.div
            className="h-[min(660px,calc(100dvh_-_24px))] w-[min(720px,calc(100vw_-_24px))] shrink-0"
            style={{ x, y }}
            drag={canDrag}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={boundsRef}
            dragElastic={0}
            dragMomentum={false}
          >
            <motion.div
              className="h-full w-full origin-bottom-right"
              initial={hidden}
              animate={shown}
              exit={{ ...hidden, transition: { duration: 0.18, ease: EASE } }}
              transition={{ duration: 0.25, ease: EASE }}
            >
              <Dialog.Content
                forceMount
                aria-describedby={undefined}
                data-lenis-prevent
                style={ARCADE_THEME}
                className="relative flex h-full w-full flex-col overflow-hidden rounded-[16px] border border-border bg-background text-foreground shadow-[0_24px_60px_-20px_rgba(28,27,26,0.45)] outline-none"
                onOpenAutoFocus={(event) => {
                  event.preventDefault();
                  bodyRef.current?.querySelector("button")?.focus({ preventScroll: true });
                }}
                onCloseAutoFocus={(event) => {
                  event.preventDefault();
                  onRestoreFocus();
                }}
              >
                <Dialog.Title className="sr-only">
                  {activeName ? `Arcade: ${activeName}` : "Arcade"}
                </Dialog.Title>

                <div
                  onPointerDown={handleTitlePointerDown}
                  onMouseDown={handleTitleMouseDown}
                  className={`grid h-12 shrink-0 select-none grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-1 border-b border-border bg-surface px-1 ${
                    canDrag ? "cursor-grab active:cursor-grabbing" : ""
                  }`}
                >
                  <div className="flex">
                    {activeId && (
                      <button
                        type="button"
                        onClick={goBack}
                        className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] px-2.5 text-[13px] font-medium text-foreground transition-colors duration-200 hover:bg-surface-raised focus-visible:-outline-offset-2"
                      >
                        <span aria-hidden="true">←</span>
                        Back
                      </button>
                    )}
                  </div>
                  <p className="truncate font-mono text-[11px] text-muted-foreground sm:text-xs">
                    ~/abhishek/arcade{activeId ? `/${activeId}` : ""}
                  </p>
                  <div className="flex justify-end">
                    <Dialog.Close
                      aria-label="Close arcade"
                      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] text-foreground transition-colors duration-200 hover:bg-surface-raised focus-visible:-outline-offset-2"
                    >
                      <X size={18} strokeWidth={1.75} aria-hidden="true" />
                    </Dialog.Close>
                  </div>
                </div>

                <div ref={bodyRef} className="flex min-h-0 flex-1 flex-col">
                  {activeName ? (
                    <ItemView key={activeId} label={activeName}>
                      {game && <GameHost entry={game} best={best[game.id]} onReport={onReport} />}
                      {app && <app.App />}
                    </ItemView>
                  ) : (
                    <FolderView best={best} returnTo={returnTo} onSelect={setActiveId} />
                  )}
                </div>
              </Dialog.Content>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </Dialog.Portal>
  );
}
