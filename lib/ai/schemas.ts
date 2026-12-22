import { z } from "zod";

export const claimExtractorSchema = z.object({
  claims: z
    .array(z.object({ claim: z.string().min(1), quote: z.string().min(1) }))
    .max(5),
});
export const evidenceSchema = z.object({
  stance: z.enum(["supports", "contradicts", "insufficient"]),
  summary: z.string().min(1),
});
export const sourceAssessmentSchema = z.object({
  sufficient_information: z.boolean(),
  reputation: z.string(),
  transparency: z.string(),
  sensationalism: z.string(),
  summary: z.string(),
});
export const manipulationSchema = z.object({
  flags: z
    .array(
      z.object({
        type: z.enum([
          "clickbait",
          "emotional_manipulation",
          "missing_attribution",
          "logical_fallacy",
          "one_sidedness",
        ]),
        snippet: z.string().min(1),
        explanation: z.string().min(1),
      }),
    )
    .max(5),
});
export const aggregateSchema = z.object({
  verdict: z.enum([
    "Likely Credible",
    "Mixed",
    "Likely Misleading",
    "Unverifiable",
  ]),
  credibility_score: z.number().int().min(0).max(100),
  confidence: z.enum(["low", "medium", "high"]),
  summary: z.string(),
  limitations: z.array(z.string()),
});

export const finalResultSchema = aggregateSchema.extend({
  claims: z.array(
    z.object({
      claim: z.string(),
      stance: evidenceSchema.shape.stance,
      summary: z.string(),
      sources: z.array(z.object({ url: z.string().url(), title: z.string() })),
    }),
  ),
  source_assessment: sourceAssessmentSchema,
  manipulation_flags: manipulationSchema.shape.flags,
  sources: z.array(z.object({ url: z.string().url(), title: z.string() })),
});

export type Claim = z.infer<typeof claimExtractorSchema>["claims"][number];
export type Evidence = z.infer<typeof evidenceSchema> & { sources: Source[] };
export type Source = { url: string; title: string };
export type SourceAssessment = z.infer<typeof sourceAssessmentSchema>;
export type ManipulationFlag = z.infer<
  typeof manipulationSchema
>["flags"][number];
export type AnalysisResult = z.infer<typeof finalResultSchema>;
