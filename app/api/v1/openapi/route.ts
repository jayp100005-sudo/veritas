import document from "@/public/openapi.json";

export const dynamic = "force-static";

export function GET(): Response {
  return Response.json(document, {
    headers: {
      "cache-control": "public, max-age=300, stale-while-revalidate=3600",
      "content-type": "application/json; charset=utf-8",
    },
  });
}
