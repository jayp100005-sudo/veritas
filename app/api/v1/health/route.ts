import { createHealthGet } from "@/lib/api/v1/handlers";

export const runtime = "nodejs";
export const GET = createHealthGet();

export function OPTIONS(request: Request): Promise<Response> {
  return GET(new Request(request, { method: "OPTIONS" }));
}
