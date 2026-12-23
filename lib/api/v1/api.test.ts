import { describe, expect, it, vi } from "vitest";
import type { AnalysisResult } from "@/lib/ai/schemas";
import { createAnalyzePost } from "@/lib/api/v1/handlers";
import {
  createApiKey,
  hashApiKey,
  isApiKeyFormatValid,
} from "@/lib/api/v1/keys";
import {
  createWithApiKey,
  type ApiKeyRecord,
  type ApiKeyStore,
} from "@/lib/api/v1/with-api-key";

const result = {
  verdict: "Unverifiable",
  credibility_score: 50,
  confidence: "low",
  summary: "There is not enough independent evidence to assess this claim.",
  claims: [],
  source_assessment: {
    sufficient_information: false,
    reputation: "unknown",
    transparency: "unknown",
    sensationalism: "unknown",
    summary: "Publisher information was unavailable.",
  },
  manipulation_flags: [],
  sources: [],
  limitations: ["Insufficient evidence"],
  scoring_breakdown: {
    base: 50,
    evidence_adjustment: 0,
    source_adjustment: 0,
    manipulation_penalty: 0,
    score: 50,
    decisive_claims: 0,
    independent_sources: 0,
    weights: [],
  },
  explainability: {
    explanation: "No claims could be assessed with confidence.",
    evidence_for: [],
    evidence_against: [],
    limitations: ["Insufficient evidence"],
  },
} as const satisfies AnalysisResult;

function setup(scopes: string[] = ["analyze:write"]) {
  const generated = createApiKey();
  const record: ApiKeyRecord = {
    id: "key-id",
    userId: "user-id",
    keyHash: generated.keyHash,
    scopes,
    rateLimitPerMin: 20,
    revokedAt: null,
  };
  let allowed = true;
  const store: ApiKeyStore = {
    findByHash: vi.fn(async (hash) =>
      hash === record.keyHash ? record : null,
    ),
    consumeRateLimit: vi.fn(async (_id, limit) => ({
      allowed,
      limit,
      remaining: allowed ? limit - 1 : 0,
      resetAt: Date.now() + 30_000,
    })),
    updateLastUsed: vi.fn(async () => undefined),
    logUsage: vi.fn(async () => undefined),
  };
  return {
    generated,
    record,
    store,
    authorize: createWithApiKey(store),
    denyRateLimit() {
      allowed = false;
    },
  };
}

function request(secret?: string, text = "A verifiable factual claim.") {
  return new Request("https://veritas.example/api/v1/analyze", {
    method: "POST",
    headers: {
      ...(secret ? { authorization: `Bearer ${secret}` } : {}),
      "content-type": "application/json",
      "x-request-id": "test-request-id",
    },
    body: JSON.stringify({ text }),
  });
}

function analyzeRoute(
  authorize: ReturnType<typeof createWithApiKey>,
  persist = vi.fn(async ({ result: analysisResult }) => ({
    id: "analysis-id",
    input_type: "text" as const,
    input_text: "A verifiable factual claim.",
    source_url: null,
    result: analysisResult,
    verdict: analysisResult.verdict,
    credibility_score: analysisResult.credibility_score,
    model: "test-model",
    latency_ms: 12,
    created_at: "2026-12-23T00:00:00.000Z",
  })),
) {
  const analyze = vi.fn(async () => result);
  const route = createAnalyzePost({
    authorize,
    analyze,
    extract: vi.fn(async () => ({
      text: "Extracted article body.",
      finalUrl: "https://news.example/story",
    })),
    persist,
  });
  return { route, analyze, persist };
}

describe("versioned API key integration", () => {
  it("rejects a missing API key", async () => {
    const fixture = setup();
    const { route } = analyzeRoute(fixture.authorize);
    const response = await route(request());
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("INVALID_API_KEY");
    expect(response.headers.get("x-request-id")).toBe("test-request-id");
  });

  it("rejects a malformed or unknown API key", async () => {
    const fixture = setup();
    const { route } = analyzeRoute(fixture.authorize);
    const response = await route(
      request("vrt_live_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"),
    );
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("INVALID_API_KEY");
  });

  it("rejects a revoked key", async () => {
    const fixture = setup();
    fixture.record.revokedAt = new Date().toISOString();
    const { route } = analyzeRoute(fixture.authorize);
    const response = await route(request(fixture.generated.secret));
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("API_KEY_REVOKED");
  });

  it("rejects keys without the required scope", async () => {
    const fixture = setup(["analyses:read"]);
    const { route } = analyzeRoute(fixture.authorize);
    const response = await route(request(fixture.generated.secret));
    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe("INSUFFICIENT_SCOPE");
  });

  it("returns rate limit headers and Retry-After when the key is over quota", async () => {
    const fixture = setup();
    fixture.denyRateLimit();
    const { route } = analyzeRoute(fixture.authorize);
    const response = await route(request(fixture.generated.secret));
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBeTruthy();
    expect(response.headers.get("x-ratelimit-limit")).toBe("20");
    expect(response.headers.get("x-ratelimit-remaining")).toBe("0");
  });

  it("runs a valid analysis and persists it to the API key owner", async () => {
    const fixture = setup();
    const { route, analyze, persist } = analyzeRoute(fixture.authorize);
    const response = await route(request(fixture.generated.secret));
    const body = await response.json();
    expect(response.status).toBe(201);
    expect(body.data.id).toBe("analysis-id");
    expect(body.data.result.verdict).toBe("Unverifiable");
    expect(analyze).toHaveBeenCalledOnce();
    expect(persist).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: fixture.record.userId,
        inputType: "text",
      }),
    );
    expect(fixture.store.updateLastUsed).toHaveBeenCalledWith(
      fixture.record.id,
    );
    expect(fixture.store.logUsage).toHaveBeenCalledWith(
      expect.objectContaining({ apiKeyId: fixture.record.id, statusCode: 201 }),
    );
  });

  it("accepts the X-API-Key header", async () => {
    const fixture = setup();
    const { route } = analyzeRoute(fixture.authorize);
    const input = request();
    const headers = new Headers(input.headers);
    headers.delete("authorization");
    headers.set("x-api-key", fixture.generated.secret);
    const response = await route(new Request(input, { headers }));
    expect(response.status).toBe(201);
  });

  it("creates base32 keys with 256 bits of entropy and stores a one-way hash", () => {
    const generated = createApiKey();
    expect(isApiKeyFormatValid(generated.secret)).toBe(true);
    expect(generated.keyPrefix).toBe(
      `vrt_live_${generated.secret.slice(9, 17)}`,
    );
    expect(generated.keyHash).toBe(hashApiKey(generated.secret));
    expect(generated.keyHash).not.toContain(generated.secret);
  });
});
