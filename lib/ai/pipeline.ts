import { createHash } from "node:crypto";
import { z } from "zod";
import { aggregateAnalysis } from "@/lib/ai/aggregator";
import { verifyEvidence } from "@/lib/ai/advanced-fact-verifier";
import { extractClaims } from "@/lib/ai/claim-extractor";
import { scoreCredibility } from "@/lib/ai/credibility-scoring";
import { investigateClaim } from "@/lib/ai/evidence-agent";
import { explainAssessment } from "@/lib/ai/explainability-agent";
import { AiPipelineError } from "@/lib/ai/errors";
import { detectManipulation } from "@/lib/ai/manipulation-detector";
import {
  createGeminiProvider,
  type AiProvider,
  type AgentCallOptions,
} from "@/lib/ai/provider";
import { assessSourceCredibility } from "@/lib/ai/source-credibility-agent";
import type { AnalysisResult } from "@/lib/ai/schemas";
import type { GeminiClient } from "@/lib/ai/client";

const MAX_INPUT_CHARS = 12_000;
const MAX_RAW_INPUT_CHARS = 1_000_000;
const CACHE_TTL_MS = 10 * 60_000;
const CACHE_SIZE = 256;
const analysisCache = new Map<
  string,
  { expiresAt: number; value: AnalysisResult }
>();
const analysisInFlight = new Map<string, Promise<AnalysisResult>>();

const analysisInputSchema = z
  .object({
    text: z.string().min(1).max(MAX_RAW_INPUT_CHARS),
    sourceUrl: z
      .string()
      .max(2_048)
      .url()
      .optional()
      .refine(
        (value) =>
          !value || ["https:", "http:"].includes(new URL(value).protocol),
        "Source URL must use HTTP or HTTPS.",
      )
      .refine(
        (value) =>
          !value || (!new URL(value).username && !new URL(value).password),
        "Source URL must not include credentials.",
      ),
  })
  .strict();

export type AnalyzeNewsInput = z.infer<typeof analysisInputSchema>;
export type AnalysisProgressStep =
  "claims" | "evidence" | "source" | "manipulation" | "scoring";
export type AnalysisProgressEvent = {
  step: AnalysisProgressStep;
  status: "started" | "completed";
};
export type AnalyzeNewsOptions = AgentCallOptions & {
  provider?: AiProvider;
  client?: GeminiClient;
  onProgress?: (event: AnalysisProgressEvent) => void;
};

function sanitizeText(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/<\/?(?:script|style)[^>]*>/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_INPUT_CHARS);
}

function getCacheKey(
  text: string,
  sourceUrl: string | undefined,
  model: string,
): string {
  return createHash("sha256")
    .update(`${model}\n${sourceUrl ?? ""}\n${text}`)
    .digest("hex");
}

/** Runs the eight typed agents/services. Inject provider for tests or alternate runtime wiring. */
export async function analyzeNews(
  input: AnalyzeNewsInput,
  options: AnalyzeNewsOptions = {},
): Promise<AnalysisResult> {
  const parsed = analysisInputSchema.safeParse(input);
  if (!parsed.success)
    throw new AiPipelineError(
      "AI_INVALID_INPUT",
      "The analysis input is invalid.",
    );
  const text = sanitizeText(parsed.data.text);
  if (!text)
    throw new AiPipelineError(
      "AI_INVALID_INPUT",
      "Provide article text to analyze.",
    );
  const sourceUrl = parsed.data.sourceUrl
    ? new URL(parsed.data.sourceUrl).href
    : undefined;
  const model =
    options.model ?? process.env.GEMINI_MODEL?.trim() ?? "gemini-3.5-flash-lite";
  const key = getCacheKey(text, sourceUrl, model);
  const cached = analysisCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    for (const step of [
      "claims",
      "evidence",
      "source",
      "manipulation",
      "scoring",
    ] as const) {
      options.onProgress?.({ step, status: "started" });
      options.onProgress?.({ step, status: "completed" });
    }
    return structuredClone(cached.value);
  }
  if (cached) analysisCache.delete(key);
  const inFlight = analysisInFlight.get(key);
  if (inFlight) {
    const result = structuredClone(await inFlight);
    for (const step of [
      "claims",
      "evidence",
      "source",
      "manipulation",
      "scoring",
    ] as const) {
      options.onProgress?.({ step, status: "started" });
      options.onProgress?.({ step, status: "completed" });
    }
    return result;
  }

  const work = runAnalysis(text, sourceUrl, model, key, options);
  analysisInFlight.set(key, work);
  try {
    return structuredClone(await work);
  } finally {
    if (analysisInFlight.get(key) === work) analysisInFlight.delete(key);
  }
}

async function runAnalysis(
  text: string,
  sourceUrl: string | undefined,
  model: string,
  cacheKey: string,
  options: AnalyzeNewsOptions,
): Promise<AnalysisResult> {
  let provider: AiProvider;
  try {
    provider = options.provider ?? createGeminiProvider(options.client);
  } catch {
    throw new AiPipelineError(
      "AI_NOT_CONFIGURED",
      "The AI analysis service is not configured.",
    );
  }

  const agentOptions: AgentCallOptions = {
    model,
    timeoutMs: options.timeoutMs,
    retries: options.retries,
    signal: options.signal,
  };
  options.onProgress?.({ step: "claims", status: "started" });
  const claims = await extractClaims(text, provider, agentOptions);
  options.onProgress?.({ step: "claims", status: "completed" });
  // Evidence searches fan out per claim and preserve each provider response's own citations.
  options.onProgress?.({ step: "evidence", status: "started" });
  const evidenceReports = await Promise.all(
    claims.map((claim) => investigateClaim(claim, provider, agentOptions)),
  );
  options.onProgress?.({ step: "evidence", status: "completed" });
  options.onProgress?.({ step: "source", status: "started" });
  options.onProgress?.({ step: "manipulation", status: "started" });
  const [sourceResult, manipulationFlags] = await Promise.all([
    assessSourceCredibility(sourceUrl, text, provider, agentOptions),
    detectManipulation(text, provider, agentOptions),
  ]);
  options.onProgress?.({ step: "source", status: "completed" });
  options.onProgress?.({ step: "manipulation", status: "completed" });
  options.onProgress?.({ step: "scoring", status: "started" });
  const verifiedClaims = evidenceReports.map(verifyEvidence);
  const scoring = scoreCredibility(
    verifiedClaims,
    sourceResult.assessment,
    manipulationFlags,
  );
  const explainability = await explainAssessment(
    verifiedClaims,
    scoring,
    provider,
    agentOptions,
  );
  const result = aggregateAnalysis({
    claims: verifiedClaims,
    sourceAssessment: sourceResult.assessment,
    sourceAssessmentSources: sourceResult.sources,
    manipulationFlags,
    scoring,
    explainability,
  });
  options.onProgress?.({ step: "scoring", status: "completed" });

  analysisCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    value: result,
  });
  while (analysisCache.size > CACHE_SIZE)
    analysisCache.delete(analysisCache.keys().next().value as string);
  return result;
}

export function clearAnalysisCache(): void {
  analysisCache.clear();
  analysisInFlight.clear();
}

// Preserve the original public name while exposing the explicit service name for new callers.
export { analyzeNews as verifyNews };
