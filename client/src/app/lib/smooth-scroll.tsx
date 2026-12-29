import { useEffect } from "react";
import Lenis from "lenis";

// Single shared instance so nav anchors can drive the same smooth-scroll loop.
let lenisInstance: Lenis | null = null;

export function getLenis() {
  return lenisInstance;
}

export function scrollToSection(target: string) {
  const el = document.querySelector(target);
  if (!el) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lenis = getLenis();

  if (lenis && !reduce) {
    lenis.scrollTo(el as HTMLElement, { offset: -64, duration: 1.25 });
  } else {
    const top = (el as HTMLElement).getBoundingClientRect().top + window.scrollY - 64;
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  }
}

export function scrollToTop() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lenis = getLenis();
  if (lenis && !reduce) lenis.scrollTo(0, { duration: 1.1 });
  else window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}

// Inertia-based smooth scrolling synced to the rAF loop (disabled for reduced motion).
export function useSmoothScroll() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
    });
    lenisInstance = lenis;

    let frame = 0;
    function raf(time: number) {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    }
    frame = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
      lenisInstance = null;
    };
  }, []);
}
