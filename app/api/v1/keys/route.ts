import { createApiKeyRoute, listApiKeysRoute } from "@/lib/api/v1/key-routes";

export const runtime = "nodejs";
export const POST = createApiKeyRoute;
export const GET = listApiKeysRoute;

export function OPTIONS(request: Request): Promise<Response> {
  return listApiKeysRoute(new Request(request, { method: "OPTIONS" }));
}
