import { skillGroups } from "@/content/portfolio-data";
import { Reveal } from "./Reveal";

export function Toolkit() {
  return (
    <section id="toolkit" className="section-padding">
      <div className="site-container">
        <div className="mb-14 grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-12 lg:items-end md:mb-16">
          <div className="lg:col-span-7">
            <Reveal>
              <p className="eyebrow">03 — Toolkit</p>
            </Reveal>
            <Reveal delay={0.08}>
              <h2 className="display-lg mt-6 text-balance text-foreground-strong">
                The tools behind the work.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.16} className="lg:col-span-5 lg:pb-2">
            <p className="max-w-[40ch] text-[15px] leading-[1.72] text-muted-foreground">
              A working stack refined across web apps, APIs, connected devices, and signal
              processing.
            </p>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 gap-x-14 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {skillGroups.map((group, index) => (
            <Reveal key={group.category} delay={index * 0.06}>
              <div className="flex items-baseline justify-between border-b border-border pb-3">
                <h3 className="eyebrow text-foreground-strong">{group.category}</h3>
                <span className="font-mono text-[11px] tracking-[0.14em] text-faint">
                  {group.index}
                </span>
              </div>
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2.5">
                {group.items.map((item) => (
                  <li
                    key={item}
                    className="text-[17px] leading-snug text-foreground/85 transition-all duration-200 hover:translate-x-0.5 hover:text-primary"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
