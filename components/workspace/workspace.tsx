"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Download,
  Copy,
  Share2,
  Printer,
  FileImage,
  FileSearch,
  History,
  Link2,
  LoaderCircle,
  LayoutDashboard,
  Newspaper,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { AgentPipeline } from "@/components/workspace/agent-pipeline";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { finalResultSchema, type AnalysisResult } from "@/lib/ai/schemas";

type HistoryItem = {
  id: string;
  title: string;
  createdAt: string;
  result: AnalysisResult;
};
type ProgressStep = "claims" | "evidence" | "source" | "manipulation" | "scoring";
type ProgressStatus = "pending" | "active" | "complete" | "failed";
const initialProgress: Record<ProgressStep, ProgressStatus> = {
  claims: "pending",
  evidence: "pending",
  source: "pending",
  manipulation: "pending",
  scoring: "pending",
};
const progressIndex: Record<ProgressStep, number> = {
  claims: 0,
  evidence: 1,
  source: 2,
  manipulation: 3,
  scoring: 4,
};

function isProgressStep(value: unknown): value is ProgressStep {
  return typeof value === "string" && value in progressIndex;
}

async function consumeAnalysisStream(
  response: Response,
  onProgress: (step: ProgressStep, status: ProgressStatus) => void,
  onPreparing: (message: string) => void,
): Promise<{
  result: AnalysisResult;
  analysis_id: string | null;
  analyzed_text: string;
}> {
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const error =
      typeof payload === "object" && payload !== null && "error" in payload
        ? payload.error
        : null;
    const message =
      typeof error === "object" && error !== null && "message" in error
        ? String(error.message)
        : "The analysis could not be completed. Please try again.";
    throw new Error(message);
  }
  if (!response.body)
    throw new Error("The live analysis stream was unavailable.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let completed: {
    result: AnalysisResult;
    analysis_id: string | null;
    analyzed_text: string;
  } | null = null;
  const handleRecord = (record: string) => {
    const event = record.match(/^event:\s*(.+)$/m)?.[1]?.trim();
    const dataText = record
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .join("\n");
    if (!event || !dataText) return;
    let data: unknown;
    try {
      data = JSON.parse(dataText) as unknown;
    } catch {
      throw new Error("The live analysis stream returned invalid data.");
    }
    if (event === "preparing") {
      if (typeof data === "object" && data !== null && "message" in data)
        onPreparing(String(data.message));
    } else if (event === "progress") {
      if (
        typeof data === "object" &&
        data !== null &&
        "step" in data &&
        isProgressStep(data.step)
      ) {
        onProgress(
          data.step,
          "status" in data && data.status === "completed"
            ? "complete"
            : "active",
        );
      }
    } else if (event === "error") {
      const error =
        typeof data === "object" && data !== null && "error" in data
          ? data.error
          : null;
      const message =
        typeof error === "object" && error !== null && "message" in error
          ? String(error.message)
          : "The analysis could not be completed. Please try again.";
      throw new Error(message);
    } else if (event === "complete") {
      if (typeof data !== "object" || data === null || !("data" in data))
        throw new Error(
          "The analysis response was incomplete. Please try again.",
        );
      const output = data.data;
      if (
        typeof output !== "object" ||
        output === null ||
        !("result" in output)
      )
        throw new Error(
          "The analysis response was incomplete. Please try again.",
        );
      const parsed = finalResultSchema.safeParse(output.result);
      if (!parsed.success)
        throw new Error(
          "The analysis response could not be validated. Please try again.",
        );
      completed = {
        result: parsed.data,
        analysis_id:
          "analysis_id" in output && typeof output.analysis_id === "string"
            ? output.analysis_id
            : null,
        analyzed_text:
          "analyzed_text" in data && typeof data.analyzed_text === "string"
            ? data.analyzed_text
            : "",
      };
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const records = buffer.split(/\r?\n\r?\n/);
      buffer = records.pop() ?? "";
      for (const record of records) handleRecord(record);
    }
    buffer += decoder.decode();
    if (buffer.trim()) handleRecord(buffer);
  } finally {
    reader.releaseLock();
  }
  if (!completed)
    throw new Error("The analysis stream ended before a result was ready.");
  return completed;
}

