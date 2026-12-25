"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  BadgeCheck,
  BrainCircuit,
  CircleDashed,
  FileSearch,
  Scale,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

type AgentStep = "claims" | "evidence" | "source" | "manipulation" | "scoring";
type AgentStatus = "pending" | "active" | "complete" | "failed";

const agents: Array<{
  id: AgentStep;
  name: string;
  task: string;
  icon: LucideIcon;
}> = [
  {
    id: "claims",
    name: "Content Intelligence",
    task: "Extracting factual claims",
    icon: BrainCircuit,
  },
  {
    id: "evidence",
    name: "Research",
    task: "Gathering source evidence",
    icon: FileSearch,
  },
  {
    id: "source",
    name: "Credibility Assessment",
    task: "Reviewing the publisher",
    icon: ShieldCheck,
  },
  {
    id: "manipulation",
    name: "Bias Detection",
    task: "Checking language signals",
    icon: Scale,
  },
  {
    id: "scoring",
    name: "Fact Verification",
    task: "Verifying claims and scoring",
    icon: BadgeCheck,
  },
];

const statusText: Record<AgentStatus, string> = {
  pending: "Waiting",
  active: "Processing",
  complete: "Completed",
  failed: "Failed",
};

export function AgentPipeline({
  progress,
}: {
  progress: Record<AgentStep, AgentStatus>;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <section aria-labelledby="agent-pipeline-title" className="agent-pipeline">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-primary text-[10px] font-semibold tracking-[.15em] uppercase">
            Live verification pipeline
          </p>
          <h2
            className="mt-1 text-base font-semibold"
            id="agent-pipeline-title"
          >
            Five specialist checks
          </h2>
        </div>
        <span className="text-muted-foreground inline-flex items-center gap-2 text-xs">
          <span
            aria-hidden="true"
            className="agent-live-dot size-2 rounded-full"
          />
          Updates from analysis events
        </span>
      </div>
      <ol
        aria-live="polite"
        className="agent-flow grid gap-2 sm:grid-cols-2 lg:grid-cols-5"
      >
        {agents.map(({ id, icon: Icon, name, task }, index) => {
          const status = progress[id];
          return (
            <motion.li
              aria-label={`${name}: ${statusText[status]}`}
              className={`agent-step agent-step-${status} relative rounded-xl border p-3 transition-colors`}
              key={id}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.28,
                delay: reduceMotion ? 0 : index * 0.06,
              }}
            >
              <div className="flex items-center gap-2.5">
                <span className="agent-icon grid size-9 shrink-0 place-items-center rounded-xl">
                  {status === "complete" ? (
                    <BadgeCheck aria-hidden="true" size={17} />
                  ) : status === "failed" ? (
                    <CircleDashed aria-hidden="true" size={17} />
                  ) : (
                    <Icon
                      aria-hidden="true"
                      className={status === "active" ? "agent-icon-active" : ""}
                      size={17}
                    />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold">
                    {name}
                  </span>
                  <AnimatePresence initial={false} mode="wait">
                    <motion.span
                      animate={{ opacity: 1, y: 0 }}
                      className="text-muted-foreground mt-0.5 block text-[10px]"
                      exit={{ opacity: 0, y: -3 }}
                      initial={{ opacity: 0, y: 3 }}
                      key={status}
                      transition={{ duration: reduceMotion ? 0 : 0.16 }}
                    >
                      {statusText[status]}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </div>
              <p className="text-muted-foreground mt-2 text-[10px] leading-4">
                {status === "active"
                  ? task
                  : status === "complete"
                    ? "Stage completed"
                    : status === "failed"
                      ? "Stage did not complete"
                      : "Waiting for its stage"}
              </p>
            </motion.li>
          );
        })}
      </ol>
      <p className="text-muted-foreground mt-3 text-[10px]">
        Publisher credibility and bias checks run concurrently after evidence
        gathering.
      </p>
      <p className="sr-only">
        Agent status comes from the live analysis pipeline; waiting stages are
        not marked complete.
      </p>
    </section>
  );
}
