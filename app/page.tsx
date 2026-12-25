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
import { AnalysisPreview } from "@/components/landing/analysis-preview";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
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
            <div className="landing-orb bg-primary/[0.07] absolute -top-40 -right-32 size-[38rem] rounded-full blur-3xl" />
            <div className="landing-orb landing-orb-slow absolute top-72 -left-48 size-[30rem] rounded-full bg-sky-400/[0.055] blur-3xl" />
            <div className="absolute inset-0 [background-image:radial-gradient(var(--border)_0.7px,transparent_0.7px)] [background-size:18px_18px] opacity-[0.28]" />
          </div>
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-16 pb-20 sm:px-8 sm:pt-20 sm:pb-24 lg:grid-cols-[1.05fr_.95fr] lg:px-12 lg:pt-24 lg:pb-28">
            <div>
              <div className="hero-kicker border-border bg-card/80 text-muted-foreground inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium shadow-sm">
                <Sparkles
                  aria-hidden="true"
                  className="text-primary"
                  size={14}
                />
                A more thoughtful way to read the news
              </div>
              <h1 className="hero-title mt-7 max-w-2xl text-[3.4rem] leading-[1.02] font-semibold tracking-[-0.065em] sm:text-7xl lg:text-[5.25rem]">
                Verify before
                <br className="hidden sm:block" /> you{" "}
                <span className="hero-title-accent">share.</span>
              </h1>
              <p className="hero-copy text-muted-foreground mt-6 max-w-xl text-base leading-7 sm:text-lg sm:leading-8">
                News moves fast. Take a moment to understand what a story says,
                what supports it, and what deserves a closer look.
              </p>
              <div className="hero-actions mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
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
              <div className="hero-trust border-border text-muted-foreground mt-10 flex items-center gap-3 border-t pt-6 text-sm sm:mt-12">
                <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-full">
                  <ShieldCheck aria-hidden="true" size={17} />
                </span>
                Designed to support judgment, never replace it.
              </div>
            </div>

            <div className="hero-preview">
              <AnalysisPreview />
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
            {steps.map(({ description, icon: Icon, number, title }, index) => (
              <ScrollReveal delay={index * 90} key={number}>
                <Card className="step-card group hover:border-primary/30 h-full rounded-2xl">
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
              </ScrollReveal>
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
              {features.map(({ description, icon: Icon, title }, index) => (
                <ScrollReveal delay={index * 70} key={title}>
                  <article className="feature-card border-border bg-background h-full rounded-2xl border p-5 sm:p-6">
                    <span className="bg-muted text-primary grid size-10 place-items-center rounded-xl">
                      <Icon aria-hidden="true" size={18} />
                    </span>
                    <h3 className="mt-5 text-base font-semibold">{title}</h3>
                    <p className="text-muted-foreground mt-2 text-sm leading-6">
                      {description}
                    </p>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        <section
          aria-labelledby="capabilities-title"
          className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-12"
        >
          <div className="border-border bg-card relative overflow-hidden rounded-[1.6rem] border p-6 sm:p-9 lg:p-11">
            <div className="bg-primary/10 pointer-events-none absolute -top-32 -right-28 size-80 rounded-full blur-3xl" />
            <div className="relative">
              <p className="text-primary text-xs font-semibold tracking-[.16em] uppercase">
                Grounded by design
              </p>
              <div className="mt-3 grid gap-8 lg:grid-cols-[.9fr_1.1fr] lg:items-end">
                <div>
                  <h2
                    className="max-w-lg text-3xl font-semibold tracking-[-.05em] sm:text-4xl"
                    id="capabilities-title"
                  >
                    Useful signals. Clear limits.
                  </h2>
                  <p className="text-muted-foreground mt-4 max-w-lg text-sm leading-7 sm:text-base">
                    Veritas organizes evidence so you can inspect the reasoning
                    and decide what deserves more attention.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    ["Up to 5", "distinct claims per review"],
                    ["Grounded", "source URLs only"],
                    ["4 verdicts", "including unverifiable"],
                  ].map(([value, label]) => (
                    <div
                      key={value}
                      className="border-border bg-background/75 rounded-2xl border p-4"
                    >
                      <p className="text-primary text-xl font-semibold tracking-tight">
                        {value}
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs leading-5">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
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
                  Bring structured credibility context into your own tools and
                  workflows with the versioned Veritas API.
                </p>
                <Link
                  className="text-secondary mt-7 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  href="/docs"
                >
                  Explore API documentation
                  <ArrowUpRight aria-hidden="true" size={15} />
                </Link>
              </div>
              <div
                aria-label="Illustrative API response preview"
                className="border-t border-white/10 bg-[#0c1725]/55 p-5 sm:p-8 lg:border-t-0 lg:border-l lg:p-10"
              >
                <div className="mb-4 flex items-center justify-between text-xs text-slate-400">
                  <span>assessment.preview</span>
                  <span className="flex items-center gap-1.5">
                    <span className="bg-secondary size-1.5 rounded-full" />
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

      <section
        aria-labelledby="faq-title"
        className="border-border bg-card/50 border-t"
      >
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 md:grid-cols-[.75fr_1.25fr] lg:px-12 lg:py-24">
          <div>
            <p className="text-primary text-xs font-semibold tracking-[.16em] uppercase">
              A few clear answers
            </p>
            <h2
              id="faq-title"
              className="mt-3 text-3xl font-semibold tracking-[-.045em]"
            >
              Before you begin.
            </h2>
            <p className="text-muted-foreground mt-3 max-w-sm text-sm leading-6">
              Verification is a process. Here is what to expect from an
              AI-assisted assessment.
            </p>
          </div>
          <div className="divide-border divide-y">
            {[
              [
                "Does Veritas decide what is true?",
                "No. It organizes available claims and evidence into an assessment. Results can be incomplete or mistaken, so review the cited sources and use your judgment.",
              ],
              [
                "Where do the source links come from?",
                "Source links are taken from the AI provider’s search grounding metadata. If no grounded source URLs are returned, Veritas says so instead of creating citations.",
              ],
              [
                "What does “Unverifiable” mean?",
                "It means the available evidence was not enough to support or contradict the extracted claims. It does not mean that the claims are false.",
              ],
              [
                "Can I verify a screenshot or a link?",
                "Yes. The workspace accepts article text and screenshots. You can submit a public article URL directly, or provide text with a URL as context.",
              ],
            ].map(([question, answer]) => (
              <details key={question} className="faq-item group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                  {question}
                  <span className="border-border text-muted-foreground grid size-7 shrink-0 place-items-center rounded-full border transition-transform group-open:rotate-45">
                    <span aria-hidden="true" className="text-lg leading-none">
                      +
                    </span>
                  </span>
                </summary>
                <p className="text-muted-foreground max-w-2xl pt-3 pr-10 text-sm leading-6">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="final-cta relative overflow-hidden rounded-[1.6rem] bg-[#0b1526] px-6 py-10 text-white sm:px-10 sm:py-12 lg:px-14">
          <div className="bg-primary/15 pointer-events-none absolute -top-32 right-0 size-96 rounded-full blur-3xl" />
          <div className="relative flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <p className="text-secondary text-xs font-semibold tracking-[.16em] uppercase">
                Make the next share a thoughtful one
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-.045em] sm:text-4xl">
                Take a closer look first.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/65">
                Bring a claim, article, or screenshot into the verification
                workspace and follow the evidence from there.
              </p>
            </div>
            <Button
              asChild
              className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 shrink-0 rounded-xl px-5"
            >
              <Link href="/workspace">
                Start verifying <ArrowUpRight className="ml-2" size={16} />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <ScrollReveal>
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
      </ScrollReveal>
    </main>
  );
}
