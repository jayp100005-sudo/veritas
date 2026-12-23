import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login?next=%2Fdashboard");

  const email =
    typeof data.claims.email === "string" ? data.claims.email : "Your account";
  const {
    data: analyses,
    count,
    error,
  } = await supabase
    .from("analyses")
    .select("id,input_text,source_url,verdict,credibility_score,created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .limit(200);
  return (
    <DashboardShell
      email={email}
      analyses={error ? [] : (analyses ?? [])}
      totalAnalyses={error ? 0 : (count ?? 0)}
      loadFailed={Boolean(error)}
    />
  );
}
