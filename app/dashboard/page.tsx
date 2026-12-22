import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login?next=%2Fdashboard");

  const email =
    typeof data.claims.email === "string" ? data.claims.email : "Your account";
  return (
    <main className="bg-background min-h-screen">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link className="flex items-center gap-2.5" href="/">
          <span className="bg-primary text-primary-foreground grid size-9 place-items-center rounded-xl">
            <ShieldCheck aria-hidden="true" size={19} />
          </span>
          <span className="text-lg font-semibold tracking-tight">
            veritas<span className="text-primary">.</span>
          </span>
        </Link>
        <SignOutButton />
      </header>
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12">
        <p className="text-primary text-xs font-semibold tracking-[0.14em] uppercase">
          Your workspace
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Welcome to Veritas.
        </h1>
        <p className="text-muted-foreground mt-3">Signed in as {email}</p>
        <div className="border-border bg-card mt-8 max-w-2xl rounded-2xl border p-6">
          <h2 className="font-semibold">Your account is ready</h2>
          <p className="text-muted-foreground mt-2 text-sm leading-6">
            This protected workspace is ready for saved reviews and account
            settings in a later phase.
          </p>
        </div>
      </section>
    </main>
  );
}
