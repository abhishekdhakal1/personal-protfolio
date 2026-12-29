import type { ButtonHTMLAttributes, ReactNode } from "react";

/** Shared game layout: stats and actions on top, board in the middle, hint below. */
export function GameFrame({
  stats,
  actions,
  hint,
  children,
}: {
  stats: ReactNode;
  actions?: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-2">{stats}</div>
        {actions}
      </div>
      {children}
      {hint && (
        <p className="text-center font-mono text-[11px] leading-relaxed text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-[72px] rounded-xl bg-surface px-3 py-1.5">
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <p className="font-display text-lg font-semibold leading-tight tabular-nums text-foreground">
        {value}
      </p>
    </div>
  );
}

export function GameButton({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "quiet" }) {
  const look =
    variant === "primary"
      ? "bg-primary text-primary-foreground hover:bg-accent-foreground"
      : "border border-border text-foreground hover:bg-surface";
  return (
    <button
      type="button"
      className={`inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl px-4 text-[13px] font-medium transition-[background-color,transform] duration-200 active:scale-[0.97] ${look} ${className}`}
      {...props}
    />
  );
}

/** Covers a board for start, pause and game-over states. The parent must be `relative`. */
export function BoardOverlay({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-2xl bg-background/85 p-6 text-center">
      {children}
    </div>
  );
}
