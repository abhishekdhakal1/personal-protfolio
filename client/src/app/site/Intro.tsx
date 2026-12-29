import { useEffect, useState } from "react";
import { animate, motion } from "framer-motion";

interface IntroProps {
  onComplete: () => void;
}

// Short, quiet opening veil: name, counter, hairline progress. No spinner, no chrome.
export function Intro({ onComplete }: IntroProps) {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    let finished = false;
    const controls = animate(0, 100, {
      duration: 0.8,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (value) => setPercent(Math.round(value)),
      onComplete: () => {
        finished = true;
        onComplete();
      },
    });

    // Safety net in case the tab was backgrounded and rAF is throttled.
    const fallback = window.setTimeout(() => {
      if (!finished) onComplete();
    }, 1400);

    return () => {
      controls.stop();
      window.clearTimeout(fallback);
    };
  }, [onComplete]);

  return (
    <motion.div
      className="fixed inset-0 z-[200] flex flex-col justify-end bg-background px-6 pb-8 sm:px-10 sm:pb-10"
      initial={{ y: 0 }}
      exit={{ y: "-100%", transition: { duration: 0.55, ease: [0.76, 0, 0.24, 1] } }}
    >
      <div className="flex items-end justify-between gap-6">
        <div>
          <p className="eyebrow mb-2 text-faint">Portfolio — 2026</p>
          <p className="font-display text-2xl font-semibold tracking-[-0.03em] text-foreground-strong sm:text-3xl">
            Abhishek Dhakal
          </p>
        </div>
        <span className="font-mono text-sm tabular-nums text-muted-foreground">
          {String(percent).padStart(3, "0")}
        </span>
      </div>

      <div className="mt-6 h-px w-full overflow-hidden bg-border">
        <div
          className="h-full bg-primary transition-[width] duration-100 ease-linear"
          style={{ width: `${percent}%` }}
        />
      </div>
    </motion.div>
  );
}
