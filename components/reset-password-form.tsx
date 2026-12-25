"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/db/supabase-browser";

const inputClassName =
  "h-12 w-full rounded-xl border border-border bg-background/80 px-3.5 text-sm shadow-sm outline-none transition focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Those passwords don’t match. Please check and try again.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) throw updateError;
      router.replace("/login?notice=password_updated");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "We couldn’t update your password. Request a new reset link and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form aria-busy={busy} className="space-y-4" onSubmit={submit}>
      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="new-password">
          New password
        </label>
        <div className="relative">
          <LockKeyhole
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
            size={16}
          />
          <input
            autoComplete="new-password"
            className={`${inputClassName} pl-10`}
            id="new-password"
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="confirm-password">
          Confirm new password
        </label>
        <div className="relative">
          <LockKeyhole
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
            size={16}
          />
          <input
            autoComplete="new-password"
            className={`${inputClassName} pl-10`}
            id="confirm-password"
            minLength={8}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            type="password"
            value={confirmPassword}
          />
        </div>
      </div>
      {error && (
        <p
          className="rounded-xl border border-red-500/20 bg-red-500/5 px-3.5 py-3 text-sm text-red-700 dark:text-red-300"
          role="alert"
        >
          {error}
        </p>
      )}
      <Button
        aria-busy={busy}
        className="h-12 w-full rounded-xl shadow-[0_8px_20px_var(--accent-glow)]"
        disabled={busy}
        type="submit"
      >
        {busy ? (
          <LoaderCircle
            aria-hidden="true"
            className="mr-2 animate-spin"
            size={16}
          />
        ) : (
          <LockKeyhole aria-hidden="true" className="mr-2" size={16} />
        )}
        {busy ? "Updating password…" : "Update password"}
        <ArrowRight aria-hidden="true" className="ml-auto" size={16} />
      </Button>
    </form>
  );
}
