import { useCallback, useRef, useState } from "react";
import type { GameId } from "./types";

const STORAGE_KEY = "arcade:best";

const LOWER_WINS: Record<GameId, boolean> = {
  snake: false,
  "2048": false,
  memory: true,
  reflex: true,
};

export type BestScores = Record<GameId, number | null>;

function isScore(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function readScores(): BestScores {
  const scores: BestScores = { snake: null, "2048": null, memory: null, reflex: null };
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    if (typeof stored !== "object" || stored === null) return scores;
    const entries = stored as Record<string, unknown>;
    for (const id of Object.keys(scores) as GameId[]) {
      const value = entries[id];
      if (isScore(value)) scores[id] = value;
    }
  } catch {
    // Storage blocked or corrupt: start from an empty scoreboard.
  }
  return scores;
}

function writeScores(scores: BestScores) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // Storage blocked or full: scores still last until the page is closed.
  }
}

export function useBestScores() {
  const [best, setBest] = useState(readScores);
  const latest = useRef(best);

  const report = useCallback((id: GameId, value: number) => {
    if (!isScore(value)) return;
    const previous = latest.current[id];
    if (previous !== null && (LOWER_WINS[id] ? value >= previous : value <= previous)) return;

    latest.current = { ...latest.current, [id]: value };
    writeScores(latest.current);
    setBest(latest.current);
  }, []);

  return { best, report };
}
