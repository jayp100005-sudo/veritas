import { getOptionalAuth } from "@/lib/api/auth";
import {
  digest,
  enforceRateLimit,
  withDeduplication,
} from "@/lib/api/controls";
import { ApiError } from "@/lib/api/errors";
import { storeAnalysis } from "@/lib/db/analyses";
import { analyzeNews, type AnalysisProgressEvent } from "@/lib/ai/pipeline";
import { AiPipelineError } from "@/lib/ai/errors";
import type { AnalysisResult } from "@/lib/ai/schemas";

export async function runAnalysis(
  request: Request,
  input: {
    text: string;
    sourceUrl?: string;
    inputType: "text" | "url";
    dedupeMaterial?: Buffer;
  },
  options: {
    onProgress?: (event: AnalysisProgressEvent) => void;
    signal?: AbortSignal;
  } = {},
): Promise<{ result: AnalysisResult; analysis_id: string | null }> {
  const text = input.text.normalize("NFKC").trim();
  if (!text)
    throw new ApiError(
      "EMPTY_INPUT",
      "Add article text or upload a screenshot with readable text.",
      400,
    );
  const auth = await getOptionalAuth();
  const anonymousIdentity =
    request.headers.get("x-vercel-forwarded-for") ??
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "anonymous";
  const key = digest(
    `${auth?.userId ?? anonymousIdentity}\n${input.inputType}\n${input.sourceUrl ?? ""}\n${text}\n${input.dedupeMaterial?.toString("hex") ?? ""}`,
  );
  return withDeduplication(key, async () => {
    enforceRateLimit(request, "analysis", auth ? 10 : 3, 60_000, auth?.userId);
    const started = Date.now();
    let result: AnalysisResult;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60_000);
    const abortFromRequest = () => controller.abort();
    options.signal?.addEventListener("abort", abortFromRequest, { once: true });
    if (options.signal?.aborted) controller.abort();
    try {
      result = await analyzeNews(
        { text, sourceUrl: input.sourceUrl },
        { signal: controller.signal, onProgress: options.onProgress },
      );
    } catch (error) {
      if (controller.signal.aborted)
        throw new ApiError(
          "REQUEST_TIMEOUT",
          "Analysis took too long. Please try again.",
          504,
        );
      if (error instanceof AiPipelineError) throw error;
      throw error;
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", abortFromRequest);
    }
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    let analysisId: string | null;
    try {
      analysisId = await storeAnalysis(auth, {
        inputType: input.inputType,
        inputText: text,
        sourceUrl: input.sourceUrl,
        result,
        model,
        latencyMs: Date.now() - started,
      });
    } catch {
      throw new ApiError(
        "STORAGE_FAILED",
        "The analysis completed but could not be saved to history.",
        503,
      );
    }
    return { result, analysis_id: analysisId };
  });
}

export async function parseBody(
  request: Request,
): Promise<Record<string, unknown>> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 10 * 1024 * 1024)
    throw new ApiError(
      "PAYLOAD_TOO_LARGE",
      "The request exceeds the 10 MB limit.",
      413,
    );
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  try {
    if (contentType.includes("application/json")) {
      const value: unknown = await request.json();
      if (!value || typeof value !== "object" || Array.isArray(value))
        throw new Error("body shape");
      return value as Record<string, unknown>;
    }
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const fields = Object.create(null) as Record<string, unknown>;
      for (const [key, value] of form.entries()) {
        if (Object.hasOwn(fields, key))
          throw new ApiError(
            "INVALID_REQUEST",
            "Duplicate form fields are not allowed.",
            400,
          );
        fields[key] = value;
      }
      return fields;
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      "INVALID_REQUEST",
      "The request body could not be read.",
      400,
    );
  }
  throw new ApiError(
    "UNSUPPORTED_MEDIA_TYPE",
    "Use application/json or multipart/form-data.",
    415,
  );
}
