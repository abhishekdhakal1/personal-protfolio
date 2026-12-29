import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { profile } from "@/content/portfolio-data";
import { scrollToSection } from "../lib/smooth-scroll";
import { EASE } from "./Reveal";

const HEADLINE: Array<{ text: string; accent?: boolean }> = [
  { text: "Building at the" },
  { text: "intersection of" },
  { text: "hardware &" },
  { text: "software.", accent: true },
];

interface TileMotionProps {
  reduce: boolean;
  delay: number;
  restRotate: number;
  children: React.ReactNode;
  className?: string;
}

// Entrance + hover micro-interaction for each collage tile (parallax lives on the outer wrapper).
function TileMotion({ reduce, delay, restRotate, children, className }: TileMotionProps) {
  return (
    <motion.div
      className={className}
      initial={
        reduce
          ? false
          : { opacity: 0, y: 36, scale: 0.94, rotate: restRotate + (restRotate >= 0 ? 5 : -5) }
      }
      animate={{ opacity: 1, y: 0, scale: 1, rotate: restRotate }}
      transition={
        reduce
          ? { duration: 0 }
          : { type: "spring", stiffness: 110, damping: 18, delay }
      }
      whileHover={reduce ? undefined : { scale: 1.025, rotate: restRotate * 0.2 }}
    >
      {children}
    </motion.div>
  );
}

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = Boolean(useReducedMotion());

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const yPortrait = useTransform(scrollYProgress, [0, 1], [0, -24]);
  const yTerracotta = useTransform(scrollYProgress, [0, 1], [0, -56]);
  const yPeach = useTransform(scrollYProgress, [0, 1], [0, 18]);
  const yCode = useTransform(scrollYProgress, [0, 1], [0, -40]);

  const fade = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, delay, ease: EASE },
        };

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[100svh] items-center overflow-hidden pb-20 pt-28 sm:pb-24 lg:pt-32"
    >
      <div className="site-container relative z-10 grid w-full grid-cols-1 items-center gap-x-8 gap-y-16 lg:grid-cols-12">
        {/* Copy */}
        <div className="lg:col-span-7">
          <motion.p className="eyebrow flex items-center gap-3" {...fade(0.16)}>
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
            Kathmandu, Nepal · Open to work
          </motion.p>

          <h1
            className="display-xl mt-7 text-foreground-strong"
            aria-label="Building at the intersection of hardware and software."
          >
            {HEADLINE.map((line, index) => (
              <span
                key={line.text}
                className="-mb-[0.12em] block overflow-hidden pb-[0.12em]"
              >
                <motion.span
                  className={`block will-change-transform ${line.accent ? "text-primary" : ""}`}
                  initial={reduce ? false : { y: "112%" }}
                  animate={{ y: "0%" }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { duration: 0.85, delay: 0.22 + index * 0.09, ease: EASE }
                  }
                >
                  {line.text}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            className="mt-7 max-w-[54ch] text-pretty text-[17px] leading-[1.7] text-muted-foreground sm:text-[18px]"
            {...fade(0.58)}
          >
            I&apos;m Abhishek — an electronics engineering student and full-stack developer. I
            build fast, thoughtful web products and connect them to the physical world through
            embedded systems and IoT.
          </motion.p>

          <motion.div
            className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4"
            {...fade(0.68)}
          >
            <a
              href="#work"
              onClick={(event) => {
                event.preventDefault();
                scrollToSection("#work");
              }}
              className="group inline-flex items-center gap-2.5 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-all duration-300 hover:-translate-y-0.5 hover:bg-peach"
            >
              Explore my work
              <ArrowDown
                size={16}
                strokeWidth={1.75}
                className="transition-transform duration-300 group-hover:translate-y-0.5"
              />
            </a>
            <a
              href="#contact"
              onClick={(event) => {
                event.preventDefault();
                scrollToSection("#contact");
              }}
              className="link-underline text-sm font-medium text-foreground transition-colors duration-200 hover:text-primary"
            >
              Get in touch
              <ArrowUpRight size={15} strokeWidth={1.75} />
            </a>
          </motion.div>

          <motion.div
            className="mt-11 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-6"
            {...fade(0.78)}
          >
            {[
              { label: "GitHub", href: profile.socialLinks.github },
              { label: "LinkedIn", href: profile.socialLinks.linkedin },
              { label: "Instagram", href: profile.socialLinks.instagram },
              { label: "Email", href: profile.socialLinks.email },
            ].map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={link.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                className="link-underline text-[13px] text-muted-foreground transition-colors duration-200 hover:text-foreground-strong"
              >
                {link.label}
              </a>
            ))}
          </motion.div>
        </div>

        {/* Collage — Pinterest-style pin cluster in the poster palette */}
        <div className="relative mx-auto h-[460px] w-full max-w-[460px] sm:h-[540px] lg:col-span-5 lg:h-[580px] lg:max-w-[520px] lg:justify-self-end">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl"
          />

          {/* Portrait */}
          <motion.div
            className="absolute left-0 top-[5%] z-20 w-[57%]"
            style={{ y: reduce ? 0 : yPortrait }}
          >
            <TileMotion reduce={reduce} delay={0.34} restRotate={-2.5}>
              <div className="aspect-[4/5] overflow-hidden rounded-[30px] bg-surface ring-1 ring-border">
                <img
                  src={profile.profileImage}
                  alt={`Portrait of ${profile.name}`}
                  className="h-full w-full object-cover"
                  loading="eager"
                />
              </div>
            </TileMotion>
          </motion.div>

          {/* Terracotta statement tile — links to GitHub */}
          <motion.div
            className="absolute right-0 top-0 z-30 w-[47%]"
            style={{ y: reduce ? 0 : yTerracotta }}
          >
            <TileMotion reduce={reduce} delay={0.44} restRotate={5}>
              <a
                href={`${profile.socialLinks.github}?tab=repositories`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex aspect-square flex-col justify-between rounded-[28px] bg-primary p-5 text-primary-foreground"
                aria-label="View public repositories on GitHub"
              >
                <span className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] opacity-80">
                  Open source
                  <ArrowUpRight size={14} strokeWidth={1.75} />
                </span>
                <span>
                  <span className="block font-display text-5xl font-semibold leading-none tracking-[-0.05em] sm:text-6xl">
                    {profile.stats.publicRepos}
                  </span>
                  <span className="mt-2 block font-mono text-[10px] uppercase tracking-[0.12em] opacity-80">
                    repos on GitHub
                  </span>
                </span>
              </a>
            </TileMotion>
          </motion.div>

          {/* Peach focus tile */}
          <motion.div
            className="absolute bottom-[8%] left-0 z-30 w-[42%]"
            style={{ y: reduce ? 0 : yPeach }}
          >
            <TileMotion reduce={reduce} delay={0.54} restRotate={-3.5}>
              <div className="flex aspect-[1.05/1] flex-col justify-between rounded-[26px] bg-peach p-5 text-[#1A0E08]">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] opacity-70">
                  Focus
                </span>
                <span className="font-display text-[1.2rem] font-semibold leading-[1.04] tracking-[-0.03em] sm:text-[1.4rem]">
                  Web × Embedded × AI
                </span>
              </div>
            </TileMotion>
          </motion.div>

          {/* Code tile */}
          <motion.div
            className="absolute bottom-[2%] right-0 z-40 w-[56%]"
            style={{ y: reduce ? 0 : yCode }}
          >
            <TileMotion reduce={reduce} delay={0.64} restRotate={-4}>
              <div className="overflow-hidden rounded-[24px] border border-border bg-surface p-4 sm:p-5">
                <pre className="whitespace-pre font-mono text-[9px] leading-[1.8] text-muted-foreground sm:text-[11px]">
                  <code>
                    <span className="text-peach">const</span> abhishek = {"{"}
                    {"\n  "}role: <span className="text-foreground-strong">&quot;Full-Stack Dev&quot;</span>,
                    {"\n  "}base: <span className="text-foreground-strong">&quot;Kathmandu&quot;</span>,
                    {"\n  "}stack: <span className="text-foreground-strong">&quot;React · Node&quot;</span>,
                    {"\n  "}focus: <span className="text-primary">&quot;AI × IoT&quot;</span>,
                    {"\n"}
                    {"}"};
                  </code>
                </pre>
              </div>
            </TileMotion>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
