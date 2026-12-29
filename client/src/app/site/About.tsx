import { profile } from "@/content/portfolio-data";
import { Reveal } from "./Reveal";

const STATS = [
  { value: String(profile.stats.publicRepos).padStart(2, "0"), label: "Public repositories" },
  { value: String(profile.stats.languages).padStart(2, "0"), label: "Languages" },
  { value: String(profile.stats.domains).padStart(2, "0"), label: "Engineering domains" },
  { value: String(profile.stats.yearsBuilding).padStart(2, "0"), label: "Years building" },
];

export function About() {
  return (
    <section id="about" className="section-padding">
      <div className="site-container">
        <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Reveal>
              <p className="eyebrow">01 — About</p>
            </Reveal>
            <Reveal delay={0.08}>
              <h2 className="display-lg mt-6 max-w-[12ch] text-foreground-strong">
                From silicon to the browser.
              </h2>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="mt-7 max-w-[34ch] text-[15px] leading-[1.75] text-muted-foreground">
                Curious about how things work end to end — the chip, the signal, the API, and the
                interface. I care about clean systems and code that ships.
              </p>
            </Reveal>
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            <Reveal delay={0.1}>
              <p className="text-pretty text-[17px] leading-[1.78] text-foreground/90 sm:text-[18px]">
                {profile.bio}
              </p>
            </Reveal>

            <Reveal delay={0.16}>
              <blockquote className="mt-9 border-l-2 border-primary pl-5 font-display text-xl font-medium leading-[1.3] tracking-[-0.02em] text-foreground-strong sm:text-2xl">
                {profile.motto}
              </blockquote>
            </Reveal>

            <Reveal delay={0.22}>
              <dl className="mt-11 grid grid-cols-1 gap-x-10 gap-y-0 sm:grid-cols-2">
                <div className="border-t border-border py-5">
                  <dt className="eyebrow">Education</dt>
                  <dd className="mt-2.5 text-[15px] leading-[1.6] text-foreground">
                    {profile.education.degree}
                  </dd>
                  <dd className="mt-1 text-[13px] leading-[1.6] text-muted-foreground">
                    {profile.education.institute} · {profile.education.duration}
                  </dd>
                </div>

                <div className="border-t border-border py-5">
                  <dt className="eyebrow">Currently exploring</dt>
                  <dd className="mt-2.5 space-y-1.5">
                    {profile.focus.map((item) => (
                      <p
                        key={item}
                        className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-foreground/90"
                      >
                        <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-primary" />
                        {item}
                      </p>
                    ))}
                  </dd>
                </div>
              </dl>
            </Reveal>
          </div>
        </div>

        <div className="mt-20 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-border pt-10 md:grid-cols-4">
          {STATS.map((stat, index) => (
            <Reveal key={stat.label} delay={index * 0.07}>
              <p className="font-display text-4xl font-semibold leading-none tracking-[-0.04em] text-foreground-strong transition-colors duration-300 hover:text-primary sm:text-5xl">
                {stat.value}
              </p>
              <p className="eyebrow mt-3">{stat.label}</p>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.2}>
          <p className="eyebrow mt-8 text-faint">
            Snapshot from github.com/{profile.handle}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
