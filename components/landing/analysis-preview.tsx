"use client";

import {
  FileSearch,
  MessageSquareQuote,
  ScanEye,
  ShieldCheck,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";

const previewSteps = [
  {
    id: "claim",
    label: "Claim",
    icon: MessageSquareQuote,
    eyebrow: "01 · Claim to inspect",
    title: "“A new report changes everything we know about the issue.”",
    description:
      "Separate specific, checkable statements from opinion and framing.",
  },
  {
    id: "evidence",
    label: "Evidence",
    icon: FileSearch,
    eyebrow: "02 · Evidence to follow",
    title: "Start with the original report.",
    description:
      "Look for primary records and independent coverage. Veritas only displays source URLs returned by search grounding.",
  },
  {
    id: "context",
    label: "Context",
    icon: ScanEye,
    eyebrow: "03 · Context & language",
    title: "Check what the framing leaves out.",
    description:
      "Review attribution, timing, and one-sided language. A presentation signal is not proof that a claim is false.",
  },
] as const;

export function AnalysisPreview() {
  const [selected, setSelected] =
    useState<(typeof previewSteps)[number]["id"]>("claim");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const reduceMotion = useReducedMotion();
  const current = previewSteps.find((step) => step.id === selected)!;
  const Icon = current.icon;

  function selectTab(index: number) {
    const nextIndex = (index + previewSteps.length) % previewSteps.length;
    setSelected(previewSteps[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div
      aria-label="Interactive illustration of the Veritas review process"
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
              <ShieldCheck aria-hidden="true" size={17} />
            </span>
            <div>
              <div className="text-sm font-semibold">A closer look</div>
              <div className="text-muted-foreground mt-0.5 text-xs">
                How to move from a claim to a question
              </div>
            </div>
          </div>
          <span className="border-border text-muted-foreground rounded-full border px-2.5 py-1 text-[10px] font-medium tracking-[0.12em] uppercase">
            Illustrative
          </span>
        </div>
        <CardContent className="p-5 sm:p-7">
          <div
            className="bg-muted/60 grid grid-cols-3 gap-1 rounded-xl p-1"
            role="tablist"
            aria-label="Preview review steps"
            aria-orientation="horizontal"
          >
            {previewSteps.map((step, index) => {
              const StepIcon = step.icon;
              const active = step.id === selected;
              return (
                <button
                  key={step.id}
                  ref={(element) => {
                    tabRefs.current[index] = element;
                  }}
                  id={`preview-tab-${step.id}`}
                  type="button"
                  role="tab"
                  tabIndex={active ? 0 : -1}
                  aria-selected={active}
                  aria-controls="preview-panel"
                  onClick={() => setSelected(step.id)}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowRight") {
                      event.preventDefault();
                      selectTab(index + 1);
                    } else if (event.key === "ArrowLeft") {
                      event.preventDefault();
                      selectTab(index - 1);
                    } else if (event.key === "Home") {
                      event.preventDefault();
                      selectTab(0);
                    } else if (event.key === "End") {
                      event.preventDefault();
                      selectTab(previewSteps.length - 1);
                    }
                  }}
                  className={`focus-visible:outline-ring flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <StepIcon aria-hidden="true" size={14} />
                  {step.label}
                </button>
              );
            })}
          </div>
          <div
            id="preview-panel"
            role="tabpanel"
            aria-labelledby={`preview-tab-${current.id}`}
            className="border-border bg-background relative mt-4 min-h-[190px] overflow-hidden rounded-2xl border p-4 sm:p-5"
          >
            <AnimatePresence initial={false} mode="wait">
              <motion.div
                key={current.id}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduceMotion ? 0 : -5 }}
                initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                transition={{ duration: reduceMotion ? 0 : 0.18 }}
              >
                <p className="text-primary flex items-center gap-2 text-[10px] font-semibold tracking-[.15em] uppercase">
                  <Icon aria-hidden="true" size={13} /> {current.eyebrow}
                </p>
                <h2 className="mt-4 text-lg leading-7 font-semibold tracking-[-.02em] sm:text-xl">
                  {current.title}
                </h2>
                <p className="text-muted-foreground mt-3 text-sm leading-6">
                  {current.description}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
          <p className="text-muted-foreground mt-3 text-[11px] leading-5">
            This is a product illustration, not an analysis or evidence report.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
