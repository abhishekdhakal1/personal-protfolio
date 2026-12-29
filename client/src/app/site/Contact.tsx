import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { profile } from "@/content/portfolio-data";
import { apiClient } from "@/utils/api";
import { Reveal } from "./Reveal";

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const EMPTY_FORM: FormState = { name: "", email: "", subject: "", message: "" };

const FIELD_CLASS =
  "w-full border-0 border-b border-border bg-transparent px-0 py-3 text-[16px] text-foreground-strong placeholder:text-faint transition-colors duration-300 focus:border-primary focus:outline-none focus-visible:outline-none";

export function Contact() {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setErrorMsg("Please fill in your name, email, and message.");
      setStatus("error");
      return;
    }

    setErrorMsg("");
    setStatus("loading");

    try {
      await apiClient.post("/messages", {
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setForm(EMPTY_FORM);
      setStatus("success");
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        "Something went wrong. Please try again, or email me directly.";
      setErrorMsg(message);
      setStatus("error");
    }
  };

  const socialLinks = [
    { label: "GitHub", href: profile.socialLinks.github },
    { label: "LinkedIn", href: profile.socialLinks.linkedin },
    { label: "Instagram", href: profile.socialLinks.instagram },
    { label: "Website", href: profile.website },
  ];

  return (
    <section id="contact" className="section-padding">
      <div className="site-container">
        <div className="grid grid-cols-1 gap-x-8 gap-y-16 lg:grid-cols-12">
          {/* Invitation */}
          <div className="lg:col-span-6">
            <Reveal>
              <p className="eyebrow">04 — Contact</p>
            </Reveal>
            <Reveal delay={0.08}>
              <h2 className="display-lg mt-6 max-w-[12ch] text-foreground-strong">
                Tell me what you&apos;re building.
              </h2>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="mt-7 max-w-[44ch] text-[16px] leading-[1.75] text-muted-foreground">
                I&apos;m open to internships, freelance work, and collaborations on web, AI, and
                embedded projects. The fastest way to reach me is email.
              </p>
              <a
                href={profile.socialLinks.email}
                className="group mt-8 inline-flex max-w-full items-start gap-2.5 font-display text-[clamp(1.15rem,4.4vw,1.85rem)] font-medium leading-[1.25] tracking-[-0.02em] text-foreground-strong transition-colors duration-200 hover:text-primary"
              >
                <span className="break-all">{profile.email}</span>
                <ArrowUpRight
                  size={22}
                  strokeWidth={1.6}
                  className="mt-1 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </a>
            </Reveal>

            <Reveal delay={0.22}>
              <div className="mt-11 border-t border-border pt-6">
                <p className="eyebrow text-faint">Elsewhere</p>
                <div className="mt-4 flex flex-wrap gap-x-7 gap-y-3">
                  {socialLinks.map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-underline text-sm font-medium text-foreground/90 transition-colors duration-200 hover:text-primary"
                    >
                      {link.label}
                </a>
                  ))}
                </div>
                <p className="eyebrow mt-8 text-faint">
                  Kathmandu, Nepal · NPT (UTC+5:45)
                </p>
              </div>
            </Reveal>
          </div>

          {/* Form */}
          <div className="lg:col-span-6 lg:pl-6 xl:pl-10">
            <Reveal delay={0.12}>
              {status === "success" ? (
                <div className="flex h-full min-h-[340px] flex-col items-start justify-center border-t border-border pt-8">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <Check size={20} strokeWidth={1.75} />
                  </span>
                  <h3 className="mt-6 font-display text-3xl font-semibold tracking-[-0.03em] text-foreground-strong">
                    Message sent.
                  </h3>
                  <p className="mt-3 max-w-[38ch] text-[15px] leading-[1.7] text-muted-foreground">
                    Thanks for reaching out — it&apos;s in my inbox and I&apos;ll get back to you
                    soon.
                  </p>
                  <button
                    type="button"
                    onClick={() => setStatus("idle")}
                    className="link-underline mt-7 text-sm font-medium text-foreground-strong transition-colors hover:text-primary"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-7">
                  <div className="grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="eyebrow mb-2 block">
                        Name
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Your name"
                        className={FIELD_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="eyebrow mb-2 block">
                        Email
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={form.email}
                        onChange={handleChange}
                        placeholder="you@example.com"
                        className={FIELD_CLASS}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="eyebrow mb-2 block">
                      Subject <span className="normal-case tracking-normal text-faint">(optional)</span>
                    </label>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      value={form.subject}
                      onChange={handleChange}
                      placeholder="A project, a role, or a hello"
                      className={FIELD_CLASS}
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="eyebrow mb-2 block">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      required
                      value={form.message}
                      onChange={handleChange}
                      placeholder="Tell me a little about it…"
                      className={`${FIELD_CLASS} resize-none`}
                    />
                  </div>

                  {status === "error" && errorMsg && (
                    <p role="alert" className="text-sm leading-relaxed text-destructive">
                      {errorMsg}
                    </p>
                  )}

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={status === "loading"}
                      className="group inline-flex items-center gap-2.5 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-all duration-300 hover:-translate-y-0.5 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {status === "loading" ? "Sending…" : "Send message"}
                      <ArrowUpRight
                        size={16}
                        strokeWidth={1.75}
                        className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      />
                    </button>
                  </div>
                </form>
              )}
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
