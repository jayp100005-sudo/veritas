import { withApi } from "@/lib/api/controls";
import { requireAuth } from "@/lib/api/auth";
import { withCors } from "@/lib/api/v1/cors";
import { createApiKey, createApiKeySchema } from "@/lib/api/v1/keys";
import {
  createOwnedApiKey,
  listOwnedApiKeys,
  revokeOwnedApiKey,
} from "@/lib/api/v1/store";
import { parseBody } from "@/lib/api/analysis";
import { parseJson, historyIdSchema } from "@/lib/validation/api";

export async function createApiKeyRoute(request: Request): Promise<Response> {
  return withCors(request, "POST, OPTIONS", () =>
    withApi(request, "/api/v1/keys", async () => {
      const auth = await requireAuth();
      const body = parseJson(createApiKeySchema, await parseBody(request));
      const generated = createApiKey();
      const record = await createOwnedApiKey({
        userId: auth.userId,
        name: body.name,
        keyPrefix: generated.keyPrefix,
        keyHash: generated.keyHash,
        scopes: [...new Set(body.scopes)],
        rateLimitPerMin: body.rate_limit_per_min ?? 20,
      });
      return {
        data: { ...record, key: generated.secret },
        status: 201,
      };
    }),
  );
}

export async function listApiKeysRoute(request: Request): Promise<Response> {
  return withCors(request, "GET, POST, OPTIONS", () =>
    withApi(request, "/api/v1/keys", async () => {
      const auth = await requireAuth();
      return { data: await listOwnedApiKeys(auth.userId) };
    }),
  );
}

export async function revokeApiKeyRoute(
  request: Request,
  id: string,
): Promise<Response> {
  return withCors(request, "DELETE, OPTIONS", () =>
    withApi(request, "/api/v1/keys/{id}", async () => {
      const auth = await requireAuth();
      const parsedId = parseJson(historyIdSchema, id);
      return { data: await revokeOwnedApiKey(auth.userId, parsedId) };
    }),
  );
}
