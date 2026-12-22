import type { AiProvider, AgentCallOptions } from "@/lib/ai/provider";
import {
  explainabilitySchema,
  type ClaimResult,
  type Explainability,
  type ScoringBreakdown,
} from "@/lib/ai/schemas";
import { explainabilityResponseSchema } from "@/lib/ai/response-schemas";

export async function explainAssessment(
  claims: ClaimResult[],
  scoring: ScoringBreakdown,
  provider: AiProvider,
  options: AgentCallOptions = {},
): Promise<Explainability> {
  const allowedFor = claims.flatMap((claim) => claim.supporting_findings);
  const allowedAgainst = claims.flatMap(
    (claim) => claim.contradicting_findings,
  );
  const result = await provider.structured({
    prompt: `Explain this deterministic assessment in clear, neutral language. Do not add facts or sources. evidence_for and evidence_against entries must be copied exactly from the matching supplied finding lists; omit an item if no exact match exists. Explain the scoring arithmetic and limitations.\nAssessment: ${JSON.stringify({ claims, scoring })}\nEvidence for (exact allowed values): ${JSON.stringify(allowedFor)}\nEvidence against (exact allowed values): ${JSON.stringify(allowedAgainst)}`,
    schema: explainabilitySchema,
    responseSchema: explainabilityResponseSchema,
    options,
  });
  return explainabilitySchema.parse({
    ...result.value,
    evidence_for: result.value.evidence_for.filter((item) =>
      allowedFor.includes(item),
    ),
    evidence_against: result.value.evidence_against.filter((item) =>
      allowedAgainst.includes(item),
    ),
  });
}
