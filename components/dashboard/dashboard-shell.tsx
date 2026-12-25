"use client";

import {
  ArrowRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileSearch,
  LayoutDashboard,
  KeyRound,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { AnimatedNumber } from "@/components/motion/animated-number";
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
  const [rows, setRows] = useState(analyses);
  const [total, setTotal] = useState(totalAnalyses);
  const [search, setSearch] = useState("");
  const [verdict, setVerdict] = useState("all");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const pageSize = 10;
  const initials = email.slice(0, 1).toUpperCase() || "V";
  const average = rows.length
    ? Math.round(
        rows.reduce((sum, item) => sum + item.credibility_score, 0) /
          rows.length,
      )
    : null;
  const distribution = [
    "Likely Credible",
    "Mixed",
    "Likely Misleading",
    "Unverifiable",
  ].map((name) => ({
    name,
    count: rows.filter((row) => row.verdict === name).length,
    color:
      name === "Likely Credible"
        ? "bg-emerald-500"
        : name === "Mixed"
          ? "bg-amber-500"
          : name === "Likely Misleading"
            ? "bg-rose-500"
            : "bg-slate-400",
  }));
  const filteredRows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return rows.filter(
      (row) =>
        (verdict === "all" || row.verdict === verdict) &&
        (!query ||
          `${row.input_text} ${row.source_url ?? ""}`
            .toLocaleLowerCase()
            .includes(query)),
    );
  }, [rows, search, verdict]);
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  async function deleteAnalysis(id: string) {
    if (!window.confirm("Delete this saved analysis? This cannot be undone."))
      return;
    setDeleting(id);
    try {
      const response = await fetch(`/api/history/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("The analysis could not be deleted.");
      setRows((current) => current.filter((row) => row.id !== id));
      setTotal((current) => Math.max(0, current - 1));
      setToast("Analysis deleted.");
    } catch (error) {
      setToast(
        error instanceof Error
          ? error.message
          : "The analysis could not be deleted.",
      );
    } finally {
      setDeleting(null);
    }
  }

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
            href="/analyze"
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
            title="New verification"
          >
            <FileSearch aria-hidden="true" size={17} />
            {!collapsed && "New verification"}
          </Link>
          <Link
            href="/dashboard/api-keys"
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
            title="API keys"
          >
            <KeyRound aria-hidden="true" size={17} />
            {!collapsed && "API keys"}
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
              href="/dashboard/api-keys"
              aria-label="API keys"
              className="text-muted-foreground hover:bg-muted grid size-10 place-items-center rounded-xl lg:hidden"
            >
              <KeyRound size={17} />
            </Link>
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
              <span className="bg-secondary size-2 rounded-full" />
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
                {loadFailed ? "—" : <AnimatedNumber value={total} />}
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
                <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-xl">
                  <BarChart3 size={17} />
                </span>
              </div>
              <p className="mt-5 text-3xl font-semibold tracking-tight">
                {average === null ? (
                  "—"
                ) : (
                  <>
                    <AnimatedNumber value={average} />/100
                  </>
                )}
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                {average === null
                  ? "Appears after your first saved analysis"
                  : `From the ${rows.length} most recent saved analyses`}
              </p>
            </article>
            <article className="dashboard-metric border-border bg-card rounded-2xl border p-5 sm:col-span-2 xl:col-span-1">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-xs font-medium">
                  Verdict distribution
                </span>
                <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-xl">
                  <BarChart3 size={17} />
                </span>
              </div>
              <div
                className="bg-muted mt-5 flex h-2.5 overflow-hidden rounded-full"
                aria-label="Verdict distribution chart"
                role="img"
              >
                {distribution.map((item) =>
                  item.count > 0 ? (
                    <span
                      key={item.name}
                      className={`${item.color} distribution-bar`}
                      style={{
                        width: `${(item.count / Math.max(rows.length, 1)) * 100}%`,
                      }}
                    />
                  ) : null,
                )}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1">
                {distribution.map((item) => (
                  <p
                    key={item.name}
                    className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-[10px]"
                  >
                    <span
                      className={`size-1.5 shrink-0 rounded-full ${item.color}`}
                    />
                    <span className="truncate">{item.name}</span>
                    <span className="ml-auto tabular-nums">{item.count}</span>
                  </p>
                ))}
              </div>
            </article>
          </section>

          <section
            id="recent"
            className="border-border bg-card mt-7 overflow-hidden rounded-2xl border"
          >
            <div className="border-border flex flex-col gap-4 border-b px-5 py-5 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold tracking-tight">
                    Analysis history
                  </h2>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Search, filter, open, or remove your saved assessments.
                  </p>
                </div>
                <Link
                  href="/analyze"
                  className="text-primary inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                >
                  Start a verification <ArrowRight size={14} />
                </Link>
              </div>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_220px]">
                <label className="border-border bg-background focus-within:ring-primary/30 flex h-10 items-center gap-2 rounded-xl border px-3 focus-within:ring-2">
                  <Search
                    className="text-muted-foreground shrink-0"
                    size={15}
                  />
                  <span className="sr-only">Search analysis history</span>
                  <input
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search articles and URLs"
                    className="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-sm outline-none"
                  />
                </label>
                <label className="sr-only" htmlFor="verdict-filter">
                  Filter by verdict
                </label>
                <select
                  id="verdict-filter"
                  value={verdict}
                  onChange={(event) => {
                    setVerdict(event.target.value);
                    setPage(1);
                  }}
                  className="border-border bg-background focus-visible:ring-primary h-10 rounded-xl border px-3 text-sm focus-visible:ring-2"
                >
                  <option value="all">All verdicts</option>
                  <option>Likely Credible</option>
                  <option>Mixed</option>
                  <option>Likely Misleading</option>
                  <option>Unverifiable</option>
                </select>
              </div>
            </div>
            {loadFailed ? (
              <p className="text-muted-foreground px-6 py-10 text-center text-sm">
                Recent activity could not be loaded. Try again later.
              </p>
            ) : filteredRows.length ? (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="bg-muted/40 text-muted-foreground text-[11px] tracking-wide uppercase">
                      <tr>
                        <th className="px-6 py-3 font-medium">Story</th>
                        <th className="px-4 py-3 font-medium">Verdict</th>
                        <th className="px-4 py-3 font-medium">Score</th>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-5 py-3">
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-border divide-y">
                      {visibleRows.map((item, index) => (
                        <tr
                          key={item.id}
                          className="activity-row hover:bg-muted/25"
                          style={{ animationDelay: `${index * 45}ms` }}
                        >
                          <td className="max-w-[360px] px-6 py-4">
                            <p className="truncate font-medium">
                              {item.input_text ||
                                item.source_url ||
                                "Untitled analysis"}
                            </p>
                            <p className="text-muted-foreground mt-1 truncate text-xs">
                              {item.source_url}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${verdictStyle[item.verdict] ?? verdictStyle.Unverifiable}`}
                            >
                              {item.verdict}
                            </span>
                          </td>
                          <td className="px-4 py-4 tabular-nums">
                            {item.credibility_score}/100
                          </td>
                          <td className="text-muted-foreground px-4 py-4 text-xs">
                            {new Date(item.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-1">
                              <Link
                                className="text-muted-foreground hover:bg-muted grid size-8 place-items-center rounded-lg"
                                href={`/dashboard/analyses/${item.id}`}
                                aria-label="Open analysis details"
                              >
                                <ArrowRight size={15} />
                              </Link>
                              <button
                                disabled={deleting === item.id}
                                onClick={() => void deleteAnalysis(item.id)}
                                className="text-muted-foreground grid size-8 place-items-center rounded-lg hover:bg-rose-500/10 hover:text-rose-600 disabled:opacity-50"
                                aria-label="Delete analysis"
                              >
                                {deleting === item.id ? (
                                  <span className="size-3 animate-spin rounded-full border-2 border-current border-r-transparent" />
                                ) : (
                                  <Trash2 size={15} />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="divide-border divide-y md:hidden">
                  {visibleRows.map((item, index) => (
                    <article
                      key={item.id}
                      className="activity-row p-4"
                      style={{ animationDelay: `${index * 45}ms` }}
                    >
                      <h3 className="line-clamp-2 text-sm font-medium">
                        {item.input_text ||
                          item.source_url ||
                          "Untitled analysis"}
                      </h3>
                      <div className="text-muted-foreground mt-2 flex items-center justify-between text-xs">
                        <span>
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                        <span className="tabular-nums">
                          {item.credibility_score}/100
                        </span>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${verdictStyle[item.verdict] ?? verdictStyle.Unverifiable}`}
                        >
                          {item.verdict}
                        </span>
                        <div className="flex gap-1">
                          <Link
                            className="text-primary rounded-lg px-3 py-2 text-xs font-semibold"
                            href={`/dashboard/analyses/${item.id}`}
                          >
                            View
                          </Link>
                          <button
                            disabled={deleting === item.id}
                            onClick={() => void deleteAnalysis(item.id)}
                            className="text-muted-foreground grid size-9 place-items-center rounded-lg"
                            aria-label="Delete analysis"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="border-border flex flex-col gap-3 border-t px-5 py-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <span className="text-muted-foreground">
                    Showing {(page - 1) * pageSize + 1}–
                    {Math.min(page * pageSize, filteredRows.length)} of{" "}
                    {filteredRows.length}
                    {rows.length === 200 ? " recent records" : " results"}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={page <= 1}
                      onClick={() => setPage((value) => Math.max(1, value - 1))}
                      className="border-border rounded-lg border px-3 py-2 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span
                      aria-live="polite"
                      className="text-muted-foreground px-1"
                    >
                      Page {page} of {pageCount}
                    </span>
                    <button
                      disabled={page >= pageCount}
                      onClick={() =>
                        setPage((value) => Math.min(pageCount, value + 1))
                      }
                      className="border-border rounded-lg border px-3 py-2 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="px-6 py-14 text-center">
                <span className="bg-primary/10 text-primary mx-auto grid size-12 place-items-center rounded-2xl">
                  <FileSearch size={20} />
                </span>
                <h3 className="mt-4 text-sm font-semibold">
                  {rows.length
                    ? "No analyses match those filters"
                    : "Your review history starts here"}
                </h3>
                <p className="text-muted-foreground mx-auto mt-1 max-w-sm text-xs leading-5">
                  {rows.length
                    ? "Try a different search or verdict filter."
                    : "When you save an analysis, it will appear here with its verdict, score, and report."}
                </p>
                <Link
                  href="/analyze"
                  className="bg-primary text-primary-foreground mt-5 inline-flex h-10 items-center rounded-xl px-4 text-xs font-semibold"
                >
                  Verify a story <ArrowRight className="ml-2" size={14} />
                </Link>
              </div>
            )}
          </section>
          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="toast-enter border-border bg-card fixed right-4 bottom-4 z-50 rounded-xl border px-4 py-3 text-sm shadow-xl"
            >
              {toast}
              <button
                className="ml-3 font-semibold"
                onClick={() => setToast("")}
              >
                Dismiss
              </button>
            </div>
          )}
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
