import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { analyzeClaim } from "@/lib/ai/analyze";
import { analysisRequestSchema } from "@/lib/validation/analysis";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } }, { status: 400 });
  }

  const input = analysisRequestSchema.safeParse(body);
  if (!input.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: input.error.issues[0]?.message ?? "Invalid request." } }, { status: 400 });
  }

  try {
    return NextResponse.json({ data: await analyzeClaim(input.data) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analysis is temporarily unavailable.";
    const status = message === "AI service is not configured." ? 503 : 502;
    return NextResponse.json({ error: { code: status === 503 ? "SERVICE_UNAVAILABLE" : "ANALYSIS_FAILED", message } }, { status });
  }
}
