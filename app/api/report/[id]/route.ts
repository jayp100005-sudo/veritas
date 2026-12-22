import { requireAuth } from "@/lib/api/auth";
import { withApi, enforceRateLimit } from "@/lib/api/controls";
import { ApiError } from "@/lib/api/errors";
import { historyIdSchema, parseJson } from "@/lib/validation/api";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  return withApi(request, "/api/report/[id]", async () => {
    const auth = await requireAuth();
    enforceRateLimit(request, `history:${auth.userId}`, 30);
    const id = parseJson(historyIdSchema, (await context.params).id);
    const { data, error } = await auth.supabase
      .from("analyses")
      .select("id,created_at,verdict,credibility_score,result")
      .eq("id", id)
      .maybeSingle();
    if (error)
      throw new ApiError(
        "REPORT_UNAVAILABLE",
        "The report could not be generated.",
        503,
      );
    if (!data)
      throw new ApiError(
        "NOT_FOUND",
        "The requested report was not found.",
        404,
      );
    return {
      data: { report_type: "veritas-analysis", ai_assisted: true, ...data },
      headers: {
        "content-disposition": `attachment; filename="veritas-report-${id}.json"`,
      },
    };
  });
}