function highlightedText(text: string, snippets: string[]) {
  const matches = snippets
    .filter((snippet) => snippet.trim().length >= 3)
    .map((snippet) => snippet.trim())
    .sort((a, b) => b.length - a.length);
  const parts: Array<{ value: string; highlighted: boolean }> = [];
  let cursor = 0;
  const lowered = text.toLocaleLowerCase();
  while (cursor < text.length) {
    let nextIndex = -1;
    let nextSnippet = "";
    for (const snippet of matches) {
      const index = lowered.indexOf(snippet.toLocaleLowerCase(), cursor);
      if (index >= 0 && (nextIndex < 0 || index < nextIndex)) {
        nextIndex = index;
        nextSnippet = snippet;
      }
    }
    if (nextIndex < 0) {
      parts.push({ value: text.slice(cursor), highlighted: false });
      break;
    }
    if (nextIndex > cursor)
      parts.push({ value: text.slice(cursor, nextIndex), highlighted: false });
    parts.push({
      value: text.slice(nextIndex, nextIndex + nextSnippet.length),
      highlighted: true,
    });
    cursor = nextIndex + nextSnippet.length;
  }
  return parts;
}
const verdictTone: Record<AnalysisResult["verdict"], string> = {
  "Likely Credible": "text-emerald-700 bg-emerald-500/10 dark:text-emerald-300",
  Mixed: "text-amber-700 bg-amber-500/10 dark:text-amber-300",
  "Likely Misleading": "text-rose-700 bg-rose-500/10 dark:text-rose-300",
  Unverifiable: "text-muted-foreground bg-muted",
};

