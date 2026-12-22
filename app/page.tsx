import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Braces,
  Check,
  CircleHelp,
  FileSearch,
  Fingerprint,
  Layers3,
  Link2,
  MessageSquareQuote,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const steps = [
  {
    number: "01",
    icon: MessageSquareQuote,
    title: "Bring the claim",
    description:
      "Start with a headline, a quote, or the part of a story that made you pause.",
  },
  {
    number: "02",
    icon: FileSearch,
    title: "Look closer",
    description:
      "Review the language, evidence, and context around what is being claimed.",
  },
  {
    number: "03",
    icon: BookOpenCheck,
    title: "Verify independently",
    description:
      "Follow useful questions back to primary sources and independent reporting.",
  },
];

const features = [
  {
    icon: Layers3,
    title: "Context that matters",
    description:
      "See the claim in its wider frame, with room for nuance and missing details.",
  },
  {
    icon: CircleHelp,
    title: "Clear questions",
    description:
      "Turn uncertainty into specific questions you can investigate for yourself.",
  },
  {
    icon: Fingerprint,
    title: "Transparent signals",
    description:
      "Understand which details informed an assessment and where confidence ends.",
  },
  {
    icon: Link2,
    title: "Sources first",
    description:
      "Keep the focus on original documents, accountable reporting, and corroboration.",
  },
];

const sampleResponse = [
  "{",
  '  "claim": "A closer look at the story",',
  '  "signals": ["source context", "supporting evidence"],',
  '  "questions_to_check": ["Where is the original report?"],',
  '  "assessment": "AI-assisted"',
  "}",
].join("\n");

