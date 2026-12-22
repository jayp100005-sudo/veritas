"use client";

import {
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileSearch,
  LayoutDashboard,
  Plus,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";

type RecentAnalysis = {
  id: string;
  input_text: string;
  source_url: string | null;
  verdict: string;
  credibility_score: number;
  created_at: string;
};

type DashboardShellProps = {
  email: string;
  analyses: RecentAnalysis[];
  totalAnalyses: number;
  loadFailed: boolean;
};

const verdictStyle: Record<string, string> = {
  "Likely Credible": "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Mixed: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  "Likely Misleading": "bg-rose-500/10 text-rose-700 dark:text-rose-300",
  Unverifiable: "bg-muted text-muted-foreground",
};

export function DashboardShell({
  email,
  analyses,
  totalAnalyses,
  loadFailed,
}: DashboardShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const initials = email.slice(0, 1).toUpperCase() || "V";
  const average = analyses.length
    ? Math.round(
        analyses.reduce((sum, item) => sum + item.credibility_score, 0) /
          analyses.length,
      )
    : null;

  return (
    <main className="dashboard-shell min-h-screen">
      <aside
        className={`dashboard-sidebar border-border bg-card hidden border-r lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:flex-col ${collapsed ? "lg:w-[84px]" : "lg:w-[252px]"}`}
        aria-label="Dashboard navigation"
      >
        <Link href="/" className="flex h-[76px] items-center gap-3 px-5">
          <span className="brand-mark text-primary-foreground grid size-9 shrink-0 place-items-center rounded-xl">
            <ShieldCheck aria-hidden="true" size={18} />
          </span>
          {!collapsed && (
            <span className="text-lg font-semibold tracking-tight">
              veritas<span className="text-primary">.</span>
            </span>
          )}
        </Link>
        <div className="border-border mx-4 border-t" />
        <nav className="flex-1 space-y-1 px-3 py-5">
          <p
            className={`text-muted-foreground mb-3 px-3 text-[10px] font-semibold tracking-[.15em] uppercase ${collapsed ? "sr-only" : ""}`}
          >
            Workspace
          </p>
          <Link
            href="/dashboard"
            className="bg-primary/10 text-primary flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium"
            aria-current="page"
            title="Overview"
          >
            <LayoutDashboard aria-hidden="true" size={17} />
            {!collapsed && "Overview"}
          </Link>
          <Link
            href="/workspace"
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
            title="New verification"
          >
            <FileSearch aria-hidden="true" size={17} />
            {!collapsed && "New verification"}
          </Link>
          <a
            href="#recent"
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
            title="Recent activity"
          >
            <Clock3 aria-hidden="true" size={17} />
            {!collapsed && "Recent activity"}
          </a>
        </nav>
        <div className="border-border mx-4 border-t" />
        <div className="p-3">
          <div
            className={`bg-muted/60 flex items-center gap-3 rounded-xl p-2.5 ${collapsed ? "justify-center" : ""}`}
          >
            <span className="bg-primary/15 text-primary grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold">
              {initials}
            </span>
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold">
                  Your account
                </span>
                <span className="text-muted-foreground block truncate text-[10px]">
                  {email}
                </span>
              </span>
            )}
          </div>
          <div
            className={`mt-2 flex items-center ${collapsed ? "flex-col" : "justify-between"}`}
          >
            <SignOutButton compact={collapsed} />
            <button
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setCollapsed((value) => !value)}
              className="text-muted-foreground hover:bg-muted hover:text-foreground hidden size-9 place-items-center rounded-lg transition-colors lg:grid"
            >
              {collapsed ? (
                <ChevronRight size={16} />
              ) : (
                <ChevronLeft size={16} />
              )}
            </button>
          </div>
        </div>
      </aside>

      <div
        className={`dashboard-main min-h-screen transition-[margin] duration-200 ${collapsed ? "lg:ml-[84px]" : "lg:ml-[252px]"}`}
      >
        <header className="site-header flex h-[76px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="brand-mark text-primary-foreground grid size-9 place-items-center rounded-xl">
              <ShieldCheck size={18} />
            </span>
            <span className="font-semibold">Veritas</span>
          </div>
          <div className="hidden text-sm lg:block">
            <span className="text-muted-foreground">Workspace</span>
            <span className="text-border mx-2">/</span>
            <span className="font-medium">Overview</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/workspace"
              className="bg-primary text-primary-foreground inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold shadow-[0_8px_20px_var(--accent-glow)] transition hover:-translate-y-px"
            >
              <Plus className="mr-2" size={16} /> New analysis
            </Link>
            <span className="lg:hidden">
              <SignOutButton compact />
            </span>
            <ThemeToggle />
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-primary text-[11px] font-semibold tracking-[.16em] uppercase">
                Your verification desk
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-[-.05em] sm:text-4xl">
                Good to see you.
              </h1>
              <p className="text-muted-foreground mt-2 text-sm">
                Review your recent work and pick up where you left off.
              </p>
            </div>
            <div className="text-muted-foreground flex items-center gap-2 text-xs">
              <span className="size-2 rounded-full bg-emerald-500" />
              Private workspace
            </div>
          </div>

          <section
            aria-label="Analysis overview"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            <article className="dashboard-metric border-border bg-card rounded-2xl border p-5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-xs font-medium">
                  Saved analyses
                </span>
                <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-xl">
                  <FileSearch size={17} />
                </span>
              </div>
              <p className="mt-5 text-3xl font-semibold tracking-tight">
                {loadFailed ? "—" : totalAnalyses}
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                {loadFailed
                  ? "Could not load account history"
                  : "Across your account"}
              </p>
            </article>
            <article className="dashboard-metric border-border bg-card rounded-2xl border p-5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-xs font-medium">
                  Recent average score
                </span>
                <span className="grid size-9 place-items-center rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300">
                  <BarChart3 size={17} />
                </span>
              </div>
              <p className="mt-5 text-3xl font-semibold tracking-tight">
                {average === null ? "—" : average}
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                {average === null
                  ? "Appears after your first saved analysis"
                  : `From the ${analyses.length} most recent saved analyses`}
              </p>
            </article>
            <article className="dashboard-quick border-border rounded-2xl border bg-[#102233] p-5 text-white sm:col-span-2 xl:col-span-1">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-white/60">
                    Start with a story
                  </p>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight">
                    Make room for context.
                  </h2>
                </div>
                <span className="grid size-9 place-items-center rounded-xl bg-white/10 text-[#75d6ce]">
                  <ArrowDownRight size={18} />
                </span>
              </div>
              <Link
                href="/workspace"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#75d6ce] transition-all hover:gap-3"
              >
                Open verification workspace <ArrowRight size={15} />
              </Link>
            </article>
          </section>

          <section
            id="recent"
            className="border-border bg-card mt-7 overflow-hidden rounded-2xl border"
          >
            <div className="border-border flex flex-col gap-3 border-b px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2 className="font-semibold tracking-tight">
                  Recent verification activity
                </h2>
                <p className="text-muted-foreground mt-1 text-xs">
                  Saved to your account and protected by your account
                  permissions.
                </p>
              </div>
              <Link
                href="/workspace"
                className="text-primary inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
              >
                Start a verification <ArrowRight size={14} />
              </Link>
            </div>
            {loadFailed ? (
              <p className="text-muted-foreground px-6 py-10 text-center text-sm">
                Recent activity could not be loaded. Try again later.
              </p>
            ) : analyses.length ? (
              <div className="divide-border divide-y">
                {analyses.map((item) => (
                  <article
                    key={item.id}
                    className="hover:bg-muted/30 flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:px-6"
                  >
                    <span className="bg-muted text-primary grid size-10 shrink-0 place-items-center rounded-xl">
                      <FileSearch size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-medium">
                        {item.input_text ||
                          item.source_url ||
                          "Untitled analysis"}
                      </h3>
                      <p className="text-muted-foreground mt-1 truncate text-xs">
                        {item.source_url ||
                          new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 pl-13 sm:pl-0">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${verdictStyle[item.verdict] ?? verdictStyle.Unverifiable}`}
                      >
                        {item.verdict}
                      </span>
                      <span className="text-muted-foreground min-w-12 text-right text-xs tabular-nums">
                        {item.credibility_score}/100
                      </span>
                      <a
                        className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-8 place-items-center rounded-lg"
                        href={`/api/report/${item.id}`}
                        aria-label={`Open report for ${item.input_text.slice(0, 48)}`}
                        title="Open report"
                      >
                        <ArrowRight size={15} />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="px-6 py-14 text-center">
                <span className="bg-primary/10 text-primary mx-auto grid size-12 place-items-center rounded-2xl">
                  <FileSearch size={20} />
                </span>
                <h3 className="mt-4 text-sm font-semibold">
                  Your review history starts here
                </h3>
                <p className="text-muted-foreground mx-auto mt-1 max-w-sm text-xs leading-5">
                  When you save an analysis, it will appear here with its
                  verdict, score, and report.
                </p>
                <Link
                  href="/workspace"
                  className="bg-primary text-primary-foreground mt-5 inline-flex h-10 items-center rounded-xl px-4 text-xs font-semibold"
                >
                  Verify a story <ArrowRight className="ml-2" size={14} />
                </Link>
              </div>
            )}
          </section>
          <p className="text-muted-foreground mt-5 flex items-start gap-2 text-xs leading-5">
            <CircleHelp className="mt-0.5 shrink-0" size={14} />
            Every result is an AI-assisted assessment, not absolute truth.
            Review the underlying evidence before acting on a conclusion.
          </p>
        </div>
      </div>
    </main>
  );
}
