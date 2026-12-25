"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Copy, KeyRound, Plus, ShieldOff, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export type ApiKeyItem = {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  rate_limit_per_min: number;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
  usage_sparkline: number[];
};

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString() : "Never used";
}

function UsageBars({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  return (
    <div
      className="flex h-8 items-end gap-1"
      role="img"
      aria-label={`API requests in last seven days: ${values.join(", ")}`}
    >
      {values.map((value, index) => (
        <span
          key={index}
          title={`${value} request${value === 1 ? "" : "s"}`}
          className="bg-primary/70 min-w-1 flex-1 rounded-t-sm"
          style={{
            height: `${Math.max(value ? 18 : 8, (value / max) * 100)}%`,
          }}
        />
      ))}
    </div>
  );
}

export function ApiKeysShell({
  email,
  initialKeys,
  loadError = "",
}: {
  email: string;
  initialKeys: ApiKeyItem[];
  loadError?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [keys, setKeys] = useState(initialKeys);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<string[]>([
    "analyze:write",
    "analyses:read",
  ]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(loadError);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [modalError, setModalError] = useState("");
  const [toast, setToast] = useState("");
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const secretInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!createdKey) return;
    secretInputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeSecret();
      if (event.key === "Tab") {
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
          "button:not([disabled]), input:not([disabled])",
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [createdKey]);

  function closeSecret() {
    setCreatedKey(null);
    setCopied(false);
    setModalError("");
  }

  async function createKey(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/keys", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, scopes }),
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
            : "The key could not be created. Please try again.";
        throw new Error(message);
      }
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("data" in payload) ||
        typeof payload.data !== "object" ||
        payload.data === null ||
        !("key" in payload.data) ||
        typeof payload.data.key !== "string"
      )
        throw new Error(
          "The key was created, but its one-time secret was not returned. Contact support before retrying.",
        );
      const data = payload.data as Record<string, unknown>;
      if (typeof data.key !== "string")
        throw new Error(
          "The key was created, but its one-time secret was not returned. Contact support before retrying.",
        );
      const newKey = data.key;
      const metadata = { ...data };
      delete metadata.key;
      if (typeof metadata.id === "string") {
        setKeys((current) => [
          {
            id: metadata.id as string,
            name: String(metadata.name ?? name),
            key_prefix: String(metadata.key_prefix ?? "vrt_live_••••••••"),
            scopes: Array.isArray(metadata.scopes)
              ? metadata.scopes.filter(
                  (scope): scope is string => typeof scope === "string",
                )
              : scopes,
            rate_limit_per_min: Number(metadata.rate_limit_per_min ?? 20),
            last_used_at: null,
            revoked_at: null,
            created_at: String(metadata.created_at ?? new Date().toISOString()),
            usage_sparkline: [0, 0, 0, 0, 0, 0, 0],
          },
          ...current,
        ]);
      }
      setName("");
      setCreatedKey(newKey);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The key could not be created. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function copySecret() {
    if (!createdKey) return;
    try {
      await navigator.clipboard.writeText(createdKey);
      setCopied(true);
      setModalError("");
      setToast("API key copied. Store it somewhere secure now.");
    } catch {
      setModalError(
        "Clipboard access was denied. Select the key field and copy it manually.",
      );
    }
  }

  async function revokeKey(key: ApiKeyItem) {
    if (
      !window.confirm(
        `Revoke “${key.name}”? Requests using this key will stop working.`,
      )
    )
      return;
    setRevokingId(key.id);
    setError("");
    try {
      const response = await fetch(`/api/v1/keys/${key.id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("The API key could not be revoked.");
      setKeys((current) =>
        current.map((item) =>
          item.id === key.id
            ? { ...item, revoked_at: new Date().toISOString() }
            : item,
        ),
      );
      setToast("API key revoked.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The API key could not be revoked.",
      );
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <main className="dashboard-shell min-h-screen">
      <header className="site-header flex h-[76px] items-center justify-between px-5 sm:px-8 lg:px-10">
        <div className="flex items-center gap-3">
          <span className="brand-mark text-primary-foreground grid size-9 place-items-center rounded-xl">
            <KeyRound size={17} />
          </span>
          <div>
            <p className="text-sm font-semibold">API keys</p>
            <Link
              href="/dashboard"
              className="text-muted-foreground hover:text-primary text-xs"
            >
              Back to dashboard
            </Link>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/analyze"
            className="bg-primary text-primary-foreground rounded-xl px-3 py-2 text-xs font-semibold sm:px-4 sm:text-sm"
          >
            New analysis
          </Link>
          <span className="hidden sm:block">
            <SignOutButton compact />
          </span>
          <ThemeToggle />
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-7 sm:py-10">
        <div className="mb-7">
          <p className="text-primary text-[11px] font-semibold tracking-[.16em] uppercase">
            Developer settings
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-.05em] sm:text-4xl">
            Manage API keys
          </h1>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-6">
            Create scoped credentials for your integrations. A secret is
            displayed once when the key is created.
          </p>
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Card className="rounded-2xl">
            <CardContent className="p-5 sm:p-6">
              <h2 className="text-base font-semibold">Create an API key</h2>
              <p className="text-muted-foreground mt-1 text-xs">
                Use a descriptive name so you can recognize the integration
                later.
              </p>
              <form
                onSubmit={(event) => void createKey(event)}
                className="mt-5 space-y-4"
              >
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">
                    Key name
                  </span>
                  <input
                    required
                    minLength={1}
                    maxLength={80}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Newsroom research tool"
                    className="border-border bg-background focus-visible:ring-primary w-full rounded-xl border px-3.5 py-3 text-sm outline-none focus-visible:ring-2"
                  />
                </label>
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">
                    Permissions
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {[
                      {
                        id: "analyze:write",
                        label: "Run analyses",
                        detail: "Submit text or article URLs for verification.",
                      },
                      {
                        id: "analyses:read",
                        label: "Read analyses",
                        detail: "Retrieve saved analysis results.",
                      },
                    ].map((scope) => (
                      <label
                        key={scope.id}
                        className="border-border hover:bg-muted/30 flex cursor-pointer gap-3 rounded-xl border p-3"
                      >
                        <input
                          type="checkbox"
                          checked={scopes.includes(scope.id)}
                          onChange={(event) =>
                            setScopes((current) =>
                              event.target.checked
                                ? [...current, scope.id]
                                : current.filter((item) => item !== scope.id),
                            )
                          }
                          className="accent-primary mt-0.5 size-4"
                        />
                        <span>
                          <span className="block text-xs font-semibold">
                            {scope.label}
                          </span>
                          <span className="text-muted-foreground mt-1 block text-[11px] leading-4">
                            {scope.detail}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300"
                  >
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  disabled={busy || !name.trim() || scopes.length === 0}
                  className="h-10 rounded-xl"
                >
                  <Plus className="mr-2" size={15} />
                  {busy ? "Creating key…" : "Create key"}
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card className="surface-glass rounded-2xl">
            <CardContent className="p-5">
              <h2 className="text-sm font-semibold">Keep your key safe</h2>
              <ul className="text-muted-foreground mt-3 space-y-2 text-xs leading-5">
                <li>• The full secret is shown only once.</li>
                <li>• Store it in a server-side secret manager.</li>
                <li>• Never place it in browser code or source control.</li>
                <li>• Revoke a key immediately if it may be exposed.</li>
              </ul>
              <p className="border-border mt-4 border-t pt-4 text-xs">
                <span className="font-semibold">Signed in as</span>
                <br />
                <span className="text-muted-foreground mt-1 block break-all">
                  {email}
                </span>
              </p>
            </CardContent>
          </Card>
        </div>
        <section
          className="border-border bg-card mt-6 overflow-hidden rounded-2xl border"
          aria-labelledby="keys-heading"
        >
          <div className="border-border flex items-center justify-between border-b px-5 py-4">
            <div>
              <h2 id="keys-heading" className="text-sm font-semibold">
                Your keys
              </h2>
              <p className="text-muted-foreground mt-1 text-xs">
                Usage covers the last seven days.
              </p>
            </div>
            <span className="bg-muted rounded-full px-2.5 py-1 text-xs tabular-nums">
              {keys.length}
            </span>
          </div>
          {keys.length ? (
            <div className="divide-border divide-y">
              {keys.map((key) => (
                <article
                  key={key.id}
                  className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_130px_auto] sm:items-center sm:px-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold">{key.name}</h3>
                      <span
                        className={
                          key.revoked_at
                            ? "rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300"
                            : "rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
                        }
                      >
                        {key.revoked_at ? "Revoked" : "Active"}
                      </span>
                    </div>
                    <code className="text-muted-foreground mt-1 block font-mono text-xs">
                      {key.key_prefix}••••••••
                    </code>
                    <p className="text-muted-foreground mt-1 text-[11px]">
                      Scopes: {key.scopes.join(", ")} · {key.rate_limit_per_min}
                      /min · Last used {formatDate(key.last_used_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground mb-1 text-[10px]">
                      7 day usage
                    </p>
                    <UsageBars values={key.usage_sparkline} />
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(key.revoked_at) || revokingId === key.id}
                    onClick={() => void revokeKey(key)}
                    className="border-border text-muted-foreground inline-flex h-9 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-600 disabled:opacity-45"
                    aria-label={`Revoke ${key.name}`}
                  >
                    <ShieldOff size={14} />
                    {revokingId === key.id ? "Revoking…" : "Revoke"}
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="px-5 py-12 text-center">
              <span className="bg-primary/10 text-primary mx-auto grid size-11 place-items-center rounded-xl">
                <KeyRound size={18} />
              </span>
              <h3 className="mt-3 text-sm font-semibold">No API keys yet</h3>
              <p className="text-muted-foreground mt-1 text-xs">
                Create a key to connect a trusted server integration.
              </p>
            </div>
          )}
        </section>
      </div>
      <AnimatePresence>
        {createdKey && (
          <motion.div
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4"
            exit={{ opacity: 0 }}
            initial={reduceMotion ? false : { opacity: 0 }}
            key="api-key-dialog"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeSecret();
            }}
          >
            <section
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="secret-title"
              aria-describedby="secret-description"
              className="modal-panel border-border bg-card w-full max-w-lg rounded-2xl border p-5 shadow-2xl sm:p-6"
            >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-primary text-[10px] font-semibold tracking-[.15em] uppercase">
                  One-time display
                </p>
                <h2 id="secret-title" className="mt-1 text-lg font-semibold">
                  Your API key is ready
                </h2>
              </div>
              <button
                onClick={closeSecret}
                className="text-muted-foreground hover:bg-muted grid size-8 place-items-center rounded-lg"
                aria-label="Close key dialog"
              >
                <X size={17} />
              </button>
            </div>
            <p
              id="secret-description"
              className="text-muted-foreground mt-3 text-sm leading-5"
            >
              Copy this secret now. For your security, Veritas cannot show it
              again after you close this dialog.
            </p>
            <label className="sr-only" htmlFor="new-api-key">
              New API key
            </label>
            <input
              ref={secretInputRef}
              id="new-api-key"
              readOnly
              value={createdKey}
              onFocus={(event) => event.currentTarget.select()}
              className="border-border bg-muted/50 mt-4 w-full rounded-xl border px-3 py-3 font-mono text-xs sm:text-sm"
            />
            {modalError && (
              <p
                role="alert"
                className="mt-2 text-xs text-rose-700 dark:text-rose-300"
              >
                {modalError}
              </p>
            )}
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={closeSecret}>
                Done
              </Button>
              <Button onClick={() => void copySecret()}>
                {copied ? (
                  <Check className="mr-2" size={15} />
                ) : (
                  <Copy className="mr-2" size={15} />
                )}
                {copied ? "Copied" : "Copy key"}
              </Button>
            </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="toast-enter border-border bg-card fixed right-4 bottom-4 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm shadow-xl"
        >
          {toast}
          <button
            className="text-primary ml-3"
            onClick={() => setToast("")}
            aria-label="Dismiss notification"
          >
            Dismiss
          </button>
        </div>
      )}
    </main>
  );
}
