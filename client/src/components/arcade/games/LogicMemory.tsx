import { useEffect, useReducer, useRef, useState } from "react";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { GameProps } from "../types";
import { BoardOverlay, GameButton, GameFrame, Stat } from "../ui";
import { shouldIgnoreKey } from "./controls";

const COLUMNS = 4;
const MISMATCH_MS = 750;
const WIN_DELAY_MS = 650;

const KINDS = ["resistor", "microcontroller", "terminal", "chip", "binary", "wifi"] as const;
type Kind = (typeof KINDS)[number];

const LABELS: Record<Kind, string> = {
  resistor: "Resistor",
  microcontroller: "Microcontroller",
  terminal: "Terminal",
  chip: "Chip",
  binary: "Binary",
  wifi: "Wi-Fi",
};

const GLYPHS: Record<Kind, ReactNode> = {
  resistor: <path d="M2 12h3l1.5-4 3 8 3-8 3 8 3-8 1.5 4h2" />,
  // A dev board: USB socket on top, pin headers down both sides, small chip inside.
  microcontroller: (
    <>
      <rect x="4" y="2.5" width="16" height="19" rx="2" />
      <path d="M9 2.5V6h6V2.5" />
      <rect x="9.5" y="10.5" width="5" height="5" rx="0.5" />
      <path d="M6.75 9h.01M6.75 12h.01M6.75 15h.01M6.75 18h.01M17.25 9h.01M17.25 12h.01M17.25 15h.01M17.25 18h.01" />
    </>
  ),
  terminal: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <path d="m7 9.5 3 2.5-3 2.5M12.5 15H17" />
    </>
  ),
  chip: (
    <>
      <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />
      <path d="M9.5 6.5V3M14.5 6.5V3M9.5 21v-3.5M14.5 21v-3.5M6.5 9.5H3M6.5 14.5H3M21 9.5h-3.5M21 14.5h-3.5" />
    </>
  ),
  binary: (
    <>
      <rect x="4.5" y="4" width="5" height="7" rx="2.5" />
      <path d="M14.5 5.5l2-1.5v7M14.5 11h4M5.5 14.5l2-1.5v7M5.5 20h4" />
      <rect x="14" y="13" width="5" height="7" rx="2.5" />
    </>
  ),
  wifi: (
    <path d="M3 9.5a13 13 0 0 1 18 0M6.2 13a8.4 8.4 0 0 1 11.6 0M9.3 16.3a4 4 0 0 1 5.4 0M12 19.5h.01" />
  ),
};

interface State {
  round: number;
  deck: Kind[];
  /** Indexes of the unmatched cards currently face up. */
  open: number[];
  matched: Kind[];
  moves: number;
  message: string;
}

type Action = { type: "flip"; index: number } | { type: "hide" } | { type: "deal"; deck: Kind[] };

