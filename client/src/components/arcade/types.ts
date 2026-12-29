export type GameId = "snake" | "2048" | "memory" | "reflex";

/** Apps are listed under their file names. */
export type AppId = "dsa_solver.app" | "terminal.sh" | "cad_viewer.app" | "mobile_dev.app";

export interface GameProps {
  /** Best result so far, or null when the game has never been finished. */
  best: number | null;
  /** Report a result. The shell decides whether it is a new best and persists it. Stable reference. */
  onScore: (value: number) => void;
}
