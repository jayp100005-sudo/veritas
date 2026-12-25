"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/db/supabase-browser";
import { getSafeRedirectPath } from "@/lib/auth/redirect";

type AuthFormProps = {
  mode: "login" | "signup";
  authConfigured: boolean;
  nextPath?: string;
  initialError?: string;
};

const inputClassName =
  "h-12 w-full rounded-xl border border-border bg-background/80 px-3.5 text-sm shadow-sm outline-none transition focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10";

export function AuthForm({
  mode,
  authConfigured,
  nextPath,
  initialError,
}: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busyAction, setBusyAction] = useState<
    "email" | "google" | "reset" | null
  >(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(initialError ?? "");
  const destination = getSafeRedirectPath(nextPath);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyAction("email");
    setError("");
    setMessage("");

    try {
      const supabase = createSupabaseBrowserClient();
      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`,
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setMessage(
            "Check your inbox to confirm your email, then come back to sign in.",
          );
        } else {
          router.replace(destination);
          router.refresh();
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
        router.replace(destination);
        router.refresh();
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Authentication failed. Please try again.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function signInWithGoogle() {
    setBusyAction("google");
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`,
        },
      });
      if (oauthError) throw oauthError;
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Google sign-in is unavailable right now.",
      );
      setBusyAction(null);
    }
  }

  async function sendPasswordReset() {
    if (!email) {
      setError("Enter your email address first, then request a reset link.");
      setMessage("");
      return;
    }

    setBusyAction("reset");
    setError("");
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email,
        { redirectTo },
      );
      if (resetError) throw resetError;
      setMessage(
        "If an account uses that email, a password reset link is on its way.",
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "We couldn’t send a reset link. Please try again.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div aria-busy={busyAction !== null}>
      <Button
        className="border-border bg-background text-foreground hover:bg-muted/70 h-12 w-full rounded-xl shadow-sm transition-all hover:-translate-y-px hover:shadow-md"
        aria-busy={busyAction === "google"}
        disabled={busyAction !== null || !authConfigured}
        onClick={signInWithGoogle}
        type="button"
        variant="outline"
      >
        {busyAction === "google" ? (
          <LoaderCircle
            aria-hidden="true"
            className="mr-2 animate-spin"
            size={16}
          />
        ) : (
          <GoogleMark />
        )}
        {busyAction === "google"
          ? "Connecting to Google…"
          : "Continue with Google"}
      </Button>
      <div className="text-muted-foreground my-5 flex items-center gap-3 text-[11px] font-medium tracking-[0.12em] uppercase">
        <span className="bg-border h-px flex-1" />
        or continue with email
        <span className="bg-border h-px flex-1" />
      </div>
      <form className="space-y-4" onSubmit={submit}>
        {isSignup && (
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="display-name">
              Name
            </label>
            <input
              autoComplete="name"
              className={inputClassName}
              id="display-name"
              maxLength={80}
              onChange={(event) => setDisplayName(event.target.value)}
              required
              value={displayName}
            />
          </div>
        )}
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="email">
            Email address
          </label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
              size={16}
            />
            <input
              autoComplete="email"
              className={`${inputClassName} pl-10`}
              id="email"
              placeholder="you@company.com"
              onChange={(event) => setEmail(event.target.value)}
              spellCheck={false}
              required
              type="email"
              value={email}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium" htmlFor="password">
              Password
            </label>
            {!isSignup && (
              <button
                className="text-primary focus-visible:ring-ring rounded-sm text-xs font-medium hover:underline focus-visible:ring-2 focus-visible:outline-none"
                disabled={busyAction !== null || !authConfigured}
                onClick={sendPasswordReset}
                type="button"
              >
                {busyAction === "reset"
                  ? "Sending reset link…"
                  : "Forgot password?"}
              </button>
            )}
          </div>
          <div className="relative">
            <LockKeyhole
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
              size={16}
            />
            <input
              autoComplete={isSignup ? "new-password" : "current-password"}
              className={`${inputClassName} pl-10`}
              id="password"
              minLength={isSignup ? 8 : undefined}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={isSignup ? "At least 8 characters" : "Your password"}
              required
              type="password"
              value={password}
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
        {message && (
          <p
            className="border-primary/20 bg-primary/5 text-foreground rounded-xl border px-3.5 py-3 text-sm"
            role="status"
          >
            {message}
          </p>
        )}
        <Button
          className="h-12 w-full rounded-xl shadow-[0_8px_20px_var(--accent-glow)] transition-all hover:-translate-y-px hover:shadow-md"
          aria-busy={busyAction === "email"}
          disabled={busyAction !== null || !authConfigured}
          type="submit"
        >
          {busyAction === "email" ? (
            <LoaderCircle
              aria-hidden="true"
              className="mr-2 animate-spin"
              size={16}
            />
          ) : (
            <Mail aria-hidden="true" className="mr-2" size={16} />
          )}
          {busyAction === "email"
            ? isSignup
              ? "Creating account…"
              : "Signing in…"
            : isSignup
              ? "Create account"
              : "Sign in"}
          <ArrowRight aria-hidden="true" className="ml-auto" size={16} />
        </Button>
      </form>
      <p className="text-muted-foreground mt-5 text-center text-sm">
        {isSignup ? "Already have an account?" : "New to Veritas?"}{" "}
        <Link
          className="text-primary font-semibold hover:underline"
          href={`${isSignup ? "/login" : "/signup"}${nextPath ? `?next=${encodeURIComponent(destination)}` : ""}`}
        >
          {isSignup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" className="mr-2 size-4" viewBox="0 0 48 48">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.98 46.98 31.97 46.98 24.55Z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.45-4.88 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
      />
    </svg>
  );
}
