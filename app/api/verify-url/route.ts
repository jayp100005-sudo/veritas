import { enforceRateLimit, withApi } from "@/lib/api/controls";
import { runAnalysis } from "@/lib/api/analysis";
import { extractArticleText, validatePublicUrl } from "@/lib/api/url-extractor";
import { parseJson, urlRequestSchema } from "@/lib/validation/api";
import { parseBody } from "@/lib/api/analysis";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request): Promise<Response> {
  return withApi(request, "/api/verify-url", async () => {
    enforceRateLimit(request, "url-fetch", 20);
    const body = parseJson(urlRequestSchema, await parseBody(request));
    const url = validatePublicUrl(body.url);
    const article = await extractArticleText(url.href);
    return {
      data: await runAnalysis(request, {
        text: article.text,
        sourceUrl: article.finalUrl,
        inputType: "url",
      }),
    };
  });
}
