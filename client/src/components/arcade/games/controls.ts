import { useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

export type Direction = "up" | "down" | "left" | "right";

const DIRECTION_KEYS: Partial<Record<string, Direction>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};

const SWIPE_THRESHOLD = 24;

export function directionFromKey(event: KeyboardEvent): Direction | null {
  return DIRECTION_KEYS[event.code] ?? DIRECTION_KEYS[event.key] ?? null;
}

/** Browser shortcuts and typing in a field must never reach a game. */
export function shouldIgnoreKey(event: KeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return true;
  const { target } = event;
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches("input, textarea, select"))
  );
}

export function isOnButton(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest("button, a") !== null;
}

/**
 * Pointer handlers for a swipeable board. Fires as soon as the threshold is
 * crossed. With `continuous`, one drag can produce several swipes.
 */
export function useSwipe(onSwipe: (direction: Direction) => void, continuous = false) {
  const origin = useRef<{ id: number; x: number; y: number } | null>(null);

  const end = (event: ReactPointerEvent<HTMLElement>) => {
    if (origin.current?.id === event.pointerId) origin.current = null;
  };

  return {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      // Capturing the pointer would redirect the click away from an overlay button.
      if (!event.isPrimary || event.button !== 0 || isOnButton(event.target)) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      origin.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      const from = origin.current;
      if (!from || from.id !== event.pointerId) return;
      const dx = event.clientX - from.x;
      const dy = event.clientY - from.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return;

      origin.current = continuous
        ? { id: from.id, x: event.clientX, y: event.clientY }
        : null;
      if (Math.abs(dx) > Math.abs(dy)) onSwipe(dx > 0 ? "right" : "left");
      else onSwipe(dy > 0 ? "down" : "up");
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
  };
}
