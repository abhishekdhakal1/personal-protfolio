import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { GameProps } from "../types";
import { GameFrame, Stat } from "../ui";
import { isOnButton, shouldIgnoreKey } from "./controls";

const MIN_WAIT_MS = 1200;
const MAX_WAIT_MS = 3500;
const AVERAGE_OF = 5;
/** Stops a double tap on the signal from starting the next round by accident. */
const RESULT_GUARD_MS = 300;

type Phase = "idle" | "waiting" | "ready" | "result" | "early";

const SURFACE: Record<Phase, string> = {
  idle: "bg-surface text-foreground",
  waiting: "bg-surface-raised text-foreground",
  ready: "bg-primary text-primary-foreground",
  result: "bg-surface text-foreground",
  early: "bg-accent text-accent-foreground",
};

const formatMs = (value: number | null) => (value === null ? "--" : `${value} ms`);

export default function ReflexPing({ best, onScore }: GameProps) {
  const reduced = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<Phase>("idle");
  const [times, setTimes] = useState<number[]>([]);

  const surfaceRef = useRef<HTMLButtonElement>(null);
  const phaseRef = useRef<Phase>("idle");
  const timeoutRef = useRef(0);
  const rafRef = useRef(0);
  /** Null until the ready state is on screen. */
  const startedAtRef = useRef<number | null>(null);
  const endedAtRef = useRef(-Infinity);
  const pointerHandledRef = useRef(false);

  const changePhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const cancelRound = useCallback(() => {
    window.clearTimeout(timeoutRef.current);
    cancelAnimationFrame(rafRef.current);
    startedAtRef.current = null;
  }, []);

  const press = useCallback(() => {
    const now = performance.now();
    const current = phaseRef.current;

    if (current === "waiting" || current === "ready") {
      const startedAt = startedAtRef.current;
      cancelRound();
      endedAtRef.current = now;
      if (current === "waiting" || startedAt === null) {
        changePhase("early");
        return;
      }
      const ms = Math.round(now - startedAt);
      setTimes((previous) => [...previous, ms].slice(-AVERAGE_OF));
      changePhase("result");
      onScore(ms);
      return;
    }

    if (now - endedAtRef.current < RESULT_GUARD_MS) return;
    cancelRound();
    changePhase("waiting");
    timeoutRef.current = window.setTimeout(
      () => changePhase("ready"),
      MIN_WAIT_MS + Math.random() * (MAX_WAIT_MS - MIN_WAIT_MS),
    );
  }, [cancelRound, changePhase, onScore]);

  // The first frame callback runs just before the ready state is painted, the
  // second just after, so render time is not charged to the player.
  useLayoutEffect(() => {
    if (phase !== "ready") return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = requestAnimationFrame(() => {
        startedAtRef.current = performance.now();
      });
    });
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase]);

  useEffect(() => {
    const onVisibilityChange = () => {
      const inRound = phaseRef.current === "waiting" || phaseRef.current === "ready";
      if (!document.hidden || !inRound) return;
      cancelRound();
      changePhase("idle");
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      cancelRound();
    };
  }, [cancelRound, changePhase]);

  // Deferred a frame so the window can record what had focus before it opened.
  useEffect(() => {
    const raf = requestAnimationFrame(() =>
      surfaceRef.current?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const isPressKey = (event: KeyboardEvent) => {
      if (shouldIgnoreKey(event)) return false;
      if (event.key !== " " && event.key !== "Enter") return false;
      const { target } = event;
      const onSurface = target instanceof Node && surfaceRef.current?.contains(target);
      return onSurface || !isOnButton(target);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isPressKey(event)) return;
      event.preventDefault();
      if (!event.repeat) press();
    };
    // Some browsers click a button on Space keyup even if keydown was prevented.
    const onKeyUp = (event: KeyboardEvent) => {
      if (isPressKey(event)) event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [press]);

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    pointerHandledRef.current = true;
    press();
  };

  // Assistive technology can activate a button with a click and no pointer event.
  const onClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const alreadyHandled = pointerHandledRef.current;
    pointerHandledRef.current = false;
    if (!alreadyHandled && event.detail === 0) press();
  };

  const last = times.length > 0 ? times[times.length - 1] : null;
  const average =
    times.length > 0
      ? Math.round(times.reduce((sum, ms) => sum + ms, 0) / times.length)
      : null;

  const copy: Record<Phase, { title: string; detail: string }> = {
    idle: { title: "Press to start", detail: "Then press again when the panel turns terracotta." },
    waiting: { title: "Wait", detail: "Not yet." },
    ready: { title: "Now", detail: "Press." },
    result: { title: formatMs(last), detail: "Press for another round." },
    early: { title: "Too soon", detail: "Press to try again." },
  };
  const { title, detail } = copy[phase];

  return (
    <GameFrame
      stats={
        <>
          <Stat label="Last" value={formatMs(last)} />
          <Stat label="Best" value={formatMs(best)} />
          <Stat label="Average" value={formatMs(average)} />
        </>
      }
      hint={`Tap, click, Space or Enter. Average covers your last ${AVERAGE_OF} rounds.`}
    >
      <button
        ref={surfaceRef}
        type="button"
        aria-label={`Reaction panel. ${title}. ${detail}`}
        onPointerDown={onPointerDown}
        onClick={onClick}
        className={`relative flex h-[min(52dvh,360px)] w-full cursor-pointer touch-none select-none flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl p-6 text-center ${SURFACE[phase]}`}
      >
        {phase === "ready" && !reduced && (
          <motion.span
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 -ml-24 -mt-24 h-48 w-48 rounded-full bg-accent-foreground/40"
            initial={{ scale: 0.9 }}
            animate={{ scale: [0.9, 1.2, 0.9] }}
            transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
        <span className="relative font-display text-4xl font-semibold leading-tight tabular-nums">
          {title}
        </span>
        <span
          className={`relative text-sm ${
            phase === "ready" || phase === "early" ? "" : "text-muted-foreground"
          }`}
        >
          {detail}
        </span>
      </button>
      <p aria-live="polite" className="sr-only">
        {phase === "idle" ? "" : `${title}.`}
      </p>
    </GameFrame>
  );
}