function downloadReport(result: AnalysisResult) {
  const blob = new Blob(
    [
      JSON.stringify(
        { generated_at: new Date().toISOString(), ai_assisted: true, result },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "veritas-analysis-report.json";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

function ScoreRing({ score }: { score: number }) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => setRevealed(true), []);
  return (
    <div
      aria-label={`Credibility score ${score} out of 100`}
      className="score-ring relative grid size-28 shrink-0 place-items-center rounded-full"
      style={{ "--score-progress": `${revealed ? score : 0}%` } as CSSProperties}
    >
      <div className="bg-card grid size-[5.4rem] place-items-center rounded-full">
        <div className="text-center">
          <span className="text-3xl font-semibold tracking-tight">
            <AnimatedNumber value={score} />
          </span>
          <span className="text-muted-foreground block text-[10px]">
            of 100
          </span>
        </div>
      </div>
    </div>
  );
}

export function Workspace() {
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<"text" | "url">("text");
  const [text, setText] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(initialProgress);
  const [preparingMessage, setPreparingMessage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [resultId, setResultId] = useState<string | null>(null);
  const [analyzedText, setAnalyzedText] = useState("");
  const [toast, setToast] = useState("");
  const hasFailedProgress = Object.values(progress).includes("failed");
  const fileRef = useRef<HTMLInputElement>(null);
  const textTabRef = useRef<HTMLButtonElement>(null);
  const urlTabRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem("veritas-history-v1") || "[]",
      );
      if (Array.isArray(stored))
        setHistory(
          stored.filter(
            (item): item is HistoryItem =>
              typeof item === "object" &&
              item !== null &&
              finalResultSchema.safeParse((item as HistoryItem).result).success,
          ),
        );
    } catch {
      /* Ignore malformed device-local history. */
    }
  }, []);

  async function analyze() {
    setError("");
    setResult(null);
    setBusy(true);
    setProgress(initialProgress);
    setPreparingMessage("");
    setResultId(null);
    setAnalyzedText(text.trim());
    try {
      const form = new FormData();
      if (text.trim()) form.set("text", text.trim());
      if (sourceUrl.trim()) form.set("sourceUrl", sourceUrl.trim());
      if (image) form.set("image", image);
      const activeUrl = mode === "url" ? sourceUrl.trim() : "";
      if (!image) {
        const response = await fetch("/api/analyze/stream", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            text: text.trim() || undefined,
            url: activeUrl || undefined,
          }),
        });
        const output = await consumeAnalysisStream(
          response,
          (id, status) =>
            setProgress((current) => ({ ...current, [id]: status })),
          setPreparingMessage,
        );
        setResult(output.result);
        setResultId(output.analysis_id);
        setAnalyzedText(output.analyzed_text || text.trim());
        const titleSource = text || activeUrl || "News assessment";
        const item = {
          id: output.analysis_id ?? crypto.randomUUID(),
          title: titleSource.trim().slice(0, 90),
          createdAt: new Date().toISOString(),
          result: output.result,
        };
        setHistory((current) => {
          const next = [item, ...current].slice(0, 12);
          try {
            localStorage.setItem("veritas-history-v1", JSON.stringify(next));
          } catch {
            /* Keep the in-session result. */
          }
          return next;
        });
        return;
      }

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: form,
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "object" &&
          payload.error !== null &&
          "message" in payload.error
            ? String(payload.error.message)
            : "The analysis could not be completed. Please try again.";
        throw new Error(message);
      }
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("data" in payload)
      )
        throw new Error(
          "The analysis response was incomplete. Please try again.",
        );
      const data = payload.data;
      const resultValue =
        typeof data === "object" && data !== null && "result" in data
          ? data.result
          : data;
      const parsed = finalResultSchema.safeParse(resultValue);
      if (!parsed.success)
        throw new Error(
          "The analysis response could not be validated. Please try again.",
        );
      setResult(parsed.data);
      setAnalyzedText(text.trim());
      setResultId(
        typeof data === "object" &&
          data !== null &&
          "analysis_id" in data &&
          typeof data.analysis_id === "string"
          ? data.analysis_id
          : null,
      );
      const item = {
        id: crypto.randomUUID(),
        title: (text || sourceUrl || image?.name || "News assessment")
          .trim()
          .slice(0, 90),
        createdAt: new Date().toISOString(),
        result: parsed.data,
      };
      setHistory((current) => {
        const next = [item, ...current].slice(0, 12);
        try {
          localStorage.setItem("veritas-history-v1", JSON.stringify(next));
        } catch {
          /* Results still remain available in this session. */
        }
        return next;
      });
    } catch (cause) {
      setProgress((current) =>
        Object.fromEntries(
          Object.entries(current).map(([step, status]) => [
            step,
            status === "active" ? "failed" : status,
          ]),
        ) as Record<ProgressStep, ProgressStatus>,
      );
      setError(
        cause instanceof Error
          ? cause.message
          : "The analysis could not be completed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="workspace-shell min-h-screen">
      <header className="border-border surface-glass sticky top-0 z-30 border-b print:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-7">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              aria-label="Back to Veritas home"
              className="text-muted-foreground hover:text-foreground rounded-lg p-2"
            >
              <ArrowLeft size={17} />
            </Link>
            <span className="brand-mark text-primary-foreground grid size-9 place-items-center rounded-xl">
              <ShieldCheck size={18} />
            </span>
            <div>
              <p className="text-sm font-semibold">Veritas</p>
              <p className="text-muted-foreground text-[11px]">
                Verification workspace
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="text-muted-foreground hover:text-foreground hidden items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium sm:inline-flex"
            >
              <LayoutDashboard size={14} /> Dashboard
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowHistory((value) => !value)}
              aria-expanded={showHistory}
            >
              <History size={15} className="mr-2" />
              History
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-7 px-4 py-8 sm:px-7 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-9 lg:py-12">
        <section className="min-w-0">
          <div className="workspace-enter mb-7 print:hidden">
            <span className="border-primary/15 bg-primary/[.06] text-primary inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold tracking-wide">
              <Sparkles size={13} aria-hidden="true" />
              Evidence-led review
            </span>
            <h1 className="mt-4 text-3xl font-semibold tracking-[-.055em] sm:text-[2.65rem] sm:leading-[1.08]">
              What should we verify?
            </h1>
            <p className="text-muted-foreground mt-3 max-w-xl text-sm leading-6 sm:text-[15px] sm:leading-7">
              Add an article, claim, or screenshot. We’ll assess available
              evidence and explain what remains uncertain.
            </p>
          </div>
          <Card className="workspace-enter border-border/90 overflow-hidden rounded-[1.4rem] shadow-[0_24px_80px_-48px_rgba(15,38,62,.42)] print:hidden">
            <div
              className="border-border flex gap-1 border-b p-2"
              role="tablist"
              aria-label="Input type"
            >
              <button
                ref={textTabRef}
                id="text-tab"
                type="button"
                role="tab"
                aria-controls="input-panel"
                tabIndex={mode === "text" ? 0 : -1}
                aria-selected={mode === "text"}
                onClick={() => setMode("text")}
                onKeyDown={(event) => {
                  if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                    setMode("url");
                    event.preventDefault();
                    window.requestAnimationFrame(() =>
                      urlTabRef.current?.focus(),
                    );
                  }
                }}
                className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${mode === "text" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Newspaper size={15} className="mr-2 inline" />
                Paste text
              </button>
              <button
                ref={urlTabRef}
                id="url-tab"
                type="button"
                role="tab"
                aria-controls="input-panel"
                tabIndex={mode === "url" ? 0 : -1}
                aria-selected={mode === "url"}
                onClick={() => setMode("url")}
                onKeyDown={(event) => {
                  if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                    setMode("text");
                    event.preventDefault();
                    window.requestAnimationFrame(() =>
                      textTabRef.current?.focus(),
                    );
                  }
                }}
                className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${mode === "url" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Link2 size={15} className="mr-2 inline" />
                Article URL
              </button>
            </div>
            <CardContent
              id="input-panel"
              role="tabpanel"
              aria-labelledby={mode === "text" ? "text-tab" : "url-tab"}
              className="space-y-5 p-4 sm:p-6 lg:p-7"
            >
              {mode === "text" ? (
                <label className="block">
                  <span className="mb-2 block text-sm font-medium">
                    News text or claim
                  </span>
                  <textarea
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    rows={8}
                    maxLength={1000000}
                    placeholder="Paste the article or the specific claim you want to check…"
                    className="border-border bg-background/80 placeholder:text-muted-foreground/70 focus:border-primary focus:ring-primary/15 min-h-48 w-full resize-y rounded-2xl border px-4 py-4 text-sm leading-7 transition-shadow outline-none focus:ring-4"
                  />
                  <span className="text-muted-foreground mt-1 block text-right text-xs">
                    {text.length.toLocaleString()} characters
                  </span>
                </label>
              ) : (
                <label className="block">
                  <span className="mb-2 block text-sm font-medium">
                    Article URL
                  </span>
                  <input
                    type="url"
                    value={sourceUrl}
                    onChange={(event) => setSourceUrl(event.target.value)}
                    placeholder="https://publication.com/article"
                    className="border-border bg-background placeholder:text-muted-foreground/70 focus:border-primary focus:ring-primary/20 w-full rounded-xl border px-4 py-3 text-sm outline-none focus:ring-4"
                  />
                  <p className="text-muted-foreground mt-2 text-xs">
                    With a URL alone, Veritas retrieves the public article. When
                    text is supplied too, it analyzes that text and uses the URL
                    as source context.
                  </p>
                </label>
              )}
              {mode === "url" && (
                <label className="block">
                  <span className="mb-2 block text-sm font-medium">
                    Article text{" "}
                    <span className="text-muted-foreground font-normal">
                      (needed for claim analysis)
                    </span>
                  </span>
                  <textarea
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    rows={5}
                    maxLength={1000000}
                    placeholder="Paste the article text for claim-level verification…"
                    className="border-border bg-background focus:border-primary focus:ring-primary/20 w-full rounded-xl border px-4 py-3 text-sm leading-6 outline-none focus:ring-4"
                  />
                  <span className="text-muted-foreground mt-1 block text-right text-xs">
                    {text.length.toLocaleString()} characters
                  </span>
                </label>
              )}
              {mode === "text" && !text && (
                <div className="-mt-2">
                  <p className="text-muted-foreground mb-2 text-xs">
                    Try an example
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "A new study says drinking coffee every day cuts the risk of heart disease by 40%.",
                      "The city council voted unanimously to approve the new public transit budget.",
                    ].map((example, index) => (
                      <button
                        type="button"
                        key={example}
                        onClick={() => setText(example)}
                        className="border-border text-muted-foreground hover:border-primary/40 hover:text-foreground focus-visible:ring-primary rounded-full border px-3 py-1.5 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
                        aria-label={`Use example ${index + 1}`}
                      >
                        {index === 0 ? "Health claim" : "Public policy"}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div
                onDragEnter={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragOver={(event) => event.preventDefault()}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                  const file = event.dataTransfer.files[0];
                  if (file?.type.startsWith("image/")) setImage(file);
                }}
                className={`file-drop-zone border-border bg-muted/20 hover:border-primary/50 rounded-2xl border border-dashed p-4 sm:p-5 ${isDragging ? "is-dragging" : ""}`}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  aria-label="Upload a news screenshot"
                  onChange={(event) =>
                    setImage(event.target.files?.[0] ?? null)
                  }
                />
                {image ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-lg">
                        <FileImage size={17} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {image.name}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          Screenshot attached · text will be extracted for
                          analysis
                        </p>
                      </div>
                    </div>
                    <button
                      className="text-muted-foreground hover:text-foreground rounded-lg p-2"
                      aria-label="Remove screenshot"
                      onClick={() => setImage(null)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 text-left"
                    onClick={() => fileRef.current?.click()}
                  >
                    <span className="bg-muted text-primary grid size-9 place-items-center rounded-lg">
                      <Upload size={16} />
                    </span>
                    <span>
                      <span className="block text-sm font-medium">
                        Add a screenshot
                      </span>
                      <span className="text-muted-foreground mt-0.5 block text-xs">
                        PNG, JPG, or WebP · up to 8 MB · drop it here or browse
                      </span>
                    </span>
                  </button>
                )}
              </div>
              {error && (
                <div
                  role="alert"
                  className="flex gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[.07] p-3 text-sm text-rose-800 dark:text-rose-200"
                >
                  <AlertTriangle className="mt-0.5 shrink-0" size={16} />
                  <p>{error}</p>
                </div>
              )}
              <div className="flex flex-col justify-between gap-3 pt-1 sm:flex-row sm:items-center">
                <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <ShieldCheck size={14} />
                  Your content is assessed as untrusted data.
                </p>
                <Button
                  onClick={analyze}
                  disabled={
                    busy ||
                    (!text.trim() &&
                      !image &&
                      !(mode === "url" && sourceUrl.trim()))
                  }
                  className="h-11 rounded-xl px-5"
                >
                  {busy ? (
                    <>
                      <LoaderCircle className="mr-2 animate-spin" size={16} />
                      Analyzing…
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2" size={16} />
                      Analyze story
                    </>
                  )}
                </Button>
              </div>
              <p className="text-muted-foreground text-right text-[11px]">
                Guest access includes up to 3 analyses per minute.{" "}
                <Link
                  href="/login"
                  className="text-primary font-medium hover:underline"
                >
                  Sign in for saved history
                </Link>
                .
              </p>
            </CardContent>
          </Card>

          {(busy || hasFailedProgress) && (
            <Card aria-live="polite" className="mt-5 rounded-2xl print:hidden">
              <CardContent className="flex items-start gap-4 p-5">
                <span
                  className={`${hasFailedProgress ? "bg-rose-500/10 text-rose-600" : "bg-primary/10 text-primary"} grid size-10 shrink-0 place-items-center rounded-xl`}
                >
                  {hasFailedProgress ? (
                    <AlertTriangle aria-hidden="true" size={18} />
                  ) : (
                    <LoaderCircle aria-hidden="true" className="animate-spin" size={18} />
                  )}
                </span>
                <div className="flex-1">
                  <p className="font-medium">
                    {hasFailedProgress
                      ? "The verification pipeline stopped"
                      : "Reviewing the available signals"}
                  </p>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {hasFailedProgress
                      ? "Completed stages are preserved; active stages are marked failed."
                      : preparingMessage ||
                        "Live updates from the verification pipeline. No interim findings are shown."}
                  </p>
                  <AgentPipeline progress={progress} />
                </div>
              </CardContent>
            </Card>
          )}
          <AnimatePresence initial={false} mode="wait">
            {result && (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduceMotion ? 0 : -6 }}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                key={resultId ?? "current-assessment"}
                transition={{ duration: reduceMotion ? 0 : 0.28 }}
              >
                <Results
                  result={result}
                  inputText={analyzedText}
                  analysisId={resultId}
                  onToast={setToast}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </section>
        <aside className="space-y-4 print:hidden">
          <Card className="surface-glass rounded-2xl">
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-xl">
                  <CircleHelp size={17} />
                </span>
                <h2 className="text-sm font-semibold">How to read this</h2>
              </div>
              <p className="text-muted-foreground mt-3 text-sm leading-6">
                Veritas separates claims, evidence, and presentation signals.
                Follow the source links and consider what may be missing.
              </p>
              <div className="border-border mt-4 border-t pt-4">
                <p className="text-xs leading-5">
                  <strong>AI-assisted assessment.</strong> Scores and verdicts
                  can be incomplete or wrong; they are not absolute truth.
                </p>
              </div>
            </CardContent>
          </Card>
          <Card className="surface-glass rounded-2xl">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Recent analyses</h2>
                <button
                  onClick={() => setShowHistory((value) => !value)}
                  className="text-primary text-xs font-medium hover:underline"
                >
                  {showHistory ? "Hide" : "View all"}
                </button>
              </div>
              {history.length ? (
                <div className="mt-3 space-y-1">
                  {history.slice(0, showHistory ? 12 : 3).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setResult(item.result)}
                      className="hover:bg-muted/70 w-full rounded-lg px-2 py-2 text-left"
                    >
                      <span className="block truncate text-xs font-medium">
                        {item.title}
                      </span>
                      <span className="text-muted-foreground mt-1 block text-[10px]">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground mt-3 text-xs leading-5">
                  Your completed reviews will appear here, stored only in this
                  browser.
                </p>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="border-border bg-card fixed right-4 bottom-4 z-50 rounded-xl border px-4 py-3 text-sm shadow-xl"
        >
          {toast}
          <button
            className="text-muted-foreground hover:text-foreground ml-3"
            onClick={() => setToast("")}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </main>
  );
}

export function Results({
  result,
  inputText = "",
  analysisId = null,
  onToast,
}: {
  result: AnalysisResult;
  inputText?: string;
  analysisId?: string | null;
  onToast?: (message: string) => void;
}) {
  const [openClaims, setOpenClaims] = useState<number[]>(
    result.claims.map((_, index) => index),
  );
  const [localToast, setLocalToast] = useState("");
  function notify(message: string) {
    if (onToast) onToast(message);
    else setLocalToast(message);
  }
  async function copyLink() {
    const text = analysisId
      ? `${window.location.origin}/dashboard/analyses/${analysisId}`
      : `${result.verdict} · ${result.credibility_score}/100\n${result.summary}`;
    try {
      await navigator.clipboard.writeText(text);
      notify(
        analysisId ? "Analysis link copied." : "Assessment summary copied.",
      );
    } catch {
      notify("Copy failed. Select and copy the assessment text instead.");
    }
  }
  async function share() {
    const url = analysisId
      ? `${window.location.origin}/dashboard/analyses/${analysisId}`
      : undefined;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Veritas news assessment",
          text: `${result.verdict} · ${result.credibility_score}/100. ${result.summary}`,
          ...(url ? { url } : {}),
        });
      } catch {
        /* A cancelled share sheet is not an error. */
      }
    } else {
      await copyLink();
    }
  }
  return (
    <section
      aria-labelledby="result-title"
      className="mt-8 space-y-5 print:mt-0 print:space-y-3"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-primary text-xs font-semibold tracking-[.15em] uppercase">
            Analysis complete
          </p>
          <h2
            id="result-title"
            className="mt-1 text-2xl font-semibold tracking-tight"
          >
            Assessment overview
          </h2>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={copyLink}>
            <Copy size={14} className="mr-2" />
            {analysisId ? "Copy link" : "Copy summary"}
          </Button>
          <Button variant="outline" size="sm" onClick={share}>
            <Share2 size={14} className="mr-2" />
            Share
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadReport(result)}
          >
            <Download size={14} className="mr-2" />
            JSON
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer size={14} className="mr-2" />
            Save PDF
          </Button>
        </div>
      </div>
      <Card className="result-card overflow-hidden rounded-2xl">
        <CardContent className="p-5 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <ScoreRing score={result.credibility_score} />
            <div className="min-w-0">
              <span
                className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${verdictTone[result.verdict]}`}
              >
                {result.verdict}
              </span>
              <p className="mt-3 max-w-2xl text-base leading-7">
                {result.summary}
              </p>
              <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="border-border inline-flex items-center gap-1.5 rounded-full border px-2 py-1">
                  <span
                    className={`size-1.5 rounded-full ${result.confidence === "high" ? "bg-emerald-500" : result.confidence === "medium" ? "bg-amber-500" : "bg-slate-400"}`}
                  />
                  Confidence:{" "}
                  <span className="text-foreground font-medium capitalize">
                    {result.confidence}
                  </span>
                </span>
                <span>AI-assisted assessment, not absolute truth</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="result-card rounded-2xl">
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold">Source credibility</h3>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                ["Reputation", result.source_assessment.reputation],
                ["Transparency", result.source_assessment.transparency],
                ["Sensationalism", result.source_assessment.sensationalism],
              ].map(([name, value]) => (
                <div key={name} className="bg-muted/60 rounded-xl p-3">
                  <p className="text-muted-foreground text-[10px]">{name}</p>
                  <p className="mt-1 text-xs font-semibold capitalize">
                    {value}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-muted-foreground mt-3 text-xs leading-5">
              {result.source_assessment.summary}
            </p>
          </CardContent>
        </Card>
        <Card className="result-card rounded-2xl">
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold">Evidence balance</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-500/10 p-3">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  Supporting
                </p>
                <p className="mt-1 text-xl font-semibold">
                  {result.claims.reduce(
                    (sum, claim) => sum + claim.supporting_findings.length,
                    0,
                  )}
                </p>
              </div>
              <div className="rounded-xl bg-rose-500/10 p-3">
                <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  Contradicting
                </p>
                <p className="mt-1 text-xl font-semibold">
                  {result.claims.reduce(
                    (sum, claim) => sum + claim.contradicting_findings.length,
                    0,
                  )}
                </p>
              </div>
            </div>
            <p className="text-muted-foreground mt-3 text-xs">
              Evidence counts reflect findings returned by the analysis
              pipeline.
            </p>
          </CardContent>
        </Card>
      </div>
      <Card className="result-card rounded-2xl">
        <CardContent className="p-5 sm:p-6">
          <h3 className="text-base font-semibold">Claim verification</h3>
          {result.claims.length ? (
            <div className="divide-border mt-3 divide-y">
              {result.claims.map((claim, index) => {
                const open = openClaims.includes(index);
                return (
                  <article
                    key={`${claim.claim}-${index}`}
                    className="claim-row py-4"
                    style={{ animationDelay: `${index * 55}ms` }}
                  >
                    <button
                      className="flex w-full items-start justify-between gap-3 text-left"
                      aria-expanded={open}
                      onClick={() =>
                        setOpenClaims((items) =>
                          open
                            ? items.filter((item) => item !== index)
                            : [...items, index],
                        )
                      }
                    >
                      <span>
                        <span className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
                          Claim {index + 1} · {claim.stance}
                        </span>
                        <span className="mt-1 block text-sm leading-6 font-medium">
                          {claim.claim}
                        </span>
                      </span>
                      {open ? (
                        <ChevronUp size={17} />
                      ) : (
                        <ChevronDown size={17} />
                      )}
                    </button>
                    {open && (
                      <div className="claim-detail mt-3">
                        <p className="text-muted-foreground text-sm leading-6">
                          {claim.summary}
                        </p>
                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                          {[
                            [
                              "Supporting evidence",
                              claim.supporting_findings,
                              "text-emerald-700 dark:text-emerald-300",
                            ],
                            [
                              "Contradicting evidence",
                              claim.contradicting_findings,
                              "text-rose-700 dark:text-rose-300",
                            ],
                          ].map(([label, findings, tone]) => (
                            <div
                              key={String(label)}
                              className="bg-muted/50 rounded-xl p-3"
                            >
                              <p className={`text-xs font-semibold ${tone}`}>
                                {String(label)}
                              </p>
                              {(findings as string[]).length ? (
                                <ul className="mt-2 space-y-2">
                                  {(findings as string[]).map((finding) => (
                                    <li
                                      className="text-xs leading-5"
                                      key={finding}
                                    >
                                      {finding}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-muted-foreground mt-2 text-xs">
                                  No grounded findings returned.
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                        {claim.sources.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {claim.sources.map((source) => (
                              <a
                                key={source.id}
                                href={source.url}
                                target="_blank"
                                rel="noreferrer"
                                className="border-border text-primary hover:bg-muted inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs"
                              >
                                <Link2 className="shrink-0" size={12} />
                                <span className="truncate">{source.title}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="text-muted-foreground mt-3 text-sm">
              No distinct verifiable factual claims were extracted.
            </p>
          )}
        </CardContent>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-2xl lg:col-span-2 print:hidden">
          <CardContent className="p-5">
            <details>
              <summary className="focus-visible:ring-primary cursor-pointer text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none">
                Original text and flagged passages
                <span className="text-muted-foreground ml-2 text-xs font-normal">
                  {result.manipulation_flags.length} signal
                  {result.manipulation_flags.length === 1 ? "" : "s"}
                </span>
              </summary>
              {inputText ? (
                <p className="bg-muted/40 mt-3 rounded-xl p-4 text-sm leading-7 whitespace-pre-wrap">
                  {highlightedText(
                    inputText,
                    result.manipulation_flags.map((flag) => flag.snippet),
                  ).map((part, index) =>
                    part.highlighted ? (
                      <mark
                        key={index}
                        className="text-foreground rounded bg-amber-300/60 px-0.5 dark:bg-amber-400/30"
                      >
                        {part.value}
                      </mark>
                    ) : (
                      <span key={index}>{part.value}</span>
                    ),
                  )}
                </p>
              ) : (
                <p className="text-muted-foreground mt-3 text-sm">
                  Original text is unavailable for this assessment.
                </p>
              )}
            </details>
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold">Manipulation signals</h3>
            {result.manipulation_flags.length ? (
              <ul className="mt-3 space-y-3">
                {result.manipulation_flags.map((flag, index) => (
                  <li
                    key={`${flag.type}-${index}`}
                    className="border-border border-l-2 pl-3"
                  >
                    <p className="text-xs font-semibold capitalize">
                      {flag.type.replaceAll("_", " ")}
                    </p>
                    <blockquote className="text-muted-foreground mt-1 text-xs italic">
                      “{flag.snippet}”
                    </blockquote>
                    <p className="mt-1 text-xs leading-5">{flag.explanation}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground mt-3 text-xs leading-5">
                No specific manipulation signals were identified in the supplied
                text. This is not proof none are present.
              </p>
            )}
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold">
              How this assessment was formed
            </h3>
            <p className="text-muted-foreground mt-3 text-sm leading-6">
              {result.explainability.explanation}
            </p>
            <div className="border-border mt-4 border-t pt-3">
              <p className="text-xs font-semibold">Scoring factors</p>
              <ul className="text-muted-foreground mt-2 space-y-1.5">
                {result.scoring_breakdown.weights.map((item) => (
                  <li key={item.factor} className="text-xs leading-5">
                    <span className="text-foreground font-medium">
                      {item.factor}:
                    </span>{" "}
                    {item.rule}
                  </li>
                ))}
              </ul>
            </div>
            {result.limitations.length > 0 && (
              <p className="text-muted-foreground mt-3 text-xs leading-5">
                <strong className="text-foreground">Limitations:</strong>{" "}
                {result.limitations.join(" ")}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      <Card className="rounded-2xl">
        <CardContent className="p-5">
          <div className="flex items-center gap-2">
            <FileSearch className="text-primary" size={16} />
            <h3 className="text-sm font-semibold">Sources used</h3>
            <span className="text-muted-foreground text-xs">
              ({result.sources.length})
            </span>
          </div>
          {result.sources.length ? (
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {result.sources.map((source) => (
                <li key={source.id}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="border-border hover:border-primary/40 flex items-center gap-2 rounded-xl border p-3"
                  >
                    <span className="bg-muted text-primary grid size-8 shrink-0 place-items-center rounded-lg">
                      <Link2 size={14} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium">
                        {source.title}
                      </span>
                      <span className="text-muted-foreground mt-0.5 block truncate text-[10px]">
                        {source.domain}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground mt-3 text-xs leading-5">
              No source URLs were returned in grounding metadata. No citations
              are shown.
            </p>
          )}
        </CardContent>
      </Card>
      <p className="text-muted-foreground flex items-start gap-2 px-1 text-xs leading-5">
        <AlertTriangle className="mt-0.5 shrink-0" size={14} />
        Treat this as a starting point for your own review. Evidence coverage
        and source independence may be limited.
      </p>
      {localToast && (
        <div
          role="status"
          aria-live="polite"
          className="border-border bg-card fixed right-4 bottom-4 z-50 rounded-xl border px-4 py-3 text-sm shadow-xl print:hidden"
        >
          {localToast}
          <button
            className="text-muted-foreground hover:text-foreground ml-3"
            onClick={() => setLocalToast("")}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </section>
  );
}
