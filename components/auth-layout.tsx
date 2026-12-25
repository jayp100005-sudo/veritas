import Link from "next/link";
import { ClerkProvider, SignIn, SignUp } from "@clerk/nextjs";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CircleDashed,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getSafeRedirectPath } from "@/lib/auth/redirect";

type AuthLayoutProps = {
  mode: "login" | "signup";
  nextPath?: string;
  error?: string;
  notice?: string;
};

export function AuthLayout({ mode, nextPath, error, notice }: AuthLayoutProps) {
  const isSignup = mode === "signup";
  const clerkPublishableKey =
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? "";
  const clerkConfigured = clerkPublishableKey.startsWith("pk_");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const supabaseConfigured = Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      !/your_project_ref|placeholder/i.test(supabaseUrl) &&
      !/your_anon_key|placeholder/i.test(supabaseAnonKey),
  );
  const authConfigured = clerkConfigured || supabaseConfigured;
  const destination = getSafeRedirectPath(nextPath);
  return (
    <main className="auth-shell min-h-screen">
      <header className="site-header mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link
          aria-label="Veritas home"
          className="flex items-center gap-2.5"
          href="/"
        >
          <span className="brand-mark text-primary-foreground grid size-9 place-items-center rounded-xl">
            <ShieldCheck aria-hidden="true" size={19} />
          </span>
          <span className="text-lg font-semibold tracking-tight">
            veritas<span className="text-primary">.</span>
          </span>
        </Link>
        <ThemeToggle />
      </header>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-8 pb-16 sm:px-8 sm:pt-12 lg:grid-cols-[1fr_.8fr] lg:items-center lg:gap-20 lg:px-12 lg:pb-24">
        <section className="hidden lg:block">
          <div className="border-border surface-glass text-muted-foreground inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium shadow-sm">
            <Sparkles aria-hidden="true" className="text-primary" size={14} />A
            clearer way to read what matters
          </div>
          <h1 className="mt-7 max-w-xl text-5xl leading-[1.06] font-semibold tracking-[-0.06em]">
            A little more context.
            <br />
            <span className="text-primary">A lot more clarity.</span>
          </h1>
          <p className="text-muted-foreground mt-5 max-w-lg text-base leading-8">
            Save a place for thoughtful verification and keep the sources and
            questions that help you look closer.
          </p>
          <div className="border-border surface-glass mt-10 flex max-w-lg items-start gap-3 rounded-2xl border p-4 shadow-sm">
            <span className="bg-primary/10 text-primary grid size-9 shrink-0 place-items-center rounded-xl">
              <BookOpenCheck aria-hidden="true" size={17} />
            </span>
            <p className="text-muted-foreground text-sm leading-6">
              Veritas offers AI-assisted assessments, not absolute truth. Your
              judgment and reliable sources come first.
            </p>
          </div>
        </section>
        <section
          aria-labelledby="auth-title"
          className="mx-auto w-full max-w-md"
        >
          <Link
            className="text-muted-foreground hover:text-foreground mb-5 inline-flex items-center gap-2 text-sm transition-colors"
            href="/"
          >
            <ArrowLeft aria-hidden="true" size={15} />
            Back to Veritas
          </Link>
          <Card className="auth-card border-border rounded-3xl">
            <CardContent className="p-6 sm:p-8">
              <div className="mb-7">
                <p className="text-primary text-xs font-semibold tracking-[0.14em] uppercase">
                  Your Veritas account
                </p>
                <h1
                  className="mt-2 text-2xl font-semibold tracking-[-0.035em]"
                  id="auth-title"
                >
                  {!authConfigured
                    ? "Account access is not available yet"
                    : isSignup
                      ? "Create your account"
                      : "Welcome back"}
                </h1>
                <p className="text-muted-foreground mt-2 text-sm leading-6">
                  {!authConfigured
                    ? "You can still explore the verification workspace."
                    : isSignup
                      ? "Get started with a more considered way to verify."
                      : "Sign in to continue to your workspace."}
                </p>
              </div>
              {error === "auth_callback" && (
                <p
                  className="mb-4 rounded-xl border border-red-500/20 bg-red-500/5 px-3.5 py-3 text-sm text-red-700 dark:text-red-300"
                  role="alert"
                >
                  That sign-in link expired or could not be verified. Please try
                  again.
                </p>
              )}
              {notice === "password_updated" && (
                <p
                  className="border-primary/20 bg-primary/5 text-foreground mb-4 rounded-xl border px-3.5 py-3 text-sm"
                  role="status"
                >
                  Your password has been updated. You can sign in now.
                </p>
              )}
              {clerkConfigured ? (
                <ClerkProvider publishableKey={clerkPublishableKey}>
                  <div className="clerk-auth w-full">
                    {isSignup ? (
                      <SignUp
                        appearance={clerkAppearance}
                        forceRedirectUrl={destination}
                        path="/signup"
                        routing="path"
                        signInUrl="/login"
                      />
                    ) : (
                      <SignIn
                        appearance={clerkAppearance}
                        forceRedirectUrl={destination}
                        path="/login"
                        routing="path"
                        signUpUrl="/signup"
                      />
                    )}
                  </div>
                </ClerkProvider>
              ) : supabaseConfigured ? (
                <AuthForm
                  authConfigured={authConfigured}
                  initialError={
                    error &&
                    !["supabase_not_configured", "auth_callback"].includes(
                      error,
                    )
                      ? "Sign-in could not be completed. Please try again."
                      : undefined
                  }
                  mode={mode}
                  nextPath={nextPath}
                />
              ) : (
                <div
                  className="border-border bg-muted/35 rounded-2xl border p-4 sm:p-5"
                  role="status"
                >
                  <div className="flex items-start gap-3">
                    <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-xl">
                      <CircleDashed aria-hidden="true" size={19} />
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold">
                        Sign-in setup is in progress
                      </h2>
                      <p className="text-muted-foreground mt-1 text-sm leading-6">
                        Connect an authentication provider to enable account
                        access. You can still explore the verification
                        workspace.
                      </p>
                    </div>
                  </div>
                  <Button
                    asChild
                    className="mt-4 h-11 w-full rounded-xl sm:w-auto"
                  >
                    <Link href="/workspace">
                      Open workspace
                      <ArrowRight
                        aria-hidden="true"
                        className="ml-2"
                        size={16}
                      />
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
          <p className="text-muted-foreground mt-5 text-center text-xs leading-5">
            {authConfigured
              ? "By continuing, you agree to use Veritas thoughtfully and verify important claims independently."
              : "Veritas provides AI-assisted assessments, not absolute truth. Verify important claims with reliable sources."}
          </p>
        </section>
      </div>
    </main>
  );
}

const clerkAppearance = {
  variables: {
    colorPrimary: "var(--primary)",
    colorText: "var(--foreground)",
    colorBackground: "var(--card)",
    colorInputBackground: "var(--background)",
    colorInputText: "var(--foreground)",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "w-full",
    card: "w-full border-0 bg-transparent p-0 shadow-none",
    headerTitle: "hidden",
    headerSubtitle: "hidden",
    socialButtonsBlockButton:
      "h-12 rounded-xl border-border bg-background text-foreground shadow-sm hover:bg-muted/70",
    socialButtonsBlockButtonText: "text-sm font-medium",
    formFieldLabel: "text-sm font-medium text-foreground",
    formFieldInput:
      "h-12 rounded-xl border-border bg-background text-foreground shadow-sm",
    formButtonPrimary:
      "h-12 rounded-xl bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
    dividerLine: "bg-border",
    dividerText: "text-muted-foreground text-xs",
    footerActionText: "text-muted-foreground",
    footerActionLink: "text-primary font-semibold hover:underline",
  },
};
