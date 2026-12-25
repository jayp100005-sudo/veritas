import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowLeft,
  ArrowRight,
  CircleDashed,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Reset password | Veritas" };

export default function ResetPasswordPage() {
  const authConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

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
      <section
        aria-labelledby="reset-title"
        className="mx-auto w-full max-w-md px-5 pt-10 pb-16 sm:px-8 sm:pt-16"
      >
        <Link
          className="text-muted-foreground hover:text-foreground mb-5 inline-flex items-center gap-2 text-sm transition-colors"
          href="/login"
        >
          <ArrowLeft aria-hidden="true" size={15} />
          Back to sign in
        </Link>
        <Card className="auth-card border-border rounded-3xl">
          <CardContent className="p-6 sm:p-8">
            <span className="bg-primary/10 text-primary mb-5 grid size-11 place-items-center rounded-2xl">
              {authConfigured ? (
                <LockKeyhole aria-hidden="true" size={20} />
              ) : (
                <CircleDashed aria-hidden="true" size={20} />
              )}
            </span>
            <h1
              className="text-2xl font-semibold tracking-[-0.035em]"
              id="reset-title"
            >
              {authConfigured
                ? "Choose a new password"
                : "Password reset isn’t available yet"}
            </h1>
            <p className="text-muted-foreground mt-2 mb-6 text-sm leading-6">
              {authConfigured
                ? "Create a new password for your Veritas account."
                : "You can still explore the verification workspace while account access is being prepared."}
            </p>
            {authConfigured ? (
              <ResetPasswordForm />
            ) : (
              <Button asChild className="h-11 w-full rounded-xl">
                <Link href="/workspace">
                  Open workspace
                  <ArrowRight aria-hidden="true" className="ml-2" size={16} />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
        <p className="text-muted-foreground mt-5 text-center text-xs leading-5">
          Veritas provides AI-assisted assessments, not absolute truth. Verify
          important claims with reliable sources.
        </p>
      </section>
    </main>
  );
}
