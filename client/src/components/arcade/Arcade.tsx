import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence } from "framer-motion";
import { getLenis } from "@/app/lib/smooth-scroll";
import { ArcadeWindow } from "./ArcadeWindow";
import { FolderIcon } from "./icons";
import { useBestScores } from "./useBestScores";

const NON_TEXT_INPUTS = "[type=range], [type=checkbox], [type=radio], [type=button]";

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      (target.matches("input, textarea, select") && !target.matches(NON_TEXT_INPUTS)))
  );
}

/** Ctrl+K (Cmd+K on a Mac), or the ` / ~ key. */
function isToggleShortcut(event: KeyboardEvent) {
  const { key, ctrlKey, metaKey, altKey, shiftKey } = event;
  if (key.toLowerCase() === "k") return (ctrlKey || metaKey) && !altKey && !shiftKey;
  // Some layouts need AltGr for "~", which Windows reports as Ctrl+Alt.
  return (key === "~" && !metaKey) || (key === "`" && !ctrlKey && !metaKey && !altKey);
}

export function Arcade({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { best, report } = useBestScores();
  const cornerRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  // Runs before Radix moves focus into the window, so this is still the opener.
  useLayoutEffect(() => {
    if (!open) return;
    const focused = document.activeElement;
    triggerRef.current =
      focused instanceof HTMLElement && focused !== document.body ? focused : null;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    getLenis()?.stop();
    return () => getLenis()?.start();
  }, [open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || !isToggleShortcut(event) || isTyping(event.target)) return;
      // Closing the mobile menu restarts scrolling, so the two must not be open together.
      if (document.getElementById("mobile-navigation")) return;
      event.preventDefault();
      if (!event.repeat) onOpenChange(!open);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const restoreFocus = useCallback(() => {
    const trigger = triggerRef.current;
    triggerRef.current = null;
    trigger?.focus({ preventScroll: true });
    // The opener may be gone (mobile menu item) or hidden by a resize.
    if (!trigger || document.activeElement !== trigger) {
      cornerRef.current?.focus({ preventScroll: true });
    }
  }, []);

  return (
    <>
      {/* The header lives in a lower stacking context, so its open mobile menu cannot cover
          this button. Hide the button for as long as the menu is on screen instead. */}
      <button
        ref={cornerRef}
        type="button"
        onClick={() => onOpenChange(true)}
        aria-label="Open arcade folder"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts="Control+K"
        className="group fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-40 inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-[14px] border border-border bg-surface-raised text-foreground transition duration-200 hover:-translate-y-0.5 hover:text-foreground-strong max-md:[body:has(#mobile-navigation)_&]:invisible"
      >
        <FolderIcon />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-full mr-2 hidden rounded-lg border border-border bg-surface-raised px-2 py-1 font-mono text-[11px] leading-tight text-muted-foreground opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 md:block"
        >
          arcade/
        </span>
      </button>

      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <AnimatePresence>
          {open && (
            <ArcadeWindow
              key="arcade-window"
              best={best}
              onReport={report}
              onRestoreFocus={restoreFocus}
            />
          )}
        </AnimatePresence>
      </Dialog.Root>
    </>
  );
}
