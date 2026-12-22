import { requireAuth } from "@/lib/api/auth";
import {
  withApi,
  enforceRateLimit,
  invalidateDeduplicatedAnalysis,
} from "@/lib/api/controls";
import { ApiError } from "@/lib/api/errors";
import { historyIdSchema, parseJson } from "@/lib/validation/api";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  return withApi(request, "/api/history/[id]", async () => {
    const auth = await requireAuth();
    enforceRateLimit(request, `history:${auth.userId}`, 60);
    const id = parseJson(historyIdSchema, (await context.params).id);
    const { data, error } = await auth.supabase
      .from("analyses")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error)
      throw new ApiError(
        "HISTORY_UNAVAILABLE",
        "Analysis history could not be loaded.",
        503,
      );
    if (!data)
      throw new ApiError(
        "NOT_FOUND",
        "The requested analysis was not found.",
        404,
      );
    return { data };
  });
}

export async function DELETE(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  return withApi(request, "/api/history/[id]", async () => {
    const auth = await requireAuth();
    enforceRateLimit(request, `history:${auth.userId}`, 30);
    const id = parseJson(historyIdSchema, (await context.params).id);
    const { data, error } = await auth.supabase
      .from("analyses")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error)
      throw new ApiError(
        "HISTORY_UNAVAILABLE",
        "The analysis could not be deleted.",
        503,
      );
    if (!data)
      throw new ApiError(
        "NOT_FOUND",
        "The requested analysis was not found.",
        404,
      );
    invalidateDeduplicatedAnalysis(id);
    return { data: { deleted: true, id } };
  });
}
