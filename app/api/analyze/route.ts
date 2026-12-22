import { analyzeRequestSchema, parseJson } from "@/lib/validation/api";
import { runAnalysis, parseBody } from "@/lib/api/analysis";
import { enforceRateLimit, withApi } from "@/lib/api/controls";
import { validatePublicUrl } from "@/lib/api/url-extractor";
import { validateImageUpload } from "@/lib/validation/upload";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request): Promise<Response> {
  return withApi(request, "/api/analyze", async () => {
    const body = parseJson(
      analyzeRequestSchema.extend({ image: z.unknown().optional() }),
      await parseBody(request),
    );
    let text = body.text?.trim() ?? "";
    let imageBytes: Buffer | undefined;
    if ("image" in body && body.image !== undefined) {
      const image = await validateImageUpload(body.image);
      enforceRateLimit(request, "image-extract", 15);
      imageBytes = Buffer.from(await image.arrayBuffer());
      const { extractImageText } = await import("@/lib/ai/image-extractor");
      text = [text, await extractImageText(image)].filter(Boolean).join("\n\n");
    }
    const sourceUrl = body.sourceUrl
      ? validatePublicUrl(body.sourceUrl).href
      : undefined;
    const output = await runAnalysis(request, {
      text,
      sourceUrl,
      inputType: sourceUrl ? "url" : "text",
      dedupeMaterial: imageBytes,
    });
    return { data: output };
  });
}
