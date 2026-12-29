import { useState } from "react";
import { Arcade } from "@/components/arcade/Arcade";
import { useSmoothScroll } from "../lib/smooth-scroll";
import { SiteHeader } from "./SiteHeader";
import { Hero } from "./Hero";
import { About } from "./About";
import { Work } from "./Work";
import { Toolkit } from "./Toolkit";
import { Contact } from "./Contact";
import { SiteFooter } from "./SiteFooter";
import { ScrollProgress } from "./ScrollProgress";

export function PortfolioPage() {
  useSmoothScroll();
  const [arcadeOpen, setArcadeOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      {/* Calm, poster-derived atmosphere: warm ember glow + film grain, no visual noise */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-background">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(55% 45% at 82% 6%, color-mix(in srgb, var(--primary) 11%, transparent) 0%, transparent 65%), radial-gradient(45% 40% at 6% 80%, color-mix(in srgb, var(--peach) 5%, transparent) 0%, transparent 70%), linear-gradient(180deg, var(--background) 0%, var(--background-deep) 100%)",
          }}
        />
        <div className="grain absolute inset-0 opacity-[0.05] mix-blend-soft-light" />
      </div>

      <div className="relative z-10">
        <ScrollProgress />
        <SiteHeader onOpenPlayground={() => setArcadeOpen(true)} />
        <main id="top">
          <Hero />
          <About />
          <Work />
          <Toolkit />
          <Contact />
        </main>
        <SiteFooter />
      </div>

      <Arcade open={arcadeOpen} onOpenChange={setArcadeOpen} />
    </div>
  );
}
