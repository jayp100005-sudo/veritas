import { withApi, type ApiContext } from "@/lib/api/controls";
import { ApiError } from "@/lib/api/errors";
import { createSupabaseServiceClient } from "@/lib/db/supabase-service";
import {
  equalApiKeyHash,
  hashApiKey,
  isApiKeyFormatValid,
  type ApiKeyScope,
} from "@/lib/api/v1/keys";

export type ApiKeyRecord = {
  id: string;
  userId: string;
  keyHash: string;
  scopes: string[];
  rateLimitPerMin: number;
  revokedAt: string | null;
};

export type ApiKeyRateState = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

export type ApiKeyStore = {
  findByHash(hash: string): Promise<ApiKeyRecord | null>;
  consumeRateLimit(keyId: string, limit: number): Promise<ApiKeyRateState>;
  updateLastUsed(keyId: string): Promise<void>;
  logUsage(entry: {
    apiKeyId: string;
    endpoint: string;
    statusCode: number;
    latencyMs: number;
  }): Promise<void>;
};

export type ApiKeyPrincipal = Pick<
  ApiKeyRecord,
  "id" | "userId" | "scopes" | "rateLimitPerMin"
>;

export type ApiKeyHandlerResult = {
  data: unknown;
  status?: number;
  headers?: HeadersInit;
};

export type ApiKeyHandler = (
  principal: ApiKeyPrincipal,
  context: ApiContext,
) => Promise<ApiKeyHandlerResult>;

export type WithApiKey = (
  request: Request,
  endpoint: string,
  requiredScope: ApiKeyScope,
  handler: ApiKeyHandler,
) => Promise<Response>;

function apiKeyFromRequest(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (authorization !== null) {
    const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
    return match?.[1]?.trim() ?? "";
  }
  return request.headers.get("x-api-key")?.trim() || null;
}

function rateHeaders(rate: ApiKeyRateState): Headers {
  return new Headers({
    "x-ratelimit-limit": String(rate.limit),
    "x-ratelimit-remaining": String(rate.remaining),
    "x-ratelimit-reset": String(Math.ceil(rate.resetAt / 1_000)),
  });
}

export function createSupabaseApiKeyStore(): ApiKeyStore {
  return {
    async findByHash(hash) {
      const { data, error } = await createSupabaseServiceClient()
        .from("api_keys")
        .select("id,user_id,key_hash,scopes,rate_limit_per_min,revoked_at")
        .eq("key_hash", hash)
        .maybeSingle();
      if (error)
        throw new ApiError("API_UNAVAILABLE", "API key lookup failed.", 503);
      if (!data) return null;
      return {
        id: data.id,
        userId: data.user_id,
        keyHash: data.key_hash,
        scopes: data.scopes,
        rateLimitPerMin: data.rate_limit_per_min,
        revokedAt: data.revoked_at,
      };
    },
    async consumeRateLimit(keyId, limit) {
      const { data, error } = await createSupabaseServiceClient().rpc(
        "consume_api_key_rate_limit",
        { p_api_key_id: keyId, p_limit: limit },
      );
      if (error || !data || typeof data !== "object")
        throw new ApiError(
          "API_UNAVAILABLE",
          "Rate limiting is unavailable.",
          503,
        );
      const payload = data as Record<string, unknown>;
      const resetAt = Date.parse(String(payload.reset_at));
      if (
        typeof payload.allowed !== "boolean" ||
        typeof payload.limit !== "number" ||
        typeof payload.remaining !== "number" ||
        !Number.isFinite(resetAt)
      )
        throw new ApiError(
          "API_UNAVAILABLE",
          "Rate limiting is unavailable.",
          503,
        );
      return {
        allowed: payload.allowed,
        limit: payload.limit,
        remaining: payload.remaining,
        resetAt,
      };
    },
    async updateLastUsed(keyId) {
      const { error } = await createSupabaseServiceClient()
        .from("api_keys")
        .update({ last_used_at: new Date().toISOString() })
        .eq("id", keyId);
      if (error) throw error;
    },
    async logUsage(entry) {
      const { error } = await createSupabaseServiceClient()
        .from("api_usage_logs")
        .insert({
          api_key_id: entry.apiKeyId,
          endpoint: entry.endpoint,
          status_code: entry.statusCode,
          latency_ms: entry.latencyMs,
        });
      if (error) throw error;
    },
  };
}

export function createWithApiKey(store: ApiKeyStore): WithApiKey {
  return async (request, endpoint, requiredScope, handler) => {
    const state: {
      key?: ApiKeyRecord;
      usedAt?: number;
      rate?: ApiKeyRateState;
    } = {};
    const startedAt = Date.now();
    const response = await withApi(request, endpoint, async (context) => {
      const secret = apiKeyFromRequest(request);
      if (!secret || !isApiKeyFormatValid(secret))
        throw new ApiError(
          "INVALID_API_KEY",
          "A valid API key is required.",
          401,
        );

      const presentedHash = hashApiKey(secret);
      const key = await store.findByHash(presentedHash);
      state.key = key ?? undefined;
      if (!key || !equalApiKeyHash(presentedHash, key.keyHash))
        throw new ApiError(
          "INVALID_API_KEY",
          "A valid API key is required.",
          401,
        );
      if (key.revokedAt)
        throw new ApiError(
          "API_KEY_REVOKED",
          "This API key has been revoked.",
          401,
        );
      state.usedAt = Date.now();
      if (!key.scopes.includes(requiredScope))
        throw new ApiError(
          "INSUFFICIENT_SCOPE",
          "This API key lacks the required scope.",
          403,
        );

      const rate = await store.consumeRateLimit(key.id, key.rateLimitPerMin);
      state.rate = rate;
      if (!rate.allowed) {
        const retryAfter = Math.max(
          1,
          Math.ceil((rate.resetAt - Date.now()) / 1_000),
        );
        const headers = rateHeaders(rate);
        headers.set("retry-after", String(retryAfter));
        throw new ApiError(
          "RATE_LIMITED",
          "The API key rate limit has been exceeded.",
          429,
          headers,
        );
      }

      const result = await handler(
        {
          id: key.id,
          userId: key.userId,
          scopes: key.scopes,
          rateLimitPerMin: key.rateLimitPerMin,
        },
        context,
      );
      const headers = new Headers(result.headers);
      rateHeaders(rate).forEach((value, name) => headers.set(name, value));
      return { ...result, headers };
    });

    const { key, rate } = state;
    if (rate) response.headers.set("x-ratelimit-limit", String(rate.limit));
    if (rate)
      response.headers.set("x-ratelimit-remaining", String(rate.remaining));
    if (rate)
      response.headers.set(
        "x-ratelimit-reset",
        String(Math.ceil(rate.resetAt / 1_000)),
      );
    if (rate && response.status === 429)
      response.headers.set(
        "retry-after",
        String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1_000))),
      );

    if (key && state.usedAt !== undefined) {
      await Promise.allSettled([
        store.updateLastUsed(key.id),
        store.logUsage({
          apiKeyId: key.id,
          endpoint,
          statusCode: response.status,
          latencyMs: Date.now() - startedAt,
        }),
      ]);
    }
    return response;
  };
}

const defaultStore = createSupabaseApiKeyStore();
export const withApiKey = createWithApiKey(defaultStore);
