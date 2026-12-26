import { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import { parseBody } from "@/lib/api/analysis";
import type { AnalysisResult } from "@/lib/ai/schemas";
import type { AnalyzeNewsOptions } from "@/lib/ai/pipeline";
import { withApi } from "@/lib/api/controls";
import { validatePublicUrl, extractArticleText } from "@/lib/api/url-extractor";
import { parseJson } from "@/lib/validation/api";
import { withCors } from "@/lib/api/v1/cors";
import { decodeAnalysisCursor, type ApiAnalysisRow } from "@/lib/api/v1/store";
import type { WithApiKey } from "@/lib/api/v1/with-api-key";

export const analyzeBodySchema = z
  .object({
    text: z.string().trim().min(1).max(1_000_000).optional(),
    url: z.string().trim().min(1).max(2_048).url().optional(),
  })
  .strict()
  .refine((body) => Boolean(body.text || body.url), "Provide text or a URL.");

export const analysisIdSchema = z.string().uuid();
export const analysesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().min(1).max(1_000).optional(),
});

export type AnalyzePersistence = (input: {
  userId: string;
  inputType: "text" | "url";
  inputText: string;
  sourceUrl?: string;
  result: AnalysisResult;
  model: string;
  latencyMs: number;
}) => Promise<ApiAnalysisRow>;

export type AnalyzeHandlerDependencies = {
  authorize: WithApiKey;
  analyze: (
    input: { text: string; sourceUrl?: string },
    options?: AnalyzeNewsOptions,
  ) => Promise<AnalysisResult>;
  extract: typeof extractArticleText;
  persist: AnalyzePersistence;
};

export function createAnalyzePost(dependencies: AnalyzeHandlerDependencies) {
  return (request: Request) =>
    withCors(request, "POST, OPTIONS", () =>
      dependencies.authorize(
        request,
        "/api/v1/analyze",
        "analyze:write",
        async (principal) => {
          const body = parseJson(analyzeBodySchema, await parseBody(request));
          const sourceUrl = body.url
            ? validatePublicUrl(body.url).href
            : undefined;
          let text = body.text;
          let finalUrl = sourceUrl;
          if (!text && sourceUrl) {
            const article = await dependencies.extract(sourceUrl);
            text = article.text;
            finalUrl = article.finalUrl;
          }
          if (!text)
            throw new ApiError(
              "INVALID_REQUEST",
              "Article text could not be extracted from this URL.",
              422,
            );

          const startedAt = Date.now();
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 90_000);
          let result: AnalysisResult;
          try {
            result = await dependencies.analyze(
              { text, sourceUrl: finalUrl },
              { signal: controller.signal },
            );
          } catch (error) {
            if (controller.signal.aborted)
              throw new ApiError(
                "REQUEST_TIMEOUT",
                "Analysis took too long. Please retry.",
                504,
              );
            throw error;
          } finally {
            clearTimeout(timeout);
          }

          const row = await dependencies.persist({
            userId: principal.userId,
            inputType: finalUrl ? "url" : "text",
            inputText: text,
            sourceUrl: finalUrl,
            result,
            model: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
            latencyMs: Date.now() - startedAt,
          });
          return {
            data: {
              id: row.id,
              result: row.result,
              created_at: row.created_at,
            },
            status: 201,
          };
        },
      ),
    );
}

export type AnalysesQuery = {
  userId: string;
  limit: number;
  cursor: { createdAt: string; id: string } | null;
};

export function createAnalysesGet(
  authorize: WithApiKey,
  list: (query: AnalysesQuery) => Promise<{
    items: ApiAnalysisRow[];
    nextCursor: string | null;
  }>,
) {
  return (request: Request) =>
    withCors(request, "GET, OPTIONS", () =>
      authorize(
        request,
        "/api/v1/analyses",
        "analyses:read",
        async (principal) => {
          const url = new URL(request.url);
          const params = parseJson(analysesQuerySchema, {
            limit: url.searchParams.get("limit") ?? undefined,
            cursor: url.searchParams.get("cursor") ?? undefined,
          });
          const cursor = params.cursor
            ? decodeAnalysisCursor(params.cursor)
            : null;
          if (params.cursor && !cursor)
            throw new ApiError("INVALID_CURSOR", "The cursor is invalid.", 400);
          return {
            data: await list({
              userId: principal.userId,
              limit: params.limit ?? 20,
              cursor,
            }),
          };
        },
      ),
    );
}

export function createAnalysisByIdGet(
  authorize: WithApiKey,
  get: (userId: string, id: string) => Promise<ApiAnalysisRow | null>,
) {
  return (request: Request, id: string) =>
    withCors(request, "GET, OPTIONS", () =>
      authorize(
        request,
        "/api/v1/analyses/{id}",
        "analyses:read",
        async (principal) => {
          const parsedId = parseJson(analysisIdSchema, id);
          const analysis = await get(principal.userId, parsedId);
          if (!analysis)
            throw new ApiError("NOT_FOUND", "Analysis not found.", 404);
          return { data: analysis };
        },
      ),
    );
}

export function createHealthGet() {
  return (request: Request) =>
    withCors(request, "GET, OPTIONS", () =>
      withApi(request, "/api/v1/health", async () => ({
        data: { status: "ok", version: "v1" },
      })),
    );
}
