import { profile } from "@/content/portfolio-data";
import { useTheme } from "../contexts/theme-context";
import { scrollToSection, scrollToTop } from "../lib/smooth-scroll";
import { ArrowUpRight } from "lucide-react";

const FOOTER_LINKS = [
  { id: "about", label: "About" },
  { id: "work", label: "Work" },
  { id: "toolkit", label: "Toolkit" },
  { id: "contact", label: "Contact" },
];

export function SiteFooter() {
  const year = new Date().getFullYear();
  const { theme, toggleTheme } = useTheme();

  const elsewhere = [
    { label: "GitHub", href: profile.socialLinks.github },
    { label: "LinkedIn", href: profile.socialLinks.linkedin },
    { label: "Instagram", href: profile.socialLinks.instagram },
    { label: "Website", href: profile.website },
  ];

  return (
    <footer className="relative overflow-hidden border-t border-border">
      <div className="site-container pb-12 pt-14">
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-display text-2xl font-semibold tracking-[-0.03em] text-foreground-strong">
              Abhishek Dhakal<span className="text-primary">.</span>
            </p>
            <p className="mt-3 max-w-[28ch] text-[14px] leading-[1.7] text-muted-foreground">
              Electronics &amp; full-stack engineer in Kathmandu, Nepal.
            </p>
          </div>

          <div className="md:col-span-3 md:col-start-7">
            <p className="eyebrow text-faint">Explore</p>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      scrollToSection(`#${link.id}`);
                    }}
                    className="link-underline text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground-strong"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="eyebrow text-faint">Elsewhere</p>
            <ul className="mt-4 space-y-2.5">
              {elsewhere.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-underline inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground-strong"
                  >
                    {link.label}
                    <ArrowUpRight size={12} strokeWidth={1.75} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11px] tracking-[0.08em] text-faint">
            © {year} Abhishek Dhakal · Kathmandu, Nepal
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={toggleTheme}
              className="eyebrow transition-colors duration-200 hover:text-foreground-strong"
            >
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </button>
            <button
              type="button"
              onClick={scrollToTop}
              className="eyebrow transition-colors duration-200 hover:text-foreground-strong"
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden">
        <p className="-mb-[0.06em] translate-y-[0.06em] whitespace-nowrap font-display text-[18.5vw] font-semibold leading-[0.74] tracking-[-0.06em] text-foreground/[0.045]">
          ABHISHEK
        </p>
      </div>
    </footer>
  );
}
