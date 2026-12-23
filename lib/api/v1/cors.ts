import { randomUUID } from "node:crypto";

const ALLOWED_HEADERS = "Authorization, Content-Type, X-API-Key, X-Request-Id";

function configuredOrigin(): string | null {
  const value = process.env.APP_URL;
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function corsHeaders(request: Request, methods: string): Headers {
  const headers = new Headers({
    vary: "Origin",
    "access-control-allow-methods": methods,
    "access-control-allow-headers": ALLOWED_HEADERS,
    "access-control-expose-headers":
      "Retry-After, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, X-Request-Id",
    "access-control-max-age": "600",
  });
  const origin = request.headers.get("origin");
  if (origin && origin === configuredOrigin())
    headers.set("access-control-allow-origin", origin);
  return headers;
}

function mergeHeaders(response: Response, additional: Headers): Response {
  const headers = new Headers(response.headers);
  additional.forEach((value, key) => {
    if (key === "vary" && headers.has("vary"))
      headers.set("vary", `${headers.get("vary")}, ${value}`);
    else headers.set(key, value);
  });
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function withCors(
  request: Request,
  methods: string,
  handler: () => Promise<Response>,
): Promise<Response> {
  const headers = corsHeaders(request, methods);
  if (request.method === "OPTIONS") {
    headers.set("x-request-id", randomUUID());
    return new Response(null, { status: 204, headers });
  }
  return mergeHeaders(await handler(), headers);
}
