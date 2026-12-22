import {
  scoringBreakdownSchema,
  type ClaimResult,
  type ManipulationFlag,
  type ScoringBreakdown,
  type SourceAssessment,
} from "@/lib/ai/schemas";

const manipulationWeights: Record<ManipulationFlag["type"], number> = {
  clickbait: 4,
  emotional_manipulation: 6,
  missing_attribution: 5,
  logical_fallacy: 6,
  one_sidedness: 4,
};

/** Deterministic scoring: evidence ±30, publisher signals ±15, manipulation penalty ≤25. */
export function scoreCredibility(
  claims: ClaimResult[],
  source: SourceAssessment,
  flags: ManipulationFlag[],
): ScoringBreakdown {
  const evidenceBalance = claims.reduce(
    (total, claim) =>
      total +
      (claim.stance === "supports"
        ? 1
        : claim.stance === "contradicts"
          ? -1
          : 0),
    0,
  );
  const evidenceAdjustment = claims.length
    ? Math.round((30 * evidenceBalance) / claims.length)
    : 0;
  const sourceAdjustment = source.sufficient_information
    ? (source.reputation === "strong"
        ? 5
        : source.reputation === "weak"
          ? -5
          : 0) +
      (source.transparency === "high"
        ? 5
        : source.transparency === "low"
          ? -5
          : 0) +
      (source.sensationalism === "low"
        ? 5
        : source.sensationalism === "high"
          ? -5
          : 0)
    : 0;
  const manipulationPenalty = Math.min(
    25,
    flags.reduce((total, flag) => total + manipulationWeights[flag.type], 0),
  );
  const score = Math.max(
    0,
    Math.min(
      100,
      50 + evidenceAdjustment + sourceAdjustment - manipulationPenalty,
    ),
  );
  const substantiveClaims = claims.filter(
    (claim) => claim.stance !== "insufficient",
  ).length;
  const independentSources = new Set(
    claims.flatMap((claim) =>
      claim.sources.map((source) => source.independence_key),
    ),
  ).size;
  return scoringBreakdownSchema.parse({
    base: 50,
    evidence_adjustment: evidenceAdjustment,
    source_adjustment: sourceAdjustment,
    manipulation_penalty: manipulationPenalty,
    score,
    decisive_claims: substantiveClaims,
    independent_sources: independentSources,
    weights: [
      {
        factor: "Evidence direction",
        rule: "±30 × (supporting claims − contradicting claims) ÷ total claims; mixed and insufficient claims contribute zero.",
      },
      {
        factor: "Publisher reputation",
        rule: "Strong +5; weak −5; mixed or unknown 0.",
      },
      {
        factor: "Publisher transparency",
        rule: "High +5; low −5; mixed or unknown 0.",
      },
      {
        factor: "Sensationalism",
        rule: "Low +5; high −5; moderate or unknown 0.",
      },
      {
        factor: "Manipulation flags",
        rule: "Clickbait 4, emotional 6, missing attribution 5, fallacy 6, one-sidedness 4 points; capped at 25.",
      },
    ],
  });
}

export function deriveConfidence(
  claims: ClaimResult[],
): "low" | "medium" | "high" {
  const substantive = claims.filter(
    (claim) => claim.stance !== "insufficient",
  ).length;
  const independent = new Set(
    claims.flatMap((claim) =>
      claim.sources.map((source) => source.independence_key),
    ),
  ).size;
  if (substantive >= 3 && independent >= 3) return "high";
  if (substantive >= 2 && independent >= 2) return "medium";
  return "low";
}

export function deriveVerdict(
  claims: ClaimResult[],
  score: number,
): "Likely Credible" | "Mixed" | "Likely Misleading" | "Unverifiable" {
  if (!claims.some((claim) => claim.stance !== "insufficient"))
    return "Unverifiable";
  if (claims.some((claim) => claim.stance === "mixed")) return "Mixed";
  if (score >= 70) return "Likely Credible";
  if (score <= 35) return "Likely Misleading";
  return "Mixed";
}
