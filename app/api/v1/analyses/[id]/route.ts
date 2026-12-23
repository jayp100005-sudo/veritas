import { createAnalysisByIdGet } from "@/lib/api/v1/handlers";
import { getOwnedAnalysis } from "@/lib/api/v1/store";
import { withApiKey } from "@/lib/api/v1/with-api-key";

export const runtime = "nodejs";

const getAnalysis = createAnalysisByIdGet(withApiKey, getOwnedAnalysis);

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  return getAnalysis(request, id);
}

export function OPTIONS(request: Request): Promise<Response> {
  return getAnalysis(
    new Request(request, { method: "OPTIONS" }),
    "00000000-0000-4000-8000-000000000000",
  );
}
