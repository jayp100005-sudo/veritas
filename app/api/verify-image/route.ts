import { enforceRateLimit, withApi } from "@/lib/api/controls";
import { parseBody, runAnalysis } from "@/lib/api/analysis";
import { validatePublicUrl } from "@/lib/api/url-extractor";
import { validateImageUpload } from "@/lib/validation/upload";
import { analyzeRequestSchema, parseJson } from "@/lib/validation/api";
import { z } from "zod";
import { extractImageText } from "@/lib/ai/image-extractor";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request): Promise<Response> {
  return withApi(request, "/api/verify-image", async () => {
    const body = parseJson(
      analyzeRequestSchema.extend({ image: z.unknown().optional() }),
      await parseBody(request),
    );
    const image = await validateImageUpload(body.image);
    enforceRateLimit(request, "image-extract", 15);
    const imageBytes = Buffer.from(await image.arrayBuffer());
    const text = [body.text?.trim(), await extractImageText(image)]
      .filter(Boolean)
      .join("\n\n");
    const sourceUrl = body.sourceUrl
      ? validatePublicUrl(body.sourceUrl).href
      : undefined;
    return {
      data: await runAnalysis(request, {
        text,
        sourceUrl,
        inputType: sourceUrl ? "url" : "text",
        dedupeMaterial: imageBytes,
      }),
    };
  });
}
