import { ApiError } from "@/lib/api/errors";
import type { AnalysisResult } from "@/lib/ai/schemas";
import { createSupabaseServiceClient } from "@/lib/db/supabase-service";

export type ApiAnalysisRow = {
  id: string;
  input_type: "text" | "url";
  input_text: string | null;
  source_url: string | null;
  result: AnalysisResult;
  verdict: string;
  credibility_score: number;
  model: string;
  latency_ms: number;
  created_at: string;
};

export type AnalysisCursor = { createdAt: string; id: string };

export function encodeAnalysisCursor(cursor: AnalysisCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

export function decodeAnalysisCursor(value: string): AnalysisCursor | null {
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8"),
    );
    if (!parsed || typeof parsed !== "object") return null;
    const fields = parsed as Record<string, unknown>;
    if (
      typeof fields.createdAt !== "string" ||
      !Number.isFinite(Date.parse(fields.createdAt)) ||
      typeof fields.id !== "string" ||
      !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(
        fields.id,
      )
    )
      return null;
    return {
      createdAt: new Date(fields.createdAt).toISOString(),
      id: fields.id,
    };
  } catch {
    return null;
  }
}

export async function createOwnedApiKey(input: {
  userId: string;
  name: string;
  keyPrefix: string;
  keyHash: string;
  scopes: string[];
  rateLimitPerMin: number;
}) {
  const { data, error } = await createSupabaseServiceClient()
    .from("api_keys")
    .insert({
      user_id: input.userId,
      name: input.name,
      key_prefix: input.keyPrefix,
      key_hash: input.keyHash,
      scopes: input.scopes,
      rate_limit_per_min: input.rateLimitPerMin,
    })
    .select("id,name,key_prefix,scopes,rate_limit_per_min,created_at")
    .single();
  if (error || !data)
    throw new ApiError(
      "API_KEY_CREATE_FAILED",
      "The API key could not be created.",
      503,
    );
  return data;
}

export async function listOwnedApiKeys(userId: string) {
  const service = createSupabaseServiceClient();
  const { data, error } = await service
    .from("api_keys")
    .select(
      "id,name,key_prefix,scopes,rate_limit_per_min,last_used_at,revoked_at,created_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error)
    throw new ApiError(
      "API_KEY_LIST_FAILED",
      "API keys could not be loaded.",
      503,
    );
  const keys = data ?? [];
  if (keys.length === 0)
    return keys.map((key) => ({ ...key, usage_sparkline: [] as number[] }));

  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 6);
  const { data: logs, error: logsError } = await service
    .from("api_usage_logs")
    .select("api_key_id,created_at")
    .in(
      "api_key_id",
      keys.map((key) => key.id),
    )
    .gte("created_at", since.toISOString());
  if (logsError)
    throw new ApiError(
      "API_KEY_USAGE_FAILED",
      "API key usage could not be loaded.",
      503,
    );

  const usageByKey = new Map<string, number[]>();
  for (const key of keys) usageByKey.set(key.id, Array(7).fill(0) as number[]);
  for (const log of logs ?? []) {
    const values = usageByKey.get(log.api_key_id);
    if (!values) continue;
    const day = Math.floor(
      (new Date(log.created_at).setHours(0, 0, 0, 0) - since.getTime()) /
        86_400_000,
    );
    if (day >= 0 && day < values.length) values[day] += 1;
  }
  return keys.map((key) => ({
    ...key,
    usage_sparkline: usageByKey.get(key.id) ?? Array(7).fill(0),
  }));
}

export async function revokeOwnedApiKey(userId: string, id: string) {
  const { data, error } = await createSupabaseServiceClient()
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
    .is("revoked_at", null)
    .select("id,revoked_at")
    .maybeSingle();
  if (error)
    throw new ApiError(
      "API_KEY_REVOKE_FAILED",
      "The API key could not be revoked.",
      503,
    );
  if (!data)
    throw new ApiError(
      "NOT_FOUND",
      "The API key was not found or is already revoked.",
      404,
    );
  return data;
}

export async function createOwnedAnalysis(input: {
  userId: string;
  inputType: "text" | "url";
  inputText: string;
  sourceUrl?: string;
  result: AnalysisResult;
  model: string;
  latencyMs: number;
}): Promise<ApiAnalysisRow> {
  const { data, error } = await createSupabaseServiceClient()
    .from("analyses")
    .insert({
      user_id: input.userId,
      input_type: input.inputType,
      input_text: input.inputText,
      source_url: input.sourceUrl ?? null,
      result: input.result,
      verdict: input.result.verdict,
      credibility_score: input.result.credibility_score,
      model: input.model,
      latency_ms: input.latencyMs,
    })
    .select(
      "id,input_type,input_text,source_url,result,verdict,credibility_score,model,latency_ms,created_at",
    )
    .single();
  if (error || !data)
    throw new ApiError(
      "STORAGE_FAILED",
      "The analysis could not be saved.",
      503,
    );
  return data as ApiAnalysisRow;
}

export async function getOwnedAnalysis(userId: string, id: string) {
  const { data, error } = await createSupabaseServiceClient()
    .from("analyses")
    .select(
      "id,input_type,input_text,source_url,result,verdict,credibility_score,model,latency_ms,created_at",
    )
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error)
    throw new ApiError(
      "STORAGE_FAILED",
      "The analysis could not be loaded.",
      503,
    );
  return (data as ApiAnalysisRow | null) ?? null;
}

export async function listOwnedAnalyses(input: {
  userId: string;
  limit: number;
  cursor: AnalysisCursor | null;
}) {
  let query = createSupabaseServiceClient()
    .from("analyses")
    .select(
      "id,input_type,input_text,source_url,result,verdict,credibility_score,model,latency_ms,created_at",
    )
    .eq("user_id", input.userId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(input.limit + 1);
  if (input.cursor) {
    const { createdAt, id } = input.cursor;
    query = query.or(
      `created_at.lt.${createdAt},and(created_at.eq.${createdAt},id.lt.${id})`,
    );
  }
  const { data, error } = await query;
  if (error)
    throw new ApiError("STORAGE_FAILED", "Analyses could not be loaded.", 503);
  const rows = (data ?? []) as ApiAnalysisRow[];
  const hasMore = rows.length > input.limit;
  const items = hasMore ? rows.slice(0, input.limit) : rows;
  const last = items.at(-1);
  return {
    items,
    nextCursor:
      hasMore && last
        ? encodeAnalysisCursor({ createdAt: last.created_at, id: last.id })
        : null,
  };
}
