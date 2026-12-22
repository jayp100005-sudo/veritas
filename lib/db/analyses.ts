import type { AnalysisResult } from "@/lib/ai/schemas";
import type { AuthenticatedContext } from "@/lib/api/auth";

export async function storeAnalysis(
  auth: AuthenticatedContext | null,
  values: {
    inputType: "text" | "url";
    inputText: string;
    sourceUrl?: string;
    result: AnalysisResult;
    model: string;
    latencyMs: number;
  },
): Promise<string | null> {
  if (!auth) return null;
  const { data, error } = await auth.supabase
    .from("analyses")
    .insert({
      user_id: auth.userId,
      input_type: values.inputType,
      input_text: values.inputText,
      source_url: values.sourceUrl ?? null,
      result: values.result,
      verdict: values.result.verdict,
      credibility_score: values.result.credibility_score,
      model: values.model,
      latency_ms: values.latencyMs,
    })
    .select("id")
    .single();
  if (error) throw new Error("ANALYSIS_STORAGE_FAILED");
  return data.id;
}
