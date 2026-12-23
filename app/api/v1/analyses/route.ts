import { createAnalysesGet } from "@/lib/api/v1/handlers";
import { listOwnedAnalyses } from "@/lib/api/v1/store";
import { withApiKey } from "@/lib/api/v1/with-api-key";

export const runtime = "nodejs";

export const GET = createAnalysesGet(withApiKey, listOwnedAnalyses);

export function OPTIONS(request: Request): Promise<Response> {
  return GET(new Request(request, { method: "OPTIONS" }));
}
