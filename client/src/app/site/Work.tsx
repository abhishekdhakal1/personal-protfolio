import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { profile, repositories } from "@/content/portfolio-data";
import type { Repository } from "@/content/portfolio-data";
import { EASE, Reveal } from "./Reveal";

const TONES: Record<Repository["tone"], string> = {
  terracotta: "bg-primary text-primary-foreground",
  peach: "bg-peach text-[#1A0E08]",
  clay: "bg-clay text-[#FFF8F3]",
  ink: "bg-surface-raised text-peach",
  sand: "bg-[#CDB8A6] text-[#1A0E08]",
};

function RepoCover({ repo, large }: { repo: Repository; large: boolean }) {
  return (
    <div
      className={`relative overflow-hidden ${TONES[repo.tone]} ${
        large ? "h-56 sm:h-72" : "h-44 sm:h-48"
      }`}
    >
      {/* Quiet outline motifs, like cropped pin shapes */}
      <div className="pointer-events-none absolute -right-14 -top-16 h-52 w-52 rounded-full border border-current opacity-20 transition-transform duration-700 ease-out group-hover:-translate-x-2 group-hover:scale-110" />
      <div className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full border border-current opacity-10" />

      <div className="relative flex h-full flex-col justify-between p-6 sm:p-7">
        <div className="flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.16em] opacity-80">
          <span>{repo.category}</span>
          <span>{repo.year}</span>
        </div>
        <div className="flex items-end justify-between gap-4">
          <span
            className={`font-display font-semibold leading-[0.78] tracking-[-0.06em] transition-transform duration-700 ease-out group-hover:scale-[1.05] ${
              large ? "text-[5.5rem] sm:text-[7rem]" : "text-[4.25rem] sm:text-[4.75rem]"
            }`}
          >
            {repo.mark}
          </span>
          <span className="pb-1 text-right font-mono text-[11px] uppercase tracking-[0.14em] opacity-80">
            {repo.language}
          </span>
        </div>
      </div>
    </div>
  );
}

function RepoCard({
  repo,
  index,
  large,
  reduce,
}: {
  repo: Repository;
  index: number;
  large: boolean;
  reduce: boolean;
}) {
  return (
    <motion.article
      whileHover={reduce ? undefined : { y: -6 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="group flex h-full flex-col overflow-hidden rounded-[28px] border border-border bg-surface transition-colors duration-500 hover:border-primary/45"
    >
      <RepoCover repo={repo} large={large} />

      <div className="flex flex-1 flex-col p-7 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="eyebrow text-primary">{String(index + 1).padStart(2, "0")}</span>
          <span className="h-px w-6 bg-border" />
          <span className="eyebrow">{repo.category}</span>
        </div>

        <h3
          className={`mt-4 font-display font-semibold leading-[1.04] tracking-[-0.03em] text-foreground-strong ${
            large ? "text-[1.85rem] sm:text-[2.2rem]" : "text-[1.65rem] sm:text-[1.85rem]"
          }`}
        >
          <a
            href={repo.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors duration-300 hover:text-primary"
          >
            {repo.title}
          </a>
        </h3>

        <p className="mt-4 max-w-[54ch] text-[15px] leading-[1.72] text-muted-foreground">
          {repo.description}
        </p>

        <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2 font-mono text-[11px] uppercase tracking-[0.1em] text-faint">
          {repo.stack.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <div className="mt-auto">
          <div className="mt-8 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-t border-border pt-5">
            <a
              href={repo.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline text-sm font-medium text-foreground-strong transition-colors duration-200 hover:text-primary"
            >
              View repository
              <ArrowUpRight size={14} strokeWidth={1.75} />
            </a>

            {repo.demoUrl && (
              <a
                href={repo.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="link-underline text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-primary"
              >
                Live demo
                <ArrowUpRight size={14} strokeWidth={1.75} />
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function Work() {
  const reduce = Boolean(useReducedMotion());

  return (
    <section id="work" className="section-padding">
      <div className="site-container">
        <div className="mb-16 flex flex-col gap-8 md:mb-20 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <Reveal>
              <p className="eyebrow">02 — Selected work</p>
            </Reveal>
            <Reveal delay={0.08}>
              <h2 className="display-lg mt-6 text-balance text-foreground-strong">
                Open-source work, built in public.
              </h2>
            </Reveal>
          </div>

          <Reveal delay={0.16} className="lg:max-w-sm lg:pb-2">
            <p className="text-[15px] leading-[1.72] text-muted-foreground">
              A few repositories I&apos;m proud of — spanning full-stack web apps, embedded AI,
              and signal processing.
            </p>
            <a
              href={`${profile.socialLinks.github}?tab=repositories`}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline eyebrow mt-5 inline-flex items-center gap-1.5 text-foreground transition-colors duration-200 hover:text-primary"
            >
              All {profile.stats.publicRepos} repositories
              <ArrowUpRight size={13} strokeWidth={1.75} />
            </a>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:gap-7">
          {repositories.map((repo, index) => {
            const large = index < 2;
            const span = large
              ? index === 0
                ? "md:col-span-7"
                : "md:col-span-5"
              : "md:col-span-6";

            return (
              <Reveal
                key={repo.id}
                delay={large ? index * 0.08 : (index - 2) * 0.06}
                className={span}
              >
                <RepoCard repo={repo} index={index} large={large} reduce={reduce} />
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
