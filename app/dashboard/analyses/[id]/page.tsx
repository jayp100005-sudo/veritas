import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Results } from "@/components/workspace/workspace";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import { finalResultSchema } from "@/lib/ai/schemas";
import { historyIdSchema } from "@/lib/validation/api";

export const dynamic = "force-dynamic";

export default async function SavedAnalysisPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    redirect("/login?error=supabase_not_configured");
  const { id } = await params;
  const validId = historyIdSchema.safeParse(id);
  if (!validId.success) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub)
    redirect(`/login?next=${encodeURIComponent(`/dashboard/analyses/${id}`)}`);
  const { data, error } = await supabase
    .from("analyses")
    .select("id,input_text,result,created_at")
    .eq("id", validId.data)
    .maybeSingle();
  if (error || !data) notFound();
  const parsed = finalResultSchema.safeParse(data.result);
  if (!parsed.success) notFound();

  return (
    <main className="workspace-shell min-h-screen px-4 py-5 sm:px-7 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-center justify-between print:hidden">
          <Link
            href="/dashboard"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 text-sm"
          >
            <ArrowLeft size={16} /> Dashboard
          </Link>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span className="brand-mark text-primary-foreground grid size-8 place-items-center rounded-lg">
              <ShieldCheck size={16} />
            </span>
            Veritas
          </div>
        </header>
        <p className="text-muted-foreground mb-2 text-xs print:hidden">
          Saved assessment · {new Date(data.created_at).toLocaleString()}
        </p>
        <Results
          result={parsed.data}
          inputText={data.input_text ?? ""}
          analysisId={data.id}
        />
      </div>
    </main>
  );
}
