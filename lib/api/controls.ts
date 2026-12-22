import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ApiError, publicError } from "@/lib/api/errors";

const MAX_IN_FLIGHT = 512;
const inFlight = new Map<string, Promise<unknown>>();
const completed = new Map<string, { expiresAt: number; value: unknown }>();
const requestTimes = new Map<string, number[]>();

export type ApiContext = {
  requestId: string;
  startedAt: number;
  endpoint: string;
};

export async function withApi<T>(
  request: Request,
  endpoint: string,
  handler: (
    context: ApiContext,
  ) => Promise<{ data: T; status?: number; headers?: HeadersInit }>,
): Promise<Response> {
  const providedRequestId = request.headers.get("x-request-id");
  const context = {
    requestId:
      providedRequestId && /^[a-zA-Z0-9._-]{1,80}$/.test(providedRequestId)
        ? providedRequestId
        : randomUUID(),
    startedAt: Date.now(),
    endpoint,
  };
  let status = 200;
  let response: Response;
  try {
    const output = await handler(context);
    status = output.status ?? 200;
    response = NextResponse.json(
      { data: output.data, request_id: context.requestId },
      { status, headers: output.headers },
    );
  } catch (error) {
    const safe = publicError(error);
    status = safe.status;
    response = NextResponse.json(
      {
        error: { code: safe.code, message: safe.message },
        request_id: context.requestId,
      },
      { status, headers: safe.headers },
    );
  }
  response.headers.set("x-request-id", context.requestId);
  console.info(
    JSON.stringify({
      event: "api_request",
      request_id: context.requestId,
      endpoint,
      method: request.method,
      status,
      duration_ms: Date.now() - context.startedAt,
    }),
  );
  return response;
}

export function enforceRateLimit(
  request: Request,
  scope: string,
  limit = 12,
  windowMs = 60_000,
  identity?: string,
): void {
  const forwarded =
    request.headers.get("x-vercel-forwarded-for") ??
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const key = `${scope}:${identity ?? forwarded}`;
  const now = Date.now();
  const previous = requestTimes.get(key) ?? [];
  const recent = previous.filter((timestamp) => now - timestamp < windowMs);
  if (recent.length >= limit) {
    const retryAfter = Math.max(
      1,
      Math.ceil((windowMs - (now - recent[0]!)) / 1000),
    );
    throw new ApiError(
      "RATE_LIMITED",
      "Too many requests. Please retry shortly.",
      429,
      { "retry-after": String(retryAfter) },
    );
  }
  recent.push(now);
  requestTimes.set(key, recent);
  if (requestTimes.size > 10_000) {
    for (const [entry, times] of requestTimes)
      if (!times.some((time) => now - time < windowMs))
        requestTimes.delete(entry);
  }
}

export function withDeduplication<T>(
  key: string,
  operation: () => Promise<T>,
): Promise<T> {
  const cached = completed.get(key);
  if (cached && cached.expiresAt > Date.now())
    return Promise.resolve(cached.value as T);
  if (cached) completed.delete(key);
  const existing = inFlight.get(key);
  if (existing) return existing as Promise<T>;
  if (inFlight.size >= MAX_IN_FLIGHT)
    throw new ApiError(
      "SERVER_BUSY",
      "The service is busy. Please retry shortly.",
      503,
    );
  const current = operation()
    .then((value) => {
      completed.set(key, { expiresAt: Date.now() + 10 * 60_000, value });
      while (completed.size > 512)
        completed.delete(completed.keys().next().value as string);
      return value;
    })
    .finally(() => {
      if (inFlight.get(key) === current) inFlight.delete(key);
    });
  inFlight.set(key, current);
  return current;
}

export function digest(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

export function invalidateDeduplicatedAnalysis(id: string): void {
  for (const [key, entry] of completed) {
    if (
      typeof entry.value === "object" &&
      entry.value !== null &&
      "analysis_id" in entry.value &&
      entry.value.analysis_id === id
    )
      completed.delete(key);
  }
}

export function resetApiControlsForTests(): void {
  requestTimes.clear();
  inFlight.clear();
  completed.clear();
}
