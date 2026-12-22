import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { AnalysisRequest } from "@/lib/validation/analysis";

const resultSchema = z.object({
  rating: z.enum(["Higher confidence", "Mixed signals", "Needs verification"]),
  score: z.number().int().min(0).max(100),
  summary: z.string().min(1),
  signals: z.array(z.object({ title: z.string(), detail: z.string(), kind: z.enum(["positive", "caution"]) })).min(2).max(5),
  nextSteps: z.array(z.string()).min(1).max(4),
});

export type AnalysisResult = z.infer<typeof resultSchema>;

export async function analyzeClaim(input: AnalysisRequest): Promise<AnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("AI service is not configured.");

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Assess this news claim for credibility signals. Do not state it as confirmed truth. Explain limitations and avoid inventing sources. If a URL is supplied, treat it as context only; you cannot browse it.\n\nURL: ${input.sourceUrl || "not supplied"}\nClaim or article text:\n${input.text}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          rating: { type: "STRING", enum: ["Higher confidence", "Mixed signals", "Needs verification"] },
          score: { type: "INTEGER" },
          summary: { type: "STRING" },
          signals: { type: "ARRAY", items: { type: "OBJECT", properties: { title: { type: "STRING" }, detail: { type: "STRING" }, kind: { type: "STRING", enum: ["positive", "caution"] } }, required: ["title", "detail", "kind"] } },
          nextSteps: { type: "ARRAY", items: { type: "STRING" } },
        },
        required: ["rating", "score", "summary", "signals", "nextSteps"],
      },
    },
  });
  const parsed = resultSchema.safeParse(JSON.parse(response.text ?? "{}"));
  if (!parsed.success) throw new Error("AI service returned an invalid assessment.");
  return parsed.data;
}
