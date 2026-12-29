import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { profile } from "@/content/portfolio-data";
import { getLenis, scrollToSection, scrollToTop } from "../lib/smooth-scroll";
import { EASE } from "./Reveal";

const NAV_LINKS = [
  { id: "about", label: "About" },
  { id: "work", label: "Work" },
  { id: "toolkit", label: "Toolkit" },
  { id: "contact", label: "Contact" },
];

function useActiveSection() {
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    const sections = NAV_LINKS.map((link) => document.getElementById(link.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );

    const visible = new Set<string>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const current = NAV_LINKS.find((link) => visible.has(link.id));
        setActive(current ? current.id : "");
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return active;
}

export function SiteHeader({ onOpenPlayground }: { onOpenPlayground: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const active = useActiveSection();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const lenis = getLenis();
    if (menuOpen) {
      lenis?.stop();
      document.body.style.overflow = "hidden";
    } else {
      lenis?.start();
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const goTo = (id: string) => {
    const wasOpen = menuOpen;
    setMenuOpen(false);
    window.setTimeout(() => scrollToSection(`#${id}`), wasOpen ? 80 : 0);
  };

  // Closing the menu restarts Lenis, so the arcade has to open (and stop it) afterwards.
  const openPlayground = () => {
    const wasOpen = menuOpen;
    setMenuOpen(false);
    window.setTimeout(onOpenPlayground, wasOpen ? 80 : 0);
  };

  const handleBrand = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setMenuOpen(false);
    scrollToTop();
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
          scrolled || menuOpen
            ? "border-b border-border bg-background/80 backdrop-blur-xl"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        <div className="site-container flex h-[72px] items-center justify-between gap-6">
          <a
            href="#top"
            onClick={handleBrand}
            className="group inline-flex items-baseline gap-1.5 font-display text-[15px] font-semibold tracking-[-0.02em] text-foreground-strong"
            aria-label="Back to top"
          >
            Abhishek Dhakal
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary transition-transform duration-300 group-hover:scale-125" />
          </a>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => {
              const isActive = active === link.id;
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    goTo(link.id);
                  }}
                  className={`group relative text-[13px] font-medium transition-colors duration-200 ${
                    isActive
                      ? "text-foreground-strong"
                      : "text-muted-foreground hover:text-foreground-strong"
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute -bottom-1.5 left-0 h-px w-full origin-left bg-primary transition-transform duration-300 ${
                      isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </a>
              );
            })}
            <button
              type="button"
              onClick={openPlayground}
              aria-haspopup="dialog"
              className="group relative cursor-pointer text-[13px] font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground-strong"
            >
              Playground
              <span className="absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100" />
            </button>
          </nav>

          <div className="flex items-center gap-4">
            <a
              href={profile.socialLinks.github}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline eyebrow hidden items-center gap-1.5 text-muted-foreground transition-colors duration-200 hover:text-foreground-strong sm:inline-flex"
            >
              GitHub
              <ArrowUpRight size={13} strokeWidth={1.75} />
            </a>

            <button
              type="button"
              className="-mr-2 inline-flex h-10 w-10 items-center justify-center text-foreground-strong md:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
            >
              {menuOpen ? <X size={22} strokeWidth={1.75} /> : <Menu size={22} strokeWidth={1.75} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-navigation"
            data-lenis-prevent
            className="fixed inset-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-background/97 px-6 pb-10 pt-28 backdrop-blur-2xl md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <nav className="flex flex-col" aria-label="Mobile">
              {NAV_LINKS.map((link, index) => (
                <motion.a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    goTo(link.id);
                  }}
                  className="flex items-baseline justify-between border-b border-border py-5 font-display text-4xl font-semibold tracking-[-0.04em] text-foreground-strong transition-colors hover:text-primary"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.06 + index * 0.06, ease: EASE }}
                >
                  {link.label}
                  <span className="font-mono text-xs font-normal tracking-[0.16em] text-faint">
                    0{index + 1}
                  </span>
                </motion.a>
              ))}
              <motion.button
                type="button"
                onClick={openPlayground}
                aria-haspopup="dialog"
                className="flex w-full cursor-pointer items-baseline justify-between border-b border-border py-5 text-left font-display text-4xl font-semibold tracking-[-0.04em] text-foreground-strong transition-colors hover:text-primary"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.45,
                  delay: 0.06 + NAV_LINKS.length * 0.06,
                  ease: EASE,
                }}
              >
                Playground
                <span className="font-mono text-xs font-normal tracking-[0.16em] text-faint">
                  0{NAV_LINKS.length + 1}
                </span>
              </motion.button>
            </nav>

            <motion.div
              className="mt-auto space-y-4 pt-10"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.32, ease: EASE }}
            >
              <p className="eyebrow text-faint">Say hello</p>
              <a
                href={profile.socialLinks.email}
                className="block break-words font-display text-xl font-medium tracking-[-0.02em] text-foreground-strong transition-colors hover:text-primary"
              >
                {profile.email}
              </a>
              <a
                href={profile.socialLinks.github}
                target="_blank"
                rel="noopener noreferrer"
                className="link-underline eyebrow text-muted-foreground hover:text-foreground-strong"
              >
                github.com/{profile.handle}
                <ArrowUpRight size={13} />
              </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
