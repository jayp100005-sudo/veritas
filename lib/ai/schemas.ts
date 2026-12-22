import { z } from "zod";

export const claimExtractorSchema = z.object({
  claims: z
    .array(z.object({ claim: z.string().min(1), quote: z.string().min(1) }))
    .max(5),
});

export const evidenceSchema = z.object({
  summary: z.string().min(1),
  supporting_findings: z.array(z.string().min(1)).max(8),
  contradicting_findings: z.array(z.string().min(1)).max(8),
});

export const sourceAssessmentSchema = z.object({
  sufficient_information: z.boolean(),
  reputation: z.enum(["strong", "mixed", "weak", "unknown"]),
  transparency: z.enum(["high", "mixed", "low", "unknown"]),
  sensationalism: z.enum(["low", "moderate", "high", "unknown"]),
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

export const explainabilitySchema = z.object({
  explanation: z.string().min(1),
  evidence_for: z.array(z.string()).max(8),
  evidence_against: z.array(z.string()).max(8),
  limitations: z.array(z.string()).max(8),
});

export const sourceSchema = z.object({
  id: z.string().min(1),
  url: z.string().url(),
  title: z.string(),
  domain: z.string().min(1),
  independence_key: z.string().min(1),
});

export const claimResultSchema = z.object({
  claim: z.string(),
  stance: z.enum(["supports", "contradicts", "mixed", "insufficient"]),
  summary: z.string(),
  supporting_findings: z.array(z.string()),
  contradicting_findings: z.array(z.string()),
  sources: z.array(sourceSchema),
  independent_source_count: z.number().int().nonnegative(),
});

export const scoringBreakdownSchema = z.object({
  base: z.literal(50),
  evidence_adjustment: z.number().int().min(-30).max(30),
  source_adjustment: z.number().int().min(-15).max(15),
  manipulation_penalty: z.number().int().min(0).max(25),
  score: z.number().int().min(0).max(100),
  decisive_claims: z.number().int().nonnegative(),
  independent_sources: z.number().int().nonnegative(),
  weights: z.array(z.object({ factor: z.string(), rule: z.string() })),
});

export const finalResultSchema = z.object({
  verdict: z.enum([
    "Likely Credible",
    "Mixed",
    "Likely Misleading",
    "Unverifiable",
  ]),
  credibility_score: z.number().int().min(0).max(100),
  confidence: z.enum(["low", "medium", "high"]),
  summary: z.string(),
  claims: z.array(claimResultSchema),
  source_assessment: sourceAssessmentSchema,
  manipulation_flags: manipulationSchema.shape.flags,
  sources: z.array(sourceSchema),
  limitations: z.array(z.string()),
  scoring_breakdown: scoringBreakdownSchema,
  explainability: explainabilitySchema,
});

export type Claim = z.infer<typeof claimExtractorSchema>["claims"][number];
export type Source = z.infer<typeof sourceSchema>;
export type EvidenceOutput = z.infer<typeof evidenceSchema>;
export type ClaimResult = z.infer<typeof claimResultSchema>;
export type SourceAssessment = z.infer<typeof sourceAssessmentSchema>;
export type ManipulationFlag = z.infer<
  typeof manipulationSchema
>["flags"][number];
export type Explainability = z.infer<typeof explainabilitySchema>;
export type ScoringBreakdown = z.infer<typeof scoringBreakdownSchema>;
export type AnalysisResult = z.infer<typeof finalResultSchema>;
