import { createAnalyzePost } from "@/lib/api/v1/handlers";
import { withApiKey } from "@/lib/api/v1/with-api-key";
import { analyzeNews } from "@/lib/ai/pipeline";
import { extractArticleText } from "@/lib/api/url-extractor";
import { createOwnedAnalysis } from "@/lib/api/v1/store";

export const runtime = "nodejs";
export const maxDuration = 120;

export const POST = createAnalyzePost({
  authorize: withApiKey,
  analyze: analyzeNews,
  extract: extractArticleText,
  persist: createOwnedAnalysis,
});

export function OPTIONS(request: Request): Promise<Response> {
  return POST(new Request(request, { method: "OPTIONS" }));
}
