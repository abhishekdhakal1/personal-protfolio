import { motion, useScroll, useSpring } from "framer-motion";

// Hairline scroll progress at the very top edge.
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-px" aria-hidden="true">
      <motion.div
        className="h-full origin-left bg-primary"
        style={{ scaleX: smoothProgress }}
      />
    </div>
  );
}