function shuffledDeck(): Kind[] {
  const deck: Kind[] = [...KINDS, ...KINDS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function createState(): State {
  return { round: 0, deck: shuffledDeck(), open: [], matched: [], moves: 0, message: "" };
}

function reducer(state: State, action: Action): State {
  if (action.type === "deal") {
    return {
      round: state.round + 1,
      deck: action.deck,
      open: [],
      matched: [],
      moves: 0,
      message: "New game. All cards face down.",
    };
  }
  if (action.type === "hide") return { ...state, open: [] };

  const { index } = action;
  const kind = state.deck[index];
  if (state.open.length === 2 || state.open.includes(index) || state.matched.includes(kind)) {
    return state;
  }
  if (state.open.length === 0) {
    return { ...state, open: [index], message: `${LABELS[kind]}.` };
  }

  const first = state.deck[state.open[0]];
  const moves = state.moves + 1;
  if (first !== kind) {
    return {
      ...state,
      moves,
      open: [...state.open, index],
      message: `${LABELS[first]} and ${LABELS[kind]} do not match.`,
    };
  }

  const matched = [...state.matched, kind];
  return {
    ...state,
    moves,
    open: [],
    matched,
    message:
      matched.length === KINDS.length
        ? `All pairs found in ${moves} moves.`
        : `${LABELS[kind]} pair found.`,
  };
}

function nextIndex(index: number, key: string, count: number): number | null {
  const column = index % COLUMNS;
  switch (key) {
    case "ArrowLeft":
      return column > 0 ? index - 1 : index;
    case "ArrowRight":
      return column < COLUMNS - 1 ? index + 1 : index;
    case "ArrowUp":
      return index >= COLUMNS ? index - COLUMNS : index;
    case "ArrowDown":
      return index + COLUMNS < count ? index + COLUMNS : index;
    default:
      return null;
  }
}

const FACE =
  "absolute inset-0 flex items-center justify-center rounded-xl border [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";

export default function LogicMemory({ best, onScore }: GameProps) {
  const reduced = useReducedMotion() ?? false;
  const [state, dispatch] = useReducer(reducer, undefined, createState);
  const [showWin, setShowWin] = useState(false);
  const { round, deck, open, matched, moves, message } = state;
  const won = matched.length === KINDS.length;

  const cardsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const cursorRef = useRef(0);
  const reportedRef = useRef(false);

  const deal = () => {
    cursorRef.current = 0;
    dispatch({ type: "deal", deck: shuffledDeck() });
  };

  useEffect(() => {
    if (open.length < 2) return;
    const timer = window.setTimeout(() => dispatch({ type: "hide" }), MISMATCH_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!won) {
      reportedRef.current = false;
    } else if (!reportedRef.current) {
      reportedRef.current = true;
      onScore(moves);
    }
  }, [won, moves, onScore]);

  // Lets the last card finish turning before the result covers it.
  useEffect(() => {
    if (!won) return;
    const timer = window.setTimeout(() => setShowWin(true), WIN_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      setShowWin(false);
    };
  }, [won]);

  useEffect(() => {
    if (round > 0) cardsRef.current[0]?.focus({ preventScroll: true });
  }, [round]);

  useEffect(() => {
    if (showWin) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreKey(event)) return;
      const cards = cardsRef.current;
      const current = cursorRef.current;
      const next = nextIndex(current, event.key, cards.length);
      if (next === null) return;
      event.preventDefault();
      // The first arrow press from elsewhere only brings focus to the grid.
      const inGrid = document.activeElement === cards[current];
      cards[inGrid ? next : current]?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showWin]);

  return (
    <GameFrame
      stats={
        <>
          <Stat label="Moves" value={moves} />
          <Stat label="Best" value={best ?? "--"} />
        </>
      }
      actions={
        <GameButton variant="quiet" onClick={deal}>
          New game
        </GameButton>
      }
      hint="Find the six pairs in as few moves as you can. Arrow keys move, Enter flips."
    >
      <div className="relative mx-auto w-full max-w-[min(100%,440px,69dvh)]">
        <div
          key={round}
          role="group"
          aria-label="Memory cards, 4 columns by 3 rows"
          className="grid grid-cols-4 gap-2"
        >
          {deck.map((kind, index) => {
            const isMatched = matched.includes(kind);
            const faceUp = isMatched || open.includes(index);
            const status = faceUp
              ? `${LABELS[kind]}${isMatched ? ", matched" : ""}`
              : "face down";
            return (
              <button
                key={index}
                ref={(node) => {
                  cardsRef.current[index] = node;
                }}
                type="button"
                // Not `disabled`: that would drop keyboard focus on every flip.
                // The reducer ignores presses on these cards.
                aria-disabled={faceUp}
                aria-label={`Card ${index + 1}, ${status}`}
                onFocus={() => {
                  cursorRef.current = index;
                }}
                onClick={() => {
                  // Safari does not focus a button when it is clicked.
                  cursorRef.current = index;
                  dispatch({ type: "flip", index });
                }}
                className={`relative aspect-square w-full touch-manipulation select-none rounded-xl ${
                  faceUp ? "cursor-default" : "cursor-pointer"
                }`}
              >
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-0 block"
                  style={{ transformStyle: "preserve-3d", transformPerspective: 700 }}
                  initial={false}
                  animate={{ rotateY: faceUp ? 180 : 0 }}
                  transition={{ duration: reduced ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span className={`${FACE} border-border bg-surface hover:bg-surface-raised`}>
                    <span className="h-3 w-3 rounded-full border-2 border-clay" />
                  </span>
                  <span
                    className={`${FACE} [transform:rotateY(180deg)] ${
                      isMatched
                        ? "border-transparent bg-accent text-accent-foreground"
                        : "border-primary bg-background text-foreground"
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-1/2 w-1/2"
                    >
                      {GLYPHS[kind]}
                    </svg>
                  </span>
                </motion.span>
              </button>
            );
          })}
        </div>

        {showWin && (
          <BoardOverlay>
            <p className="font-display text-2xl font-semibold text-foreground">
              All pairs found
            </p>
            <p className="text-sm text-muted-foreground">{moves} moves</p>
            <GameButton autoFocus onClick={deal}>
              Play again
            </GameButton>
          </BoardOverlay>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {message}
      </p>
    </GameFrame>
  );
}
