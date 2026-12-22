import { requireAuth } from "@/lib/api/auth";
import { withApi, enforceRateLimit } from "@/lib/api/controls";
import { ApiError } from "@/lib/api/errors";

export async function GET(request: Request): Promise<Response> {
  return withApi(request, "/api/history", async () => {
    const auth = await requireAuth();
    enforceRateLimit(request, `history:${auth.userId}`, 60);
    const { data, error } = await auth.supabase
      .from("analyses")
      .select(
        "id,input_type,input_text,source_url,verdict,credibility_score,created_at,latency_ms",
      )
      .order("created_at", { ascending: false })
      .limit(50);
    if (error)
      throw new ApiError(
        "HISTORY_UNAVAILABLE",
        "Analysis history could not be loaded.",
        503,
      );
    return { data: data ?? [] };
  });
}