export default function Home() {
  return (
    <main className="landing-shell">
      <a
        className="focus:bg-background sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:px-4 focus:py-3"
        href="#main-content"
      >
        Skip to content
      </a>
      <header className="site-header mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <a
          aria-label="Veritas home"
          className="flex items-center gap-2.5"
          href="#top"
        >
          <span className="brand-mark text-primary-foreground grid size-9 place-items-center rounded-xl">
            <ShieldCheck aria-hidden="true" size={19} />
          </span>
          <span className="text-lg font-semibold tracking-tight">
            veritas<span className="text-primary">.</span>
          </span>
        </a>
        <nav
          aria-label="Main navigation"
          className="text-muted-foreground hidden items-center gap-8 text-sm md:flex"
        >
          <a
            className="hover:text-foreground transition-colors"
            href="#how-it-works"
          >
            How it works
          </a>
          <a
            className="hover:text-foreground transition-colors"
            href="#features"
          >
            Why Veritas
          </a>
          <a
            className="hover:text-foreground transition-colors"
            href="#developers"
          >
            For developers
          </a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <Link
            className="text-muted-foreground hover:text-foreground rounded-lg px-2 py-2 text-sm font-medium transition-colors"
            href="/login"
          >
            Sign in
          </Link>
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/workspace">
              Open workspace{" "}
              <ArrowRight aria-hidden="true" className="ml-2" size={15} />
            </Link>
          </Button>
        </div>
      </header>

      <div id="main-content">
        <section
          id="top"
          className="border-border relative isolate overflow-hidden border-b"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
          >
            <div className="bg-primary/[0.07] absolute -top-40 -right-32 size-[38rem] rounded-full blur-3xl" />
            <div className="absolute top-72 -left-48 size-[30rem] rounded-full bg-sky-400/[0.055] blur-3xl" />
            <div className="absolute inset-0 [background-image:radial-gradient(var(--border)_0.7px,transparent_0.7px)] [background-size:18px_18px] opacity-[0.28]" />
          </div>
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-16 pb-20 sm:px-8 sm:pt-20 sm:pb-24 lg:grid-cols-[1.05fr_.95fr] lg:px-12 lg:pt-24 lg:pb-28">
            <div>
              <div className="border-border bg-card/80 text-muted-foreground inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium shadow-sm">
                <Sparkles
                  aria-hidden="true"
                  className="text-primary"
                  size={14}
                />
                A more thoughtful way to read the news
              </div>
              <h1 className="mt-7 max-w-2xl text-[3.4rem] leading-[1.02] font-semibold tracking-[-0.065em] sm:text-7xl lg:text-[5.25rem]">
                Verify before
                <br className="hidden sm:block" /> you{" "}
                <span className="hero-title-accent">share.</span>
              </h1>
              <p className="text-muted-foreground mt-6 max-w-xl text-base leading-7 sm:text-lg sm:leading-8">
                News moves fast. Take a moment to understand what a story says,
                what supports it, and what deserves a closer look.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button asChild className="h-12 rounded-xl px-6 text-[15px]">
                  <Link href="/workspace">
                    Start a verification{" "}
                    <ArrowUpRight
                      aria-hidden="true"
                      className="ml-2"
                      size={16}
                    />
                  </Link>
                </Button>
                <a
                  className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-medium transition-colors"
                  href="#principles"
                >
                  Our principles <ArrowDown aria-hidden="true" size={15} />
                </a>
              </div>
              <div className="border-border text-muted-foreground mt-10 flex items-center gap-3 border-t pt-6 text-sm sm:mt-12">
                <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-full">
                  <ShieldCheck aria-hidden="true" size={17} />
                </span>
                Designed to support judgment, never replace it.
              </div>
            </div>

            <div
              aria-label="Illustration of the Veritas approach: a claim, considered signals, and a path to verify"
              className="hero-float relative mx-auto w-full max-w-[540px] lg:ml-auto"
            >
              <div
                aria-hidden="true"
                className="border-primary/10 bg-primary/[0.025] absolute -inset-5 rounded-[2.3rem] border sm:-inset-7"
              />
              <Card className="border-border/90 bg-card/95 relative overflow-hidden rounded-[1.75rem] shadow-[0_28px_90px_-45px_rgba(15,38,62,.28)] backdrop-blur-sm">
                <div className="border-border flex items-center justify-between border-b px-5 py-4 sm:px-7">
                  <div className="flex items-center gap-3">
                    <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-xl">
                      <FileSearch aria-hidden="true" size={17} />
                    </span>
                    <div>
                      <div className="text-sm font-semibold">A closer look</div>
                      <div className="text-muted-foreground mt-0.5 text-xs">
                        A framework for the next question
                      </div>
                    </div>
                  </div>
                  <span className="border-border text-muted-foreground rounded-full border px-2.5 py-1 text-[10px] font-medium tracking-[0.12em] uppercase">
                    Illustrative
                  </span>
                </div>
                <CardContent className="space-y-3.5 p-5 sm:p-7">
                  <div className="border-border bg-background rounded-2xl border p-4 sm:p-5">
                    <div className="text-muted-foreground flex items-center gap-2 text-[10px] font-semibold tracking-[0.15em] uppercase">
                      <MessageSquareQuote aria-hidden="true" size={13} />
                      The claim
                    </div>
                    <p className="mt-3 text-[15px] leading-6 font-medium tracking-[-0.015em]">
                      “A new report changes everything we know about the issue.”
                    </p>
                  </div>
                  <div className="flex justify-center">
                    <span className="border-border h-5 border-l border-dashed" />
                  </div>
                  <div className="border-primary/20 bg-primary/[0.045] rounded-2xl border p-4 sm:p-5">
                    <div className="text-primary flex items-center gap-2 text-xs font-semibold">
                      <Sparkles aria-hidden="true" size={14} />
                      What to examine
                    </div>
                    <p className="text-muted-foreground mt-2 text-sm leading-6">
                      Find the original report. Check who produced it, how the
                      evidence was gathered, and whether independent sources
                      confirm its findings.
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {["Evidence", "Context", "Corroboration"].map(
                      (item, index) => (
                        <div
                          className="bg-muted/70 rounded-xl px-2 py-3 text-center"
                          key={item}
                        >
                          <span className="bg-card text-primary mx-auto grid size-5 place-items-center rounded-full text-[10px] font-semibold">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="text-muted-foreground mt-2 block text-[10px] font-medium sm:text-[11px]">
                            {item}
                          </span>
                        </div>
                      ),
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="how-title"
          className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-12"
          id="how-it-works"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-primary text-xs font-semibold tracking-[0.16em] uppercase">
              A simple practice
            </p>
            <h2
              className="mt-3 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl"
              id="how-title"
            >
              Make a little space for context.
            </h2>
            <p className="text-muted-foreground mx-auto mt-4 max-w-xl text-sm leading-7 sm:text-base">
              A small pause can turn a compelling headline into a more informed
              conversation.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3 md:gap-5">
            {steps.map(({ description, icon: Icon, number, title }) => (
              <Card
                className="step-card group hover:border-primary/30 rounded-2xl"
                key={number}
              >
                <CardContent className="p-6 sm:p-7">
                  <div className="flex items-start justify-between">
                    <span className="bg-primary/10 text-primary grid size-11 place-items-center rounded-xl">
                      <Icon aria-hidden="true" size={19} />
                    </span>
                    <span className="text-muted-foreground/70 text-xs font-medium tracking-[0.12em]">
                      {number}
                    </span>
                  </div>
                  <h3 className="mt-7 text-lg font-semibold tracking-tight">
                    {title}
                  </h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-6">
                    {description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="features-title"
          className="border-border bg-card/55 border-y"
          id="features"
        >
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[.8fr_1.2fr] lg:gap-16 lg:px-12">
            <div>
              <p className="text-primary text-xs font-semibold tracking-[0.16em] uppercase">
                Built around better questions
              </p>
              <h2
                className="mt-3 max-w-md text-3xl font-semibold tracking-[-0.045em] sm:text-4xl"
                id="features-title"
              >
                Clarity, without the certainty theater.
              </h2>
              <p className="text-muted-foreground mt-5 max-w-md text-sm leading-7 sm:text-base">
                Veritas is designed for careful reading: a useful structure for
                looking at claims, while keeping the limits of any assessment in
                view.
              </p>
              <a
                className="text-primary mt-7 inline-flex items-center gap-2 text-sm font-semibold hover:underline"
                href="#principles"
              >
                Read our principles <ArrowRight aria-hidden="true" size={15} />
              </a>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              {features.map(({ description, icon: Icon, title }) => (
                <article
                  className="feature-card border-border bg-background rounded-2xl border p-5 sm:p-6"
                  key={title}
                >
                  <span className="bg-muted text-primary grid size-10 place-items-center rounded-xl">
                    <Icon aria-hidden="true" size={18} />
                  </span>
                  <h3 className="mt-5 text-base font-semibold">{title}</h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-6">
                    {description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          aria-labelledby="api-title"
          className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-12"
          id="developers"
        >
          <Card className="overflow-hidden rounded-[1.75rem] border-[#24374c] bg-[#101c2b] text-[#edf4fb] shadow-xl dark:border-[#34465b]">
            <div className="grid lg:grid-cols-[1fr_.8fr]">
              <div className="p-7 sm:p-10 lg:p-12">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-slate-300">
                  <Braces aria-hidden="true" size={14} />
                  For builders
                </div>
                <h2
                  className="mt-5 max-w-lg text-3xl font-semibold tracking-[-0.045em] sm:text-4xl"
                  id="api-title"
                >
                  Thoughtful verification, ready to build on.
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-7 text-slate-300 sm:text-base">
                  We’re shaping a developer-friendly API for bringing structured
                  credibility context into your own tools and workflows.
                </p>
                <span className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[#70d8ce]">
                  API preview <ArrowUpRight aria-hidden="true" size={15} />
                </span>
              </div>
              <div
                aria-label="Illustrative API response preview"
                className="border-t border-white/10 bg-[#0c1725]/55 p-5 sm:p-8 lg:border-t-0 lg:border-l lg:p-10"
              >
                <div className="mb-4 flex items-center justify-between text-xs text-slate-400">
                  <span>assessment.preview</span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-[#70d8ce]" />
                    Example
                  </span>
                </div>
                <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-[#09121e] p-5 text-xs leading-6 text-slate-300 sm:text-[13px]">
                  <code>{sampleResponse}</code>
                </pre>
                <p className="mt-3 text-[11px] leading-5 text-slate-400">
                  Illustrative only · assessments are not facts
                </p>
              </div>
            </div>
          </Card>
        </section>

        <section
          aria-labelledby="principles-title"
          className="border-primary/15 bg-primary/[0.045] border-y"
          id="principles"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
            <div className="flex max-w-3xl items-start gap-4">
              <span className="bg-primary/10 text-primary mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl">
                <ShieldCheck aria-hidden="true" size={19} />
              </span>
              <div>
                <h2
                  className="text-lg font-semibold tracking-tight"
                  id="principles-title"
                >
                  An assessment is a starting point.
                </h2>
                <p className="text-muted-foreground mt-1.5 text-sm leading-6">
                  AI-assisted assessments can be incomplete or mistaken. Veritas
                  is not absolute truth, professional advice, or a substitute
                  for checking primary and independent sources.
                </p>
              </div>
            </div>
            <span
              aria-hidden="true"
              className="border-primary/20 text-primary hidden size-10 shrink-0 place-items-center rounded-full border md:grid"
            >
              <Check size={17} />
            </span>
          </div>
        </section>
      </div>

      <footer className="text-muted-foreground mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 text-xs sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
        <a
          aria-label="Veritas home"
          className="text-foreground flex items-center gap-2 font-semibold tracking-tight"
          href="#top"
        >
          <span className="brand-mark text-primary-foreground grid size-7 place-items-center rounded-lg">
            <ShieldCheck aria-hidden="true" size={14} />
          </span>
          veritas<span className="text-primary -ml-2">.</span>
        </a>
        <p className="max-w-xl leading-5">
          Veritas provides AI-assisted assessments, not absolute truth. Always
          verify important claims with reliable, independent sources.
        </p>
        <span>© {new Date().getFullYear()} Veritas</span>
      </footer>
    </main>
  );
}
