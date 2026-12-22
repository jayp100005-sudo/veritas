import { deriveConfidence, deriveVerdict } from "@/lib/ai/credibility-scoring";
import {
  finalResultSchema,
  type ClaimResult,
  type Explainability,
  type ManipulationFlag,
  type ScoringBreakdown,
  type Source,
  type SourceAssessment,
  type AnalysisResult,
} from "@/lib/ai/schemas";

export function aggregateAnalysis(args: {
  claims: ClaimResult[];
  sourceAssessment: SourceAssessment;
  sourceAssessmentSources: Source[];
  manipulationFlags: ManipulationFlag[];
  scoring: ScoringBreakdown;
  explainability: Explainability;
}): AnalysisResult {
  const sources = [
    ...new Map(
      [
        ...args.claims.flatMap((claim) => claim.sources),
        ...args.sourceAssessmentSources,
      ].map((source) => [source.url, source]),
    ).values(),
  ];
  const verdict = deriveVerdict(args.claims, args.scoring.score);
  const limitations = [
    ...new Set([
      ...args.explainability.limitations,
      ...(args.claims.length === 0
        ? ["No verifiable factual claims were extracted."]
        : []),
      ...(sources.length === 0
        ? [
            "No URLs were returned by grounding metadata; no source links are available.",
          ]
        : []),
      ...(args.sourceAssessment.sufficient_information
        ? []
        : ["Publisher reputation evidence was insufficient."]),
      "Source independence is estimated from distinct hostnames; common ownership across domains is not inferred.",
    ]),
  ];
  return finalResultSchema.parse({
    verdict,
    credibility_score: args.scoring.score,
    confidence: deriveConfidence(args.claims),
    summary: args.explainability.explanation,
    claims: args.claims,
    source_assessment: args.sourceAssessment,
    manipulation_flags: args.manipulationFlags,
    sources,
    limitations,
    scoring_breakdown: args.scoring,
    explainability: { ...args.explainability, limitations },
  });
}
