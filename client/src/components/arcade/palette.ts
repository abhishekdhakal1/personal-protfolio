import type { CSSProperties } from "react";

/** Raw values, for canvas drawing where CSS variables are not available. */
export const PALETTE = {
  cream: "#F5EFEA",
  sand: "#E8DDD4",
  sandDeep: "#DCCDC0",
  clay: "#C98E6F",
  terracotta: "#B85D3B",
  terracottaDeep: "#8E4525",
  charcoal: "#1C1B1A",
  muted: "#5C5550",
  line: "rgba(28, 27, 26, 0.12)",
} as const;

/**
 * Re-points the site's theme tokens at the arcade palette for everything inside
 * the window, so utilities such as `bg-surface` stay cream in dark mode too.
 */
export const ARCADE_THEME = {
  colorScheme: "light",
  "--background": PALETTE.cream,
  "--foreground": PALETTE.charcoal,
  "--foreground-strong": PALETTE.charcoal,
  "--surface": PALETTE.sand,
  "--surface-raised": PALETTE.sandDeep,
  "--primary": PALETTE.terracotta,
  "--primary-foreground": "#FFFFFF",
  "--muted-foreground": PALETTE.muted,
  "--clay": PALETTE.clay,
  "--accent": "rgba(184, 93, 59, 0.12)",
  "--accent-foreground": PALETTE.terracottaDeep,
  "--border": PALETTE.line,
  "--ring": PALETTE.terracotta,
  // Makes rounded-xl 12px and rounded-2xl 16px.
  "--radius": "0.5rem",
} as CSSProperties;
