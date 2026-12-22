import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeNews } from "@/lib/ai/pipeline";
import { AiPipelineError } from "@/lib/ai/errors";
import { finalResultSchema } from "@/lib/ai/schemas";
import { extractImageText } from "@/lib/ai/image-extractor";

export const runtime = "nodejs";

const requestSchema = z.object({
  text: z.string().max(1_000_000).optional(),
  sourceUrl: z.string().max(2_048).optional(),
});

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const parsed = requestSchema.safeParse({
      text: form.get("text") || undefined,
      sourceUrl: form.get("sourceUrl") || undefined,
    });
    if (!parsed.success)
      return errorResponse(
        "INVALID_INPUT",
        "Check the article text and URL, then try again.",
        400,
      );

    const image = form.get("image");
    let text = parsed.data.text?.trim() ?? "";
    if (image instanceof File) {
      if (!image.type.startsWith("image/") || image.size > 8 * 1024 * 1024)
        return errorResponse(
          "INVALID_IMAGE",
          "Upload a supported image smaller than 8 MB.",
          400,
        );
      const extracted = await extractImageText(image);
      text = [text, extracted].filter(Boolean).join("\n\n");
    }
    if (!text)
      return errorResponse(
        "EMPTY_INPUT",
        "Add article text or upload a screenshot with readable text.",
        400,
      );

    const result = await analyzeNews({
      text,
      sourceUrl: parsed.data.sourceUrl,
    });
    return NextResponse.json({
      data: finalResultSchema.parse(result),
      is_partial: false,
    });
  } catch (error) {
    if (error instanceof AiPipelineError) {
      const status =
        error.code === "AI_INVALID_INPUT"
          ? 400
          : error.code === "AI_RATE_LIMITED" ||
              error.code === "AI_QUOTA_EXHAUSTED"
            ? 429
            : error.code === "AI_TIMEOUT"
              ? 504
              : error.code === "AI_NOT_CONFIGURED"
                ? 503
                : 502;
      return errorResponse(error.code, error.message, status);
    }
    return errorResponse(
      "ANALYSIS_FAILED",
      "We couldn’t complete the analysis. Please try again.",
      500,
    );
  }
}
