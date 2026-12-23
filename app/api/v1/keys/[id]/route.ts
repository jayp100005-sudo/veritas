import { revokeApiKeyRoute } from "@/lib/api/v1/key-routes";

export const runtime = "nodejs";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  return revokeApiKeyRoute(request, id);
}

export function OPTIONS(request: Request): Promise<Response> {
  return revokeApiKeyRoute(
    new Request(request, { method: "OPTIONS" }),
    "00000000-0000-4000-8000-000000000000",
  );
}
