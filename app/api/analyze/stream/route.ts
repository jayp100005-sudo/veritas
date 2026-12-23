import { randomUUID } from "node:crypto";
import { z } from "zod";
import { ingestArticleUrl } from "@/lib/ingest/article";
import { parseBody, runAnalysis } from "@/lib/api/analysis";
import { ApiError, publicError } from "@/lib/api/errors";
import { validatePublicUrl } from "@/lib/ingest/ssrf";
import { parseJson } from "@/lib/validation/api";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    text: z.string().trim().max(1_000_000).optional(),
    url: z.string().trim().url().max(2_048).optional(),
  })
  .strict()
  .refine((body) => Boolean(body.text || body.url), {
    message: "Provide article text or a public article URL.",
  });

function requestIdFor(request: Request): string {
  const supplied = request.headers.get("x-request-id");
  return supplied && /^[a-zA-Z0-9._-]{1,80}$/.test(supplied)
    ? supplied
    : randomUUID();
}

export async function POST(request: Request): Promise<Response> {
  const requestId = requestIdFor(request);
  let body: z.infer<typeof bodySchema>;
  let sourceUrl: string | undefined;
  try {
    body = parseJson(bodySchema, await parseBody(request));
    sourceUrl = body.url ? validatePublicUrl(body.url).href : undefined;
  } catch (error) {
    const safe = publicError(error);
    const headers = new Headers(safe.headers);
    headers.set("x-request-id", requestId);
    return Response.json(
      {
        error: { code: safe.code, message: safe.message },
        request_id: requestId,
      },
      { status: safe.status, headers },
    );
  }

  let abortController: AbortController | undefined;
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      const operationAbort = new AbortController();
      abortController = operationAbort;
      const send = (event: string, value: unknown) => {
        if (cancelled) return;
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(value)}\n\n`),
        );
      };
      const onAbort = () => operationAbort.abort();
      request.signal.addEventListener("abort", onAbort, { once: true });
      if (request.signal.aborted) operationAbort.abort();
      send("ready", { request_id: requestId });

      void (async () => {
        try {
          let text = body.text?.trim() ?? "";
          let finalUrl = sourceUrl;
          if (!text && sourceUrl) {
            send("preparing", { message: "Retrieving the public article…" });
            const article = await ingestArticleUrl(sourceUrl);
            text = article.text;
            finalUrl = article.url;
          }
          if (!text)
            throw new ApiError(
              "ARTICLE_EMPTY",
              "Readable article text was not found at this URL. Paste the text instead.",
              422,
            );

          const output = await runAnalysis(
            request,
            {
              text,
              sourceUrl: finalUrl,
              inputType: finalUrl ? "url" : "text",
            },
            {
              onProgress: (progress) => send("progress", progress),
              signal: operationAbort.signal,
            },
          );
          send("complete", {
            data: output,
            analyzed_text: text.slice(0, 12_000),
            request_id: requestId,
          });
          console.info(
            JSON.stringify({
              event: "api_request",
              request_id: requestId,
              endpoint: "/api/analyze/stream",
              method: "POST",
              status: 200,
            }),
          );
        } catch (error) {
          const safe = publicError(error);
          send("error", {
            error: { code: safe.code, message: safe.message },
            request_id: requestId,
          });
          console.info(
            JSON.stringify({
              event: "api_request",
              request_id: requestId,
              endpoint: "/api/analyze/stream",
              method: "POST",
              status: safe.status,
            }),
          );
        } finally {
          request.signal.removeEventListener("abort", onAbort);
          if (!cancelled) controller.close();
        }
      })();
    },
    cancel() {
      cancelled = true;
      abortController?.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-request-id": requestId,
    },
  });
}
